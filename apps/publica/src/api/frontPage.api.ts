import { doc, getDoc } from 'firebase/firestore'
import type { IFrontPage } from '@mi-app/types'
import { getDb, isFirebaseConfigured } from '@mi-app/firebase/firestore'
import { frontPage } from '../../../../packages/mockData'

/**
 * Obtiene la portada (FrontPage) con una única lectura directa a frontPage/main.
 * Si aún no se completó .env, usa mockData como respaldo local.
 */
export async function getFrontPage(): Promise<IFrontPage | null> {
  if (!isFirebaseConfigured) {
    return frontPage.find((fp) => fp.enabled) ?? null
  }

  const snap = await getDoc(doc(getDb(), 'frontPage', 'main'))
  if (!snap.exists()) return null

  const data = snap.data() as Omit<IFrontPage, 'id'>
  if (!data.enabled) return null

  return {
    id: snap.id,
    ...data
  }
}
