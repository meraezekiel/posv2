import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import type { PinPurpose } from '@/components/PinSheet/implementation/PinSheet';
import { money } from '@/domain/catalog';
import { customerBalances } from '@/domain/customers';
import { clockLabel, dayLabel, daysAgo } from '@/domain/sales';
import { usePosStore } from '@/store/pos-store';

/** Every customer's tab, adding customers, and recording a payment behind the owner PIN. */
export function useUtangTabsHandler() {
  const router = useRouter();
  const {
    customers,
    sales,
    utangPayments,
    saleAmount,
    addCustomer,
    recordUtangPayment,
    showGlobalToast,
    today,
  } = usePosStore();

  const [pinPurpose, setPinPurpose] = useState<PinPurpose>(null);
  /** The customer a payment is being asked for, before and after the PIN. */
  const [pending, setPending] = useState<string | null>(null);
  /** Set once the PIN is accepted: the payment form is open for this customer. */
  const [paying, setPaying] = useState<string | null>(null);
  const [amount, setAmount] = useState('');

  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  const balances = useMemo(
    () =>
      customerBalances(customers, sales, utangPayments, saleAmount).sort(
        // Who owes most first; settled tabs sink to the bottom.
        (a, b) => b.owed - a.owed || b.lastAt - a.lastAt,
      ),
    [customers, saleAmount, sales, utangPayments],
  );
  const totalOwed = balances.reduce((n, b) => n + b.owed, 0);

  const payingRow = balances.find((b) => b.id === paying) ?? null;
  const amountValue = Number(amount) || 0;
  const amountError =
    payingRow && amount && amountValue > payingRow.owed + 0.005
      ? `That's more than ${payingRow.name} owes (${money(payingRow.owed)}).`
      : null;
  const canSave = !!payingRow && amountValue > 0 && !amountError;

  const savePayment = useCallback(() => {
    if (!payingRow || !canSave) return;
    recordUtangPayment(payingRow.id, amountValue);
    const left = payingRow.owed - amountValue;
    showGlobalToast(
      left <= 0.005
        ? `${payingRow.name}'s tab is settled`
        : `${money(amountValue)} recorded · ${money(left)} still owed`,
    );
    setPaying(null);
    setAmount('');
  }, [amountValue, canSave, payingRow, recordUtangPayment, showGlobalToast]);

  const nameTaken = customers.some((c) => c.name.toLowerCase() === name.trim().toLowerCase());
  const canAdd = !!name.trim() && !nameTaken;

  const saveCustomer = useCallback(() => {
    if (!canAdd) return;
    const customer = addCustomer(name, phone);
    showGlobalToast(`${customer.name} added`);
    setAdding(false);
    setName('');
    setPhone('');
  }, [addCustomer, canAdd, name, phone, showGlobalToast]);

  return {
    back: useCallback(() => router.back(), [router]),
    totalOwed: money(totalOwed),
    summary: balances.some((b) => b.owed > 0.005)
      ? `${balances.filter((b) => b.owed > 0.005).length} of ${balances.length} customers owe the store`
      : balances.length
        ? 'Every tab is settled'
        : 'No customers yet. Add one here, or when you charge a sale to Utang.',
    rows: balances.map((b) => {
      const owes = b.owed > 0.005;
      return {
        id: b.id,
        name: b.name,
        detail: [
          b.phone,
          `${money(b.charged)} charged · ${money(b.paid)} paid`,
          b.lastAt
            ? `last ${dayLabel(daysAgo(b.lastAt, today)).toLowerCase()} ${clockLabel(b.lastAt)}`
            : null,
        ]
          .filter(Boolean)
          .join(' · '),
        owed: owes ? money(b.owed) : 'Settled',
        owes,
        // Sales saved before customers were tracked can't be paid against a person.
        canPay: owes && !!b.id,
        paying: paying === b.id,
        pay: () => {
          setPending(b.id);
          setPinPurpose('settle');
        },
        payAll: () => setAmount(b.owed.toFixed(2)),
      };
    }),
    amount,
    setAmount,
    amountError,
    canSave,
    saveLabel: canSave ? `Record ${money(amountValue)}` : 'Enter the amount paid',
    savePayment,
    cancelPayment: useCallback(() => {
      setPaying(null);
      setAmount('');
    }, []),

    pinPurpose,
    cancelPin: useCallback(() => {
      setPinPurpose(null);
      setPending(null);
    }, []),
    onPinSuccess: useCallback(() => {
      setPinPurpose(null);
      setPaying(pending);
      setPending(null);
      setAmount('');
    }, [pending]),

    adding,
    openAdd: useCallback(() => setAdding(true), []),
    closeAdd: useCallback(() => {
      setAdding(false);
      setName('');
      setPhone('');
    }, []),
    name,
    setName,
    phone,
    setPhone,
    nameError: name.trim() && nameTaken ? 'A customer with that name already exists.' : null,
    canAdd,
    saveCustomer,
  };
}
