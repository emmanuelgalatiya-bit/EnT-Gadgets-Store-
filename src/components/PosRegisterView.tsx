import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  CreditCard,
  Minus,
  PackagePlus,
  Plus,
  Search,
  ShoppingBag,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import { completePosSale, seedStarterInventory } from '../lib/posService';
import { CATEGORY_LABELS, formatMwk } from '../lib/validation';
import type { CartItem, PaymentMethod, Product, ProductCategory, Sale, SaleItem } from '../types/pos';
import { ProductImage } from './ProductImage';
import { ReceiptModal } from './ReceiptModal';

interface PosRegisterViewProps {
  onNavigateLowStock: () => void;
  onOpenAddProduct: () => void;
}

const CASH_PRESETS = [5000, 10000, 20000, 50000];

export function PosRegisterView({ onNavigateLowStock, onOpenAddProduct }: PosRegisterViewProps) {
  const { user, storeProfile, products, lowStockProducts, outOfStockProducts, loadingData, refreshStoreProfile } =
    useFirebase();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ProductCategory>('all');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [paymentRef, setPaymentRef] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [discountInput, setDiscountInput] = useState('');
  const [cashTenderedInput, setCashTenderedInput] = useState('');
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [processingSale, setProcessingSale] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [completedReceipt, setCompletedReceipt] = useState<{
    sale: Sale;
    items: SaleItem[];
  } | null>(null);

  const activeProducts = useMemo(() => products.filter((p) => p.active), [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeProducts.filter((p) => {
      const matchesCat = categoryFilter === 'all' || p.category === categoryFilter;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.compatibleModel.toLowerCase().includes(q)
      );
    });
  }, [activeProducts, categoryFilter, search]);

  const addToCart = (product: Product) => {
    setCheckoutError(null);
    if (product.stockQty <= 0) return;

    setCart((prev) => {
      const idx = prev.findIndex((item) => item.product.id === product.id);
      if (idx === -1) {
        return [...prev, { product, quantity: 1 }];
      }
      const existing = prev[idx];
      if (existing.quantity >= product.stockQty) {
        setCheckoutError(`Maximum available stock reached for ${product.name} (${product.stockQty}).`);
        return prev;
      }
      const updated = [...prev];
      updated[idx] = { ...existing, product, quantity: existing.quantity + 1 };
      return updated;
    });
  };

  const updateCartQty = (productId: string, delta: number) => {
    setCheckoutError(null);
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id !== productId) return item;
          const nextQty = item.quantity + delta;
          if (nextQty <= 0) return null;
          if (nextQty > item.product.stockQty) {
            setCheckoutError(`Only ${item.product.stockQty} unit(s) in stock for ${item.product.name}.`);
            return item;
          }
          return { ...item, quantity: nextQty };
        })
        .filter((x): x is CartItem => x !== null),
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const subtotalMwk = useMemo(
    () => cart.reduce((sum, item) => sum + Math.round(item.product.sellingPriceMwk) * item.quantity, 0),
    [cart],
  );

  const discountMwk = useMemo(() => {
    const raw = Math.round(Number(discountInput) || 0);
    return Math.max(0, Math.min(subtotalMwk, raw));
  }, [discountInput, subtotalMwk]);

  const totalDueMwk = Math.max(0, subtotalMwk - discountMwk);

  const cashTenderedMwk = useMemo(() => {
    if (cashTenderedInput.trim() === '') return totalDueMwk;
    return Math.max(0, Math.round(Number(cashTenderedInput) || 0));
  }, [cashTenderedInput, totalDueMwk]);

  const changeDueMwk =
    paymentMethod === 'cash' ? Math.max(0, cashTenderedMwk - totalDueMwk) : 0;

  const handleLoadStarterStock = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      await seedStarterInventory(user.uid);
      await refreshStoreProfile();
    } finally {
      setSeeding(false);
    }
  };

  const handleCompleteSale = async () => {
    if (!user || cart.length === 0) return;
    setCheckoutError(null);

    if (paymentMethod === 'cash' && cashTenderedMwk < totalDueMwk) {
      setCheckoutError(
        `Cash tendered (${formatMwk(cashTenderedMwk)}) is less than total due (${formatMwk(totalDueMwk)}).`,
      );
      return;
    }

    setProcessingSale(true);
    try {
      const result = await completePosSale(user.uid, {
        cart,
        paymentMethod,
        paymentRef,
        customerName,
        discountMwk,
        amountTenderedMwk: paymentMethod === 'cash' ? cashTenderedMwk : totalDueMwk,
      });

      setCart([]);
      setDiscountInput('');
      setCashTenderedInput('');
      setPaymentRef('');
      setCustomerName('');
      setCompletedReceipt(result);
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'Unable to complete sale.');
    } finally {
      setProcessingSale(false);
    }
  };

  const alertCount = lowStockProducts.length + outOfStockProducts.length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Searchable Phone Cases & Chargers Catalog */}
      <div className="lg:col-span-7 xl:col-span-8 space-y-4">
        {alertCount > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-amber-50 border border-amber-200 rounded-xl text-sm">
            <div className="flex items-center gap-2.5 text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                <strong className="font-semibold tabular-nums">{lowStockProducts.length}</strong> low-stock
                {outOfStockProducts.length > 0 ? (
                  <>
                    {' '}
                    and <strong className="font-semibold tabular-nums">{outOfStockProducts.length}</strong> out-of-stock
                  </>
                ) : null}{' '}
                accessories require restocking.
              </span>
            </div>
            <button
              type="button"
              onClick={onNavigateLowStock}
              className="text-xs font-semibold text-amber-900 hover:text-amber-950 underline whitespace-nowrap shrink-0"
            >
              Review Alerts
            </button>
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search case model, charger wattage, or SKU..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-emerald-700"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
              {(
                [
                  { id: 'all', label: 'All Items' },
                  { id: 'cases', label: 'Phone Cases' },
                  { id: 'chargers', label: 'Chargers' },
                  { id: 'cables', label: 'Cables' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    categoryFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {loadingData ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="bg-white border border-slate-200 rounded-xl p-3 space-y-3 animate-pulse"
              >
                <div className="w-full aspect-[4/3] bg-slate-100 rounded-lg" />
                <div className="h-3 bg-slate-100 rounded w-1/2" />
                <div className="h-4 bg-slate-100 rounded w-4/5" />
                <div className="h-4 bg-slate-100 rounded w-1/3" />
              </div>
            ))}
          </div>
        ) : activeProducts.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
            <div className="mx-auto w-11 h-11 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500">
              <PackagePlus className="w-5 h-5" />
            </div>
            <div className="space-y-1 max-w-md mx-auto">
              <h2 className="text-base font-semibold text-slate-900">
                Your Malawi accessory catalog is empty
              </h2>
              <p className="text-sm text-slate-600">
                Load 8 ready-to-sell phone cases, fast chargers, and braided cables priced in MWK, or add your own custom SKUs.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                disabled={seeding}
                onClick={() => void handleLoadStarterStock()}
                className="px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                {seeding ? 'Loading Starter Stock...' : 'Load Sample Malawi Stock (8 Items)'}
              </button>
              <button
                type="button"
                onClick={onOpenAddProduct}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Add Custom Product
              </button>
            </div>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-2">
            <p className="text-sm font-medium text-slate-900">No matching accessories found</p>
            <p className="text-xs text-slate-500">
              Try clearing your search query or switching to All Items.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredProducts.map((product) => {
              const isOut = product.stockQty <= 0;
              const isLow = product.stockQty > 0 && product.stockQty <= product.lowStockThreshold;
              const inCartQty = cart.find((c) => c.product.id === product.id)?.quantity ?? 0;

              return (
                <button
                  key={product.id}
                  type="button"
                  disabled={isOut}
                  onClick={() => addToCart(product)}
                  className={`group text-left bg-white border rounded-xl p-3 transition-all flex flex-col justify-between gap-3 ${
                    isOut
                      ? 'border-slate-200 opacity-60 cursor-not-allowed'
                      : inCartQty > 0
                        ? 'border-emerald-700 ring-1 ring-emerald-700/20'
                        : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="space-y-2.5 w-full">
                    <div className="relative overflow-hidden rounded-lg">
                      <ProductImage
                        src={product.imageUrl}
                        alt={product.name}
                        category={product.category}
                        className="w-full aspect-[4/3] rounded-lg"
                      />
                      {inCartQty > 0 && (
                        <span className="absolute top-2 right-2 px-2 py-0.5 text-xs font-mono font-semibold bg-emerald-700 text-white rounded-md tabular-nums">
                          {inCartQty} in cart
                        </span>
                      )}
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 truncate">
                        <span className="font-mono">{product.sku}</span>
                        <span aria-hidden="true">·</span>
                        <span>{CATEGORY_LABELS[product.category]}</span>
                      </div>
                      <h3 className="text-sm font-semibold text-slate-900 leading-snug line-clamp-2">
                        {product.name}
                      </h3>
                      <p className="text-xs text-slate-500 truncate">{product.compatibleModel}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 w-full">
                    <span className="text-sm font-bold font-mono tabular-nums text-slate-900">
                      {formatMwk(product.sellingPriceMwk)}
                    </span>
                    <span
                      className={`text-xs font-medium tabular-nums ${
                        isOut
                          ? 'text-red-700'
                          : isLow
                            ? 'text-amber-700'
                            : 'text-slate-600'
                      }`}
                    >
                      {isOut
                        ? 'Out of stock'
                        : isLow
                          ? `${product.stockQty} left · Low`
                          : `${product.stockQty} in stock`}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Right: Active Cart & Malawi Kwacha Checkout */}
      <aside className="lg:col-span-5 xl:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden lg:sticky lg:top-6">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-emerald-700" />
            <h2 className="text-sm font-semibold text-slate-900">Current Sale</h2>
          </div>
          {cart.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setCart([]);
                setCheckoutError(null);
              }}
              className="text-xs font-medium text-slate-500 hover:text-red-700 transition-colors"
            >
              Clear cart
            </button>
          )}
        </div>

        <div className="p-5 space-y-5">
          {cart.length === 0 ? (
            <div className="py-10 text-center space-y-1.5">
              <p className="text-sm font-medium text-slate-700">No items in cart</p>
              <p className="text-xs text-slate-500">
                Tap any phone case, charger, or cable on the left to start ringing up a customer.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto pr-1">
              {cart.map((item) => (
                <div key={item.product.id} className="py-2.5 first:pt-0 last:pb-0 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {item.product.name}
                      </p>
                      <p className="text-xs text-slate-500 font-mono tabular-nums">
                        {formatMwk(item.product.sellingPriceMwk)} each
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.product.id)}
                      className="p-1 text-slate-400 hover:text-red-700 transition-colors"
                      aria-label={`Remove ${item.product.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="inline-flex items-center border border-slate-200 rounded-lg bg-slate-50">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.product.id, -1)}
                        className="p-1.5 text-slate-600 hover:text-slate-900"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2.5 text-xs font-mono tabular-nums font-semibold text-slate-900">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.product.id, 1)}
                        className="p-1.5 text-slate-600 hover:text-slate-900"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="text-sm font-mono tabular-nums font-semibold text-slate-900">
                      {formatMwk(item.product.sellingPriceMwk * item.quantity)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {checkoutError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
              {checkoutError}
            </div>
          )}

          <div className="space-y-3 pt-3 border-t border-slate-200">
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-600">Discount (MWK)</span>
                <input
                  type="number"
                  min={0}
                  step={100}
                  disabled={cart.length === 0}
                  value={discountInput}
                  onChange={(e) => setDiscountInput(e.target.value)}
                  placeholder="0"
                  className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700 disabled:bg-slate-50"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-600">Customer (Optional)</span>
                <input
                  type="text"
                  maxLength={80}
                  disabled={cart.length === 0}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Walk-in"
                  className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700 disabled:bg-slate-50"
                />
              </label>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-medium text-slate-600 block">Payment Method</span>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'cash', label: 'Cash (MWK)', Icon: Banknote },
                    { id: 'airtel_money', label: 'Airtel Money', Icon: Smartphone },
                    { id: 'tnm_mpamba', label: 'TNM Mpamba', Icon: Smartphone },
                    { id: 'card', label: 'Bank Card', Icon: CreditCard },
                  ] as const
                ).map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPaymentMethod(id)}
                    className={`flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                      paymentMethod === id
                        ? 'bg-emerald-50 border-emerald-700 text-emerald-900'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{label}</span>
                  </button>
                ))}
              </div>
            </div>

            {paymentMethod === 'cash' ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-slate-600" htmlFor="cash-tendered">
                    Cash Tendered (MWK)
                  </label>
                  <button
                    type="button"
                    disabled={cart.length === 0}
                    onClick={() => setCashTenderedInput(String(totalDueMwk))}
                    className="text-xs font-medium text-emerald-700 hover:text-emerald-800 disabled:opacity-50"
                  >
                    Exact ({formatMwk(totalDueMwk)})
                  </button>
                </div>
                <input
                  id="cash-tendered"
                  type="number"
                  min={0}
                  step={500}
                  disabled={cart.length === 0}
                  value={cashTenderedInput}
                  onChange={(e) => setCashTenderedInput(e.target.value)}
                  placeholder={String(totalDueMwk)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700 disabled:bg-slate-50"
                />
                <div className="flex flex-wrap gap-1.5">
                  {CASH_PRESETS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      disabled={cart.length === 0}
                      onClick={() => setCashTenderedInput(String(amt))}
                      className="px-2 py-1 text-xs font-mono tabular-nums bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md transition-colors disabled:opacity-50"
                    >
                      {amt.toLocaleString('en-US')}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-600">
                  Transaction Reference ID
                </span>
                <input
                  type="text"
                  maxLength={64}
                  disabled={cart.length === 0}
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  placeholder={
                    paymentMethod === 'airtel_money'
                      ? 'e.g. AM261212...'
                      : paymentMethod === 'tnm_mpamba'
                        ? 'e.g. MP261212...'
                        : 'Card auth code'
                  }
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700 disabled:bg-slate-50"
                />
              </label>
            )}
          </div>

          <div className="space-y-1.5 pt-3 border-t border-slate-200 text-sm">
            <div className="flex justify-between text-slate-600 text-xs">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">{formatMwk(subtotalMwk)}</span>
            </div>
            {discountMwk > 0 && (
              <div className="flex justify-between text-slate-600 text-xs">
                <span>Discount</span>
                <span className="font-mono tabular-nums">-{formatMwk(discountMwk)}</span>
              </div>
            )}
            <div className="flex justify-between items-baseline pt-1">
              <span className="font-semibold text-slate-900">Total Due</span>
              <span className="text-xl font-bold font-mono tabular-nums text-slate-900">
                {formatMwk(totalDueMwk)}
              </span>
            </div>
            {paymentMethod === 'cash' && cart.length > 0 && (
              <div className="flex justify-between text-xs text-emerald-700 font-medium">
                <span>Change Due</span>
                <span className="font-mono tabular-nums">{formatMwk(changeDueMwk)}</span>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={cart.length === 0 || processingSale}
            onClick={() => void handleCompleteSale()}
            className="w-full py-3 px-4 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 disabled:text-slate-500 rounded-lg transition-colors whitespace-nowrap"
          >
            {processingSale
              ? 'Recording Sale...'
              : cart.length === 0
                ? 'Select Items to Sell'
                : `Complete Sale · ${formatMwk(totalDueMwk)}`}
          </button>
        </div>
      </aside>

      {completedReceipt && (
        <ReceiptModal
          sale={completedReceipt.sale}
          items={completedReceipt.items}
          storeProfile={storeProfile}
          onClose={() => setCompletedReceipt(null)}
        />
      )}
    </div>
  );
}
