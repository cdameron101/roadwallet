/**
 * @file src/components/ExpensesView.tsx
 * @description Full interactive expense ledger with:
 *  - Live search across title, notes, category, and payer name.
 *  - Interactive segmented category filter buttons.
 *  - Traveler ("Paid By") dropdown filter and column sorting.
 *  - Edit and Delete row controls with immediate balance recalculation.
 *  - CSV download export for spreadsheet backups.
 */

import {
  ArrowUpDown,
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { CATEGORY_LIST, CATEGORY_MAP } from '../data/constants';
import {
  Expense,
  ExpenseCategory,
  Traveler,
  TripMeta,
} from '../types/roadwallet';
import { formatDisplayDate, formatMoney } from '../utils/finance';
import { exportExpensesToCsv } from '../utils/storage';
import { CategoryIcon } from './CategoryIcon';

interface ExpensesViewProps {
  tripMeta: TripMeta;
  travelers: Traveler[];
  expenses: Expense[];
  onOpenAddExpense: () => void;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (expense: Expense) => void;
  onExportSuccess: () => void;
}

type SortField = 'date' | 'amount' | 'title';
type SortDirection = 'asc' | 'desc';

export function ExpensesView({
  tripMeta,
  travelers,
  expenses,
  onOpenAddExpense,
  onEditExpense,
  onDeleteExpense,
  onExportSuccess,
}: ExpensesViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ExpenseCategory | 'all'>('all');
  const [selectedPayerId, setSelectedPayerId] = useState<string>('all');
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const travelerById = useMemo(
    () => new Map(travelers.map((t) => [t.id, t])),
    [travelers],
  );

  // Toggles ascending/descending when re-clicking an active sort column.
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection(field === 'title' ? 'asc' : 'desc');
    }
  };

  // Filtered and sorted ledger entries computed declaratively.
  const filteredExpenses = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return expenses
      .filter((exp) => {
        if (selectedCategory !== 'all' && exp.category !== selectedCategory) return false;
        if (selectedPayerId !== 'all' && exp.paidById !== selectedPayerId) return false;

        if (!query) return true;
        const payerName = travelerById.get(exp.paidById)?.name.toLowerCase() ?? '';
        const catLabel = CATEGORY_MAP[exp.category].label.toLowerCase();
        return (
          exp.title.toLowerCase().includes(query) ||
          (exp.notes?.toLowerCase().includes(query) ?? false) ||
          payerName.includes(query) ||
          catLabel.includes(query)
        );
      })
      .sort((a, b) => {
        let comparison = 0;
        if (sortField === 'date') {
          comparison = a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt);
        } else if (sortField === 'amount') {
          comparison = a.amount - b.amount;
        } else {
          comparison = a.title.localeCompare(b.title);
        }
        return sortDirection === 'asc' ? comparison : -comparison;
      });
  }, [expenses, searchQuery, selectedCategory, selectedPayerId, sortField, sortDirection, travelerById]);

  const filteredTotal = useMemo(
    () => filteredExpenses.reduce((sum, exp) => sum + exp.amount, 0),
    [filteredExpenses],
  );

  const hasActiveFilters =
    searchQuery.trim().length > 0 || selectedCategory !== 'all' || selectedPayerId !== 'all';

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedPayerId('all');
  };

  const handleExportCsv = () => {
    exportExpensesToCsv(tripMeta.name, expenses, travelers, tripMeta.currencyCode);
    onExportSuccess();
  };

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0f1e36]">Expenses Ledger</h1>
          <p className="mt-1 text-sm text-slate-600">
            Search, filter, edit, or remove trip purchases. Balances recalculate instantly.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {expenses.length > 0 ? (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 rounded-lg bg-white border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0f1e36] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              Export CSV
            </button>
          ) : null}
          <button
            type="button"
            onClick={onOpenAddExpense}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add Expense
          </button>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <section className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search expenses, notes, or traveler name..."
              aria-label="Search expenses"
              className="w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-10 pr-9 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 transition-colors"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : null}
          </div>

          {/* Payer Filter */}
          <div className="flex items-center gap-2.5 shrink-0">
            <label htmlFor="payer-filter" className="text-xs font-medium text-slate-500 whitespace-nowrap">
              Paid by
            </label>
            <select
              id="payer-filter"
              value={selectedPayerId}
              onChange={(e) => setSelectedPayerId(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm text-slate-800 focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            >
              <option value="all">All Travelers</option>
              {travelers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Interactive Category Segmented Filter Buttons */}
        <div
          role="tablist"
          aria-label="Filter expenses by category"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === 'all'}
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
              selectedCategory === 'all'
                ? 'bg-[#0f1e36] text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
            }`}
          >
            All Categories
          </button>
          {CATEGORY_LIST.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                  active
                    ? 'bg-[#0f1e36] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Ledger Table */}
      <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span className="font-medium text-[#0f1e36] tabular-nums">
              {filteredExpenses.length} {filteredExpenses.length === 1 ? 'expense' : 'expenses'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Total{' '}
              <span className="tabular-nums-mono font-semibold text-[#0f1e36]">
                {formatMoney(filteredTotal, tripMeta.currencyCode)}
              </span>
            </span>
          </div>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
            >
              Clear filters
            </button>
          ) : null}
        </div>

        {expenses.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <h2 className="text-base font-semibold text-[#0f1e36]">No expenses recorded yet</h2>
            <p className="mt-1.5 text-sm text-slate-500 max-w-sm mx-auto">
              Log your first travel purchase to split costs equally across the group.
            </p>
            <button
              type="button"
              onClick={onOpenAddExpense}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 transition-colors"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Log First Expense
            </button>
          </div>
        ) : filteredExpenses.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <h2 className="text-base font-semibold text-[#0f1e36]">No matching expenses</h2>
            <p className="mt-1 text-sm text-slate-500">
              Try adjusting your search keywords or clearing active filters.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-200 transition-colors"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-medium text-slate-500 bg-slate-50/60">
                  <th className="py-3 pl-6 pr-3">
                    <button
                      type="button"
                      onClick={() => handleSort('title')}
                      className="inline-flex items-center gap-1 hover:text-[#0f1e36] transition-colors whitespace-nowrap"
                    >
                      Expense
                      <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-3 px-3 hidden lg:table-cell whitespace-nowrap">Category</th>
                  <th className="py-3 px-3 hidden sm:table-cell whitespace-nowrap">Paid By</th>
                  <th className="py-3 px-3 hidden md:table-cell">
                    <button
                      type="button"
                      onClick={() => handleSort('date')}
                      className="inline-flex items-center gap-1 hover:text-[#0f1e36] transition-colors whitespace-nowrap"
                    >
                      Date
                      <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-3 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('amount')}
                      className="inline-flex items-center gap-1 hover:text-[#0f1e36] transition-colors whitespace-nowrap"
                    >
                      Amount
                      <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-3 px-3 text-right hidden xl:table-cell whitespace-nowrap">
                    Each Share
                  </th>
                  <th className="py-3 pl-3 pr-6 text-right w-24 whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredExpenses.map((exp) => {
                  const cat = CATEGORY_MAP[exp.category];
                  const payer = travelerById.get(exp.paidById);
                  const equalShare = travelers.length > 0 ? exp.amount / travelers.length : exp.amount;

                  return (
                    <tr key={exp.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 pl-6 pr-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <span
                            className={`mt-0.5 flex h-9 w-9 items-center justify-center rounded-lg shrink-0 ${cat.softBgClass} ${cat.textClass}`}
                          >
                            <CategoryIcon category={exp.category} className="w-4 h-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900 truncate max-w-[260px]">
                              {exp.title}
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5 truncate max-w-[300px]">
                              <span className="lg:hidden">{cat.label} · </span>
                              <span className="sm:hidden">{payer?.name ?? 'Unknown'} · </span>
                              <span className="md:hidden">{formatDisplayDate(exp.date)}</span>
                              {exp.notes ? (
                                <>
                                  <span className="md:hidden"> · </span>
                                  <span>{exp.notes}</span>
                                </>
                              ) : (
                                <span className="hidden md:inline text-slate-400">
                                  No memo
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-slate-600 hidden lg:table-cell whitespace-nowrap">
                        {cat.label}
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
                      <td className="py-3.5 px-3 text-right tabular-nums-mono text-slate-500 hidden xl:table-cell whitespace-nowrap">
                        {formatMoney(equalShare, tripMeta.currencyCode)}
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
    </div>
  );
}
