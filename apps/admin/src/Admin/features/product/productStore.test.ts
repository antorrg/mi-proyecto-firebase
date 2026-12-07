// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { useProductStore } from './productStore';
import { mockDb } from '../../../shared/mockDb';

describe('useProductStore (Mock Firestore Sync)', () => {
  beforeEach(() => {
    useProductStore.getState().clearAll();
  });

  it('carga productos desde mockDb y sincroniza productsPreview en frontPage al crear uno nuevo', async () => {
    const initial = await useProductStore.getState().fetchProducts();
    expect(initial.length).toBeGreaterThan(0);

    const created = await useProductStore.getState().createProduct({
      title: 'Producto Test Firebase',
      picture: 'https://example.com/pic.webp',
      logo: 'https://example.com/logo.webp',
      metaDescription: 'Meta SEO de prueba',
      shortDescription: 'Descripción corta de prueba',
      description: 'Descripción completa de prueba',
      isActive: true,
      url: 'https://example.com',
      items: [],
    });

    expect(created).not.toBeNull();
    expect(useProductStore.getState().products.some((p) => p.id === created?.id)).toBe(true);

    // Verifica que frontPage.productsPreview se actualizó atómicamente en mockDb
    const previewExists = mockDb.frontPages[0].productsPreview.some((p) => p.id === created?.id);
    expect(previewExists).toBe(true);

    // Limpieza
    if (created) {
      await useProductStore.getState().deleteProduct(created.id);
    }
  });
});
