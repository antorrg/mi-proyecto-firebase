import * as logger from "firebase-functions/logger";
import {onDocumentWritten} from "firebase-functions/v2/firestore";
import {db, FieldValue} from "../firebaseAdmin.js";
import {writeSystemLog} from "../utils/systemLogger.js";

interface ProductPreviewDoc {
  id: string;
  title: string;
  shortDescription: string;
  logo: string;
  enabled: boolean;
}

/**
 * Convierte un campo Timestamp/Date/string de Firestore a milisegundos.
 * @param {unknown} value Valor de fecha.
 * @return {number} Timestamp en milisegundos.
 */
function toEpochMs(value: unknown): number {
  if (!value) return 0;
  if (
    typeof value === "object" &&
    value !== null &&
    "toMillis" in value &&
    typeof (value as {toMillis: unknown}).toMillis === "function"
  ) {
    return (value as {toMillis: () => number}).toMillis();
  }
  if (typeof value === "string" || typeof value === "number") {
    const parsed = new Date(value).getTime();
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

/**
 * Mantiene sincronizado el arreglo desnormalizado 'productsPreview'
 * dentro de 'frontPage/main' cada vez que se crea, edita o borra un producto.
 */
export const syncProductsPreview = onDocumentWritten(
  "products/{productId}",
  async (event) => {
    const productId = event.params.productId;
    try {
      const frontPageRef = db.doc("frontPage/main");
      const frontPageSnap = await frontPageRef.get();

      if (!frontPageSnap.exists) {
        logger.info(
          "frontPage/main aún no existe; se omite sync de productsPreview.",
          {productId}
        );
        return;
      }

      const productsSnap = await db.collection("products").get();
      const sorted = productsSnap.docs
        .map((docSnap) => ({
          id: docSnap.id,
          data: docSnap.data(),
          createdMs: toEpochMs(docSnap.data().createdAt),
        }))
        .sort((a, b) => b.createdMs - a.createdMs);

      const productsPreview: ProductPreviewDoc[] = sorted.map((entry) => ({
        id: entry.id,
        title: String(entry.data.title ?? ""),
        shortDescription: String(entry.data.shortDescription ?? ""),
        logo: String(entry.data.logo ?? ""),
        enabled: Boolean(entry.data.enabled ?? true),
      }));

      await frontPageRef.update({
        productsPreview,
        updatedAt: FieldValue.serverTimestamp(),
      });

      logger.info("productsPreview sincronizado en frontPage/main", {
        productId,
        totalProducts: productsPreview.length,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Error desconocido";
      const stack = err instanceof Error ? err.stack ?? null : null;
      logger.error("Error sincronizando productsPreview:", err);
      await writeSystemLog({
        levelName: "ERROR",
        message: `Error al sincronizar productsPreview (${productId}): ` +
          message,
        type: "SyncProductsPreviewError",
        status: 500,
        stack,
        contexts: [`productId: ${productId}`],
      });
    }
  }
);
