import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import { updateStoreProfile } from '../lib/posService';
import { FIELD_LIMITS } from '../lib/validation';

export function StoreSettingsView() {
  const { user, storeProfile, refreshStoreProfile } = useFirebase();

  const [storeName, setStoreName] = useState(storeProfile?.storeName ?? 'Nsika Mobile Accessories');
  const [location, setLocation] = useState(storeProfile?.location ?? 'Area 3, Lilongwe, Malawi');
  const [phone, setPhone] = useState(storeProfile?.phone ?? '');
  const [receiptFooter, setReceiptFooter] = useState(storeProfile?.receiptFooter ?? '');
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    if (!storeProfile) return;
    setStoreName(storeProfile.storeName);
    setLocation(storeProfile.location);
    setPhone(storeProfile.phone);
    setReceiptFooter(storeProfile.receiptFooter);
  }, [storeProfile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setSavedBanner(false);
    try {
      await updateStoreProfile(user.uid, {
        storeName,
        location,
        phone,
        receiptFooter,
      });
      await refreshStoreProfile();
      setSavedBanner(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl bg-white border border-slate-200 rounded-xl p-6 space-y-5">
      <div className="space-y-1 border-b border-slate-200 pb-4">
        <h2 className="text-base font-semibold text-slate-900">Store &amp; Receipt Profile</h2>
        <p className="text-xs text-slate-500">
          Printed at the top and bottom of customer MWK receipts. Currency is locked to Malawi Kwacha (MWK).
        </p>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-slate-700">Shop Name</span>
          <input
            type="text"
            required
            maxLength={FIELD_LIMITS.STORE_NAME_MAX}
            value={storeName}
            onChange={(e) => setStoreName(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-700">Location (Malawi)</span>
            <input
              type="text"
              required
              maxLength={FIELD_LIMITS.LOCATION_MAX}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Victoria Avenue, Blantyre"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-700">Shop Phone</span>
            <input
              type="text"
              maxLength={FIELD_LIMITS.PHONE_MAX}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+265 999 000 000"
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
            />
          </label>
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-slate-700">Receipt Footer / Warranty Note</span>
          <textarea
            rows={2}
            maxLength={FIELD_LIMITS.RECEIPT_FOOTER_MAX}
            value={receiptFooter}
            onChange={(e) => setReceiptFooter(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
          />
        </label>

        <div className="flex items-center justify-between pt-2">
          {savedBanner ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <Check className="w-4 h-4" />
              Store profile saved
            </span>
          ) : (
            <span />
          )}

          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
