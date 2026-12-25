/**
 * @file src/components/TripSettingsModal.tsx
 * @description Modal to rename the active trip, set its route description, and switch
 * the display currency across all cards, charts, and exports.
 */

import { X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { CURRENCY_OPTIONS } from '../data/constants';
import { TripMeta } from '../types/roadwallet';

interface TripSettingsModalProps {
  isOpen: boolean;
  tripMeta: TripMeta;
  onClose: () => void;
  onSave: (meta: TripMeta) => void;
}

export function TripSettingsModal({
  isOpen,
  tripMeta,
  onClose,
  onSave,
}: TripSettingsModalProps) {
  const [name, setName] = useState(tripMeta.name);
  const [route, setRoute] = useState(tripMeta.route);
  const [currencyCode, setCurrencyCode] = useState(tripMeta.currencyCode);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setName(tripMeta.name);
    setRoute(tripMeta.route);
    setCurrencyCode(tripMeta.currencyCode);
    setError(null);
  }, [isOpen, tripMeta]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Please enter a trip name.');
      return;
    }
    onSave({
      name: trimmedName,
      route: route.trim(),
      currencyCode,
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
        aria-labelledby="trip-settings-title"
        className="animate-scale-in w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h2 id="trip-settings-title" className="text-lg font-semibold text-[#0f1e36]">
            Trip Details
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close trip settings"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
          <div>
            <label htmlFor="trip-name-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Trip Name
            </label>
            <input
              id="trip-name-input"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              maxLength={60}
              placeholder="e.g., Pacific Coast Drive"
              className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          <div>
            <label htmlFor="trip-route-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Route or Subtitle <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="trip-route-input"
              type="text"
              value={route}
              onChange={(e) => setRoute(e.target.value)}
              maxLength={80}
              placeholder="e.g., San Francisco to Santa Barbara"
              className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          <div>
            <label htmlFor="trip-currency-select" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Trip Currency
            </label>
            <select
              id="trip-currency-select"
              value={currencyCode}
              onChange={(e) => setCurrencyCode(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            >
              {CURRENCY_OPTIONS.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-xs text-slate-500">
              Updates the displayed currency symbol and rounding format (amounts are not FX-converted).
            </p>
          </div>

          {error ? (
            <p role="alert" className="text-xs font-medium text-rose-700">
              {error}
            </p>
          ) : null}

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
              className="rounded-lg px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 transition-colors"
            >
              Save Details
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
