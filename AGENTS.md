---
description: Arquitectura, decisiones técnicas, reglas y guía de contexto permanente para el monorepo de Antorrg sobre Firebase (proyectopreact).
---

# Contexto y Reglas del Proyecto (`mi-proyecto-firebase`)

> Este archivo se carga automáticamente por Antigravity al abrir este workspace en cualquier instalación o sistema operativo. **No incluir nunca contraseñas ni claves privadas aquí.**

## 1. Idioma y Estilo de Trabajo
- Responder siempre en **español**, de forma clara y concisa.
- Autor del proyecto: **Antonio (Antorrg)**, también autor de la librería npm `req-valid-express`.
- Cuando el usuario indique "solo conversación" / "no hagas código aún", respetar la instrucción sin editar archivos.
- Conservar carpetas de referencia histórica sin borrarlas salvo indicación expresa:
  - `apps/admin/_copyOldProject/` (ya ignorada en `.gitignore`, ESLint y Vite).
  - `packages/copyOldModels/` (modelos Sequelize originales de referencia).

---

## 2. Arquitectura del Monorepo

```text
/
├── .env / .env.example        # Variables VITE_FIREBASE_* compartidas (NO subir .env)
├── firebase.json              # Firestore, Storage, Auth, Functions, Hosting (multi-site) y Emulators
├── .firebaserc                # Proyecto: proyectopreact | targets: publica, admin
├── firestore.rules            # Reglas de seguridad Firestore (prototipo funcional en producción)
├── firestore.indexes.json     # Índices compuestos (products, messages)
├── storage.rules              # Reglas de seguridad Storage (images/* < 5MB, solo ADMIN/OWNER)
├── apps/
│   ├── publica/               # Portfolio público (React + Vite + TS, solo lectura + outbox de contacto)
│   └── admin/                 # Panel privado (React + Vite + Zustand + Bootstrap + Auth/Firestore/Storage/Functions)
├── packages/
│   ├── firebase-client/       # Paquete compartido @mi-app/firebase (subpaths /firestore, /auth, /storage, /functions)
│   ├── shared-types/          # Tipos compartidos @mi-app/types (index.d.ts)
│   ├── shared-components/     # Componentes UI compartidos @mi-app/components (sin react-bootstrap)
│   ├── shared-styles/         # Estilos compartidos
│   └── mockData.ts            # Datos mock usados en tests y cuando !isFirebaseConfigured
└── functions/                 # Cloud Functions v2 (Node 24, TypeScript ~5.8.3, SIN Express)
    ├── .env / .env.example    # Variables SMTP de Gmail para Nodemailer (NO subir .env)
    └── src/
```

### Detalles clave del monorepo
- **`functions/` está excluido intencionalmente** de `"workspaces"` en `package.json` raíz (`["apps/*", "packages/*"]`) para que `firebase deploy --only functions` compile en Google Cloud Build sin problemas de symlinks.
- **Un solo `.env` en la raíz** alimenta a `apps/publica` y `apps/admin` porque ambos `vite.config.ts` tienen `envDir: '../..'`.
- **Nunca colocar el JSON del Admin SDK (cuenta de servicio)** en el `.env` raíz (`VITE_*` es público). Las Cloud Functions autentican automáticamente con Application Default Credentials vía `initializeApp()` sin parámetros.
- **Modo dual (`isFirebaseConfigured`):** todas las APIs de `publica` y `admin` verifican `isFirebaseConfigured` (desde `@mi-app/firebase`). Si faltan variables de entorno (por ejemplo en Vitest), caen limpiamente a `mockData`/`mockDb`.

---

## 3. Infraestructura Firebase (`proyectopreact`)
- **Plan:** Blaze.
- **Firestore:** Edición **Standard**, base `(default)` en `nam5`.
- **Cloud Functions:** v2, Node.js 24, región `us-central1`, `maxInstances: 10`. Política de limpieza de Artifact Registry ya configurada (borra imágenes de build > 1 día).
- **Hosting Multi-Site (despliegue directo por CLI, SIN GitHub Actions):**
  - `publica` → `https://proyectopreact.web.app` (`apps/publica/dist`)
  - `admin` → `https://proyectopreact-admin.web.app` (`apps/admin/dist`)
- **Auth:** proveedor Email/Password. Las contraseñas se gestionan **exclusivamente** en Firebase Auth (nunca en Firestore). Roles: `'OWNER' | 'ADMIN' | 'USER'` sincronizados entre **Custom Claims** (`token.role`) y `users/{uid}`.

---

## 4. Modelo de Datos en Firestore (8 Colecciones)

1. **`frontPage/main`** *(singleton)*
   - Campos: `title`, `metaDescription`, `description`, `picture`, `enabled`, `productsPreview[]`, `createdAt`, `updatedAt`.
   - `productsPreview[]` se sincroniza automáticamente con el trigger `syncProductsPreview` al escribir/borrar en `products`.
2. **`about/main`** *(singleton)*
   - Campos: `title`, `text` (HTML enriquecido), `picture`, `imgShow`, `enabled`, `createdAt`, `updatedAt`.
3. **`products/{productId}`**
   - Embebe el array `items: Item[]` (variantes/capturas) en el mismo documento (1 sola lectura `getDoc`).
   - En `apps/publica`, los items se muestran directamente dentro de `DetailProduct` con overlay modal (`ItemTextView`) y zoom lightbox para imágenes (sin ruta separada de item en `publica`; en `apps/admin` se mantiene la vista de variante para edición).
