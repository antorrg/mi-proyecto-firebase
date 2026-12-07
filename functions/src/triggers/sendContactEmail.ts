import * as logger from "firebase-functions/logger";
import {onDocumentCreated} from "firebase-functions/v2/firestore";
import nodemailer from "nodemailer";
import {NodeValidator} from "req-valid-express";
import type {Schema} from "req-valid-express";
import {db, FieldValue} from "../firebaseAdmin.js";
import {writeSystemLog} from "../utils/systemLogger.js";

const contactMessageSchema: Schema = {
  email: {
    type: "string",
    sanitize: {trim: true, lowercase: true},
  },
  issue: {
    type: "string",
    sanitize: {trim: true, escape: true},
  },
  message: {
    type: "string",
    sanitize: {trim: true, escape: true},
  },
};

interface ValidatedContactMessage {
  email: string;
  issue: string;
  message: string;
}

/**
 * Trigger en segundo plano (Outbox Pattern) para nuevos mensajes de contacto.
 * Envía la notificación por SMTP con Nodemailer y actualiza emailStatus
 * conservando el mensaje en Firestore.
 */
export const sendContactEmail = onDocumentCreated(
  "messages/{messageId}",
  async (event) => {
    const snap = event.data;
    const messageId = event.params.messageId;
    if (!snap) return;

    const rawData = snap.data();
    const docRef = db.doc(`messages/${messageId}`);

    let validated: ValidatedContactMessage;
    try {
      validated = NodeValidator.validatePayload(
        rawData,
        contactMessageSchema
      ) as ValidatedContactMessage;
      NodeValidator.validateRegex(
        validated,
        NodeValidator.ValidReg.EMAIL,
        "email",
        "El formato del correo electrónico no es válido."
      );
    } catch (err: unknown) {
      const errMsg =
        err instanceof Error ? err.message : "Datos de mensaje inválidos";
      logger.warn("Mensaje de contacto inválido:", {messageId, errMsg});
      await docRef.update({
        emailStatus: "failed",
        emailError: errMsg,
      });
      await writeSystemLog({
        levelName: "WARN",
        message: `Mensaje ${messageId} rechazado en validación: ${errMsg}`,
        type: "ValidationError",
        status: 400,
        contexts: [`messageId: ${messageId}`],
      });
      return;
    }

    const smtpHost = process.env.SMTP_HOST;
    const smtpPort = Number(process.env.SMTP_PORT || "587");
    const smtpSecure = process.env.SMTP_SECURE === "true" || smtpPort === 465;
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    const smtpFrom = process.env.SMTP_FROM || smtpUser;
    const toEmail = process.env.CONTACT_TO_EMAIL || smtpUser;

    if (!smtpHost || !smtpUser || !smtpPass || !toEmail) {
      const configError =
        "Variables SMTP no configuradas en functions/.env " +
        "(SMTP_HOST, SMTP_USER, SMTP_PASS, CONTACT_TO_EMAIL).";
      logger.warn(configError, {messageId});
      await docRef.update({
        emailStatus: "failed",
        emailError: configError,
      });
      await writeSystemLog({
        levelName: "WARN",
        message: `Envío omitido para mensaje ${messageId}: ${configError}`,
        type: "EmailConfigMissing",
        status: 500,
        contexts: [`messageId: ${messageId}`, `from: ${validated.email}`],
      });
      return;
    }

    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpSecure,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });

      const htmlBody = [
        "<div style=\"font-family:sans-serif;max-width:600px;\">",
        "<h2>Nuevo mensaje de contacto</h2>",
        `<p><strong>De:</strong> ${validated.email}</p>`,
        `<p><strong>Asunto:</strong> ${validated.issue}</p>`,
        "<hr />",
        "<p style=\"white-space:pre-line;\">",
        validated.message,
        "</p>",
        "</div>",
      ].join("");

      await transporter.sendMail({
        from: smtpFrom,
        to: toEmail,
        replyTo: validated.email,
        subject: `[Contacto Web] ${validated.issue}`,
        text: `De: ${validated.email}\nAsunto: ${validated.issue}\n\n` +
          `${validated.message}`,
        html: htmlBody,
      });

      await docRef.update({
        emailStatus: "sent",
        emailError: null,
        sentAt: FieldValue.serverTimestamp(),
      });

      logger.info("Email de contacto enviado correctamente", {messageId});
      await writeSystemLog({
        levelName: "INFO",
        message: `Email de contacto enviado para mensaje ${messageId}`,
        type: "ContactEmailSent",
        status: 200,
        contexts: [`messageId: ${messageId}`, `from: ${validated.email}`],
      });
    } catch (err: unknown) {
      const errMsg =
        err instanceof Error ? err.message : "Error desconocido en SMTP";
      const stack = err instanceof Error ? err.stack ?? null : null;
      logger.error("Error enviando email de contacto:", err);

      await docRef.update({
        emailStatus: "failed",
        emailError: errMsg,
      });

      await writeSystemLog({
        levelName: "ERROR",
        message: `Error al enviar email para mensaje ${messageId}: ${errMsg}`,
        type: "ContactEmailError",
        status: 502,
        stack,
        contexts: [`messageId: ${messageId}`, `from: ${validated.email}`],
      });
    }
  }
);
