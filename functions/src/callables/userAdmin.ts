import {
  CallableRequest,
  HttpsError,
  onCall,
} from "firebase-functions/v2/https";
import {NodeValidator} from "req-valid-express";
import type {Schema} from "req-valid-express";
import {adminAuth, db, FieldValue} from "../firebaseAdmin.js";
import {writeSystemLog} from "../utils/systemLogger.js";

type UserRole = "OWNER" | "ADMIN" | "USER";

const ALLOWED_ROLES: UserRole[] = ["OWNER", "ADMIN", "USER"];
const AUTH_UID_REGEX = /^[A-Za-z0-9_-]{1,128}$/;
const PASSWORD_MIN_REGEX = /^.{6,128}$/;

const createUserSchema: Schema = {
  email: {
    type: "string",
    sanitize: {trim: true, lowercase: true},
  },
  password: {
    type: "string",
  },
};

const upgradeUserSchema: Schema = {
  id: {
    type: "string",
    sanitize: {trim: true},
  },
  role: {
    type: "string",
    sanitize: {trim: true, uppercase: true},
  },
  enabled: {
    type: "boolean",
  },
};

const deleteUserSchema: Schema = {
  id: {
    type: "string",
    sanitize: {trim: true},
  },
};

interface CallerInfo {
  uid: string;
  role: UserRole;
}

/**
 * Verifica que quien llama a la Cloud Function esté autenticado y tenga
 * rol ADMIN u OWNER habilitado.
 * @param {CallableRequest} request Solicitud callable entrante.
 * @return {Promise<CallerInfo>} UID y rol del solicitante.
 */
async function assertAdminCaller(
  request: CallableRequest
): Promise<CallerInfo> {
  if (!request.auth) {
    throw new HttpsError(
      "unauthenticated",
      "Debes iniciar sesión para realizar esta acción."
    );
  }

  const uid = request.auth.uid;
  const claimRole = request.auth.token.role as UserRole | undefined;
  const userSnap = await db.doc(`users/${uid}`).get();
  const docData = userSnap.exists ? userSnap.data() : undefined;

  if (docData && docData.enabled === false) {
    throw new HttpsError(
      "permission-denied",
      "Tu cuenta se encuentra deshabilitada."
    );
  }

  const resolvedRole = (docData?.role as UserRole | undefined) || claimRole;
  if (resolvedRole !== "ADMIN" && resolvedRole !== "OWNER") {
    throw new HttpsError(
      "permission-denied",
      "Se requieren permisos de administrador."
    );
  }

  return {uid, role: resolvedRole};
}

/**
 * Crea un usuario en Firebase Auth (con claim role: 'USER') y su documento
 * correspondiente en la colección 'users' de Firestore.
 */
