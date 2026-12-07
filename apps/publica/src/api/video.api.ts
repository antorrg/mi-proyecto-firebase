import { doc, getDoc } from 'firebase/firestore'
import type { ProductVideo } from '@mi-app/types'
import { getDb, isFirebaseConfigured } from '@mi-app/firebase/firestore'
import { productVideos } from '../../../../packages/mockData'

/**
 * Obtiene el grupo de videos asociado a un producto por lectura directa a videos/{productId}.
 */
export async function getVideosByProductId(productId: string): Promise<ProductVideo | null> {
  if (!isFirebaseConfigured) {
    return productVideos.find((v) => v.productId === productId && v.enabled) ?? null
  }

  const snap = await getDoc(doc(getDb(), 'videos', productId))
  if (!snap.exists()) return null

  const data = snap.data() as Omit<ProductVideo, 'id'>
  if (!data.enabled) return null

  return {
    id: snap.id,
    ...data
  }
}
