/**
 * @file src/components/ExpenseModal.tsx
 * @description Accessible modal form for both adding new expenses and editing existing ones.
 * Features:
 *  - Inline validation for name, positive numeric amount, category, date, and payer.
 *  - Live preview of each traveler's equal share as the user types an amount.
 *  - Quick inline link to add a traveler if the trip currently has none.
 *  - Escape-key closing and backdrop click dismissal.
 */

import { X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { CATEGORY_LIST } from '../data/constants';
import {
  Expense,
  ExpenseCategory,
  Traveler,
  TripMeta,
} from '../types/roadwallet';
import { formatMoney, getCurrencyMeta, getTodayIsoDate } from '../utils/finance';

export interface ExpenseFormPayload {
  id?: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  date: string;
  paidById: string;
  notes?: string;
}

interface ExpenseModalProps {
  isOpen: boolean;
  editingExpense: Expense | null;
  defaultPayerId?: string | null;
  travelers: Traveler[];
  tripMeta: TripMeta;
  onClose: () => void;
  onSave: (payload: ExpenseFormPayload) => void;
  onGoToTravelers: () => void;
}

export function ExpenseModal({
  isOpen,
  editingExpense,
  defaultPayerId,
  travelers,
  tripMeta,
  onClose,
  onSave,
  onGoToTravelers,
}: ExpenseModalProps) {
  const [title, setTitle] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>(ExpenseCategory.Food);
  const [date, setDate] = useState(getTodayIsoDate());
  const [paidById, setPaidById] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const currency = getCurrencyMeta(tripMeta.currencyCode);

  // Sync form fields whenever the modal opens for a new or edited record.
  useEffect(() => {
    if (!isOpen) return;
    if (editingExpense) {
      setTitle(editingExpense.title);
      setAmountInput(editingExpense.amount.toFixed(currency.decimals));
      setCategory(editingExpense.category);
      setDate(editingExpense.date);
      setPaidById(editingExpense.paidById);
      setNotes(editingExpense.notes ?? '');
    } else {
      setTitle('');
      setAmountInput('');
      setCategory(ExpenseCategory.Food);
      setDate(getTodayIsoDate());
      setPaidById(
        defaultPayerId && travelers.some((t) => t.id === defaultPayerId)
          ? defaultPayerId
          : travelers[0]?.id ?? '',
      );
      setNotes('');
    }
    setError(null);
  }, [isOpen, editingExpense, defaultPayerId, travelers, currency.decimals]);

  // Allow dismissing the modal cleanly with the Escape key.
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const parsedAmount = Number.parseFloat(amountInput);
  const previewShare =
    Number.isFinite(parsedAmount) && parsedAmount > 0 && travelers.length > 0
      ? parsedAmount / travelers.length
      : null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmedTitle = title.trim();

    if (!trimmedTitle) {
      setError('Please enter an expense name.');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Please enter a valid amount greater than 0.');
      return;
    }
    if (!date) {
      setError('Please choose a valid expense date.');
      return;
    }
    if (!paidById || !travelers.some((t) => t.id === paidById)) {
      setError('Please select the traveler who paid for this expense.');
      return;
    }

    onSave({
      id: editingExpense?.id,
      title: trimmedTitle,
      amount: Number(parsedAmount.toFixed(currency.decimals)),
      category,
      date,
      paidById,
      notes: notes.trim() || undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#091322]/60 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="expense-modal-title"
        className="animate-scale-in w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h2 id="expense-modal-title" className="text-lg font-semibold text-[#0f1e36]">
              {editingExpense ? 'Edit Expense' : 'Log Travel Expense'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Split equally across {travelers.length}{' '}
              {travelers.length === 1 ? 'traveler' : 'travelers'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {travelers.length === 0 ? (
          <div className="p-6 text-center space-y-4">
            <p className="text-sm text-slate-700 font-medium">
              Add at least one traveler before logging expenses.
            </p>
            <p className="text-xs text-slate-500">
              RoadWallet needs to know who paid and how many people are sharing each cost.
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToTravelers();
                }}
                className="rounded-lg px-4 py-2 text-sm font-semibold text-white bg-[#0f1e36] hover:bg-[#162a4a] transition-colors"
              >
                Go to Travelers
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
            {/* Expense Name */}
            <div>
              <label
                htmlFor="expense-title"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Expense Name
              </label>
              <input
                id="expense-title"
                type="text"
                autoFocus
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="e.g., Harbor seafood dinner"
                maxLength={80}
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>

            {/* Amount & Date Row */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="expense-amount"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Amount ({tripMeta.currencyCode})
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-medium text-slate-500">
                    {currency.symbol}
                  </span>
                  <input
                    id="expense-amount"
                    type="number"
                    inputMode="decimal"
                    min="0.01"
                    step={currency.decimals === 0 ? '1' : '0.01'}
                    value={amountInput}
                    onChange={(e) => {
                      setAmountInput(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder={currency.decimals === 0 ? '2500' : '0.00'}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-10 pr-3.5 py-2.5 text-sm tabular-nums-mono text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="expense-date"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Date
                </label>
                <input
                  id="expense-date"
                  type="date"
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    if (error) setError(null);
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>
            </div>

            {/* Category & Paid By Row */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="expense-category"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Category
                </label>
                <select
                  id="expense-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                >
                  {CATEGORY_LIST.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="expense-payer"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Paid By
                </label>
                <select
                  id="expense-payer"
                  value={paidById}
                  onChange={(e) => setPaidById(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                >
                  {travelers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Optional Notes */}
            <div>
              <label
                htmlFor="expense-notes"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Notes <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="expense-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Receipt details, reservation number, or tip info"
                maxLength={120}
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>

            {/* Live Split Calculation Preview */}
            {previewShare !== null ? (
              <div className="flex items-center justify-between rounded-xl bg-emerald-50/80 border border-emerald-200/70 px-4 py-2.5 text-xs">
                <span className="font-medium text-emerald-900">
                  Equal split ({travelers.length}{' '}
                  {travelers.length === 1 ? 'person' : 'people'})
                </span>
                <span className="tabular-nums-mono font-semibold text-emerald-800">
                  {formatMoney(previewShare, tripMeta.currencyCode)} each
                </span>
              </div>
            ) : null}

            {error ? (
              <p role="alert" className="text-xs font-medium text-rose-700">
                {error}
              </p>
            ) : null}

            {/* Modal Footer */}
            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                {editingExpense ? 'Save Changes' : 'Save Expense'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