4. **`videos/{productId}`**
   - **1 grupo de videos por producto**, usando `productId` como ID del documento (`docId == data.productId`, validado en `firestore.rules`). Embebe `videos: IVideoItem[]`.
5. **`images/{imageId}`**
   - Campos: `imageUrl`, `storagePath` (`images/<archivo>.webp`), `createdAt`. Solo accesible por `ADMIN`/`OWNER`.
   - En `apps/admin`, las imágenes se convierten a **`.webp`** en el navegador vía `<canvas>` (`imageOptimizer.ts`, maxWidth 1600px) antes de subirlas a Storage.
   - Respeta el switch **`saver`**: si `saver === false`, al reemplazar o borrar verifica si la URL sigue referenciada en `frontPage`, `about` o `products` antes de eliminarla de Storage y Firestore.
6. **`users/{uid}`**
   - ID del documento == Firebase Auth `uid`. Sin campo `password`.
   - El propio usuario solo puede editar `email`, `name`, `nickname`, `picture` (`role` y `enabled` son inmutables desde el cliente).
   - Alta, cambio de rol/estado y baja pasan siempre por Cloud Functions callables.
7. **`messages/{messageId}`** *(Outbox Pattern)*
   - `apps/publica` crea el documento directamente con `read: false`, `emailStatus: 'pending'`, `emailError: null`, `createdAt: serverTimestamp()`, `sentAt: null`.
   - El trigger `sendContactEmail` envía el correo por SMTP en segundo plano y **conserva el documento**, actualizando `emailStatus` a `'sent'` (con `sentAt`) o `'failed'` (con `emailError`).
8. **`systemLogs/{logId}`**
   - Escritos por Cloud Functions (`writeSystemLog`). El admin puede leer, proteger con `keep: true` y purgar en lote los logs con `keep === false`.

---

## 5. Reglas para Cloud Functions (`functions/`)
- **NO instalar ni usar Express** en `functions/`. Usar exclusivamente triggers nativos v2 (`onDocumentWritten`, `onDocumentCreated`) y callables (`onCall`).
- **Validación:** usar **`NodeValidator`** de `req-valid-express` (`validatePayload`, `validateOptions`, `validateRegex`, `validateId`).
  - Nota: para UIDs de Firebase Auth usar regex `/^[A-Za-z0-9_-]{1,128}$/` (no `ValidReg.FIREBASE_ID`, que es solo para push IDs de 20 chars).
- **Email:** `nodemailer` v10+ (trae tipos TS incluidos) leyendo `functions/.env` (`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` sin espacios, `SMTP_FROM`, `CONTACT_TO_EMAIL`).
- **Funciones desplegadas:**
  - Triggers: `syncProductsPreview`, `sendContactEmail`.
  - Callables: `adminCreateUser`, `adminUpgradeUser`, `adminDeleteUser`.
- **Compilación y estilo en `functions/`:**
  - TypeScript `~5.8.3` con `module: "NodeNext"` → imports relativos con extensión `.js` (ej. `"./firebaseAdmin.js"`).
  - ESLint con `eslint-config-google`: comillas dobles `"..."`, indentación 2 espacios, sin espacios dentro de llaves `{a, b}`, longitud máx. 80 caracteres y JSDoc en funciones.

---

## 6. Convenciones Frontend, TypeScript y SEO
- En `apps/publica` y `apps/admin`: `verbatimModuleSyntax: true`, `erasableSyntaxOnly: true`, `noUnusedLocals: true`, `noUnusedParameters: true` → usar siempre `import type` para tipos y `as const` en lugar de `enum`.
- **Lighthouse verificado en `apps/publica`:** Rendimiento 98, Accesibilidad 100, Prácticas recomendadas 100, SEO 100. Mantener:
  - `apps/publica/public/robots.txt` y `sitemap.xml`; `apps/admin/public/robots.txt` (`Disallow: /`) + `noindex, nofollow`.
  - Hook `usePageMeta` en las vistas públicas para actualizar `<title>` y `<meta name="description">` dinámicamente desde Firestore.
  - Landmark `<main>`, orden secuencial de encabezados (`h1` → `h2` → `h3`) y `aria-label` en botones/links solo de ícono.

---

## 7. Comandos Habituales y Recuperación tras Reinstalar el SO

### Requisitos en un SO recién instalado
1. **Node.js 24** (con npm) — recomendado vía `nvm`.
2. **Java JDK** (solo necesario si quieres correr emuladores locales de Firestore/Storage).
3. **Firebase CLI global:**
   ```bash
   npm install -g firebase-tools
   firebase login
   ```
4. Verificar que en el disco de respaldo sigan presentes `.env` (raíz) y `functions/.env` (no están en Git; existen `.env.example` y `functions/.env.example` como plantilla). Si reinstalas dependencias desde cero:
   ```bash
   npm install
   npm --prefix functions install
   ```

### Comandos diarios
```bash
# Desarrollo local
npm run dev:publica
npm run dev:admin

# Compilar todo (publica + admin + functions) y correr tests
npm run build
npm test
npm --prefix functions run lint

# Emuladores locales (poner VITE_USE_FIREBASE_EMULATORS=true en .env si conectas las apps)
firebase emulators:start

# Despliegues directos a producción (asegurar VITE_USE_FIREBASE_EMULATORS=false y npm run build antes)
firebase deploy --only hosting
firebase deploy --only functions
firebase deploy --only firestore,storage
firebase deploy --only firestore,storage,functions,hosting
```
