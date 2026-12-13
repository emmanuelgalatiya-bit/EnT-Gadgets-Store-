import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownUp,
  CheckCircle2,
  PackagePlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import {
  adjustProductStock,
  createProduct,
  fetchStockMovements,
  removeProduct,
  seedStarterInventory,
  updateProduct,
} from '../lib/posService';
import { CATEGORY_LABELS, formatMwk } from '../lib/validation';
import type { Product, ProductCategory, ProductFormInput, StockMovement } from '../types/pos';
import { ProductFormModal } from './ProductFormModal';
import { ProductImage } from './ProductImage';
import { RestockModal } from './RestockModal';

interface InventoryViewProps {
  initialTab?: 'catalog' | 'low_stock' | 'ledger';
  openAddTrigger?: number;
}

export function InventoryView({ initialTab = 'catalog', openAddTrigger = 0 }: InventoryViewProps) {
  const { user, products, lowStockProducts, outOfStockProducts, loadingData, refreshStoreProfile } =
    useFirebase();

  const [tab, setTab] = useState<'catalog' | 'low_stock' | 'ledger'>(initialTab);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ProductCategory>('all');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [restockingProduct, setRestockingProduct] = useState<Product | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [loadingMovements, setLoadingMovements] = useState(false);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (openAddTrigger > 0) {
      setEditingProduct(null);
      setShowAddModal(true);
    }
  }, [openAddTrigger]);

  useEffect(() => {
    if (tab !== 'ledger' || !user) return;
    let active = true;
    setLoadingMovements(true);
    fetchStockMovements(user.uid)
      .then((rows) => {
        if (active) setMovements(rows);
      })
      .finally(() => {
        if (active) setLoadingMovements(false);
      });
    return () => {
      active = false;
    };
  }, [tab, user, products]);

  const metrics = useMemo(() => {
    let totalUnits = 0;
    let costValuationMwk = 0;
    let retailValuationMwk = 0;
    let casesCount = 0;
    let chargersCount = 0;

    for (const p of products) {
      totalUnits += p.stockQty;
      costValuationMwk += p.costPriceMwk * p.stockQty;
      retailValuationMwk += p.sellingPriceMwk * p.stockQty;
      if (p.category === 'cases') casesCount += 1;
      if (p.category === 'chargers') chargersCount += 1;
    }

    return {
      totalSkus: products.length,
      casesCount,
      chargersCount,
      totalUnits,
      costValuationMwk,
      retailValuationMwk,
      alertTotal: lowStockProducts.length + outOfStockProducts.length,
    };
  }, [products, lowStockProducts.length, outOfStockProducts.length]);

  const alertProducts = useMemo(
    () =>
      products
        .filter((p) => p.stockQty <= p.lowStockThreshold)
        .sort((a, b) => a.stockQty - b.stockQty),
    [products],
  );

  const visibleProducts = useMemo(() => {
    const base = tab === 'low_stock' ? alertProducts : products;
    const q = search.trim().toLowerCase();
    return base.filter((p) => {
      const catOk = categoryFilter === 'all' || p.category === categoryFilter;
      if (!catOk) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.compatibleModel.toLowerCase().includes(q)
      );
    });
  }, [tab, alertProducts, products, search, categoryFilter]);

  const handleSaveProduct = async (input: ProductFormInput) => {
    if (!user) return;
    if (editingProduct) {
      await updateProduct(user.uid, editingProduct, input);
    } else {
      await createProduct(user.uid, input);
    }
  };

  const handleLoadStarter = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      await seedStarterInventory(user.uid);
      await refreshStoreProfile();
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-4 space-y-1">
          <p className="text-xs font-medium text-slate-500">Tracked SKUs</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900">
            {metrics.totalSkus}
          </p>
          <p className="text-xs text-slate-500 tabular-nums">
            {metrics.casesCount} cases · {metrics.chargersCount} chargers
          </p>
        </div>

        <div className="p-4 space-y-1">
          <p className="text-xs font-medium text-slate-500">Total Stock Units</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900">
            {metrics.totalUnits.toLocaleString('en-US')}
          </p>
          <p className="text-xs text-slate-500">Ready on shelf</p>
        </div>

        <div className="p-4 space-y-1">
          <p className="text-xs font-medium text-slate-500">Inventory Value (Cost)</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900">
            {formatMwk(metrics.costValuationMwk)}
          </p>
          <p className="text-xs text-slate-500 tabular-nums">
            Retail: {formatMwk(metrics.retailValuationMwk)}
          </p>
        </div>

        <div className="p-4 space-y-1">
          <p className="text-xs font-medium text-slate-500">Low-Stock Alerts</p>
          <p
            className={`text-2xl font-bold font-mono tabular-nums ${
              metrics.alertTotal > 0 ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            {metrics.alertTotal}
          </p>
          <p className="text-xs text-slate-500 tabular-nums">
            {outOfStockProducts.length} out of stock · {lowStockProducts.length} low
          </p>
        </div>
      </div>

      {/* Sub-navigation & Primary Add Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit overflow-x-auto">
          <button
            type="button"
            onClick={() => setTab('catalog')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              tab === 'catalog'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Stock Catalog
          </button>
          <button
            type="button"
            onClick={() => setTab('low_stock')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              tab === 'low_stock'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Low Stock Alerts ({alertProducts.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('ledger')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              tab === 'ledger'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Stock Movement Ledger
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingProduct(null);
            setShowAddModal(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0 w-fit"
        >
          <Plus className="w-4 h-4" />
          Add Accessory
        </button>
      </div>

      {tab === 'ledger' ? (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Recent Stock Movements (Restocks, Sales &amp; Adjustments)
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">{movements.length} entries</span>
          </div>

          {loadingMovements ? (
            <div className="p-8 text-center text-sm text-slate-500">Loading movement log...</div>
          ) : movements.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No stock movements recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-4">Date</th>
                    <th className="py-2.5 px-4">Product</th>
                    <th className="py-2.5 px-4">Type</th>
                    <th className="py-2.5 px-4 text-right">Change</th>
                    <th className="py-2.5 px-4 text-right">Before → After</th>
                    <th className="py-2.5 px-4">Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {movements.map((mov) => {
                    const dt = mov.createdAt ? mov.createdAt.toDate() : null;
                    const typeLabel =
                      mov.type === 'restock'
                        ? 'Restock'
                        : mov.type === 'sale'
                          ? 'POS Sale'
                          : mov.type === 'void_restore'
                            ? 'Void Restore'
                            : 'Adjustment';
                    return (
                      <tr key={mov.id} className="hover:bg-slate-50/80">
                        <td className="py-2.5 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                          {dt
                            ? dt.toLocaleString('en-MW', { dateStyle: 'short', timeStyle: 'short' })
                            : 'Just now'}
                        </td>
                        <td className="py-2.5 px-4">
                          <p className="font-medium text-slate-900">{mov.productName}</p>
                          <p className="text-xs text-slate-500 font-mono">{mov.sku}</p>
                        </td>
                        <td className="py-2.5 px-4 text-xs text-slate-700 whitespace-nowrap">
                          {typeLabel}
                        </td>
                        <td
                          className={`py-2.5 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                            mov.quantityDelta > 0 ? 'text-emerald-700' : 'text-slate-700'
                          }`}
                        >
                          {mov.quantityDelta > 0 ? `+${mov.quantityDelta}` : mov.quantityDelta}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                          {mov.previousStock} → {mov.newStock}
                        </td>
                        <td className="py-2.5 px-4 text-xs text-slate-600 max-w-xs truncate">
                          {mov.note || '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by SKU, phone model, or accessory..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-emerald-700"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'cases', label: 'Cases' },
                  { id: 'chargers', label: 'Chargers' },
                  { id: 'cables', label: 'Cables' },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    categoryFilter === cat.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {loadingData ? (
            <div className="p-8 text-center text-sm text-slate-500">Loading inventory...</div>
          ) : products.length === 0 ? (
            <div className="p-10 text-center space-y-4">
              <div className="mx-auto w-11 h-11 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500">
                <PackagePlus className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-900">No inventory items yet</p>
                <p className="text-xs text-slate-500">
                  Add your first phone case or charger, or load our 8-item Malawi starter kit.
                </p>
              </div>
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={seeding}
                  onClick={() => void handleLoadStarter()}
                  className="px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
                >
                  {seeding ? 'Loading...' : 'Load Sample Malawi Stock (8 Items)'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  Add First Product
                </button>
              </div>
            </div>
          ) : visibleProducts.length === 0 ? (
            <div className="p-10 text-center space-y-1">
              <p className="text-sm font-medium text-slate-900">
                {tab === 'low_stock'
                  ? 'All tracked accessories are stocked above alert thresholds'
                  : 'No accessories match your filter'}
              </p>
              <p className="text-xs text-slate-500">
                {tab === 'low_stock'
                  ? 'Any item that drops to or below its minimum threshold will appear here automatically.'
                  : 'Try another search term or category.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-4">Accessory</th>
                    <th className="py-2.5 px-4">SKU</th>
                    <th className="py-2.5 px-4">Category</th>
                    <th className="py-2.5 px-4 text-right">Cost</th>
                    <th className="py-2.5 px-4 text-right">Selling</th>
                    <th className="py-2.5 px-4 text-right">Stock</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleProducts.map((product) => {
                    const isOut = product.stockQty === 0;
                    const isLow =
                      product.stockQty > 0 && product.stockQty <= product.lowStockThreshold;
                    return (
                      <tr key={product.id} className="hover:bg-slate-50/80">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3 min-w-[200px]">
                            <ProductImage
                              src={product.imageUrl}
                              alt={product.name}
                              category={product.category}
                              className="w-11 h-9 rounded-md shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-medium text-slate-900 truncate">{product.name}</p>
                              <p className="text-xs text-slate-500 truncate">
                                {product.compatibleModel}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                          {product.sku}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {CATEGORY_LABELS[product.category]}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                          {formatMwk(product.costPriceMwk)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                          {formatMwk(product.sellingPriceMwk)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                          <span className="font-semibold text-slate-900">{product.stockQty}</span>
                          <span className="text-xs text-slate-400">
                            {' '}
                            / min {product.lowStockThreshold}
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          {isOut ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
                              <XCircle className="w-3.5 h-3.5 shrink-0" />
                              Out of Stock
                            </span>
                          ) : isLow ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                              Low Stock
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              In Stock
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setRestockingProduct(product)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md transition-colors"
                            >
                              <ArrowDownUp className="w-3 h-3" />
                              Restock
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProduct(product);
                                setShowAddModal(true);
                              }}
                              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                              aria-label={`Edit ${product.name}`}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            {confirmDeleteId === product.id ? (
                              <button
                                type="button"
                                onClick={async () => {
                                  await removeProduct(product.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2 py-1 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-md"
                              >
                                Confirm
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(product.id)}
                                className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
                                aria-label={`Delete ${product.name}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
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
      )}

      {showAddModal && (
        <ProductFormModal
          existingProduct={editingProduct}
          onSave={handleSaveProduct}
          onClose={() => {
            setShowAddModal(false);
            setEditingProduct(null);
          }}
        />
      )}

      {restockingProduct && user && (
        <RestockModal
          product={restockingProduct}
          onConfirm={async (delta, type, note) => {
            await adjustProductStock(user.uid, restockingProduct.id, delta, type, note);
          }}
          onClose={() => setRestockingProduct(null)}
        />
      )}
    </div>
  );
}
