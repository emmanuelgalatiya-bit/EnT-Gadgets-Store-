import { useMemo, useState } from 'react';
import { CheckCircle2, Download, Receipt, Search, XCircle } from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import { fetchSaleItems, voidSaleAndRestoreStock } from '../lib/posService';
import { formatMwk, PAYMENT_METHOD_LABELS } from '../lib/validation';
import type { PaymentMethod, Sale, SaleItem } from '../types/pos';
import { ReceiptModal } from './ReceiptModal';

export function SalesHistoryView() {
  const { user, sales, storeProfile } = useFirebase();

  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState<'all' | PaymentMethod>('all');
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [selectedItems, setSelectedItems] = useState<SaleItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [confirmVoidId, setConfirmVoidId] = useState<string | null>(null);
  const [voidingId, setVoidingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const filteredSales = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sales.filter((s) => {
      if (methodFilter !== 'all' && s.paymentMethod !== methodFilter) return false;
      if (!q) return true;
      return (
        s.receiptNumber.toLowerCase().includes(q) ||
        s.itemsSummary.toLowerCase().includes(q) ||
        s.customerName.toLowerCase().includes(q) ||
        s.paymentRef.toLowerCase().includes(q)
      );
    });
  }, [sales, methodFilter, search]);

  const totals = useMemo(() => {
    let grossMwk = 0;
    let profitMwk = 0;
    let completedCount = 0;

    for (const s of filteredSales) {
      if (s.status !== 'completed') continue;
      grossMwk += s.totalMwk;
      profitMwk += s.totalMwk - s.totalCostMwk;
      completedCount += 1;
    }

    return { grossMwk, profitMwk, completedCount };
  }, [filteredSales]);

  const handleOpenReceipt = async (sale: Sale) => {
    if (!user) return;
    setSelectedSale(sale);
    setSelectedItems([]);
    setLoadingItems(true);
    try {
      const items = await fetchSaleItems(user.uid, sale.id);
      setSelectedItems(items);
    } finally {
      setLoadingItems(false);
    }
  };

  const handleVoidSale = async (sale: Sale) => {
    if (!user) return;
    setActionError(null);
    setVoidingId(sale.id);
    try {
      await voidSaleAndRestoreStock(user.uid, sale);
      setConfirmVoidId(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to void receipt.');
    } finally {
      setVoidingId(null);
    }
  };

  const handleExportCsv = () => {
    const header = [
      'Receipt Number',
      'Date',
      'Status',
      'Payment Method',
      'Payment Ref',
      'Customer',
      'Items',
      'Subtotal MWK',
      'Discount MWK',
      'Total MWK',
      'Cost MWK',
    ];
    const rows = filteredSales.map((s) => {
      const dateStr = s.createdAt ? s.createdAt.toDate().toISOString() : '';
      return [
        s.receiptNumber,
        dateStr,
        s.status,
        PAYMENT_METHOD_LABELS[s.paymentMethod],
        s.paymentRef,
        s.customerName || 'Walk-in',
        `"${s.itemsSummary.replace(/"/g, '""')}"`,
        s.subtotalMwk,
        s.discountMwk,
        s.totalMwk,
        s.totalCostMwk,
      ].join(',');
    });
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nsika-sales-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 bg-white border border-slate-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-4 space-y-1">
          <p className="text-xs font-medium text-slate-500">Completed Sales</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900">
            {totals.completedCount}
          </p>
          <p className="text-xs text-slate-500">Matching current filter</p>
        </div>
        <div className="p-4 space-y-1">
          <p className="text-xs font-medium text-slate-500">Gross Revenue (MWK)</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900">
            {formatMwk(totals.grossMwk)}
          </p>
          <p className="text-xs text-slate-500">Completed receipts only</p>
        </div>
        <div className="p-4 space-y-1">
          <p className="text-xs font-medium text-slate-500">Estimated Gross Profit</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-emerald-700">
            {formatMwk(totals.profitMwk)}
          </p>
          <p className="text-xs text-slate-500">After accessory unit cost</p>
        </div>
      </div>

      {actionError && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
          {actionError}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search receipt #, item, or payment reference..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-emerald-700"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'cash', label: 'Cash' },
                  { id: 'airtel_money', label: 'Airtel Money' },
                  { id: 'tnm_mpamba', label: 'Mpamba' },
                  { id: 'card', label: 'Card' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMethodFilter(opt.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    methodFilter === opt.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={filteredSales.length === 0}
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Download CSV
            </button>
          </div>
        </div>

        {filteredSales.length === 0 ? (
          <div className="p-10 text-center space-y-1.5">
            <p className="text-sm font-medium text-slate-900">No sales recorded yet</p>
            <p className="text-xs text-slate-500">
              Completed checkouts from the POS Register will appear here with printable receipts.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-4">Receipt</th>
                  <th className="py-2.5 px-4">Date &amp; Time</th>
                  <th className="py-2.5 px-4">Items Sold</th>
                  <th className="py-2.5 px-4">Payment</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Total (MWK)</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSales.map((sale) => {
                  const dt = sale.createdAt ? sale.createdAt.toDate() : null;
                  const isVoided = sale.status === 'voided';
                  return (
                    <tr key={sale.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                        {sale.receiptNumber}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {dt
                          ? dt.toLocaleString('en-MW', { dateStyle: 'short', timeStyle: 'short' })
                          : 'Just now'}
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        <p className="text-xs text-slate-900 truncate">{sale.itemsSummary}</p>
                        {sale.customerName && (
                          <p className="text-xs text-slate-500 truncate">{sale.customerName}</p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                        <span>{PAYMENT_METHOD_LABELS[sale.paymentMethod]}</span>
                        {sale.paymentRef && (
                          <span className="block font-mono text-slate-500">{sale.paymentRef}</span>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {isVoided ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
                            <XCircle className="w-3.5 h-3.5 shrink-0" />
                            Voided
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            Completed
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        {formatMwk(sale.totalMwk)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleOpenReceipt(sale)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                          >
                            <Receipt className="w-3 h-3" />
                            Receipt
                          </button>
                          {!isVoided &&
                            (confirmVoidId === sale.id ? (
                              <button
                                type="button"
                                disabled={voidingId === sale.id}
                                onClick={() => void handleVoidSale(sale)}
                                className="px-2.5 py-1 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-md transition-colors"
                              >
                                {voidingId === sale.id ? 'Voiding...' : 'Confirm Void'}
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmVoidId(sale.id)}
                                className="px-2 py-1 text-xs font-medium text-slate-500 hover:text-red-700 transition-colors"
                              >
                                Void
                              </button>
                            ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedSale && (
        <ReceiptModal
          sale={selectedSale}
          items={selectedItems}
          loadingItems={loadingItems}
          storeProfile={storeProfile}
          onClose={() => setSelectedSale(null)}
        />
      )}
    </div>
  );
}
