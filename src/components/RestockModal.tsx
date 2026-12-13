import React, { useState } from 'react';
import { X } from 'lucide-react';
import { FIELD_LIMITS } from '../lib/validation';
import type { Product, StockMovementType } from '../types/pos';

interface RestockModalProps {
  product: Product;
  onConfirm: (
    quantityDelta: number,
    type: Extract<StockMovementType, 'restock' | 'adjustment'>,
    note: string,
  ) => Promise<void>;
  onClose: () => void;
}

export function RestockModal({ product, onConfirm, onClose }: RestockModalProps) {
  const [mode, setMode] = useState<'restock' | 'deduct'>('restock');
  const [quantity, setQuantity] = useState('10');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const qtyNum = Math.max(0, Math.floor(Number(quantity) || 0));
  const delta = mode === 'restock' ? qtyNum : -qtyNum;
  const resultingStock = product.stockQty + delta;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (qtyNum <= 0) {
      setError('Enter a quantity greater than zero.');
      return;
    }
    if (resultingStock < 0) {
      setError(`Cannot deduct ${qtyNum} units when only ${product.stockQty} are in stock.`);
      return;
    }

    setSaving(true);
    try {
      await onConfirm(
        delta,
        mode === 'restock' ? 'restock' : 'adjustment',
        note.trim() || (mode === 'restock' ? 'Supplier restock' : 'Manual stock count adjustment'),
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update stock.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="restock-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="min-w-0">
            <h2 id="restock-modal-title" className="text-base font-semibold text-slate-900 truncate">
              Update Stock · {product.name}
            </h2>
            <p className="text-xs text-slate-500 font-mono">
              {product.sku} · Current stock: {product.stockQty}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
            aria-label="Close restock dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-5 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setMode('restock')}
              className={`py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                mode === 'restock'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Add Stock (+ Restock)
            </button>
            <button
              type="button"
              onClick={() => setMode('deduct')}
              className={`py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                mode === 'deduct'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Adjust (- Remove)
            </button>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-700">
              Quantity ({mode === 'restock' ? 'Units Received' : 'Units Removed'})
            </label>
            <input
              type="number"
              min={1}
              step={1}
              required
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
            />
            <div className="flex items-center gap-2 pt-1">
              {[5, 10, 20, 50].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setQuantity(String(preset))}
                  className="px-2.5 py-1 text-xs font-mono font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                >
                  {mode === 'restock' ? `+${preset}` : `-${preset}`}
                </button>
              ))}
            </div>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-700">Note / Supplier Reference</span>
            <input
              type="text"
              maxLength={FIELD_LIMITS.NOTE_MAX}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                mode === 'restock'
                  ? 'e.g. Lilongwe wholesale batch #14'
                  : 'e.g. Damaged unit write-off'
              }
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
            />
          </label>

          <div className="flex items-center justify-between px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs">
            <span className="text-slate-600">Updated Stock Level</span>
            <span className="font-mono tabular-nums font-semibold text-slate-900">
              {product.stockQty} → {resultingStock} units
              {resultingStock <= product.lowStockThreshold && resultingStock > 0
                ? ' (Still Low)'
                : ''}
            </span>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {saving ? 'Updating...' : 'Confirm Stock Update'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
