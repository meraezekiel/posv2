import { useCallback, useMemo, useState } from 'react';

import { money } from '@/domain/catalog';
import { customerBalances } from '@/domain/customers';
import { usePosStore } from '@/store/pos-store';

/** Pick who an Utang sale is charged to, or add them on the spot. */
export function useUtangCustomerHandler() {
  const {
    customers,
    sales,
    utangPayments,
    saleAmount,
    saleCustomerId,
    setSaleCustomerId,
    addCustomer,
  } = usePosStore();

  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const [phone, setPhone] = useState('');

  const owed = useMemo(() => {
    const map: Record<string, number> = {};
    customerBalances(customers, sales, utangPayments, saleAmount).forEach((b) => {
      map[b.id] = b.owed;
    });
    return map;
  }, [customers, saleAmount, sales, utangPayments]);

  const needle = query.trim().toLowerCase();
  const matches = customers.filter((c) => !needle || c.name.toLowerCase().includes(needle));
  const exact = customers.some((c) => c.name.toLowerCase() === needle);
  const chosen = customers.find((c) => c.id === saleCustomerId) ?? null;

  const add = useCallback(() => {
    if (!query.trim() || exact) return;
    const customer = addCustomer(query, phone);
    setSaleCustomerId(customer.id);
    setQuery('');
    setPhone('');
    setAdding(false);
  }, [addCustomer, exact, phone, query, setSaleCustomerId]);

  return {
    chosen: chosen
      ? {
          name: chosen.name,
          owes: owed[chosen.id] > 0.005 ? `Already owes ${money(owed[chosen.id])}` : 'No balance yet',
        }
      : null,
    change: useCallback(() => setSaleCustomerId(null), [setSaleCustomerId]),
    query,
    setQuery,
    results: matches.slice(0, 6).map((c) => ({
      id: c.id,
      name: c.name,
      owes: owed[c.id] > 0.005 ? `owes ${money(owed[c.id])}` : 'no balance',
      pick: () => setSaleCustomerId(c.id),
    })),
    empty: !customers.length
      ? 'No customers yet — type a name to add the first one.'
      : !matches.length
        ? `No customer called “${query.trim()}”.`
        : null,
    // Offer to add whatever was typed, unless that exact name already exists.
    canAdd: !!query.trim() && !exact,
    addLabel: `Add “${query.trim()}” as a customer`,
    adding,
    startAdd: useCallback(() => setAdding(true), []),
    phone,
    setPhone,
    add,
  };
}
