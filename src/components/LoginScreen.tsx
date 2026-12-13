import { ShieldCheck, Smartphone, Store } from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';

export function LoginScreen() {
  const { signInWithGoogle, authError } = useFirebase();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-6">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-8 space-y-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5 text-emerald-700">
            <Store className="w-5 h-5" />
            <span className="text-sm font-semibold tracking-tight">Nsika Mobile POS</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight text-balance">
            Point of sale &amp; stock control for Malawi phone accessories
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Ring up phone cases, chargers, and cables in Malawi Kwacha (MWK), track stock levels in real time, and catch low-stock items before they sell out.
          </p>
        </div>

        <div className="border-t border-slate-100 pt-5 space-y-3 text-sm text-slate-600">
          <div className="flex items-start gap-3">
            <Smartphone className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" />
            <span>Cash (MWK), Airtel Money, TNM Mpamba, and card checkout with printable receipts.</span>
          </div>
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" />
            <span>Automatic inventory deduction, low-stock alerts, and audit ledger synced to your account.</span>
          </div>
        </div>

        {authError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
            {authError}
          </div>
        )}

        <button
          type="button"
          onClick={() => void signInWithGoogle()}
          className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 whitespace-nowrap"
        >
          Sign in with Google to Open Register
        </button>
      </div>
    </div>
  );
}
