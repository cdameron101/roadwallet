/**
 * @file src/utils/finance.ts
 * @description Precision financial calculation engine for RoadWallet.
 *
 * Why integer minor units (cents)?
 * JavaScript floating-point math produces rounding errors (e.g., 0.1 + 0.2 = 0.30000000000000004
 * or splitting $100 across 3 people giving $33.33 * 3 = $99.99).
 * Here we convert every amount into integer minor units (100 cents for USD/EUR/GBP,
 * 1 unit for JPY), compute exact integer shares, distribute remainder pennies
 * deterministically so totalPaid === totalShare === totalExpenses strictly,
 * and then run a greedy minimum-transaction settlement algorithm.
 */

import { CATEGORY_LIST, CURRENCY_OPTIONS } from '../data/constants';
import {
  CategoryBreakdownItem,
  CurrencyOption,
  Expense,
  SettlementTransfer,
  Traveler,
  TravelerBalance,
  TripSummary,
} from '../types/roadwallet';

/**
 * Looks up formatting metadata for a currency code, defaulting safely to USD.
 */
export function getCurrencyMeta(currencyCode: string): CurrencyOption {
  return CURRENCY_OPTIONS.find((c) => c.code === currencyCode) ?? CURRENCY_OPTIONS[0];
}

/**
 * Converts a major-unit monetary amount (e.g., 42.75) into integer minor units (4275).
 */
export function toMinorUnits(amount: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(amount * factor);
}

/**
 * Converts integer minor units (4275) back into a major-unit floating number (42.75).
 */
export function fromMinorUnits(minorUnits: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return minorUnits / factor;
}

/**
 * Formats a major-unit numeric value using Intl.NumberFormat with strict decimal control.
 * Avoids displaying "-$0.00" by normalizing negative zero.
 */
export function formatMoney(amount: number, currencyCode = 'USD', signed = false): string {
  const currency = getCurrencyMeta(currencyCode);
  const normalized = Math.abs(amount) < 1 / 10 ** (currency.decimals + 1) ? 0 : amount;
  const absFormatted = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.code,
    minimumFractionDigits: currency.decimals,
    maximumFractionDigits: currency.decimals,
  }).format(Math.abs(normalized));

  if (normalized < 0) return `-${absFormatted}`;
  if (signed && normalized > 0) return `+${absFormatted}`;
  return absFormatted;
}

/**
 * Computes minimum-transaction settlement transfers ("Who Owes Whom").
 *
 * Algorithm:
 * 1. Partition travelers into debtors (balanceCents < 0) and creditors (balanceCents > 0).
 * 2. Sort both lists from largest absolute magnitude to smallest.
 * 3. Repeatedly match the largest debtor against the largest creditor, transferring
 *    min(debt, credit). Reduce both remaining amounts and advance whichever hits 0.
 *
 * This guarantees at most (N - 1) transfers for N travelers and clears every balance to 0.
 */
export function calculateSettlements(
  balances: TravelerBalance[],
  decimals = 2,
): SettlementTransfer[] {
  interface WorkingNode {
    id: string;
    name: string;
    color: string;
    remaining: number;
  }

  const debtors: WorkingNode[] = balances
    .filter((b) => b.balanceCents < 0)
    .map((b) => ({
      id: b.travelerId,
      name: b.travelerName,
      color: b.accentColor,
      remaining: Math.abs(b.balanceCents),
    }))
    .sort((a, b) => b.remaining - a.remaining);

  const creditors: WorkingNode[] = balances
    .filter((b) => b.balanceCents > 0)
    .map((b) => ({
      id: b.travelerId,
      name: b.travelerName,
      color: b.accentColor,
      remaining: b.balanceCents,
    }))
    .sort((a, b) => b.remaining - a.remaining);

  const transfers: SettlementTransfer[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const transferMinor = Math.min(debtor.remaining, creditor.remaining);

    if (transferMinor > 0) {
      transfers.push({
        id: `settle-${debtor.id}-${creditor.id}-${transfers.length}`,
        fromId: debtor.id,
        fromName: debtor.name,
        fromColor: debtor.color,
        toId: creditor.id,
        toName: creditor.name,
        toColor: creditor.color,
        amountCents: transferMinor,
        amount: fromMinorUnits(transferMinor, decimals),
      });
    }

    debtor.remaining -= transferMinor;
    creditor.remaining -= transferMinor;

    if (debtor.remaining === 0) i += 1;
    if (creditor.remaining === 0) j += 1;
  }

  return transfers;
}

