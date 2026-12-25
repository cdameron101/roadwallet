/**
 * @file src/App.tsx
 * @description Root application shell and state controller for RoadWallet.
 *
 * State Architecture:
 *  - All trip data (tripMeta, travelers, expenses) lives in React state initialized
 *    from localStorage via `loadRoadWalletState()`.
 *  - Financial summary (`total`, `balances`, `settlements`, `categoryBreakdown`) is
 *    derived deterministically with `useMemo` using integer minor-unit arithmetic.
 *  - A single `useEffect` persists travelers, expenses, metadata, AND computed
 *    balances/settlements back to localStorage whenever anything changes.
 *  - Navigation uses URL hash syncing (`#overview`, `#expenses`, `#travelers`, `#balances`)
 *    so reloading any route on GitHub Pages always succeeds without server rewrites.
 */

import {
  Compass,
  LayoutDashboard,
  Plus,
  ReceiptText,
  RotateCcw,
  Scale,
  Settings2,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BalancesView } from './components/BalancesView';
import { ConfirmDialog } from './components/ConfirmDialog';
import { ExpenseFormPayload, ExpenseModal } from './components/ExpenseModal';
import { ExpensesView } from './components/ExpensesView';
import { OverviewView } from './components/OverviewView';
import { ToastContainer } from './components/ToastContainer';
import { TravelersView } from './components/TravelersView';
import { TripSettingsModal } from './components/TripSettingsModal';
import {
  createSampleTripData,
  EMPTY_TRIP_META,
  TRAVELER_COLORS,
} from './data/constants';
import {
  Expense,
  NavView,
  ToastNotification,
  Traveler,
  TripMeta,
} from './types/roadwallet';
import { calculateTripSummary, formatMoney } from './utils/finance';
import { loadRoadWalletState, saveRoadWalletState } from './utils/storage';

const VALID_VIEWS: NavView[] = ['overview', 'expenses', 'travelers', 'balances'];

/**
 * Reads initial active view from the URL hash (GitHub Pages safe).
 */
function readViewFromHash(): NavView {
  const hash = window.location.hash.replace('#', '').toLowerCase();
  return VALID_VIEWS.includes(hash as NavView) ? (hash as NavView) : 'overview';
}

/**
 * Generates a unique client-side identifier suitable for localStorage records.
 */
function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

const NAV_ITEMS: Array<{
  id: NavView;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'expenses', label: 'Expenses', icon: ReceiptText },
  { id: 'travelers', label: 'Travelers', icon: Users },
  { id: 'balances', label: 'Balances', icon: Scale },
];

