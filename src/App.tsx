import { useState } from 'react';
import {
  BarChart3,
  Boxes,
  LogOut,
  Menu,
  Plus,
  ReceiptText,
  Settings,
  ShoppingBag,
  Store,
  X,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { DailySummaryView } from './components/DailySummaryView';
import { InventoryView } from './components/InventoryView';
import { LoginScreen } from './components/LoginScreen';
import { PosRegisterView } from './components/PosRegisterView';
import { SalesHistoryView } from './components/SalesHistoryView';
import { StoreSettingsView } from './components/StoreSettingsView';
import { FirebaseProvider, useFirebase } from './contexts/FirebaseContext';
import type { AppView } from './types/pos';

function PosWorkspace() {
  const { authReady, user, storeProfile, lowStockProducts, outOfStockProducts, signOutUser } =
    useFirebase();

  const [view, setView] = useState<AppView>('pos');
  const [inventoryInitialTab, setInventoryInitialTab] = useState<'catalog' | 'low_stock' | 'ledger'>(
    'catalog',
  );
  const [openAddTrigger, setOpenAddTrigger] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-sm text-slate-500">Connecting register...</p>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  const alertCount = lowStockProducts.length + outOfStockProducts.length;

  const navItems: {
    id: AppView;
    label: string;
    Icon: typeof ShoppingBag;
    count?: number;
  }[] = [
    { id: 'pos', label: 'POS Register', Icon: ShoppingBag },
    { id: 'inventory', label: 'Inventory & Alerts', Icon: Boxes, count: alertCount },
    { id: 'sales', label: 'Sales & Receipts', Icon: ReceiptText },
    { id: 'summary', label: 'Daily Summary', Icon: BarChart3 },
    { id: 'settings', label: 'Store Profile', Icon: Settings },
  ];

  const handleSelectView = (target: AppView) => {
    setView(target);
    if (target === 'inventory') {
      setInventoryInitialTab('catalog');
    }
    setMobileMenuOpen(false);
  };

  const openLowStockInventory = () => {
    setInventoryInitialTab('low_stock');
    setView('inventory');
    setMobileMenuOpen(false);
  };

  const triggerAddProduct = () => {
    setInventoryInitialTab('catalog');
    setView('inventory');
    setOpenAddTrigger((n) => n + 1);
    setMobileMenuOpen(false);
  };

  const viewTitle =
    view === 'pos'
      ? 'POS Register'
      : view === 'inventory'
        ? 'Inventory & Low-Stock Alerts'
        : view === 'sales'
          ? 'Sales & Receipts'
          : view === 'summary'
            ? 'Daily Summary'
            : 'Store Profile';

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-white border-r border-slate-200 shrink-0">
        <div className="h-16 px-5 border-b border-slate-200 flex items-center gap-2.5">
          <Store className="w-5 h-5 text-emerald-700 shrink-0" />
          <span className="text-base font-bold tracking-tight text-slate-900 truncate">
            Nsika Mobile
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1" aria-label="Main navigation">
          {navItems.map(({ id, label, Icon, count }) => {
            const active = view === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelectView(id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-emerald-50 text-emerald-900'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${active ? 'text-emerald-700' : 'text-slate-400'}`}
                  />
                  <span className="truncate">{label}</span>
                </span>
                {typeof count === 'number' && count > 0 && (
                  <span className="text-xs font-mono tabular-nums font-semibold text-amber-700 shrink-0">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-slate-900 truncate">
              {storeProfile?.storeName || 'Nsika Mobile Accessories'}
            </p>
            <p className="text-xs text-slate-500 truncate">
              {storeProfile?.location || 'Lilongwe, Malawi'} · MWK
            </p>
          </div>
          <button
            type="button"
            onClick={() => void signOutUser()}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-white border-r border-slate-200 flex flex-col z-10">
            <div className="h-14 px-4 border-b border-slate-200 flex items-center justify-between">
              <span className="text-base font-bold text-slate-900">Nsika Mobile</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900"
                aria-label="Close navigation menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {navItems.map(({ id, label, Icon, count }) => {
                const active = view === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSelectView(id)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium rounded-lg ${
                      active ? 'bg-emerald-50 text-emerald-900' : 'text-slate-600'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      <span>{label}</span>
                    </span>
                    {typeof count === 'number' && count > 0 && (
                      <span className="text-xs font-mono tabular-nums font-semibold text-amber-700">
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200">
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <h1 className="font-semibold text-slate-900 truncate">{viewTitle}</h1>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                /
              </span>
              <span className="hidden sm:inline text-xs text-slate-500 font-mono">MWK</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {view !== 'inventory' && (
              <button
                type="button"
                onClick={triggerAddProduct}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Accessory
              </button>
            )}
            {view !== 'pos' && (
              <button
                type="button"
                onClick={() => handleSelectView('pos')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Open POS Register
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {view === 'pos' && (
            <PosRegisterView
              onNavigateLowStock={openLowStockInventory}
              onOpenAddProduct={triggerAddProduct}
            />
          )}
          {view === 'inventory' && (
            <InventoryView initialTab={inventoryInitialTab} openAddTrigger={openAddTrigger} />
          )}
          {view === 'sales' && <SalesHistoryView />}
          {view === 'summary' && (
            <DailySummaryView
              onNavigateLowStock={openLowStockInventory}
              onNavigatePos={() => handleSelectView('pos')}
            />
          )}
          {view === 'settings' && <StoreSettingsView />}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FirebaseProvider>
        <PosWorkspace />
      </FirebaseProvider>
    </ErrorBoundary>
  );
}
