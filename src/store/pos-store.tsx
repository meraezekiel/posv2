import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  CartLine,
  PaymentMethod,
  Product,
  SAMPLE_PRODUCTS,
  Sale,
  VAT_RATE,
  money,
} from '@/domain/catalog';
import { CashOut, CashOutReason, cashOutEvents } from '@/domain/cashout';
import { Customer, SAMPLE_CUSTOMERS, UtangPayment } from '@/domain/customers';
import {
  Role,
  SaleItem,
  SaleRecord,
  dayKey,
  keptQty,
  sampleSales,
  withTimestamp,
} from '@/domain/sales';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_USERS,
  CloseSummary,
  DayClose,
  EodDraft,
  HeldSale,
  OWNER_NAME,
  PrinterState,
  ScannerState,
  StoreProfile,
  StoreUser,
} from '@/domain/settings';
import { StockMove } from '@/domain/stock';
import { PersistedState, clearState, loadState, saveState } from '@/store/persistence';

/** Everything the Sell, Payment, Receipt and Products screens share. */
type PosStore = {
  products: Product[];
  cart: CartLine[];
  count: number;
  subtotal: number;
  vat: number;
  total: number;
  vatEnabled: boolean;
  method: PaymentMethod;
  tendered: string;
  refNo: string;
  sale: Sale | null;
  toast: string | null;

  addProductToCart: (product: Product, note?: string) => void;
  incLine: (id: string) => void;
  decLine: (id: string) => void;
  removeLine: (id: string) => void;
  clearCart: () => void;

  setMethod: (method: PaymentMethod) => void;
  setTendered: (next: string | ((prev: string) => string)) => void;
  splitCash: string;
  splitWallet: string;
  setSplitCash: (value: string) => void;
  setSplitWallet: (value: string) => void;
  setRefNo: (ref: string) => void;
  completeSale: () => Sale | null;
  startNewSale: () => void;

  /** Cart lines asking for more than the shelf holds (quick items have no stock). */
  overStock: { id: string; name: string; stock: number; qty: number }[];

  /** Utang: who buys on credit, what they paid back, and who this sale is charged to. */
  customers: Customer[];
  utangPayments: UtangPayment[];
  saleCustomerId: string | null;
  setSaleCustomerId: (id: string | null) => void;
  addCustomer: (name: string, phone?: string) => Customer;
  recordUtangPayment: (customerId: string, amount: number) => void;
  /** Cash the owner took out of the drawer, and the way to void a mistake. */
  cashOuts: CashOut[];
  recordCashOut: (amount: number, reason: CashOutReason, note?: string) => void;
  /** Changes an entry but keeps what was first typed; `why` is required for the audit trail. */
  editCashOut: (id: string, amount: number, reason: CashOutReason, note: string | undefined, why: string) => void;
  voidCashOut: (id: string) => void;

  saveProduct: (product: Product) => void;
  findByBarcode: (barcode: string) => Product | undefined;
  isBarcodeTaken: (barcode: string, exceptId: string | null) => boolean;

  /** Phase 2: history, stock movements, the day's cash count and who is signed in. */
  sales: SaleRecord[];
  saleAmount: (sale: SaleRecord) => number;
  /** Unit price for a sale line — its own snapshot, else the catalog price. */
  itemPrice: (item: SaleItem) => number;
  productName: (pid: string) => string;
  voidSale: (no: string, reason: string) => void;
  /** Refunds `qty` of each picked line; returns the amount given back. */
  refundSale: (no: string, picks: { pid: string; qty: number }[], reason: string) => number;
  /** A stock-in (`cost` optional) or an adjustment (`reason` required by the form). */
  applyStockChange: (
    productId: string,
    delta: number,
    change: { kind: 'in' | 'adjust'; cost?: number; reason?: string },
  ) => void;
  /** Stock-ins, adjustments and items back from voids and refunds. */
  stockMoves: StockMove[];

  role: Role;

  /** Today's calendar day (YYYY-MM-DD); updates on its own after midnight. */
  today: string;
  /** Today's cash count draft — a new day starts with a blank count. */
  eodStart: string;
  /** The cash left in the drawer when the last closed day ended, offered as today's starting cash. */
  eodCarried: { amount: number; day: string } | null;
  eodActual: string;
  /** True once today has been closed. Tomorrow starts open again. */
  dayClosed: boolean;
  todayClose: DayClose | null;
  closedDays: DayClose[];
  setEodStart: (value: string) => void;
  setEodActual: (value: string) => void;
  closeDay: (summary: CloseSummary) => void;

  showToast: (message: string) => void;
  /** The wider, longer-lived toast Phase 2 screens use for confirmations. */
  globalToast: string | null;
  showGlobalToast: (message: string) => void;

  /** Phase 3: setup, the people, the hardware and the parked sales. */
  onboarded: boolean;
  finishOnboarding: () => void;
  signedIn: boolean;
  signIn: (user: string) => void;
  signOut: () => void;
  currentUser: string;

  store: StoreProfile;
  setStore: (patch: Partial<StoreProfile>) => void;
  setVatEnabled: (enabled: boolean) => void;
  ownerPin: string;
  setOwnerPin: (pin: string) => void;

  categories: string[];
  addCategory: (name: string) => void;
  renameCategory: (from: string, to: string) => void;
  moveCategory: (index: number, direction: -1 | 1) => void;

  held: HeldSale[];
  holdCart: () => boolean;
  resumeHeld: (id: string) => void;
  discardHeld: (id: string) => void;

  setLinePrice: (id: string, price: number) => void;
  deleteProduct: (id: string) => void;

  printer: PrinterState;
  setPrinter: (patch: Partial<PrinterState>) => void;
  scanner: ScannerState;
  setScanner: (patch: Partial<ScannerState>) => void;
  users: StoreUser[];
  toggleUser: (index: number) => void;
  addCashier: (name: string, pin: string) => void;
  setUserPin: (index: number, pin: string) => void;
  /** Replaces products and sales with the prototype's sample data, for a demo. */
  loadSampleData: () => void;
  /** When the last backup file was made (epoch ms as a string), or 'never'. */
  backupLast: string;
  setBackupLast: (value: string) => void;
  /** Everything a backup file holds, as it is right now. */
  snapshot: () => PersistedState;
  /** Replaces everything with a backup's data and signs out. */
  restoreSnapshot: (data: Partial<PersistedState>) => void;

  /** True once the saved state has been read back from the phone. */
  hydrated: boolean;
  /** Wipes everything on the phone and returns to first-run setup. */
  resetAll: () => void;
};

