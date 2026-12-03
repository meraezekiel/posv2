import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';

import { usePosStore } from '@/store/pos-store';

export function useCategoriesHandler() {
  const router = useRouter();
  const { categories, products, addCategory, renameCategory, moveCategory, showGlobalToast } =
    usePosStore();

  const [selected, setSelected] = useState<string | null>(null);
  const [draft, setDraft] = useState('');

  const save = useCallback(() => {
    const value = draft.trim();
    if (!value) return;
    // Two categories with one name would merge their products on the next rename.
    if (categories.some((c) => c.toLowerCase() === value.toLowerCase() && c !== selected)) {
      showGlobalToast('There is already a category with that name');
      return;
    }
    if (selected) {
      renameCategory(selected, value);
      showGlobalToast('Category renamed');
    } else {
      addCategory(value);
      showGlobalToast('Category added');
    }
    setSelected(null);
    setDraft('');
  }, [addCategory, categories, draft, renameCategory, selected, showGlobalToast]);

  return {
    back: useCallback(() => router.back(), [router]),
    rows: categories.map((name, i) => {
      const n = products.filter((p) => p.category === name).length;
      return {
      name,
      count: n === 1 ? '1 item' : `${n} items`,
      selected: selected === name,
      pick: () => {
        setSelected(name);
        setDraft(name);
      },
      up: () => moveCategory(i, -1),
      down: () => moveCategory(i, 1),
      };
    }),
    uncategorized: (() => {
      const n = products.filter((p) => !p.quick && (!p.category || !categories.includes(p.category))).length;
      return n ? `${n} ${n === 1 ? 'product has' : 'products have'} no category · set it when you edit a product` : null;
    })(),
    draft,
    setDraft,
    fieldLabel: selected ? `Rename “${selected}”` : 'New category',
    saveLabel: selected ? 'Rename' : 'Add',
    canSave: !!draft.trim(),
    save,
  };
}
