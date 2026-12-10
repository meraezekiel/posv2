import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import type { Product } from '@/domain/catalog';
import { usePosStore } from '@/store/pos-store';

type FormValues = {
  name: string;
  price: string;
  stock: string;
  barcode: string;
  unit: string;
  low: string;
  photo: string;
  category: string;
};

/**
 * Backs both jobs the form does: editing an existing product, and the
 * quick-add that follows an unknown barcode (which then goes to the cart).
 */
export function useProductFormHandler() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; barcode?: string; addToCart?: string }>();
  const { products, categories, saveProduct, addProductToCart, isBarcodeTaken, showToast } =
    usePosStore();

  const editing = useMemo(
    () => (params.id ? products.find((p) => p.id === params.id) : undefined),
    [params.id, products],
  );
  const addToCart = params.addToCart === '1';

  const [values, setValues] = useState<FormValues>(() => ({
    name: editing?.name ?? '',
    price: editing ? String(editing.price) : '',
    // An uncounted item stays blank, so saving it again doesn't start a count at 0.
    stock: editing && !(editing.quick && !editing.stock) ? String(editing.stock) : '',
    barcode: editing?.barcode ?? params.barcode ?? '',
    unit: editing?.unit ?? 'pc',
    low: editing ? String(editing.low) : '5',
    photo: editing?.photo ?? '',
    category: editing?.category ?? '',
  }));

  const setField = useCallback((key: keyof FormValues, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  }, []);

  // A generated code is checked against every product, so it can never collide.
  const generateBarcode = useCallback(() => {
    let code = '';
    do {
      code = `LOCAL-${Math.floor(100000 + Math.random() * 899999)}`;
    } while (isBarcodeTaken(code, editing?.id ?? null));
    setField('barcode', code);
  }, [editing?.id, isBarcodeTaken, setField]);

  // Two products can't share a barcode, or a scan would sell the wrong one.
  const barcode = values.barcode.trim();
  const taken = isBarcodeTaken(barcode, editing?.id ?? null);
  // The other product, never the one being edited, even when older data shares a code.
  const holder = taken ? products.find((p) => p.barcode === barcode && p.id !== editing?.id) : undefined;
  const canSave = !!values.name.trim() && !!values.price.trim() && !taken;

  const save = useCallback(() => {
    if (!canSave) return;
    const record: Product = {
      // Keep what this form doesn't show (cost, for one) when editing.
      ...editing,
      id: editing?.id ?? `n${Date.now()}`,
      name: values.name.trim(),
      price: Number(values.price) || 0,
      stock: Number(values.stock) || 0,
      low: Number(values.low) || 0,
      unit: values.unit || 'pc',
      barcode: values.barcode.trim(),
      // Only an item with neither a barcode nor a quantity goes uncounted (ice, load).
      quick: !values.barcode.trim() && !values.stock.trim(),
      photo: values.photo || undefined,
      category: values.category || undefined,
    };
    saveProduct(record);

    if (addToCart) {
      addProductToCart(record, 'Saved · +1 ');
      // Quick-add sits in the Sell stack, so going back lands on the cart.
      router.back();
      return;
    }
    showToast(editing ? 'Saved' : 'Product added');
    router.back();
  }, [addProductToCart, addToCart, canSave, editing, router, saveProduct, showToast, values]);

  const cancel = useCallback(() => router.back(), [router]);

  return {
    title: editing ? 'Edit product' : 'New product',
    cancel,
    values,
    setField,
    categories,
    generateBarcode,
    warning: taken
      ? `That barcode already belongs to ${holder?.name ?? 'another product'}. Each product needs its own: tap Generate for a new one, or type a different one.`
      : null,
    canSave,
    saveLabel: addToCart ? 'Save and add to cart' : editing ? 'Save changes' : 'Save product',
    save,
    // Names the stored file; new products don't have an id until they're saved.
    photoName: editing?.id ?? 'product-new',
  };
}
