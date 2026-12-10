import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import { plural } from '@/domain/catalog';
import { usePosStore } from '@/store/pos-store';

export function useProductListHandler() {
  const router = useRouter();
  const { products } = usePosStore();
  const [query, setQuery] = useState('');

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) => p.name.toLowerCase().includes(q) || (p.barcode || '').includes(q),
    );
  }, [products, query]);

  return {
    query,
    setQuery,
    list,
    countLabel: plural(products.length, 'item'),
    emptyTitle: products.length ? `Nothing matches "${query}"` : 'No products yet',
    emptyBody: products.length
      ? 'Try a shorter word, or add it as a new product.'
      : 'Tap Add a product to put your first item on the list.',
    addProduct: useCallback(() => router.push('/products/form'), [router]),
  };
}
