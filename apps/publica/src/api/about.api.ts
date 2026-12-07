import { doc, getDoc } from 'firebase/firestore'
import type { IAbout } from '@mi-app/types'
import { getDb, isFirebaseConfigured } from '@mi-app/firebase/firestore'
import { aboutData } from '../../../../packages/mockData'

/**
 * Obtiene la información de la sección "Acerca de" desde about/main (1 lectura).
 */
export async function getAbout(): Promise<IAbout | null> {
  if (!isFirebaseConfigured) {
    return aboutData.find((a) => a.enabled) ?? null
  }

  const snap = await getDoc(doc(getDb(), 'about', 'main'))
  if (!snap.exists()) return null

  const data = snap.data() as Omit<IAbout, 'id'>
  if (!data.enabled) return null

  return {
    id: snap.id,
    ...data
  }
}
