/**
 * @file src/types/roadwallet.ts
 * @description Core TypeScript interfaces and enums for RoadWallet.
 * Centralizing these definitions guarantees strict type safety across
 * calculations, charts, forms, and localStorage serialization.
 */

/**
 * Expense categories supported across logging forms, filters, and charts.
 */
export enum ExpenseCategory {
  Transportation = 'transportation',
  Lodging = 'lodging',
  Food = 'food',
  Entertainment = 'entertainment',
  Shopping = 'shopping',
  Miscellaneous = 'miscellaneous',
}

/**
 * Supported display currencies. Note that RoadWallet treats all entries in
 * a single trip as belonging to the selected trip currency (no live FX API).
 */
export interface CurrencyOption {
  code: string;
  symbol: string;
  label: string;
  decimals: number;
}

/**
 * Metadata describing the active trip shown on the dashboard banner and exports.
 */
export interface TripMeta {
  name: string;
  route: string;
  currencyCode: string;
}

/**
 * Represents a single traveler participating in equal expense splitting.
 */
export interface Traveler {
  id: string;
  name: string;
  /** Tailwind-compatible hex swatch assigned deterministically for avatars/charts */
  accentColor: string;
  /** ISO timestamp when the traveler joined the trip */
  createdAt: string;
}

/**
 * Represents an individual travel expense paid by one traveler and split
 * equally across all travelers currently on the trip.
 */
export interface Expense {
  id: string;
  title: string;
  /** Positive numeric amount stored in major currency units (e.g., 142.50) */
  amount: number;
  category: ExpenseCategory;
  /** Calendar date in YYYY-MM-DD format for clean sorting and <input type="date"> binding */
  date: string;
  /** Foreign key referencing Traveler.id */
  paidById: string;
  /** Optional short memo explaining details such as tip, flight number, or nights */
  notes?: string;
  /** ISO timestamp for deterministic tie-breaking when two expenses share a date */
  createdAt: string;
}

/**
 * Computed financial snapshot for an individual traveler.
 * Monetary fields ending in `Cents` are stored as integers internally to prevent
 * IEEE-754 floating-point drift; major-unit fields mirror them for readability.
 */
export interface TravelerBalance {
  travelerId: string;
  travelerName: string;
  accentColor: string;
  /** Total paid out of pocket (integer minor units) */
  paidCents: number;
  /** Equal share owed toward total trip spend (integer minor units) */
  shareCents: number;
  /**
   * Net balance = paidCents - shareCents.
   *  - Positive (> 0): traveler is owed money ("Gets back")
   *  - Negative (< 0): traveler owes money ("Owes")
   *  - Zero (=== 0): traveler is fully settled
   */
  balanceCents: number;
  paid: number;
  share: number;
  balance: number;
  /** Number of individual expenses paid by this traveler */
  expenseCount: number;
}

/**
 * Represents one optimized payment instruction to settle the trip balances.
 */
export interface SettlementTransfer {
  id: string;
  fromId: string;
  fromName: string;
  fromColor: string;
  toId: string;
  toName: string;
  toColor: string;
  amountCents: number;
  amount: number;
}

/**
 * Aggregated spending metrics for a single category, used by charts and tables.
 */
export interface CategoryBreakdownItem {
  category: ExpenseCategory;
  label: string;
  color: string;
  totalCents: number;
  total: number;
  count: number;
  /** Percentage of total trip spend from 0 to 100 */
  percentage: number;
}

/**
 * Complete trip summary calculated reactively whenever travelers or expenses change.
 */
export interface TripSummary {
  totalCents: number;
  total: number;
  averagePerTravelerCents: number;
  averagePerTraveler: number;
  averagePerExpenseCents: number;
  averagePerExpense: number;
  balances: TravelerBalance[];
  settlements: SettlementTransfer[];
  categoryBreakdown: CategoryBreakdownItem[];
}

/**
 * Full persistence payload saved to localStorage.
 * Stores raw travelers and expenses alongside the computed balances snapshot
 * so external inspection or backups always have consistent derived figures.
 */
export interface PersistedRoadWalletState {
  version: number;
  tripMeta: TripMeta;
  travelers: Traveler[];
  expenses: Expense[];
  balances: TravelerBalance[];
  settlements: SettlementTransfer[];
  updatedAt: string;
}

/**
 * Navigation tabs rendered inside the responsive app shell.
 */
export type NavView = 'overview' | 'expenses' | 'travelers' | 'balances';

/**
 * Transient toast notification message.
 */
export interface ToastNotification {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  message: string;
  detail?: string;
}
