/**
 * @file src/components/OverviewView.tsx
 * @description Main dashboard overview displaying:
 *  1. Scenic road-trip banner with subtle navy scrim and primary trip actions.
 *  2. Full-width 4-column KPI strip (Total Spend, Equal Share, Logged Expenses, Travelers).
 *  3. Interactive Recharts category donut chart + horizontal ranked breakdown bars.
 *  4. Compact Who Owes Whom settlement preview and recent expense ledger rows.
 */

import {
  ArrowRight,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import heroBanner from '../assets/images/roadwallet_trip_banner_1798160641524.jpg';
import { CATEGORY_MAP } from '../data/constants';
import {
  Expense,
  NavView,
  Traveler,
  TripMeta,
  TripSummary,
} from '../types/roadwallet';
import { formatDisplayDate, formatMoney, getInitials } from '../utils/finance';
import { CategoryIcon } from './CategoryIcon';

interface OverviewViewProps {
  tripMeta: TripMeta;
  travelers: Traveler[];
  expenses: Expense[];
  summary: TripSummary;
  onNavigate: (view: NavView) => void;
  onOpenAddExpense: () => void;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (expense: Expense) => void;
  onOpenEditTrip: () => void;
  onLoadSampleTrip: () => void;
}

/**
 * Custom Recharts tooltip styled to match RoadWallet's navy/emerald aesthetic.
 */
function CategoryTooltip({
  active,
  payload,
  currencyCode,
}: {
  active?: boolean;
  payload?: Array<{
    payload: {
      label: string;
      total: number;
      percentage: number;
      count: number;
      color: string;
    };
  }>;
  currencyCode: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-xl bg-[#0f1e36] px-3.5 py-2.5 text-white shadow-lg border border-white/10">
      <div className="flex items-center gap-2">
        <span
          className="h-2.5 w-2.5 rounded-sm shrink-0"
          style={{ backgroundColor: item.color }}
        />
        <span className="text-xs font-semibold">{item.label}</span>
      </div>
      <p className="mt-1 tabular-nums-mono text-sm font-medium text-emerald-300">
        {formatMoney(item.total, currencyCode)}
      </p>
      <p className="text-xs text-slate-300 mt-0.5">
        {item.percentage.toFixed(1)}% · {item.count} {item.count === 1 ? 'item' : 'items'}
      </p>
    </div>
  );
}

export function OverviewView({
  tripMeta,
  travelers,
  expenses,
  summary,
  onNavigate,
  onOpenAddExpense,
  onEditExpense,
  onDeleteExpense,
  onOpenEditTrip,
  onLoadSampleTrip,
}: OverviewViewProps) {
  const travelerById = new Map(travelers.map((t) => [t.id, t]));
  const nonZeroCategories = summary.categoryBreakdown.filter((c) => c.totalCents > 0);
  const recentExpenses = expenses
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);

  const isTripEmpty = travelers.length === 0 && expenses.length === 0;

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Scenic Trip Banner with measured dark navy gradient scrim for crisp WCAG AA contrast */}
      <section className="relative overflow-hidden rounded-2xl bg-[#0f1e36] min-h-[168px] flex items-end">
        <img
          src={heroBanner}
          alt="Coastal road winding beside emerald cliffs and navy ocean water"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-70"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#091322]/95 via-[#0f1e36]/80 to-[#0f1e36]/40"
        />
        <div className="relative z-10 flex w-full flex-col gap-4 p-6 sm:flex-row sm:items-end sm:justify-between md:p-8">
          <div className="min-w-0 max-w-2xl">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-emerald-300">
              <span>{tripMeta.route || 'Active trip ledger'}</span>
              <span aria-hidden="true" className="text-white/40">
                ·
              </span>
              <span className="text-slate-200">{tripMeta.currencyCode}</span>
              {travelers.length > 0 ? (
                <>
                  <span aria-hidden="true" className="text-white/40">
                    ·
                  </span>
                  <span className="text-slate-200">
                    {travelers.length} {travelers.length === 1 ? 'traveler' : 'travelers'}
                  </span>
                </>
              ) : null}
            </div>
            <div className="mt-1.5 flex items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white text-balance truncate">
                {tripMeta.name}
              </h1>
              <button
                type="button"
                onClick={onOpenEditTrip}
                aria-label="Edit trip details"
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/15 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 shrink-0"
              >
                <Pencil className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('travelers')}
              className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-4 py-2.5 text-sm font-medium text-white border border-white/20 hover:bg-white/20 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <UserPlus className="w-4 h-4" aria-hidden="true" />
              Manage Travelers
            </button>
            <button
              type="button"
              onClick={onOpenAddExpense}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add Expense
            </button>
          </div>
        </div>
      </section>

      {/* Full-width 4-column KPI Summary Strip (single-elevation hairline cards) */}
      <section aria-label="Trip summary metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500">Total Trip Expenses</p>
          <p className="mt-2 tabular-nums-mono text-2xl sm:text-[26px] font-semibold tracking-tight text-[#0f1e36]">
            {formatMoney(summary.total, tripMeta.currencyCode)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Split equally across {travelers.length || 0} {travelers.length === 1 ? 'person' : 'people'}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500">Equal Share per Traveler</p>
          <p className="mt-2 tabular-nums-mono text-2xl sm:text-[26px] font-semibold tracking-tight text-emerald-700">
            {formatMoney(summary.averagePerTraveler, tripMeta.currencyCode)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Auto-balanced to the nearest cent
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500">Expenses Logged</p>
          <p className="mt-2 tabular-nums-mono text-2xl sm:text-[26px] font-semibold tracking-tight text-[#0f1e36]">
            {expenses.length}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Avg {formatMoney(summary.averagePerExpense, tripMeta.currencyCode)} per expense
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500">Transfers to Settle</p>
          <p className="mt-2 tabular-nums-mono text-2xl sm:text-[26px] font-semibold tracking-tight text-[#0f1e36]">
            {summary.settlements.length}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {summary.settlements.length === 0
              ? 'All balances are even'
              : 'Optimized minimum payments'}
          </p>
        </div>
      </section>

      {/* First-time / Post-reset Empty Welcome Callout */}
      {isTripEmpty ? (
        <section className="rounded-2xl bg-white border border-slate-200 p-8 sm:p-10 text-center">
          <h2 className="text-xl font-semibold text-[#0f1e36]">Your trip ledger is ready</h2>
          <p className="mt-2 max-w-md mx-auto text-sm text-slate-600 leading-relaxed">
            Add your traveling companions first, then log flights, lodging, meals, and activities to calculate equal splits instantly.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('travelers')}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0f1e36] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#162a4a] transition-colors whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4" aria-hidden="true" />
              Add First Traveler
            </button>
            <button
              type="button"
              onClick={onLoadSampleTrip}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-100 px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-200 transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4 text-emerald-700" aria-hidden="true" />
              Load Sample Trip
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Middle Split Grid: Category Donut + Breakdown Bars (left) & Who Owes Whom (right) */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
            {/* Category Breakdown Card */}
            <section className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 flex flex-col">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-[#0f1e36]">Spending by Category</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Share of total trip costs across all six categories
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('expenses')}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  View Ledger
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              {nonZeroCategories.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center py-12 text-center">
                  <p className="text-sm font-medium text-slate-700">No expenses logged yet</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Add your first expense to generate category charts.
                  </p>
                </div>
              ) : (
                <div className="mt-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center flex-1">
                  {/* Interactive Recharts Donut */}
                  <div className="md:col-span-5 relative h-[220px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={nonZeroCategories}
                          dataKey="total"
                          nameKey="label"
                          cx="50%"
                          cy="50%"
                          innerRadius={62}
                          outerRadius={92}
                          paddingAngle={2}
                          strokeWidth={0}
                          animationDuration={450}
                        >
                          {nonZeroCategories.map((entry) => (
                            <Cell key={entry.category} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip content={<CategoryTooltip currencyCode={tripMeta.currencyCode} />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-4">
                      <span className="text-[11px] font-medium text-slate-500">Total</span>
                      <span className="tabular-nums-mono text-base font-semibold text-[#0f1e36] truncate max-w-[116px]">
                        {formatMoney(summary.total, tripMeta.currencyCode)}
                      </span>
                    </div>
                  </div>

                  {/* Clean hairline-separated Category Bars */}
                  <div className="md:col-span-7 space-y-3.5">
                    {summary.categoryBreakdown.map((item) => (
                      <div key={item.category} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-3 text-sm">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="h-2.5 w-2.5 rounded-sm shrink-0"
                              style={{ backgroundColor: item.color }}
                              aria-hidden="true"
                            />
                            <span className="font-medium text-slate-800 truncate">
                              {item.label}
                            </span>
                            <span className="text-xs text-slate-400 tabular-nums shrink-0">
                              {item.count}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <span className="text-xs text-slate-500 tabular-nums-mono w-12 text-right">
                              {item.percentage.toFixed(0)}%
                            </span>
                            <span className="tabular-nums-mono font-medium text-[#0f1e36] min-w-[78px] text-right">
                              {formatMoney(item.total, tripMeta.currencyCode)}
                            </span>
                          </div>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${Math.max(item.percentage, item.totalCents > 0 ? 2 : 0)}%`,
                              backgroundColor: item.color,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Quick Settlement Preview Card */}
            <section className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 flex flex-col">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-[#0f1e36]">Who Owes Whom</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Minimum transfers required to settle everyone
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('balances')}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  Full Plan
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              {summary.settlements.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center py-10 text-center">
                  <p className="text-sm font-medium text-[#0f1e36]">Everyone is settled up</p>
                  <p className="text-xs text-slate-500 mt-1 max-w-xs">
                    {travelers.length < 2
                      ? 'Add at least two travelers to calculate split transfers.'
                      : 'Balances match exact equal shares with no payments owed.'}
                  </p>
                </div>
              ) : (
                <ul className="mt-5 divide-y divide-slate-100 flex-1">
                  {summary.settlements.map((transfer) => (
                    <li
                      key={transfer.id}
                      className="flex items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="h-8 w-8 rounded-full text-[11px] font-semibold text-white flex items-center justify-center shrink-0"
                          style={{ backgroundColor: transfer.fromColor }}
                          aria-hidden="true"
                        >
                          {getInitials(transfer.fromName)}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-sm text-slate-900">
                            <span className="font-semibold truncate">{transfer.fromName}</span>
                            <ArrowRight
                              className="w-3.5 h-3.5 text-slate-400 shrink-0"
                              aria-hidden="true"
                            />
                            <span className="font-semibold truncate">{transfer.toName}</span>
                          </div>
                          <p className="text-xs text-slate-500">Owes reimbursement</p>
                        </div>
                      </div>
                      <span className="tabular-nums-mono text-sm font-semibold text-emerald-700 shrink-0">
                        {formatMoney(transfer.amount, tripMeta.currencyCode)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {/* Compact traveler balance overview footer */}
              {summary.balances.length > 0 ? (
                <div className="mt-4 pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-2.5">
                    <span>Traveler Net Positions</span>
                    <button
                      type="button"
                      onClick={() => onNavigate('travelers')}
                      className="font-medium text-slate-700 hover:text-[#0f1e36]"
                    >
                      Details
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">
                    {summary.balances.slice(0, 6).map((b) => {
                      const statusLabel =
                        b.balanceCents > 0
                          ? 'Gets back'
                          : b.balanceCents < 0
                            ? 'Owes'
                            : 'Settled';
                      return (
                        <div
                          key={b.travelerId}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="text-slate-700 font-medium truncate">
                            {b.travelerName}
                          </span>
                          <span
                            className={`tabular-nums-mono font-medium whitespace-nowrap ${
                              b.balanceCents > 0
                                ? 'text-emerald-700'
                                : b.balanceCents < 0
                                  ? 'text-rose-700'
                                  : 'text-slate-500'
                            }`}
                          >
                            {statusLabel}{' '}
                            {formatMoney(Math.abs(b.balance), tripMeta.currencyCode)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </section>
          </div>

          {/* Recent Expenses Ledger Preview */}
          <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between gap-4 px-6 py-5 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-semibold text-[#0f1e36]">Recent Expenses</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Latest entries automatically split equally among travelers
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('expenses')}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                All Expenses ({expenses.length})
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            {recentExpenses.length === 0 ? (
              <div className="px-6 py-10 text-center">
                <p className="text-sm text-slate-600">No expenses logged yet.</p>
                <button
                  type="button"
                  onClick={onOpenAddExpense}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  Log First Expense
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
                      <th className="py-3 pl-6 pr-3 font-medium">Expense</th>
                      <th className="py-3 px-3 font-medium hidden sm:table-cell">Paid By</th>
                      <th className="py-3 px-3 font-medium hidden md:table-cell">Date</th>
                      <th className="py-3 px-3 font-medium text-right">Amount</th>
                      <th className="py-3 pl-3 pr-6 font-medium text-right w-24">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {recentExpenses.map((exp) => {
                      const cat = CATEGORY_MAP[exp.category];
                      const payer = travelerById.get(exp.paidById);
                      return (
                        <tr
                          key={exp.id}
                          className="hover:bg-slate-50/80 transition-colors"
                        >
                          <td className="py-3.5 pl-6 pr-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <span
                                className={`flex h-9 w-9 items-center justify-center rounded-lg shrink-0 ${cat.softBgClass} ${cat.textClass}`}
                              >
                                <CategoryIcon category={exp.category} className="w-4 h-4" />
                              </span>
                              <div className="min-w-0">
                                <p className="font-medium text-slate-900 truncate max-w-[260px]">
                                  {exp.title}
                                </p>
                                <p className="text-xs text-slate-500 truncate">
                                  {cat.label}
                                  <span className="sm:hidden">
                                    {' '}
                                    · {payer?.name ?? 'Unknown'}
                                  </span>
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-3 text-slate-700 hidden sm:table-cell whitespace-nowrap">
                            {payer?.name ?? 'Removed traveler'}
                          </td>
                          <td className="py-3.5 px-3 text-slate-500 hidden md:table-cell whitespace-nowrap tabular-nums">
                            {formatDisplayDate(exp.date)}
                          </td>
                          <td className="py-3.5 px-3 text-right tabular-nums-mono font-semibold text-[#0f1e36] whitespace-nowrap">
                            {formatMoney(exp.amount, tripMeta.currencyCode)}
                          </td>
                          <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onEditExpense(exp)}
                                aria-label={`Edit ${exp.title}`}
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0f1e36] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteExpense(exp)}
                                aria-label={`Delete ${exp.title}`}
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
