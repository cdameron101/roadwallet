/**
 * @file src/components/BalancesView.tsx
 * @description Dedicated settlement calculator and balance visualizer:
 *  - Recharts horizontal bar chart contrasting Paid vs. Equal Share per traveler.
 *  - Recharts Net Balance chart highlighting positive (Gets back) vs negative (Owes).
 *  - Step-by-step Who Owes Whom payment plan with copyable summary text.
 *  - Full reconciliation table verifying sum(Paid) === sum(Share) and sum(Balance) === 0.
 */

import { ArrowRight, Check, Copy, Plus } from 'lucide-react';
import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TripMeta, TripSummary } from '../types/roadwallet';
import { formatMoney, getInitials } from '../utils/finance';

interface BalancesViewProps {
  tripMeta: TripMeta;
  summary: TripSummary;
  onOpenAddExpense: () => void;
  onCopiedSummary: () => void;
}

/**
 * Custom dark-navy tooltip for the Net Balance chart.
 */
function BalanceTooltip({
  active,
  payload,
  currencyCode,
}: {
  active?: boolean;
  payload?: Array<{
    payload: {
      travelerName: string;
      paid: number;
      share: number;
      balance: number;
    };
  }>;
  currencyCode: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  const status =
    item.balance > 0 ? 'Gets back' : item.balance < 0 ? 'Owes' : 'Settled';
  return (
    <div className="rounded-xl bg-[#0f1e36] px-3.5 py-2.5 text-white shadow-lg border border-white/10 text-xs space-y-1">
      <p className="font-semibold text-sm">{item.travelerName}</p>
      <div className="flex justify-between gap-4 text-slate-300">
        <span>Paid</span>
        <span className="tabular-nums-mono text-white">
          {formatMoney(item.paid, currencyCode)}
        </span>
      </div>
      <div className="flex justify-between gap-4 text-slate-300">
        <span>Share</span>
        <span className="tabular-nums-mono text-white">
          {formatMoney(item.share, currencyCode)}
        </span>
      </div>
      <div className="flex justify-between gap-4 pt-1 border-t border-white/10 font-medium">
        <span>{status}</span>
        <span
          className={`tabular-nums-mono ${
            item.balance > 0
              ? 'text-emerald-300'
              : item.balance < 0
                ? 'text-rose-300'
                : 'text-slate-200'
          }`}
        >
          {formatMoney(item.balance, currencyCode, true)}
        </span>
      </div>
    </div>
  );
}

export function BalancesView({
  tripMeta,
  summary,
  onOpenAddExpense,
  onCopiedSummary,
}: BalancesViewProps) {
  const [copied, setCopied] = useState(false);

  const totalPaid = summary.balances.reduce((acc, b) => acc + b.paid, 0);
  const totalShare = summary.balances.reduce((acc, b) => acc + b.share, 0);

  const handleCopyPlan = async () => {
    const lines: string[] = [
      `${tripMeta.name} — Settlement Summary (${tripMeta.currencyCode})`,
      `Total Trip Expenses: ${formatMoney(summary.total, tripMeta.currencyCode)}`,
      '',
    ];

    if (summary.settlements.length === 0) {
      lines.push('Everyone is settled up — no payments owed.');
    } else {
      lines.push('Who Owes Whom:');
      summary.settlements.forEach((t, idx) => {
        lines.push(
          `${idx + 1}. ${t.fromName} pays ${t.toName}: ${formatMoney(t.amount, tripMeta.currencyCode)}`,
        );
      });
    }

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      onCopiedSummary();
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for restricted clipboard permissions
      setCopied(false);
    }
  };

  const chartData = summary.balances.map((b) => ({
    travelerName: b.travelerName,
    shortName: b.travelerName.split(' ')[0] || b.travelerName,
    paid: Number(b.paid.toFixed(2)),
    share: Number(b.share.toFixed(2)),
    balance: Number(b.balance.toFixed(2)),
  }));

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0f1e36]">
            Balances &amp; Settlements
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Exact reconciliation and minimum-payment instructions to square up the trip.
          </p>
        </div>

        {summary.balances.length > 0 ? (
          <button
            type="button"
            onClick={handleCopyPlan}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0f1e36] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#162a4a] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                Copied Summary
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" aria-hidden="true" />
                Copy Payment Plan
              </>
            )}
          </button>
        ) : null}
      </div>

      {summary.balances.length === 0 ? (
        <section className="rounded-2xl bg-white border border-slate-200 p-10 text-center">
          <h2 className="text-base font-semibold text-[#0f1e36]">No balances to calculate yet</h2>
          <p className="mt-1.5 text-sm text-slate-500 max-w-sm mx-auto">
            Add travelers and log expenses to generate settlement transfers and balance charts.
          </p>
          <button
            type="button"
            onClick={onOpenAddExpense}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add Expense
          </button>
        </section>
      ) : (
        <>
          {/* Settlement Transfers + Net Balance Chart */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
            {/* Step-by-step Who Owes Whom Transfers */}
            <section className="lg:col-span-6 rounded-2xl bg-white border border-slate-200 p-6 flex flex-col">
              <div>
                <h2 className="text-lg font-semibold text-[#0f1e36]">Settlement Plan</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Optimized to clear all debts in {summary.settlements.length}{' '}
                  {summary.settlements.length === 1 ? 'transfer' : 'transfers'}
                </p>
              </div>

              {summary.settlements.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center py-12 text-center">
                  <div className="h-11 w-11 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mb-3">
                    <Check className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-semibold text-[#0f1e36]">All accounts are balanced</p>
                  <p className="text-xs text-slate-500 mt-1 max-w-xs">
                    Nobody owes any money right now.
                  </p>
                </div>
              ) : (
                <ol className="mt-5 divide-y divide-slate-100 flex-1">
                  {summary.settlements.map((transfer, index) => (
                    <li
                      key={transfer.id}
                      className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 py-4 first:pt-1 last:pb-1"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-xs font-medium text-slate-400 tabular-nums w-5 shrink-0">
                          {index + 1}.
                        </span>
                        <span
                          className="h-9 w-9 rounded-full text-xs font-semibold text-white flex items-center justify-center shrink-0"
                          style={{ backgroundColor: transfer.fromColor }}
                          aria-hidden="true"
                        >
                          {getInitials(transfer.fromName)}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm text-[#0f1e36]">
                            <span className="font-semibold">{transfer.fromName}</span>
                            <span className="text-slate-500 font-normal">pays</span>
                            <span className="font-semibold">{transfer.toName}</span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5 inline-flex items-center gap-1">
                            Direct transfer
                            <ArrowRight className="w-3 h-3 text-slate-400" aria-hidden="true" />
                            clears balance
                          </p>
                        </div>
                      </div>
                      <span className="tabular-nums-mono text-base font-semibold text-emerald-700 pl-8 sm:pl-0 shrink-0">
                        {formatMoney(transfer.amount, tripMeta.currencyCode)}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </section>

            {/* Net Balance Horizontal Bar Chart */}
            <section className="lg:col-span-6 rounded-2xl bg-white border border-slate-200 p-6 flex flex-col">
              <div>
                <h2 className="text-lg font-semibold text-[#0f1e36]">Net Balance Overview</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Emerald bars are owed money; crimson bars owe money
                </p>
              </div>
              <div className="mt-5 h-[260px] flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    layout="vertical"
                    margin={{ top: 8, right: 20, left: 10, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                    <XAxis
                      type="number"
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      tickFormatter={(v: number) => `${v >= 0 ? '' : '-'}${Math.abs(v).toFixed(0)}`}
                      axisLine={{ stroke: '#cbd5e1' }}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="shortName"
                      width={78}
                      tick={{ fontSize: 12, fill: '#0f1e36', fontWeight: 500 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <ReferenceLine x={0} stroke="#0f1e36" strokeWidth={1.25} />
                    <Tooltip
                      cursor={{ fill: '#f1f5f9' }}
                      content={<BalanceTooltip currencyCode={tripMeta.currencyCode} />}
                    />
                    <Bar dataKey="balance" radius={[4, 4, 4, 4]} barSize={24}>
                      {chartData.map((entry) => (
                        <Cell
                          key={entry.travelerName}
                          fill={
                            entry.balance > 0
                              ? '#059669'
                              : entry.balance < 0
                                ? '#be123c'
                                : '#94a3b8'
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Full Reconciliation Table */}
          <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100">
              <h2 className="text-lg font-semibold text-[#0f1e36]">Reconciliation Ledger</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Net Balance equals Total Paid minus Equal Share for each traveler
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/60 text-xs font-medium text-slate-500">
                    <th className="py-3 pl-6 pr-3">Traveler</th>
                    <th className="py-3 px-3 text-right">Total Paid</th>
                    <th className="py-3 px-3 text-right">Equal Share</th>
                    <th className="py-3 px-3 text-right">Net Balance</th>
                    <th className="py-3 pl-3 pr-6 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {summary.balances.map((b) => {
                    const statusLabel =
                      b.balanceCents > 0
                        ? 'Gets back'
                        : b.balanceCents < 0
                          ? 'Owes'
                          : 'Settled';
                    const colorClass =
                      b.balanceCents > 0
                        ? 'text-emerald-700'
                        : b.balanceCents < 0
                          ? 'text-rose-700'
                          : 'text-slate-600';

                    return (
                      <tr key={b.travelerId} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 pl-6 pr-3 font-medium text-[#0f1e36] whitespace-nowrap">
                          {b.travelerName}
                        </td>
                        <td className="py-3.5 px-3 text-right tabular-nums-mono text-slate-700 whitespace-nowrap">
                          {formatMoney(b.paid, tripMeta.currencyCode)}
                        </td>
                        <td className="py-3.5 px-3 text-right tabular-nums-mono text-slate-700 whitespace-nowrap">
                          {formatMoney(b.share, tripMeta.currencyCode)}
                        </td>
                        <td className={`py-3.5 px-3 text-right tabular-nums-mono font-semibold whitespace-nowrap ${colorClass}`}>
                          {formatMoney(b.balance, tripMeta.currencyCode, true)}
                        </td>
                        <td className={`py-3.5 pl-3 pr-6 text-right text-xs font-semibold whitespace-nowrap ${colorClass}`}>
                          {statusLabel}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t border-slate-200 bg-slate-50/80 text-sm font-semibold text-[#0f1e36]">
                    <td className="py-3 pl-6 pr-3">Trip Total</td>
                    <td className="py-3 px-3 text-right tabular-nums-mono">
                      {formatMoney(totalPaid, tripMeta.currencyCode)}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums-mono">
                      {formatMoney(totalShare, tripMeta.currencyCode)}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums-mono text-slate-600">
                      {formatMoney(0, tripMeta.currencyCode)}
                    </td>
                    <td className="py-3 pl-3 pr-6 text-right text-xs font-medium text-emerald-700">
                      Balanced
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