export default function App() {
  // Hydrate state lazily once from localStorage.
  const [initial] = useState(() => loadRoadWalletState());

  const [tripMeta, setTripMeta] = useState<TripMeta>(initial.tripMeta);
  const [travelers, setTravelers] = useState<Traveler[]>(initial.travelers);
  const [expenses, setExpenses] = useState<Expense[]>(initial.expenses);
  const [activeView, setActiveView] = useState<NavView>(() => readViewFromHash());

  // Modal & dialog state
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [defaultPayerId, setDefaultPayerId] = useState<string | null>(null);
  const [tripSettingsOpen, setTripSettingsOpen] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);
  const [travelerToDelete, setTravelerToDelete] = useState<Traveler | null>(null);

  // Toast notifications
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const toastTimersRef = useRef<Map<string, number>>(new Map());

  // Cleanup pending toast timeouts on unmount.
  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  const dismissToast = useCallback((id: string) => {
    const timer = toastTimersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (type: ToastNotification['type'], message: string, detail?: string) => {
      const id = createId('toast');
      setToasts((prev) => [...prev.slice(-2), { id, type, message, detail }]);
      const timerId = window.setTimeout(() => {
        dismissToast(id);
      }, 3600);
      toastTimersRef.current.set(id, timerId);
    },
    [dismissToast],
  );

  // Reactively calculate totals, equal shares, balances, settlements, and category charts.
  const summary = useMemo(
    () => calculateTripSummary(travelers, expenses, tripMeta.currencyCode),
    [travelers, expenses, tripMeta.currencyCode],
  );

  // Persist raw data AND derived balances/settlements to localStorage on every update.
  useEffect(() => {
    saveRoadWalletState(tripMeta, travelers, expenses, summary.balances, summary.settlements);
  }, [tripMeta, travelers, expenses, summary.balances, summary.settlements]);

  // Keep URL hash synchronized so browser back/forward and refreshes stay on the active view.
  useEffect(() => {
    const onHashChange = () => setActiveView(readViewFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleNavigate = useCallback((view: NavView) => {
    setActiveView(view);
    window.location.hash = view;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // --- Traveler Actions ---
  const handleAddTraveler = useCallback(
    (rawName: string): { ok: boolean; error?: string } => {
      const name = rawName.trim();
      if (!name) {
        return { ok: false, error: 'Please enter a traveler name.' };
      }
      const exists = travelers.some(
        (t) => t.name.toLowerCase() === name.toLowerCase(),
      );
      if (exists) {
        return { ok: false, error: `${name} is already on this trip.` };
      }

      const newTraveler: Traveler = {
        id: createId('trv'),
        name,
        accentColor: TRAVELER_COLORS[travelers.length % TRAVELER_COLORS.length],
        createdAt: new Date().toISOString(),
      };

      setTravelers((prev) => [...prev, newTraveler]);
      pushToast('success', `Added ${name}`, 'Equal shares updated automatically.');
      return { ok: true };
    },
    [travelers, pushToast],
  );

  const requestRemoveTraveler = useCallback(
    (traveler: Traveler) => {
      const linkedCount = expenses.filter((e) => e.paidById === traveler.id).length;
      if (linkedCount > 0) {
        pushToast(
          'warning',
          `Cannot remove ${traveler.name}`,
          `Reassign or delete their ${linkedCount} paid ${linkedCount === 1 ? 'expense' : 'expenses'} first.`,
        );
        return;
      }
      setTravelerToDelete(traveler);
    },
    [expenses, pushToast],
  );

  const confirmRemoveTraveler = useCallback(() => {
    if (!travelerToDelete) return;
    setTravelers((prev) => prev.filter((t) => t.id !== travelerToDelete.id));
    pushToast('info', `Removed ${travelerToDelete.name}`, 'Remaining splits recalculated.');
    setTravelerToDelete(null);
  }, [travelerToDelete, pushToast]);

  // --- Expense Actions ---
  const openAddExpense = useCallback((payerId?: string) => {
    setEditingExpense(null);
    setDefaultPayerId(payerId ?? null);
    setExpenseModalOpen(true);
  }, []);

  const openEditExpense = useCallback((expense: Expense) => {
    setEditingExpense(expense);
    setDefaultPayerId(null);
    setExpenseModalOpen(true);
  }, []);

  const handleSaveExpense = useCallback(
    (payload: ExpenseFormPayload) => {
      if (payload.id) {
        setExpenses((prev) =>
          prev.map((item) =>
            item.id === payload.id
              ? {
                  ...item,
                  title: payload.title,
                  amount: payload.amount,
                  category: payload.category,
                  date: payload.date,
                  paidById: payload.paidById,
                  notes: payload.notes,
                }
              : item,
          ),
        );
        pushToast(
          'success',
          'Expense updated',
          `${payload.title} · ${formatMoney(payload.amount, tripMeta.currencyCode)}`,
        );
      } else {
        const newExpense: Expense = {
          id: createId('exp'),
          title: payload.title,
          amount: payload.amount,
          category: payload.category,
          date: payload.date,
          paidById: payload.paidById,
          notes: payload.notes,
          createdAt: new Date().toISOString(),
        };
        setExpenses((prev) => [newExpense, ...prev]);
        pushToast(
          'success',
          'Expense added',
          `${payload.title} · ${formatMoney(payload.amount, tripMeta.currencyCode)}`,
        );
      }
      setExpenseModalOpen(false);
      setEditingExpense(null);
    },
    [pushToast, tripMeta.currencyCode],
  );

  const confirmDeleteExpense = useCallback(() => {
    if (!expenseToDelete) return;
    setExpenses((prev) => prev.filter((item) => item.id !== expenseToDelete.id));
    pushToast(
      'info',
      'Expense deleted',
      `${expenseToDelete.title} removed and balances updated.`,
    );
    setExpenseToDelete(null);
  }, [expenseToDelete, pushToast]);

  // --- Trip Meta & Reset Actions ---
  const handleSaveTripMeta = useCallback(
    (nextMeta: TripMeta) => {
      setTripMeta(nextMeta);
      setTripSettingsOpen(false);
      pushToast('success', 'Trip details saved', `${nextMeta.name} (${nextMeta.currencyCode})`);
    },
    [pushToast],
  );

  const handleConfirmResetTrip = useCallback(() => {
    setTripMeta({ ...EMPTY_TRIP_META });
    setTravelers([]);
    setExpenses([]);
    setResetDialogOpen(false);
    handleNavigate('overview');
    pushToast('info', 'Trip reset complete', 'All travelers, expenses, and balances cleared.');
  }, [handleNavigate, pushToast]);

  const handleLoadSampleTrip = useCallback(() => {
    const sample = createSampleTripData();
    setTripMeta(sample.tripMeta);
    setTravelers(sample.travelers);
    setExpenses(sample.expenses);
    pushToast('success', 'Sample trip loaded', 'Pacific Coast Drive with 4 travelers.');
  }, [pushToast]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Desktop Deep Navy Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#0f1e36] text-white border-r border-white/10">
        {/* Brand Zone */}
        <div className="px-6 py-6 flex items-center gap-2.5 border-b border-white/10">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shrink-0">
            <Compass className="w-5 h-5" aria-hidden="true" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap">
            RoadWallet
          </span>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Main navigation" className="flex-1 px-3 py-5 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                  active
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-300 hover:bg-white/8 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4.5 h-4.5 shrink-0" aria-hidden="true" />
                  {item.label}
                </span>
                {item.id === 'expenses' && expenses.length > 0 ? (
                  <span
                    className={`tabular-nums text-xs ${
                      active ? 'text-emerald-100' : 'text-slate-400'
                    }`}
                  >
                    {expenses.length}
                  </span>
                ) : null}
                {item.id === 'travelers' && travelers.length > 0 ? (
                  <span
                    className={`tabular-nums text-xs ${
                      active ? 'text-emerald-100' : 'text-slate-400'
                    }`}
                  >
                    {travelers.length}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        {/* Active Trip Total Readout + Utility Actions */}
        <div className="px-4 py-4 border-t border-white/10 space-y-3">
          <div className="px-2">
            <p className="text-[11px] font-medium text-slate-400">Active Trip Total</p>
            <p className="mt-0.5 tabular-nums-mono text-xl font-semibold text-white">
              {formatMoney(summary.total, tripMeta.currencyCode)}
            </p>
            <p className="text-xs text-slate-400 truncate mt-0.5">{tripMeta.name}</p>
          </div>

          <div className="space-y-1">
            <button
              type="button"
              onClick={() => setTripSettingsOpen(true)}
              className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-300 hover:bg-white/8 hover:text-white transition-colors whitespace-nowrap"
            >
              <Settings2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              Trip Settings
            </button>
            <button
              type="button"
              onClick={() => setResetDialogOpen(true)}
              className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/15 hover:text-rose-200 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              Reset Trip
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Compact Top Header (<= 56px to stay well under 15% mobile sticky cap) */}
      <header className="lg:hidden sticky top-0 z-30 h-14 bg-[#0f1e36] text-white px-4 flex items-center justify-between gap-3 border-b border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white shrink-0">
            <Compass className="w-4 h-4" aria-hidden="true" />
          </span>
          <span className="font-display text-base font-bold tracking-tight whitespace-nowrap truncate">
            RoadWallet
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setTripSettingsOpen(true)}
            aria-label="Trip settings"
            className="rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
          >
            <Settings2 className="w-4.5 h-4.5" />
          </button>
          <button
            type="button"
            onClick={() => setResetDialogOpen(true)}
            aria-label="Reset trip"
            className="rounded-lg p-2 text-rose-300 hover:bg-rose-500/20 hover:text-rose-200 transition-colors"
          >
            <RotateCcw className="w-4.5 h-4.5" />
          </button>
          <button
            type="button"
            onClick={() => openAddExpense()}
            aria-label="Add expense"
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Add
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-64 pb-20 lg:pb-10">
        <div className="mx-auto w-full max-w-[1220px] px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          {activeView === 'overview' ? (
            <OverviewView
              tripMeta={tripMeta}
              travelers={travelers}
              expenses={expenses}
              summary={summary}
              onNavigate={handleNavigate}
              onOpenAddExpense={() => openAddExpense()}
              onEditExpense={openEditExpense}
              onDeleteExpense={setExpenseToDelete}
              onOpenEditTrip={() => setTripSettingsOpen(true)}
              onLoadSampleTrip={handleLoadSampleTrip}
            />
          ) : null}

          {activeView === 'expenses' ? (
            <ExpensesView
              tripMeta={tripMeta}
              travelers={travelers}
              expenses={expenses}
              onOpenAddExpense={() => openAddExpense()}
              onEditExpense={openEditExpense}
              onDeleteExpense={setExpenseToDelete}
              onExportSuccess={() =>
                pushToast('success', 'CSV exported', 'Expense ledger downloaded.')
              }
            />
          ) : null}

          {activeView === 'travelers' ? (
            <TravelersView
              tripMeta={tripMeta}
              travelers={travelers}
              expenses={expenses}
              summary={summary}
              onAddTraveler={handleAddTraveler}
              onRemoveTraveler={requestRemoveTraveler}
              onOpenAddExpenseForTraveler={(payerId) => openAddExpense(payerId)}
            />
          ) : null}

          {activeView === 'balances' ? (
            <BalancesView
              tripMeta={tripMeta}
              summary={summary}
              onOpenAddExpense={() => openAddExpense()}
              onCopiedSummary={() =>
                pushToast('success', 'Copied to clipboard', 'Payment plan ready to share.')
              }
            />
          ) : null}

          {/* Quiet Footer */}
          <footer className="mt-10 pt-5 border-t border-slate-200 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs text-slate-500">
            <p>RoadWallet · Data saved privately in this browser</p>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setTripSettingsOpen(true)}
                className="hover:text-[#0f1e36] transition-colors"
              >
                Trip Settings
              </button>
              <button
                type="button"
                onClick={() => setResetDialogOpen(true)}
                className="hover:text-rose-700 transition-colors"
              >
                Reset Trip
              </button>
            </div>
          </footer>
        </div>
      </main>

      {/* Mobile Compact Bottom Tab Navigation (<= 60px) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-[60px] bg-white border-t border-slate-200 grid grid-cols-4"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                active ? 'text-emerald-700' : 'text-slate-500 hover:text-[#0f1e36]'
              }`}
            >
              <Icon className="w-4.5 h-4.5" aria-hidden="true" />
              <span className="leading-none">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Modals & Confirmation Dialogs */}
      <ExpenseModal
        isOpen={expenseModalOpen}
        editingExpense={editingExpense}
        defaultPayerId={defaultPayerId}
        travelers={travelers}
        tripMeta={tripMeta}
        onClose={() => {
          setExpenseModalOpen(false);
          setEditingExpense(null);
        }}
        onSave={handleSaveExpense}
        onGoToTravelers={() => handleNavigate('travelers')}
      />

      <TripSettingsModal
        isOpen={tripSettingsOpen}
        tripMeta={tripMeta}
        onClose={() => setTripSettingsOpen(false)}
        onSave={handleSaveTripMeta}
      />

      <ConfirmDialog
        isOpen={resetDialogOpen}
        title="Reset entire trip?"
        description="This permanently clears all travelers, expenses, and calculated balances stored in this browser. You can start fresh immediately or reload the sample trip afterward."
        confirmLabel="Reset Trip"
        onConfirm={handleConfirmResetTrip}
        onCancel={() => setResetDialogOpen(false)}
      />

      <ConfirmDialog
        isOpen={Boolean(expenseToDelete)}
        title="Delete expense?"
        description={
          expenseToDelete
            ? `Remove "${expenseToDelete.title}" (${formatMoney(
                expenseToDelete.amount,
                tripMeta.currencyCode,
              )})? All traveler balances and settlements will recalculate immediately.`
            : ''
        }
        confirmLabel="Delete Expense"
        onConfirm={confirmDeleteExpense}
        onCancel={() => setExpenseToDelete(null)}
      />

      <ConfirmDialog
        isOpen={Boolean(travelerToDelete)}
        title="Remove traveler?"
        description={
          travelerToDelete
            ? `Remove ${travelerToDelete.name} from this trip? Remaining travelers' equal shares will recalculate immediately.`
            : ''
        }
        confirmLabel="Remove Traveler"
        onConfirm={confirmRemoveTraveler}
        onCancel={() => setTravelerToDelete(null)}
      />

      {/* Toast Notification Stack */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
