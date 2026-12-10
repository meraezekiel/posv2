/** Store profile, hardware and people — everything Settings and onboarding own. */
export type StoreProfile = {
  name: string;
  address: string;
  phone: string;
  /** Saved copy of the store logo, printed on receipts. */
  logo?: string;
};

export type PrinterState = {
  /** Left from the old mock pairing; printing now goes through the phone's print service. */
  status: 'none' | 'scanning' | 'paired';
  devices: string[];
  /** When a test page last went to the printer — set by Settings › Printer. */
  testedAt?: number;
  paper: '58' | '80';
  auto: boolean;
};

export type ScannerState = {
  beep: boolean;
  vibrate: boolean;
  mode: 'continuous' | 'single';
};

export type StoreUser = {
  name: string;
  role: 'Owner' | 'Cashier';
  active: boolean;
  /**
   * A cashier's own 4-digit sign-in PIN. The owner's PIN is kept apart as
   * `ownerPin`, because it also approves voids and refunds.
   */
  pin?: string;
};

export type HeldSale = {
  id: string;
  label: string;
  items: { id: string; name: string; price: number; unit: string; qty: number }[];
};

export const DEFAULT_CATEGORIES = ['Drinks', 'Noodles', 'Canned goods', 'Household', 'Coffee'];

export const OWNER_NAME = 'Store owner';

/** A new store has only its owner; cashiers are added with their own PIN. */
export const DEFAULT_USERS: StoreUser[] = [{ name: OWNER_NAME, role: 'Owner', active: true }];

/** The cash count being typed for a day, before it is closed. */
export type EodDraft = {
  /** YYYY-MM-DD the draft belongs to; a draft from an earlier day is ignored. */
  day: string;
  start: string;
  actual: string;
};

/** What was saved when a day was closed — one record per day. */
export type DayClose = {
  day: string;
  closedAt: number;
  closedBy: string;
  start: number;
  cashSales: number;
  expected: number;
  counted: number;
  /** Cash taken out of the drawer that day; older records have none. */
  cashOut?: number;
  /** Counted minus expected (negative is short). Older records work it out. */
  variance?: number;
  /** Why the count didn't match; always set when it didn't. */
  varianceReason?: string;
  varianceNote?: string;
};

/** What closing a day saves, before the store adds the day, time and who closed it. */
export type CloseSummary = Pick<
  DayClose,
  'start' | 'cashSales' | 'expected' | 'counted' | 'cashOut' | 'variance' | 'varianceReason' | 'varianceNote'
>;