export const adminCreateUser = onCall(async (request) => {
  const caller = await assertAdminCaller(request);

  let validated: {email: string; password: string};
  try {
    validated = NodeValidator.validatePayload(
      request.data,
      createUserSchema
    ) as {email: string; password: string};
    NodeValidator.validateRegex(
      validated,
      NodeValidator.ValidReg.EMAIL,
      "email",
      "Ingresa un correo electrónico válido."
    );
    NodeValidator.validateRegex(
      validated,
      PASSWORD_MIN_REGEX,
      "password",
      "La contraseña debe tener entre 6 y 128 caracteres."
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Datos inválidos";
    throw new HttpsError("invalid-argument", msg);
  }

  let createdUid = "";
  try {
    const authUser = await adminAuth.createUser({
      email: validated.email,
      password: validated.password,
      disabled: false,
    });
    createdUid = authUser.uid;

    await adminAuth.setCustomUserClaims(createdUid, {role: "USER"});

    const nickname = validated.email.split("@")[0] || "usuario";
    const nowIso = new Date().toISOString();
    await db.doc(`users/${createdUid}`).set({
      email: validated.email,
      role: "USER",
      name: "",
      nickname,
      picture: "",
      enabled: true,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    await writeSystemLog({
      levelName: "INFO",
      message: `Usuario creado: ${validated.email}`,
      type: "AdminCreateUser",
      status: 201,
      contexts: [`actor: ${caller.uid}`, `targetUid: ${createdUid}`],
    });

    return {
      id: createdUid,
      email: validated.email,
      role: "USER" as UserRole,
      name: "",
      nickname,
      picture: "",
      enabled: true,
      createdAt: nowIso,
    };
  } catch (err: unknown) {
    if (createdUid) {
      await adminAuth.deleteUser(createdUid).catch(() => undefined);
    }

    const code = (err as {code?: string})?.code;
    if (code === "auth/email-already-exists") {
      throw new HttpsError(
        "already-exists",
        "Ya existe un usuario registrado con ese correo electrónico."
      );
    }

    const errMsg =
      err instanceof Error ? err.message : "Error al crear el usuario";
    await writeSystemLog({
      levelName: "ERROR",
      message: `Error al crear usuario (${validated.email}): ${errMsg}`,
      type: "AdminCreateUserError",
      status: 500,
      stack: err instanceof Error ? err.stack ?? null : null,
      contexts: [`actor: ${caller.uid}`],
    });
    throw new HttpsError("internal", errMsg);
  }
});

/**
 * Actualiza el rol y estado (enabled) de un usuario en Auth Claims y Firestore.
 */
export const adminUpgradeUser = onCall(async (request) => {
  const caller = await assertAdminCaller(request);

  let validated: {id: string; role: UserRole; enabled: boolean};
  try {
    validated = NodeValidator.validateOptions(
      request.data,
      upgradeUserSchema,
      {role: ALLOWED_ROLES}
    ) as {id: string; role: UserRole; enabled: boolean};
    NodeValidator.validateId(validated, "id", AUTH_UID_REGEX);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Datos inválidos";
    throw new HttpsError("invalid-argument", msg);
  }

  const targetRef = db.doc(`users/${validated.id}`);
  const targetSnap = await targetRef.get();
  if (!targetSnap.exists) {
    throw new HttpsError("not-found", "Usuario no encontrado.");
  }

  const currentData = targetSnap.data() || {};
  const currentRole = (currentData.role as UserRole) || "USER";

  if (validated.id === caller.uid && !validated.enabled) {
    throw new HttpsError(
      "failed-precondition",
      "No puedes deshabilitar tu propia cuenta."
    );
  }

  if (
    caller.role !== "OWNER" &&
    (currentRole === "OWNER" || validated.role === "OWNER")
  ) {
    throw new HttpsError(
      "permission-denied",
      "Solo el Propietario (OWNER) puede gestionar cuentas de nivel OWNER."
    );
  }

  try {
    await adminAuth.setCustomUserClaims(validated.id, {role: validated.role});
    await adminAuth.updateUser(validated.id, {disabled: !validated.enabled});
    await targetRef.update({
      role: validated.role,
      enabled: validated.enabled,
      updatedAt: FieldValue.serverTimestamp(),
    });

    await writeSystemLog({
      levelName: "INFO",
      message: `Usuario ${validated.id} actualizado: ` +
        `role=${validated.role}, enabled=${validated.enabled}`,
      type: "AdminUpgradeUser",
      status: 200,
      contexts: [`actor: ${caller.uid}`, `targetUid: ${validated.id}`],
    });

    return {
      id: validated.id,
      email: String(currentData.email ?? ""),
      role: validated.role,
      name: String(currentData.name ?? ""),
      nickname: String(currentData.nickname ?? ""),
      picture: String(currentData.picture ?? ""),
      enabled: validated.enabled,
    };
  } catch (err: unknown) {
    const errMsg =
      err instanceof Error ? err.message : "Error al actualizar usuario";
    await writeSystemLog({
      levelName: "ERROR",
      message: `Error al actualizar usuario ${validated.id}: ${errMsg}`,
      type: "AdminUpgradeUserError",
      status: 500,
      stack: err instanceof Error ? err.stack ?? null : null,
      contexts: [`actor: ${caller.uid}`, `targetUid: ${validated.id}`],
    });
    throw new HttpsError("internal", errMsg);
  }
});

/**
 * Elimina un usuario tanto de Firebase Auth como de la colección 'users'.
 */
export const adminDeleteUser = onCall(async (request) => {
  const caller = await assertAdminCaller(request);

  let validated: {id: string};
  try {
    validated = NodeValidator.validatePayload(
      request.data,
      deleteUserSchema
    ) as {id: string};
    NodeValidator.validateId(validated, "id", AUTH_UID_REGEX);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "ID de usuario inválido";
    throw new HttpsError("invalid-argument", msg);
  }

  if (validated.id === caller.uid) {
    throw new HttpsError(
      "failed-precondition",
      "No puedes eliminar tu propia cuenta."
    );
  }

  const targetRef = db.doc(`users/${validated.id}`);
  const targetSnap = await targetRef.get();
  if (targetSnap.exists) {
    const targetRole = targetSnap.data()?.role as UserRole | undefined;
    if (targetRole === "OWNER" && caller.role !== "OWNER") {
      throw new HttpsError(
        "permission-denied",
        "No tienes permisos para eliminar a un Propietario (OWNER)."
      );
    }
  }

  try {
    try {
      await adminAuth.deleteUser(validated.id);
    } catch (authErr: unknown) {
      const code = (authErr as {code?: string})?.code;
      if (code !== "auth/user-not-found") {
        throw authErr;
      }
    }

    await targetRef.delete();

    await writeSystemLog({
      levelName: "INFO",
      message: `Usuario eliminado: ${validated.id}`,
      type: "AdminDeleteUser",
      status: 200,
      contexts: [`actor: ${caller.uid}`, `targetUid: ${validated.id}`],
    });

    return {success: true};
  } catch (err: unknown) {
    const errMsg =
      err instanceof Error ? err.message : "Error al eliminar usuario";
    await writeSystemLog({
      levelName: "ERROR",
      message: `Error al eliminar usuario ${validated.id}: ${errMsg}`,
      type: "AdminDeleteUserError",
      status: 500,
      stack: err instanceof Error ? err.stack ?? null : null,
      contexts: [`actor: ${caller.uid}`, `targetUid: ${validated.id}`],
    });
    throw new HttpsError("internal", errMsg);
  }
});
