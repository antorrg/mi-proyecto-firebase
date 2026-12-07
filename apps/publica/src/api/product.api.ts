import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore'
import type { IProduct } from '@mi-app/types'
import { getDb, isFirebaseConfigured } from '@mi-app/firebase/firestore'
import { product } from '../../../../packages/mockData'

/**
 * Obtiene todos los productos habilitados (solo lectura pública).
 */
export async function getProducts(): Promise<IProduct[]> {
  if (!isFirebaseConfigured) {
    return product.filter((p) => p.enabled)
  }

  const q = query(collection(getDb(), 'products'), where('enabled', '==', true))
  const snapshot = await getDocs(q)

  return snapshot.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<IProduct, 'id'>)
  }))
}

/**
 * Obtiene el detalle de un producto por su ID (incluyendo sus items embebidos en 1 lectura).
 */
export async function getProductById(id: string): Promise<IProduct | null> {
  if (!isFirebaseConfigured) {
    return product.find((p) => p.id === id && p.enabled) ?? null
  }

  const snap = await getDoc(doc(getDb(), 'products', id))
  if (!snap.exists()) return null

  const data = snap.data() as Omit<IProduct, 'id'>
  if (!data.enabled) return null

  return {
    id: snap.id,
    ...data
  }
}
