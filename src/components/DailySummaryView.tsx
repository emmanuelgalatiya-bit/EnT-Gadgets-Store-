import { useMemo } from 'react';
import { AlertTriangle, ArrowRight } from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import { CATEGORY_LABELS, formatMwk, PAYMENT_METHOD_LABELS } from '../lib/validation';
import type { PaymentMethod, ProductCategory } from '../types/pos';

interface DailySummaryViewProps {
  onNavigateLowStock: () => void;
  onNavigatePos: () => void;
}

export function DailySummaryView({ onNavigateLowStock, onNavigatePos }: DailySummaryViewProps) {
  const { products, sales, lowStockProducts, outOfStockProducts } = useFirebase();

  const todayStats = useMemo(() => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const startMs = startOfToday.getTime();

    let todayRevenueMwk = 0;
    let todayProfitMwk = 0;
    let todayUnits = 0;
    let todayCount = 0;

    const byMethod: Record<PaymentMethod, number> = {
      cash: 0,
      airtel_money: 0,
      tnm_mpamba: 0,
      card: 0,
    };

    for (const s of sales) {
      if (s.status !== 'completed') continue;
      const ms = s.createdAt ? s.createdAt.toMillis() : Date.now();
      if (ms >= startMs) {
        todayRevenueMwk += s.totalMwk;
        todayProfitMwk += s.totalMwk - s.totalCostMwk;
        todayUnits += s.itemCount;
        todayCount += 1;
        byMethod[s.paymentMethod] += s.totalMwk;
      }
    }

    return { todayRevenueMwk, todayProfitMwk, todayUnits, todayCount, byMethod };
  }, [sales]);

  const categoryBreakdown = useMemo(() => {
    const map: Record<ProductCategory, { skus: number; units: number; retailMwk: number }> = {
      cases: { skus: 0, units: 0, retailMwk: 0 },
      chargers: { skus: 0, units: 0, retailMwk: 0 },
      cables: { skus: 0, units: 0, retailMwk: 0 },
      accessories: { skus: 0, units: 0, retailMwk: 0 },
    };

    for (const p of products) {
      map[p.category].skus += 1;
      map[p.category].units += p.stockQty;
      map[p.category].retailMwk += p.sellingPriceMwk * p.stockQty;
    }

    return map;
  }, [products]);

  const urgentRestock = useMemo(
    () =>
      [...outOfStockProducts, ...lowStockProducts]
        .sort((a, b) => a.stockQty - b.stockQty)
        .slice(0, 6),
    [outOfStockProducts, lowStockProducts],
  );

  return (
    <div className="space-y-6">
      {/* Top 4 KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Today&apos;s Revenue</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900">
            {formatMwk(todayStats.todayRevenueMwk)}
          </p>
          <p className="text-xs text-slate-500 tabular-nums">
            {todayStats.todayCount} completed sale(s)
          </p>
        </div>

        <div className="p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Today&apos;s Gross Profit</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-emerald-700">
            {formatMwk(todayStats.todayProfitMwk)}
          </p>
          <p className="text-xs text-slate-500">Margin after unit cost</p>
        </div>

        <div className="p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Units Sold Today</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900">
            {todayStats.todayUnits}
          </p>
          <p className="text-xs text-slate-500">Cases, chargers &amp; cables</p>
        </div>

        <div className="p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Restock Alerts</p>
          <p
            className={`text-2xl font-bold font-mono tabular-nums ${
              urgentRestock.length > 0 ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            {outOfStockProducts.length + lowStockProducts.length}
          </p>
          <p className="text-xs text-slate-500">Items at or below minimum</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Payment Method Breakdown */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Today&apos;s Intake by Payment Method</h2>
            <button
              type="button"
              onClick={onNavigatePos}
              className="text-xs font-medium text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1"
            >
              Open Register
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {(Object.keys(todayStats.byMethod) as PaymentMethod[]).map((method) => {
              const amount = todayStats.byMethod[method];
              const pct =
                todayStats.todayRevenueMwk > 0
                  ? Math.round((amount / todayStats.todayRevenueMwk) * 100)
                  : 0;
              return (
                <div key={method} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">
                      {PAYMENT_METHOD_LABELS[method]}
                    </span>
                    <span className="font-mono tabular-nums text-slate-900 font-semibold">
                      {formatMwk(amount)}{' '}
                      <span className="text-slate-400 font-normal">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-700 rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Category Stock Summary */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">Stock Valuation by Category</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-2 pr-3">Category</th>
                  <th className="py-2 px-3 text-right">SKUs</th>
                  <th className="py-2 px-3 text-right">Units</th>
                  <th className="py-2 pl-3 text-right">Retail Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(Object.keys(categoryBreakdown) as ProductCategory[]).map((cat) => {
                  const row = categoryBreakdown[cat];
                  return (
                    <tr key={cat}>
                      <td className="py-2.5 pr-3 text-xs font-medium text-slate-900">
                        {CATEGORY_LABELS[cat]}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-600">
                        {row.skus}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-900 font-semibold">
                        {row.units}
                      </td>
                      <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-xs text-slate-900">
                        {formatMwk(row.retailMwk)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Urgent Low Stock Queue */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-700" />
            <h2 className="text-sm font-semibold text-slate-900">Priority Restock Queue</h2>
          </div>
          <button
            type="button"
            onClick={onNavigateLowStock}
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
          >
            Manage All Alerts
          </button>
        </div>

        {urgentRestock.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            No low-stock or out-of-stock phone accessories right now.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {urgentRestock.map((p) => (
              <div
                key={p.id}
                className="px-5 py-3 flex items-center justify-between gap-4 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-medium text-slate-900 truncate">{p.name}</p>
                  <p className="text-xs text-slate-500">
                    <span className="font-mono">{p.sku}</span> · {CATEGORY_LABELS[p.category]} ·{' '}
                    {p.compatibleModel}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p
                    className={`font-mono tabular-nums text-xs font-semibold ${
                      p.stockQty === 0 ? 'text-red-700' : 'text-amber-700'
                    }`}
                  >
                    {p.stockQty === 0 ? '0 left (Out of stock)' : `${p.stockQty} left`}
                  </p>
                  <p className="text-xs text-slate-400 font-mono tabular-nums">
                    Alert threshold: {p.lowStockThreshold}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