const PosStoreContext = createContext<PosStore | null>(null);

export function PosStoreProvider({ children }: { children: React.ReactNode }) {
  // A new store starts empty: no sample products or sales mixed into real data.
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [tendered, setTenderedState] = useState('');
  const [splitCash, setSplitCash] = useState('');
  const [splitWallet, setSplitWallet] = useState('');
  const [refNo, setRefNo] = useState('');
  const [sale, setSale] = useState<Sale | null>(null);
  const [saleSeq, setSaleSeq] = useState(1001);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [globalToast, setGlobalToast] = useState<string | null>(null);
  const globalToastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [role, setRole] = useState<Role>('owner');
  const [today, setToday] = useState(() => dayKey(Date.now()));
  const [eod, setEod] = useState<EodDraft>(() => ({ day: dayKey(Date.now()), start: '', actual: '' }));
  const [closedDays, setClosedDays] = useState<DayClose[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [utangPayments, setUtangPayments] = useState<UtangPayment[]>([]);
  const [cashOuts, setCashOuts] = useState<CashOut[]>([]);
  const [saleCustomerId, setSaleCustomerId] = useState<string | null>(null);
  const [vatEnabled, setVatEnabled] = useState(true);

  const [onboarded, setOnboarded] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState(OWNER_NAME);
  const [store, setStoreState] = useState<StoreProfile>({ name: '', address: '', phone: '' });
  // Set during onboarding; there is no default PIN anyone could guess.
  const [ownerPin, setOwnerPin] = useState('');
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES);
  const [held, setHeld] = useState<HeldSale[]>([]);
  const [printer, setPrinterState] = useState<PrinterState>({
    status: 'none',
    devices: [],
    paper: '58',
    auto: false,
  });
  const [scanner, setScannerState] = useState<ScannerState>({
    beep: true,
    vibrate: true,
    mode: 'continuous',
  });
  const [users, setUsers] = useState<StoreUser[]>(DEFAULT_USERS);
  const [backupLast, setBackupLast] = useState('never');
  const [stockMoves, setStockMoves] = useState<StockMove[]>([]);
  /** False until the saved state has been read back, so nothing renders early. */
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadState().then((saved) => {
      if (cancelled) return;
      if (saved) applySaved(saved);
      setHydrated(true);
    });
    return () => {
      cancelled = true;
    };
    // applySaved only calls state setters, which never change.
  }, []);

  /** Puts a saved or restored state into the store; missing fields keep their value. */
  function applySaved(saved: Partial<PersistedState>) {
    if (saved.onboarded != null) setOnboarded(saved.onboarded);
    if (saved.store) setStoreState(saved.store);
    if (saved.vatEnabled != null) setVatEnabled(saved.vatEnabled);
    if (saved.ownerPin) setOwnerPin(saved.ownerPin);
    if (saved.products) setProducts(saved.products);
    if (saved.cart) setCart(saved.cart);
    // Older saves have no timestamps; pin them to the day they claimed.
    if (saved.sales) setSales(saved.sales.map((sale) => withTimestamp(sale)));
    if (saved.saleSeq != null) setSaleSeq(saved.saleSeq);
    if (saved.categories) setCategories(saved.categories);
    if (saved.held) setHeld(saved.held);
    if (saved.printer) setPrinterState(saved.printer);
    if (saved.scanner) setScannerState(saved.scanner);
    if (saved.users) setUsers(saved.users);
    if (saved.backupLast) setBackupLast(saved.backupLast);
    if (saved.eod) setEod(saved.eod);
    if (saved.closedDays) setClosedDays(saved.closedDays);
    if (saved.customers) setCustomers(saved.customers);
    if (saved.utangPayments) setUtangPayments(saved.utangPayments);
    if (saved.cashOuts) setCashOuts(saved.cashOuts);
    if (saved.stockMoves) setStockMoves(saved.stockMoves);
  }

  // Every change lands on disk shortly after it happens.
  useEffect(() => {
    if (!hydrated) return;
    saveState({
      onboarded,
      store,
      vatEnabled,
      ownerPin,
      products,
      cart,
      sales,
      saleSeq,
      categories,
      held,
      printer,
      scanner,
      users,
      backupLast,
      eod,
      closedDays,
      customers,
      utangPayments,
      cashOuts,
      stockMoves,
    });
  }, [
    hydrated,
    onboarded,
    store,
    vatEnabled,
    ownerPin,
    products,
    cart,
    sales,
    saleSeq,
    categories,
    held,
    printer,
    scanner,
    users,
    backupLast,
    eod,
    closedDays,
    customers,
    utangPayments,
    cashOuts,
    stockMoves,
  ]);

  // Rolls "today" over at midnight, so a phone left on overnight starts a new
  // day: sales from before midnight become Yesterday and the cash count resets.
  useEffect(() => {
    const timer = setInterval(() => setToday(dayKey(Date.now())), 30000);
    return () => clearInterval(timer);
  }, []);

  const showToast = useCallback((message: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = setTimeout(() => setToast(null), 2200);
  }, []);

  const showGlobalToast = useCallback((message: string) => {
    if (globalToastTimer.current) clearTimeout(globalToastTimer.current);
    setGlobalToast(message);
    globalToastTimer.current = setTimeout(() => setGlobalToast(null), 2600);
  }, []);

  const addProductToCart = useCallback(
    (product: Product, note?: string) => {
      const inCart = cart.find((l) => l.id === product.id)?.qty ?? 0;
      setCart((prev) => {
        const i = prev.findIndex((l) => l.id === product.id);
        if (i >= 0) {
          const next = prev.slice();
          next[i] = { ...next[i], qty: next[i].qty + 1 };
          return next;
        }
        return prev.concat([
          { id: product.id, name: product.name, price: product.price, unit: product.unit, qty: 1 },
        ]);
      });
      // Selling past the shelf count is allowed, but never silently.
      const over = !product.quick && inCart + 1 > product.stock;
      showToast(
        over
          ? `Only ${Math.max(0, product.stock)} left on the shelf · ${product.name}`
          : `${note || '+1 '}${product.name} · ${money(product.price)}`,
      );
    },
    [cart, showToast],
  );

  const incLine = useCallback((id: string) => {
    setCart((prev) => prev.map((l) => (l.id === id ? { ...l, qty: l.qty + 1 } : l)));
  }, []);

  const decLine = useCallback((id: string) => {
    setCart((prev) =>
      prev.flatMap((l) => (l.id !== id ? [l] : l.qty > 1 ? [{ ...l, qty: l.qty - 1 }] : [])),
    );
  }, []);

  const removeLine = useCallback((id: string) => {
    setCart((prev) => prev.filter((l) => l.id !== id));
  }, []);

  const clearCart = useCallback(() => {
    setCart((prev) => {
      if (prev.length) showToast('Cart cleared');
      return [];
    });
  }, [showToast]);

  const setTendered = useCallback((next: string | ((prev: string) => string)) => {
    setTenderedState((prev) => (typeof next === 'function' ? next(prev) : next));
  }, []);

  const totals = useMemo(() => {
    const subtotal = cart.reduce((n, l) => n + l.price * l.qty, 0);
    // VAT-inclusive pricing: the tax is shown as a line, never added on top.
    // A store that isn't VAT-registered has no VAT portion at all.
    const vat = vatEnabled ? subtotal - subtotal / (1 + VAT_RATE) : 0;
    return { subtotal, vat, total: subtotal };
  }, [cart, vatEnabled]);

  const count = useMemo(() => cart.reduce((n, l) => n + l.qty, 0), [cart]);

  const overStock = useMemo(
    () =>
      cart.flatMap((l) => {
        const product = products.find((p) => p.id === l.id);
        return product && !product.quick && l.qty > product.stock
          ? [{ id: l.id, name: l.name, stock: product.stock, qty: l.qty }]
          : [];
      }),
    [cart, products],
  );

  const completeSale = useCallback(() => {
    const change = Number(tendered || 0) - totals.total;
    const label =
      method === 'cash'
        ? 'Cash'
        : method === 'wallet'
          ? 'GCash'
          : method === 'split'
            ? 'Split'
            : 'Utang';
    const cashPart = method === 'split' ? Number(splitCash) || 0 : 0;
    const customer =
      method === 'utang' ? customers.find((c) => c.id === saleCustomerId) : undefined;
    const ref = method === 'wallet' || method === 'split' ? refNo.trim() : '';
    const next: Sale = {
      no: `#${saleSeq}`,
      total: totals.total,
      change: method === 'cash' ? Math.max(0, change) : 0,
      method: label,
    };
    setSale(next);
    setSaleSeq((n) => n + 1);

    // The sale lands in history and comes off the shelf.
    setSales((prev) => [
      {
        no: `#${saleSeq}`,
        at: Date.now(),
        method: label,
        cashPart,
        ...(method === 'cash' ? { tendered: Number(tendered || 0), change: Math.max(0, change) } : {}),
        ...(ref ? { refNo: ref } : {}),
        ...(customer ? { customerId: customer.id, customerName: customer.name } : {}),
        cashier: currentUser === OWNER_NAME ? 'Owner' : currentUser,
        status: 'Completed' as const,
        items: cart.map((l) => ({ pid: l.id, qty: l.qty, price: l.price, name: l.name })),
      },
      ...prev,
    ]);
    setProducts((prev) =>
      prev.map((p) => {
        const hit = cart.find((l) => l.id === p.id);
        // Not clamped at 0: a negative count shows the shelf is short, rather than hiding it.
        return hit && !p.quick ? { ...p, stock: p.stock - hit.qty } : p;
      }),
    );
    return next;
  }, [
    cart,
    currentUser,
    customers,
    method,
    refNo,
    saleCustomerId,
    saleSeq,
    splitCash,
    tendered,
    totals.total,
  ]);

  const productName = useCallback(
    (pid: string) => products.find((p) => p.id === pid)?.name ?? 'Item',
    [products],
  );

  const itemPrice = useCallback(
    (item: SaleItem) =>
      item.price != null ? item.price : (products.find((p) => p.id === item.pid)?.price ?? 0),
    [products],
  );

  const saleAmount = useCallback(
    // What the sale is still worth: refunded units are taken off.
    (sale: SaleRecord) => sale.items.reduce((n, i) => n + itemPrice(i) * keptQty(i), 0),
    [itemPrice],
  );

  /** Puts the given items back on the shelf — shared by void and refund — and logs it. */
  const restock = useCallback(
    (items: SaleItem[], kind: 'void' | 'refund', saleNo: string) => {
      const counted = items.filter((i) => {
        const product = products.find((p) => p.id === i.pid);
        // Quick items have no shelf count, so nothing goes back.
        return i.qty > 0 && product && !product.quick;
      });
      if (!counted.length) return;
      setProducts((prev) =>
        prev.map((p) => {
          const hit = counted.find((i) => i.pid === p.id);
          return hit ? { ...p, stock: p.stock + hit.qty } : p;
        }),
      );
      const at = Date.now();
      setStockMoves((prev) =>
        prev.concat(
          counted.map((i, n) => ({
            id: `m${at}-${n}`,
            pid: i.pid,
            delta: i.qty,
            kind,
            at,
            by: currentUser,
            saleNo,
          })),
        ),
      );
    },
    [currentUser, products],
  );

  const voidSale = useCallback(
    (no: string, reason: string) => {
      const target = sales.find((s) => s.no === no);
      if (!target) return;
      // Only what is still sold goes back; refunded units were restocked already.
      restock(target.items.map((i) => ({ ...i, qty: keptQty(i) })), 'void', no);
      setSales((prev) =>
        prev.map((s) =>
          s.no === no ? { ...s, status: 'Voided' as const, reason: `Voided · ${reason.toLowerCase()}` } : s,
        ),
      );
    },
    [restock, sales],
  );

  const refundSale = useCallback(
    (no: string, picks: { pid: string; qty: number }[], reason: string) => {
      const target = sales.find((s) => s.no === no);
      if (!target) return 0;
      // Clamp each pick to what is left on its line, so nothing is refunded twice.
      const items = target.items.map((item) => {
        const pick = picks.find((p) => p.pid === item.pid);
        const qty = pick ? Math.min(Math.max(0, Math.floor(pick.qty)), keptQty(item)) : 0;
        return { item, qty };
      });
      const amount = items.reduce((n, { item, qty }) => n + itemPrice(item) * qty, 0);
      if (amount <= 0) return 0;
      restock(
        items.filter(({ qty }) => qty > 0).map(({ item, qty }) => ({ ...item, qty })),
        'refund',
        no,
      );
      const nextItems = items.map(({ item, qty }) =>
        qty > 0 ? { ...item, refunded: (item.refunded ?? 0) + qty } : item,
      );
      const all = nextItems.every((i) => keptQty(i) === 0);
      const note = `${all ? 'Refunded' : 'Partly refunded'} · ${reason.toLowerCase()} · ${money(amount)}`;
      setSales((prev) =>
        prev.map((s) =>
          s.no === no
            ? {
                ...s,
                items: nextItems,
                // A partly refunded sale stays Completed, so its kept items still count.
                status: all ? ('Refunded' as const) : s.status,
                reason: s.reason ? `${s.reason}\n${note}` : note,
              }
            : s,
        ),
      );
      return amount;
    },
    [itemPrice, restock, sales],
  );

  const addCustomer = useCallback((name: string, phone?: string) => {
    const customer: Customer = { id: `c${Date.now()}`, name: name.trim(), ...(phone?.trim() ? { phone: phone.trim() } : {}) };
    setCustomers((prev) => prev.concat([customer]));
    return customer;
  }, []);

  const recordUtangPayment = useCallback(
    (customerId: string, amount: number) => {
      if (!(amount > 0)) return;
      setUtangPayments((prev) =>
        prev.concat([{ id: `u${Date.now()}`, customerId, amount, at: Date.now(), by: currentUser }]),
      );
    },
    [currentUser],
  );

  const recordCashOut = useCallback(
    (amount: number, reason: CashOutReason, note?: string) => {
      if (!(amount > 0)) return;
      const at = Date.now();
      const cents = Math.round(amount * 100) / 100;
      const cleanNote = note?.trim() || undefined;
      setCashOuts((prev) =>
        // The same entry within three seconds is a double tap, not a second cash out.
        prev.some(
          (c) =>
            !c.voidedAt &&
            c.by === currentUser &&
            c.amount === cents &&
            c.reason === reason &&
            (c.note ?? '') === (cleanNote ?? '') &&
            at - c.at < 3000,
        )
          ? prev
          : prev.concat([
          {
            id: `co${at}`,
            at,
            by: currentUser,
            amount: cents,
            reason,
            ...(cleanNote ? { note: cleanNote } : {}),
            events: [{ type: 'recorded', at, by: currentUser, amount: cents, reason, ...(cleanNote ? { note: cleanNote } : {}) }],
          },
        ]),
      );
    },
    [currentUser],
  );

  // An edit adds a step to the trail and keeps the original input; nothing is overwritten.
  const editCashOut = useCallback(
    (id: string, amount: number, reason: CashOutReason, note: string | undefined, why: string) => {
      if (!(amount > 0) || !why.trim()) return;
      const at = Date.now();
      const cents = Math.round(amount * 100) / 100;
      const cleanNote = note?.trim() || undefined;
      setCashOuts((prev) =>
        prev.map((c) => {
          if (c.id !== id || c.voidedAt) return c;
          const step = {
            type: 'edited' as const,
            at,
            by: currentUser,
            amount: cents,
            reason,
            ...(cleanNote ? { note: cleanNote } : {}),
            why: why.trim(),
          };
          const { note: _old, ...rest } = c;
          return { ...rest, amount: cents, reason, ...(cleanNote ? { note: cleanNote } : {}), events: cashOutEvents(c).concat([step]) };
        }),
      );
    },
    [currentUser],
  );

  // A mistake is voided, never deleted: the entry stays with who voided it and when.
  const voidCashOut = useCallback(
    (id: string) => {
      const at = Date.now();
      setCashOuts((prev) =>
        prev.map((c) =>
          c.id === id && !c.voidedAt
            ? {
                ...c,
                voidedAt: at,
                voidedBy: currentUser,
                events: cashOutEvents(c).concat([
                  { type: 'voided', at, by: currentUser, amount: c.amount, reason: c.reason, ...(c.note ? { note: c.note } : {}) },
                ]),
              }
            : c,
        ),
      );
    },
    [currentUser],
  );

  const applyStockChange = useCallback(
    (
      productId: string,
      delta: number,
      change: { kind: 'in' | 'adjust'; cost?: number; reason?: string },
    ) => {
      const product = products.find((p) => p.id === productId);
      if (!product || !delta) return;
      // A count-down stops at zero, unless the shelf was already short from overselling.
      const next = delta < 0 ? Math.max(Math.min(product.stock, 0), product.stock + delta) : product.stock + delta;
      const applied = next - product.stock;
      const cost = change.cost != null && change.cost > 0 ? change.cost : undefined;
      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? { ...p, stock: next, cost: cost ?? p.cost } : p)),
      );
      if (!applied) return;
      setStockMoves((prev) =>
        prev.concat([
          {
            id: `m${Date.now()}`,
            pid: productId,
            delta: applied,
            kind: change.kind,
            at: Date.now(),
            by: currentUser,
            ...(change.reason ? { reason: change.reason } : {}),
            ...(cost != null ? { cost } : {}),
          },
        ]),
      );
    },
    [currentUser, products],
  );

  const resetAll = useCallback(() => {
    void clearState();
    setProducts([]);
    setCart([]);
    setSales([]);
    setSaleSeq(1001);
    setCategories(DEFAULT_CATEGORIES);
    setHeld([]);
    setPrinterState({ status: 'none', devices: [], paper: '58', auto: false });
    setScannerState({ beep: true, vibrate: true, mode: 'continuous' });
    setUsers(DEFAULT_USERS);
    setBackupLast('never');
    setStoreState({ name: '', address: '', phone: '' });
    setOwnerPin('');
    setVatEnabled(true);
    setEod({ day: dayKey(Date.now()), start: '', actual: '' });
    setClosedDays([]);
    setCustomers([]);
    setUtangPayments([]);
    setCashOuts([]);
    setStockMoves([]);
    setSaleCustomerId(null);
    setCurrentUser(OWNER_NAME);
    setRole('owner');
    setMethod('cash');
    setTenderedState('');
    setSplitCash('');
    setSplitWallet('');
    setRefNo('');
    setSale(null);
    setSignedIn(false);
    setOnboarded(false);
  }, []);

  /** What was left in the drawer when the most recent earlier day was closed. */
  const eodCarried = useMemo(() => {
    const prev = closedDays.filter((c) => c.day < today).sort((a, b) => (a.day < b.day ? 1 : -1))[0];
    return prev ? { amount: prev.counted, day: prev.day } : null;
  }, [closedDays, today]);

  /**
   * Today's draft. A new day starts with the cash that was left in the drawer
   * last time (so it can't show a false overage), else the old starting cash.
   */
  const eodToday = useMemo<EodDraft>(
    () =>
      eod.day === today
        ? eod
        : { day: today, start: eodCarried ? String(eodCarried.amount) : eod.start, actual: '' },
    [eod, eodCarried, today],
  );
  const setEodStart = useCallback(
    (value: string) => setEod({ ...eodToday, start: value }),
    [eodToday],
  );
  const setEodActual = useCallback(
    (value: string) => setEod({ ...eodToday, actual: value }),
    [eodToday],
  );
  const todayClose = useMemo(
    () => closedDays.find((c) => c.day === today) ?? null,
    [closedDays, today],
  );
  const closeDay = useCallback(
    (summary: CloseSummary) => {
      setClosedDays((prev) =>
        prev.some((c) => c.day === today)
          ? prev
          : prev.concat([{ ...summary, day: today, closedAt: Date.now(), closedBy: currentUser }]),
      );
    },
    [currentUser, today],
  );

  const signIn = useCallback(
    (user: string) => {
      const found = users.find((u) => u.name === user);
      setCurrentUser(user);
      setRole(found?.role === 'Owner' ? 'owner' : 'cashier');
      setSignedIn(true);
    },
    [users],
  );

  const holdCart = useCallback(() => {
    let didHold = false;
    setCart((prev) => {
      if (!prev.length) return prev;
      didHold = true;
      setHeld((h) =>
        h.concat([{ id: String(Date.now()), label: 'Held just now', items: prev.map((l) => ({ ...l })) }]),
      );
      return [];
    });
    return didHold;
  }, []);

  const resumeHeld = useCallback(
    (id: string) => {
      const sale = held.find((h) => h.id === id);
      if (!sale) return;
      setCart(sale.items.map((i) => ({ ...i })));
      setHeld((prev) => prev.filter((h) => h.id !== id));
    },
    [held],
  );

  const moveCategory = useCallback((index: number, direction: -1 | 1) => {
    setCategories((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const next = prev.slice();
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  }, []);

  const addCashier = useCallback((name: string, pin: string) => {
    setUsers((prev) => prev.concat([{ name, role: 'Cashier', active: true, pin }]));
  }, []);

  const setUserPin = useCallback((index: number, pin: string) => {
    setUsers((prev) => prev.map((u, i) => (i === index ? { ...u, pin } : u)));
  }, []);

  const loadSampleData = useCallback(() => {
    setProducts(SAMPLE_PRODUCTS.map((p) => ({ ...p })));
    setSales(sampleSales());
    // The sample Utang sales are charged to these customers.
    setCustomers((prev) =>
      prev.concat(SAMPLE_CUSTOMERS.filter((c) => !prev.some((p) => p.id === c.id))),
    );
    setSaleSeq((n) => Math.max(n, 1042));
    // The sample products replace the old ones, so their stock history goes too.
    setStockMoves([]);
    setCart([]);
    setHeld([]);
  }, []);

  const startNewSale = useCallback(() => {
    setCart([]);
    setTenderedState('');
    setSplitCash('');
    setSplitWallet('');
    setRefNo('');
    setMethod('cash');
    setSaleCustomerId(null);
    setToast(null);
  }, []);

  const saveProduct = useCallback((product: Product) => {
    setProducts((prev) =>
      // A barcode belongs to one product; the form blocks this, and this keeps any other path honest.
      product.barcode && prev.some((p) => p.barcode === product.barcode && p.id !== product.id)
        ? prev
        : prev.some((p) => p.id === product.id)
        ? prev.map((p) => (p.id === product.id ? product : p))
        : prev.concat([product]),
    );
  }, []);

  const findByBarcode = useCallback(
    (barcode: string) => products.find((p) => p.barcode && p.barcode === barcode),
    [products],
  );

  const isBarcodeTaken = useCallback(
    (barcode: string, exceptId: string | null) =>
      !!barcode && products.some((p) => p.barcode === barcode && p.id !== exceptId),
    [products],
  );

  const snapshot = useCallback(
    (): PersistedState => ({
      onboarded,
      store,
      vatEnabled,
      ownerPin,
      products,
      cart,
      sales,
      saleSeq,
      categories,
      held,
      printer,
      scanner,
      users,
      backupLast,
      eod,
      closedDays,
      customers,
      utangPayments,
      cashOuts,
      stockMoves,
    }),
    [
      onboarded,
      store,
      vatEnabled,
      ownerPin,
      products,
      cart,
      sales,
      saleSeq,
      categories,
      held,
      printer,
      scanner,
      users,
      backupLast,
      eod,
      closedDays,
      customers,
      utangPayments,
      cashOuts,
      stockMoves,
    ],
  );

  const restoreSnapshot = useCallback((data: Partial<PersistedState>) => {
    // Lists a backup doesn't carry are emptied, not left over from this phone.
    setProducts([]);
    setSales([]);
    setCart([]);
    setCustomers([]);
    setUtangPayments([]);
    setCashOuts([]);
    setStockMoves([]);
    setClosedDays([]);
    setHeld([]);
    applySaved(data);
    startNewSale();
    setSale(null);
    // The restored users and PINs may differ, so everyone signs in again.
    setSignedIn(false);
    setCurrentUser(OWNER_NAME);
    setRole('owner');
    // applySaved and startNewSale only touch state setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value = useMemo<PosStore>(
    () => ({
      products,
      cart,
      count,
      subtotal: totals.subtotal,
      vat: totals.vat,
      total: totals.total,
      vatEnabled,
      method,
      tendered,
      splitCash,
      splitWallet,
      refNo,
      sale,
      toast,
      addProductToCart,
      incLine,
      decLine,
      removeLine,
      clearCart,
      setMethod,
      setTendered,
      setSplitCash,
      setSplitWallet,
      setRefNo,
      completeSale,
      startNewSale,
      overStock,
      customers,
      utangPayments,
      saleCustomerId,
      setSaleCustomerId,
      addCustomer,
      recordUtangPayment,
      cashOuts,
      recordCashOut,
      editCashOut,
      voidCashOut,
      saveProduct,
      findByBarcode,
      isBarcodeTaken,
      sales,
      saleAmount,
      itemPrice,
      productName,
      voidSale,
      refundSale,
      applyStockChange,
      stockMoves,
      role,
      today,
      eodStart: eodToday.start,
      eodCarried,
      eodActual: eodToday.actual,
      dayClosed: !!todayClose,
      todayClose,
      closedDays,
      setEodStart,
      setEodActual,
      closeDay,
      showToast,
      globalToast,
      showGlobalToast,
      onboarded,
      finishOnboarding: () => setOnboarded(true),
      signedIn,
      signIn,
      signOut: () => setSignedIn(false),
      currentUser,
      store,
      setStore: (patch: Partial<StoreProfile>) => setStoreState((prev) => ({ ...prev, ...patch })),
      setVatEnabled,
      ownerPin,
      setOwnerPin,
      categories,
      addCategory: (name: string) => setCategories((prev) => prev.concat([name])),
      renameCategory: (from: string, to: string) => {
        setCategories((prev) => prev.map((c) => (c === from ? to : c)));
        // Products follow their category's new name.
        setProducts((prev) => prev.map((p) => (p.category === from ? { ...p, category: to } : p)));
      },
      moveCategory,
      held,
      holdCart,
      resumeHeld,
      discardHeld: (id: string) => setHeld((prev) => prev.filter((h) => h.id !== id)),
      setLinePrice: (id: string, price: number) =>
        setCart((prev) => prev.map((l) => (l.id === id ? { ...l, price } : l))),
      deleteProduct: (id: string) => setProducts((prev) => prev.filter((p) => p.id !== id)),
      printer,
      setPrinter: (patch: Partial<PrinterState>) => setPrinterState((prev) => ({ ...prev, ...patch })),
      scanner,
      setScanner: (patch: Partial<ScannerState>) => setScannerState((prev) => ({ ...prev, ...patch })),
      users,
      toggleUser: (index: number) =>
        setUsers((prev) => prev.map((u, i) => (i === index ? { ...u, active: !u.active } : u))),
      addCashier,
      setUserPin,
      loadSampleData,
      backupLast,
      setBackupLast,
      snapshot,
      restoreSnapshot,
      hydrated,
      resetAll,
    }),
    [
      products,
      cart,
      count,
      totals,
      vatEnabled,
      method,
      tendered,
      splitCash,
      splitWallet,
      refNo,
      sale,
      toast,
      addProductToCart,
      incLine,
      decLine,
      removeLine,
      clearCart,
      setTendered,
      completeSale,
      startNewSale,
      overStock,
      customers,
      utangPayments,
      saleCustomerId,
      addCustomer,
      recordUtangPayment,
      cashOuts,
      recordCashOut,
      editCashOut,
      voidCashOut,
      saveProduct,
      findByBarcode,
      isBarcodeTaken,
      sales,
      saleAmount,
      itemPrice,
      productName,
      voidSale,
      refundSale,
      applyStockChange,
      stockMoves,
      role,
      today,
      eodToday,
      eodCarried,
      todayClose,
      closedDays,
      setEodStart,
      setEodActual,
      closeDay,
      showToast,
      globalToast,
      showGlobalToast,
      onboarded,
      signedIn,
      signIn,
      currentUser,
      store,
      ownerPin,
      categories,
      moveCategory,
      held,
      holdCart,
      resumeHeld,
      printer,
      scanner,
      users,
      addCashier,
      setUserPin,
      loadSampleData,
      backupLast,
      snapshot,
      restoreSnapshot,
      hydrated,
      resetAll,
    ],
  );

  return <PosStoreContext.Provider value={value}>{children}</PosStoreContext.Provider>;
}

export function usePosStore(): PosStore {
  const store = useContext(PosStoreContext);
  if (!store) throw new Error('usePosStore must be used inside <PosStoreProvider>');
  return store;
}
