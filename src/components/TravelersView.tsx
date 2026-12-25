/**
 * @file src/components/TravelersView.tsx
 * @description Traveler roster management and per-person financial breakdown:
 *  - Inline form to add new travelers (with duplicate and blank name validation).
 *  - Cards showing exact Paid, Fair Share, and Net Balance for each traveler.
 *  - Safe removal guard informing users if a traveler has logged expenses.
 *  - Expandable history of expenses paid by each traveler.
 */

import {
  ChevronDown,
  ChevronUp,
  Plus,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { FormEvent, useState } from 'react';
import {
  Expense,
  Traveler,
  TripMeta,
  TripSummary,
} from '../types/roadwallet';
import { formatDisplayDate, formatMoney, getInitials } from '../utils/finance';

interface TravelersViewProps {
  tripMeta: TripMeta;
  travelers: Traveler[];
  expenses: Expense[];
  summary: TripSummary;
  onAddTraveler: (name: string) => { ok: boolean; error?: string };
  onRemoveTraveler: (traveler: Traveler) => void;
  onOpenAddExpenseForTraveler: (travelerId: string) => void;
}

export function TravelersView({
  tripMeta,
  travelers,
  expenses,
  summary,
  onAddTraveler,
  onRemoveTraveler,
  onOpenAddExpenseForTraveler,
}: TravelersViewProps) {
  const [nameInput, setNameInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const result = onAddTraveler(nameInput);
    if (!result.ok) {
      setFormError(result.error ?? 'Could not add traveler.');
      return;
    }
    setNameInput('');
    setFormError(null);
  };

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0f1e36]">Travelers</h1>
        <p className="mt-1 text-sm text-slate-600">
          Every logged expense is split equally across all travelers listed here.
        </p>
      </div>

      {/* Add Traveler Inline Form Card */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
        <form onSubmit={handleSubmit} noValidate className="space-y-2.5">
          <label
            htmlFor="new-traveler-name"
            className="block text-sm font-semibold text-[#0f1e36]"
          >
            Add a Traveler
          </label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              id="new-traveler-name"
              type="text"
              value={nameInput}
              onChange={(e) => {
                setNameInput(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="e.g., Jordan Lee"
              maxLength={50}
              className="flex-1 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0f1e36] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#162a4a] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              <UserPlus className="w-4 h-4" aria-hidden="true" />
              Add Traveler
            </button>
          </div>
          {formError ? (
            <p role="alert" className="text-xs font-medium text-rose-700">
              {formError}
            </p>
          ) : (
            <p className="text-xs text-slate-500">
              Adding or removing a traveler automatically updates everyone&apos;s equal share.
            </p>
          )}
        </form>
      </section>

      {/* Traveler Cards Grid */}
      {travelers.length === 0 ? (
        <section className="rounded-2xl bg-white border border-slate-200 p-10 text-center">
          <h2 className="text-base font-semibold text-[#0f1e36]">No travelers added yet</h2>
          <p className="mt-1.5 text-sm text-slate-500 max-w-sm mx-auto">
            Add at least one traveler above to begin logging expenses and calculating splits.
          </p>
        </section>
      ) : (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {summary.balances.map((b) => {
            const traveler = travelers.find((t) => t.id === b.travelerId);
            if (!traveler) return null;

            const paidExpenses = expenses
              .filter((e) => e.paidById === traveler.id)
              .sort((a, bExp) => bExp.date.localeCompare(a.date));

            const isExpanded = expandedId === traveler.id;
            const statusText =
              b.balanceCents > 0
                ? 'Gets back'
                : b.balanceCents < 0
                  ? 'Owes'
                  : 'Settled';
            const balanceTextColor =
              b.balanceCents > 0
                ? 'text-emerald-700'
                : b.balanceCents < 0
                  ? 'text-rose-700'
                  : 'text-slate-600';

            return (
              <article
                key={traveler.id}
                className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 flex flex-col"
              >
                {/* Top Identity Row */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="h-11 w-11 rounded-full text-sm font-semibold text-white flex items-center justify-center shrink-0"
                      style={{ backgroundColor: traveler.accentColor }}
                      aria-hidden="true"
                    >
                      {getInitials(traveler.name)}
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-base font-semibold text-[#0f1e36] truncate">
                        {traveler.name}
                      </h2>
                      <p className="text-xs text-slate-500">
                        {b.expenseCount} {b.expenseCount === 1 ? 'expense' : 'expenses'} paid
                        <span aria-hidden="true"> · </span>
                        <span className={`font-medium ${balanceTextColor}`}>
                          {statusText}
                        </span>
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRemoveTraveler(traveler)}
                    aria-label={`Remove ${traveler.name}`}
                    className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Paid / Share / Balance hairline metrics grid (no nested cards) */}
                <div className="mt-5 grid grid-cols-3 gap-3 pt-4 border-t border-slate-100">
                  <div>
                    <p className="text-xs text-slate-500">Paid</p>
                    <p className="mt-1 tabular-nums-mono text-sm sm:text-base font-semibold text-[#0f1e36]">
                      {formatMoney(b.paid, tripMeta.currencyCode)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Fair Share</p>
                    <p className="mt-1 tabular-nums-mono text-sm sm:text-base font-semibold text-slate-700">
                      {formatMoney(b.share, tripMeta.currencyCode)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500">Balance</p>
                    <p className={`mt-1 tabular-nums-mono text-sm sm:text-base font-semibold ${balanceTextColor}`}>
                      {formatMoney(b.balance, tripMeta.currencyCode, true)}
                    </p>
                  </div>
                </div>

                {/* Action Strip */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenAddExpenseForTraveler(traveler.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    Log Expense
                  </button>

                  {paidExpenses.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => toggleExpand(traveler.id)}
                      aria-expanded={isExpanded}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-[#0f1e36] whitespace-nowrap"
                    >
                      {isExpanded ? 'Hide' : 'View'} Paid ({paidExpenses.length})
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400">No expenses paid</span>
                  )}
                </div>

                {/* Expandable Expense History */}
                {isExpanded && paidExpenses.length > 0 ? (
                  <ul className="mt-3 pt-2 border-t border-slate-100 divide-y divide-slate-100 text-xs">
                    {paidExpenses.map((exp) => (
                      <li key={exp.id} className="flex items-center justify-between gap-3 py-2">
                        <div className="min-w-0">
                          <p className="font-medium text-slate-800 truncate">{exp.title}</p>
                          <p className="text-slate-500">{formatDisplayDate(exp.date)}</p>
                        </div>
                        <span className="tabular-nums-mono font-medium text-[#0f1e36] shrink-0">
                          {formatMoney(exp.amount, tripMeta.currencyCode)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
