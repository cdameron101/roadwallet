/**
 * @file src/utils/storage.ts
 * @description Safe localStorage persistence and CSV export helpers for RoadWallet.
 *
 * All reads and writes are wrapped in try/catch blocks so private browsing modes,
 * disabled storage, or quota errors never crash the interface.
 */

import { createSampleTripData, DEFAULT_TRIP_META } from '../data/constants';
import {
  Expense,
  ExpenseCategory,
  PersistedRoadWalletState,
  SettlementTransfer,
  Traveler,
  TravelerBalance,
  TripMeta,
} from '../types/roadwallet';
import { calculateTripSummary } from './finance';

export const STORAGE_KEY = 'roadwallet_data_v1';
const SCHEMA_VERSION = 1;

/**
 * Validates that a parsed value is a non-empty string category matching our enum.
 */
function isValidCategory(value: unknown): value is ExpenseCategory {
  return Object.values(ExpenseCategory).includes(value as ExpenseCategory);
}

/**
 * Loads the persisted RoadWallet state from localStorage.
 * - On very first launch (no key present), returns the sample Pacific Coast trip.
 * - On subsequent visits (including after a confirmed Reset Trip), returns the exact
 *   saved snapshot so an intentionally empty trip stays empty on refresh.
 */
export function loadRoadWalletState(): PersistedRoadWalletState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const sample = createSampleTripData();
      const summary = calculateTripSummary(
        sample.travelers,
        sample.expenses,
        sample.tripMeta.currencyCode,
      );
      return {
        version: SCHEMA_VERSION,
        tripMeta: sample.tripMeta,
        travelers: sample.travelers,
        expenses: sample.expenses,
        balances: summary.balances,
        settlements: summary.settlements,
        updatedAt: new Date().toISOString(),
      };
    }

    const parsed = JSON.parse(raw) as Partial<PersistedRoadWalletState>;

    const tripMeta: TripMeta = {
      name:
        typeof parsed.tripMeta?.name === 'string' && parsed.tripMeta.name.trim()
          ? parsed.tripMeta.name.trim()
          : DEFAULT_TRIP_META.name,
      route: typeof parsed.tripMeta?.route === 'string' ? parsed.tripMeta.route : '',
      currencyCode:
        typeof parsed.tripMeta?.currencyCode === 'string'
          ? parsed.tripMeta.currencyCode
          : DEFAULT_TRIP_META.currencyCode,
    };

    const travelers: Traveler[] = Array.isArray(parsed.travelers)
      ? parsed.travelers.filter(
          (t): t is Traveler =>
            Boolean(t) &&
            typeof t.id === 'string' &&
            typeof t.name === 'string' &&
            t.name.trim().length > 0,
        )
      : [];

    const expenses: Expense[] = Array.isArray(parsed.expenses)
      ? parsed.expenses.filter(
          (e): e is Expense =>
            Boolean(e) &&
            typeof e.id === 'string' &&
            typeof e.title === 'string' &&
            typeof e.amount === 'number' &&
            Number.isFinite(e.amount) &&
            e.amount > 0 &&
            isValidCategory(e.category) &&
            typeof e.date === 'string' &&
            typeof e.paidById === 'string',
        )
      : [];

    // Recompute balances from raw records so persisted derived data is always fresh.
    const summary = calculateTripSummary(travelers, expenses, tripMeta.currencyCode);

    return {
      version: SCHEMA_VERSION,
      tripMeta,
      travelers,
      expenses,
      balances: summary.balances,
      settlements: summary.settlements,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    // Graceful fallback if JSON is corrupted or storage is restricted.
    const sample = createSampleTripData();
    const summary = calculateTripSummary(
      sample.travelers,
      sample.expenses,
      sample.tripMeta.currencyCode,
    );
    return {
      version: SCHEMA_VERSION,
      tripMeta: sample.tripMeta,
      travelers: sample.travelers,
      expenses: sample.expenses,
      balances: summary.balances,
      settlements: summary.settlements,
      updatedAt: new Date().toISOString(),
    };
  }
}

/**
 * Serializes travelers, expenses, trip metadata, and computed balances/settlements
 * back into localStorage.
 */
export function saveRoadWalletState(
  tripMeta: TripMeta,
  travelers: Traveler[],
  expenses: Expense[],
  balances: TravelerBalance[],
  settlements: SettlementTransfer[],
): boolean {
  try {
    const payload: PersistedRoadWalletState = {
      version: SCHEMA_VERSION,
      tripMeta,
      travelers,
      expenses,
      balances,
      settlements,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

/**
 * Escapes a single CSV field according to RFC 4180 rules.
 */
function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return /[",\n\r]/.test(safe) ? `"${safe}"` : safe;
}

/**
 * Generates and downloads a spreadsheet-friendly CSV ledger of all trip expenses.
 */
export function exportExpensesToCsv(
  tripName: string,
  expenses: Expense[],
  travelers: Traveler[],
  currencyCode: string,
): void {
  const travelerNameById = new Map(travelers.map((t) => [t.id, t.name]));
  const headers = ['Date', 'Expense Name', 'Category', 'Paid By', `Amount (${currencyCode})`, 'Notes'];

  const rows = expenses
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((exp) => [
      exp.date,
      exp.title,
      exp.category.charAt(0).toUpperCase() + exp.category.slice(1),
      travelerNameById.get(exp.paidById) ?? 'Unknown',
      exp.amount.toFixed(2),
      exp.notes ?? '',
    ]);

  const csvContent = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const slug = tripName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'trip';
  link.setAttribute('href', url);
  link.setAttribute('download', `roadwallet-${slug}-expenses.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
