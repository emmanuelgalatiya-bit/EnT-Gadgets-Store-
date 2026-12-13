import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import { ensureStoreProfile } from '../lib/posService';
import type { Product, Sale, StoreProfile } from '../types/pos';

interface FirebaseContextValue {
  authReady: boolean;
  user: User | null;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  storeProfile: StoreProfile | null;
  refreshStoreProfile: () => Promise<void>;
  products: Product[];
  sales: Sale[];
  lowStockProducts: Product[];
  outOfStockProducts: Product[];
  loadingData: boolean;
}

const FirebaseContext = createContext<FirebaseContextValue | undefined>(undefined);

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [storeProfile, setStoreProfile] = useState<StoreProfile | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [asyncError, setAsyncError] = useState<Error | null>(null);

  if (asyncError) {
    throw asyncError;
  }

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setStoreProfile(null);
        setProducts([]);
        setSales([]);
        setLoadingData(false);
      }
    });
    return unsub;
  }, []);

  const uid = user?.uid ?? null;

  const refreshStoreProfile = useCallback(async () => {
    if (!uid) return;
    try {
      const profile = await ensureStoreProfile(uid);
      setStoreProfile(profile);
    } catch (err) {
      setAsyncError(err instanceof Error ? err : new Error(String(err)));
    }
  }, [uid]);

  useEffect(() => {
    if (!authReady || !uid) return;

    let cancelled = false;
    setLoadingData(true);

    ensureStoreProfile(uid)
      .then((profile) => {
        if (!cancelled) {
          setStoreProfile(profile);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setAsyncError(err instanceof Error ? err : new Error(String(err)));
        }
      });

    const productsPath = 'products';
    const productsQuery = query(
      collection(db, productsPath),
      where('ownerId', '==', uid),
      limit(120),
    );

    const unsubProducts = onSnapshot(
      productsQuery,
      (snapshot) => {
        const list: Product[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Product, 'id'>),
        }));
        list.sort((a, b) => a.name.localeCompare(b.name));
        setProducts(list);
        setLoadingData(false);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, productsPath);
        } catch (wrapped) {
          setAsyncError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      },
    );

    const salesPath = 'sales';
    const salesQuery = query(
      collection(db, salesPath),
      where('ownerId', '==', uid),
      limit(150),
    );

    const unsubSales = onSnapshot(
      salesQuery,
      (snapshot) => {
        const list: Sale[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Sale, 'id'>),
        }));
        list.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
        setSales(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, salesPath);
        } catch (wrapped) {
          setAsyncError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      },
    );

    return () => {
      cancelled = true;
      unsubProducts();
      unsubSales();
    };
  }, [authReady, uid]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to sign in with Google.';
      setAuthError(msg);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
  }, []);

  const lowStockProducts = useMemo(
    () => products.filter((p) => p.active && p.stockQty > 0 && p.stockQty <= p.lowStockThreshold),
    [products],
  );

  const outOfStockProducts = useMemo(
    () => products.filter((p) => p.active && p.stockQty === 0),
    [products],
  );

  const value = useMemo<FirebaseContextValue>(
    () => ({
      authReady,
      user,
      authError,
      signInWithGoogle,
      signOutUser,
      storeProfile,
      refreshStoreProfile,
      products,
      sales,
      lowStockProducts,
      outOfStockProducts,
      loadingData,
    }),
    [
      authReady,
      user,
      authError,
      signInWithGoogle,
      signOutUser,
      storeProfile,
      refreshStoreProfile,
      products,
      sales,
      lowStockProducts,
      outOfStockProducts,
      loadingData,
    ],
  );

  return <FirebaseContext.Provider value={value}>{children}</FirebaseContext.Provider>;
}

export function useFirebase() {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside FirebaseProvider');
  }
  return ctx;
}
