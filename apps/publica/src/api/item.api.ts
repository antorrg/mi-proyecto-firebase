import type { Item } from '@mi-app/types'
import { getProductById } from './product.api'

/**
 * Obtiene un item embebido dentro de products/{productId} en 1 sola lectura a Firestore.
 */
export async function getItemByProductAndId(
  productId: string,
  itemId: string
): Promise<Item | null> {
  const prod = await getProductById(productId)
  if (!prod || !prod.items) return null
  return prod.items.find((item) => item.id === itemId && item.enabled) ?? null
}