/**
 * Calculates the complete trip financial summary:
 * - Total spend & averages
 * - Equal split share per traveler with exact penny remainder distribution
 * - Paid, Share, and Net Balance per traveler
 * - Optimized Who Owes Whom settlement instructions
 * - Category totals and percentages for charts
 */
export function calculateTripSummary(
  travelers: Traveler[],
  expenses: Expense[],
  currencyCode = 'USD',
): TripSummary {
  const { decimals } = getCurrencyMeta(currencyCode);

  // Build quick lookup maps to avoid O(N*M) scans across expenses.
  const paidByTraveler = new Map<string, number>();
  const countByTraveler = new Map<string, number>();
  for (const t of travelers) {
    paidByTraveler.set(t.id, 0);
    countByTraveler.set(t.id, 0);
  }

  const categoryTotals = new Map<string, { cents: number; count: number }>();
  for (const cat of CATEGORY_LIST) {
    categoryTotals.set(cat.id, { cents: 0, count: 0 });
  }

  let totalCents = 0;
  for (const exp of expenses) {
    const expMinor = toMinorUnits(exp.amount, decimals);
    totalCents += expMinor;

    if (paidByTraveler.has(exp.paidById)) {
      paidByTraveler.set(exp.paidById, (paidByTraveler.get(exp.paidById) ?? 0) + expMinor);
      countByTraveler.set(exp.paidById, (countByTraveler.get(exp.paidById) ?? 0) + 1);
    }

    const catBucket = categoryTotals.get(exp.category);
    if (catBucket) {
      catBucket.cents += expMinor;
      catBucket.count += 1;
    }
  }

  // Distribute totalCents equally across all travelers; assign remainder pennies
  // to the earliest-added travelers so sum(shares) === totalCents identically.
  const travelerCount = travelers.length;
  const baseShareMinor = travelerCount > 0 ? Math.floor(totalCents / travelerCount) : 0;
  const remainderMinor = travelerCount > 0 ? totalCents % travelerCount : 0;

  const balances: TravelerBalance[] = travelers.map((traveler, index) => {
    const paidMinor = paidByTraveler.get(traveler.id) ?? 0;
    const shareMinor = baseShareMinor + (index < remainderMinor ? 1 : 0);
    const balanceMinor = paidMinor - shareMinor;

    return {
      travelerId: traveler.id,
      travelerName: traveler.name,
      accentColor: traveler.accentColor,
      paidCents: paidMinor,
      shareCents: shareMinor,
      balanceCents: balanceMinor,
      paid: fromMinorUnits(paidMinor, decimals),
      share: fromMinorUnits(shareMinor, decimals),
      balance: fromMinorUnits(balanceMinor, decimals),
      expenseCount: countByTraveler.get(traveler.id) ?? 0,
    };
  });

  const settlements = calculateSettlements(balances, decimals);

  // Build ordered category breakdown sorted from highest to lowest total spend.
  const categoryBreakdown: CategoryBreakdownItem[] = CATEGORY_LIST.map((cat) => {
    const bucket = categoryTotals.get(cat.id) ?? { cents: 0, count: 0 };
    const percentage = totalCents > 0 ? (bucket.cents / totalCents) * 100 : 0;

    return {
      category: cat.id,
      label: cat.label,
      color: cat.color,
      totalCents: bucket.cents,
      total: fromMinorUnits(bucket.cents, decimals),
      count: bucket.count,
      percentage,
    };
  }).sort((a, b) => b.totalCents - a.totalCents);

  const avgPerTravelerCents = travelerCount > 0 ? Math.round(totalCents / travelerCount) : 0;
  const avgPerExpenseCents = expenses.length > 0 ? Math.round(totalCents / expenses.length) : 0;

  return {
    totalCents,
    total: fromMinorUnits(totalCents, decimals),
    averagePerTravelerCents: avgPerTravelerCents,
    averagePerTraveler: fromMinorUnits(avgPerTravelerCents, decimals),
    averagePerExpenseCents: avgPerExpenseCents,
    averagePerExpense: fromMinorUnits(avgPerExpenseCents, decimals),
    balances,
    settlements,
    categoryBreakdown,
  };
}

/**
 * Formats an ISO calendar date string (YYYY-MM-DD) safely without timezone shift.
 * Appending T12:00:00 ensures US/EU timezones never roll the displayed day backwards.
 */
export function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return '';
  const parsed = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(parsed);
}

/**
 * Returns today's calendar date formatted as YYYY-MM-DD in the user's local timezone.
 */
export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Extracts up to two uppercase initials for a traveler avatar circle.
 */
export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
