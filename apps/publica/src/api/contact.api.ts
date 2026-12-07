import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import type { IContactMessage } from '@mi-app/types'
import { getDb, isFirebaseConfigured } from '@mi-app/firebase/firestore'

/**
 * Guarda el mensaje de contacto en la colección `messages` de Firestore con `emailStatus: 'pending'`.
 * La Cloud Function `onContactMessageCreated` enviará el email en segundo plano y actualizará
 * `emailStatus` a 'sent' o 'failed', garantizando respuesta rápida y cero pérdida de consultas.
 */
export async function sendContactEmail(payload: IContactMessage): Promise<{ ok: boolean }> {
  // Protección Honeypot anti-spam: si un bot llena el campo oculto website, simulamos éxito sin escribir
  if (payload.website && payload.website.trim() !== '') {
    console.warn('[Honeypot] Envío bloqueado por detección de bot')
    return { ok: true }
  }

  if (!isFirebaseConfigured) {
    return new Promise((resolve) => {
      setTimeout(() => {
        console.log('[Contact API - Mock] Enviando email de contacto:', {
          email: payload.email.trim(),
          issue: payload.issue.trim(),
          message: payload.message.trim(),
          createdAt: new Date().toISOString()
        })
        resolve({ ok: true })
      }, 600)
    })
  }

  await addDoc(collection(getDb(), 'messages'), {
    email: payload.email.trim(),
    issue: payload.issue.trim(),
    message: payload.message.trim(),
    read: false,
    emailStatus: 'pending',
    emailError: null,
    createdAt: serverTimestamp(),
    sentAt: null
  })

  return { ok: true }
}
