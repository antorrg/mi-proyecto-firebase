import * as os from "os";
import * as logger from "firebase-functions/logger";
import {db, FieldValue} from "../firebaseAdmin.js";

export type SystemLogLevel =
  | "FATAL"
  | "ERROR"
  | "WARN"
  | "INFO"
  | "DEBUG"
  | "TRACE";

const LEVEL_CODES: Record<SystemLogLevel, number> = {
  TRACE: 10,
  DEBUG: 20,
  INFO: 30,
  WARN: 40,
  ERROR: 50,
  FATAL: 60,
};

export interface WriteSystemLogInput {
  levelName: SystemLogLevel;
  message: string;
  type?: string | null;
  status?: number | null;
  stack?: string | null;
  contexts?: string[];
}

/**
 * Escribe un evento estructurado en la colección 'systemLogs' de Firestore.
 * @param {WriteSystemLogInput} entry Datos del registro a persistir.
 * @return {Promise<void>}
 */
export async function writeSystemLog(
  entry: WriteSystemLogInput
): Promise<void> {
  try {
    const nowMs = Date.now();
    await db.collection("systemLogs").add({
      levelName: entry.levelName,
      levelCode: LEVEL_CODES[entry.levelName] ?? 30,
      message: entry.message,
      type: entry.type ?? null,
      status: entry.status ?? null,
      stack: entry.stack ?? null,
      contexts: entry.contexts ?? [],
      pid: process.pid,
      time: nowMs,
      hostname: os.hostname(),
      keep: false,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  } catch (err) {
    logger.error("No se pudo escribir en systemLogs:", err);
  }
}
