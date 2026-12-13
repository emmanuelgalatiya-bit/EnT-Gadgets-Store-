import { Printer, X } from 'lucide-react';
import { formatMwk, PAYMENT_METHOD_LABELS } from '../lib/validation';
import type { Sale, SaleItem, StoreProfile } from '../types/pos';

interface ReceiptModalProps {
  sale: Sale;
  items: SaleItem[];
  storeProfile: StoreProfile | null;
  loadingItems?: boolean;
  onClose: () => void;
}

export function ReceiptModal({
  sale,
  items,
  storeProfile,
  loadingItems = false,
  onClose,
}: ReceiptModalProps) {
  const saleDate = sale.createdAt ? sale.createdAt.toDate() : new Date();
  const formattedDate = saleDate.toLocaleString('en-MW', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
          <h2 id="receipt-modal-title" className="text-base font-semibold text-slate-900">
            Sale Receipt · {sale.receiptNumber}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
            aria-label="Close receipt"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div id="printable-receipt" className="p-6 overflow-y-auto space-y-4 text-sm">
          <div className="text-center space-y-1 border-b border-dashed border-slate-300 pb-4">
            <p className="text-base font-bold text-slate-900">
              {storeProfile?.storeName || 'Nsika Mobile Accessories'}
            </p>
            <p className="text-xs text-slate-600">
              {storeProfile?.location || 'Lilongwe, Malawi'}
            </p>
            {storeProfile?.phone && (
              <p className="text-xs text-slate-600 font-mono tabular-nums">
                Tel: {storeProfile.phone}
              </p>
            )}
          </div>

          <div className="space-y-1 text-xs text-slate-600 border-b border-dashed border-slate-300 pb-3">
            <div className="flex justify-between">
              <span>Receipt No.</span>
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {sale.receiptNumber}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Date</span>
              <span className="tabular-nums text-slate-900">{formattedDate}</span>
            </div>
            <div className="flex justify-between">
              <span>Payment</span>
              <span className="text-slate-900 font-medium">
                {PAYMENT_METHOD_LABELS[sale.paymentMethod]}
              </span>
            </div>
            {sale.paymentRef && (
              <div className="flex justify-between">
                <span>Reference</span>
                <span className="font-mono text-slate-900">{sale.paymentRef}</span>
              </div>
            )}
            {sale.customerName && (
              <div className="flex justify-between">
                <span>Customer</span>
                <span className="text-slate-900">{sale.customerName}</span>
              </div>
            )}
            {sale.status === 'voided' && (
              <div className="flex justify-between text-red-700 font-semibold pt-1">
                <span>Status</span>
                <span>VOIDED (Stock Restored)</span>
              </div>
            )}
          </div>

          <div className="space-y-2 border-b border-dashed border-slate-300 pb-3">
            <div className="flex justify-between text-xs font-medium text-slate-500">
              <span>Item</span>
              <span>Amount</span>
            </div>
            {loadingItems ? (
              <p className="text-xs text-slate-500 py-2">Loading itemized lines...</p>
            ) : items.length === 0 ? (
              <p className="text-xs text-slate-700 py-1">{sale.itemsSummary}</p>
            ) : (
              items.map((item) => (
                <div key={item.id} className="flex justify-between items-start gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 truncate">{item.productName}</p>
                    <p className="text-slate-500 font-mono tabular-nums">
                      {item.quantity} × {formatMwk(item.unitPriceMwk)}
                    </p>
                  </div>
                  <span className="font-mono tabular-nums font-medium text-slate-900 shrink-0">
                    {formatMwk(item.lineTotalMwk)}
                  </span>
                </div>
              ))
            )}
          </div>

          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">{formatMwk(sale.subtotalMwk)}</span>
            </div>
            {sale.discountMwk > 0 && (
              <div className="flex justify-between text-slate-600">
                <span>Discount</span>
                <span className="font-mono tabular-nums">-{formatMwk(sale.discountMwk)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-bold text-slate-900 pt-1 border-t border-slate-200">
              <span>Total Paid</span>
              <span className="font-mono tabular-nums">{formatMwk(sale.totalMwk)}</span>
            </div>
            {sale.paymentMethod === 'cash' && (
              <>
                <div className="flex justify-between text-slate-600">
                  <span>Cash Tendered</span>
                  <span className="font-mono tabular-nums">
                    {formatMwk(sale.amountTenderedMwk)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-900 font-medium">
                  <span>Change Due</span>
                  <span className="font-mono tabular-nums">{formatMwk(sale.changeDueMwk)}</span>
                </div>
              </>
            )}
          </div>

          {storeProfile?.receiptFooter && (
            <p className="text-center text-xs text-slate-500 pt-3 border-t border-dashed border-slate-300">
              {storeProfile.receiptFooter}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 px-5 py-3.5 border-t border-slate-200 bg-slate-50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Done
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4" />
            Print Receipt
          </button>
        </div>
      </div>
    </div>
  );
}
