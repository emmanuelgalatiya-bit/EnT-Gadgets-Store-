import React, { useState } from 'react';
import { X } from 'lucide-react';
import { GENERATED_PRODUCT_PRESETS } from '../lib/seedData';
import { CATEGORY_LABELS, FIELD_LIMITS, sanitizeSku, validateProductInput } from '../lib/validation';
import type { Product, ProductCategory, ProductFormInput } from '../types/pos';
import { ProductImage } from './ProductImage';

interface ProductFormModalProps {
  existingProduct?: Product | null;
  onSave: (input: ProductFormInput) => Promise<void>;
  onClose: () => void;
}

export function ProductFormModal({ existingProduct, onSave, onClose }: ProductFormModalProps) {
  const [sku, setSku] = useState(existingProduct?.sku ?? '');
  const [name, setName] = useState(existingProduct?.name ?? '');
  const [category, setCategory] = useState<ProductCategory>(existingProduct?.category ?? 'cases');
  const [compatibleModel, setCompatibleModel] = useState(existingProduct?.compatibleModel ?? '');
  const [costPriceMwk, setCostPriceMwk] = useState(
    existingProduct ? String(existingProduct.costPriceMwk) : '',
  );
  const [sellingPriceMwk, setSellingPriceMwk] = useState(
    existingProduct ? String(existingProduct.sellingPriceMwk) : '',
  );
  const [stockQty, setStockQty] = useState(existingProduct ? String(existingProduct.stockQty) : '10');
  const [lowStockThreshold, setLowStockThreshold] = useState(
    existingProduct ? String(existingProduct.lowStockThreshold) : '5',
  );
  const [imageUrl, setImageUrl] = useState(
    existingProduct?.imageUrl ?? GENERATED_PRODUCT_PRESETS[0].imageUrl,
  );
  const [active, setActive] = useState(existingProduct?.active ?? true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const parsedCost = Number(costPriceMwk) || 0;
  const parsedSell = Number(sellingPriceMwk) || 0;
  const marginPct =
    parsedSell > 0 ? Math.round(((parsedSell - parsedCost) / parsedSell) * 100) : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const payload: ProductFormInput = {
      sku: sanitizeSku(sku),
      name: name.trim(),
      category,
      compatibleModel: compatibleModel.trim(),
      costPriceMwk: Math.round(Number(costPriceMwk) || 0),
      sellingPriceMwk: Math.round(Number(sellingPriceMwk) || 0),
      stockQty: Math.floor(Number(stockQty) || 0),
      lowStockThreshold: Math.floor(Number(lowStockThreshold) || 0),
      imageUrl: imageUrl.trim(),
      active,
    };

    const check = validateProductInput(payload);
    if (!check.valid) {
      setError(check.error || 'Please check the product details.');
      return;
    }

    setSaving(true);
    try {
      await onSave(payload);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-form-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-xl w-full overflow-hidden flex flex-col max-h-[92vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 id="product-form-title" className="text-base font-semibold text-slate-900">
            {existingProduct ? 'Edit Accessory SKU' : 'Add Accessory to Inventory'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-6 overflow-y-auto space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">SKU Code</span>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.SKU_MAX}
                value={sku}
                onChange={(e) => setSku(e.target.value.toUpperCase())}
                placeholder="e.g. CASE-IP15-BLK"
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
              >
                {(Object.keys(CATEGORY_LABELS) as ProductCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-700">Accessory Name</span>
            <input
              type="text"
              required
              maxLength={FIELD_LIMITS.NAME_MAX}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. MagSafe Matte Silicone Case"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-700">
              Compatible Phone Model / Charger Spec
            </span>
            <input
              type="text"
              required
              maxLength={FIELD_LIMITS.MODEL_MAX}
              value={compatibleModel}
              onChange={(e) => setCompatibleModel(e.target.value)}
              placeholder="e.g. iPhone 15 Pro, Samsung A55, or 65W Type-G UK Plug"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
            />
          </label>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Cost (MWK)</span>
              <input
                type="number"
                min={0}
                step={50}
                required
                value={costPriceMwk}
                onChange={(e) => setCostPriceMwk(e.target.value)}
                placeholder="9500"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Selling (MWK)</span>
              <input
                type="number"
                min={1}
                step={50}
                required
                value={sellingPriceMwk}
                onChange={(e) => setSellingPriceMwk(e.target.value)}
                placeholder="18500"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Stock Qty</span>
              <input
                type="number"
                min={0}
                step={1}
                required
                value={stockQty}
                onChange={(e) => setStockQty(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Low Alert At</span>
              <input
                type="number"
                min={0}
                step={1}
                required
                value={lowStockThreshold}
                onChange={(e) => setLowStockThreshold(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
              />
            </label>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5">
            <span>Estimated Gross Margin</span>
            <span className="font-mono tabular-nums font-semibold text-slate-900">
              {marginPct}% ({parsedSell - parsedCost >= 0 ? '+' : ''}
              {Math.round(parsedSell - parsedCost).toLocaleString('en-US')} MWK / unit)
            </span>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-medium text-slate-700 block">Product Photo</span>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {GENERATED_PRODUCT_PRESETS.map((preset) => {
                const selected = imageUrl === preset.imageUrl;
                return (
                  <button
                    key={preset.imageUrl}
                    type="button"
                    onClick={() => setImageUrl(preset.imageUrl)}
                    title={preset.label}
                    className={`rounded-lg overflow-hidden border transition-all ${
                      selected
                        ? 'border-emerald-700 ring-2 ring-emerald-700/20'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <ProductImage
                      src={preset.imageUrl}
                      alt={preset.label}
                      category={preset.category}
                      className="w-full aspect-[4/3]"
                    />
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => setImageUrl('')}
                className="text-xs text-slate-500 hover:text-slate-800 underline"
              >
                Use clean category icon instead
              </button>
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-700"
                />
                Show on POS Register
              </label>
            </div>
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
              {saving ? 'Saving...' : existingProduct ? 'Save Changes' : 'Add Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
