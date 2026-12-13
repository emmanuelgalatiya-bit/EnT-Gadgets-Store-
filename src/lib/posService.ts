import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  deleteDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { MALAWI_STARTER_PRODUCTS } from './seedData';
import { clampText, FIELD_LIMITS, sanitizeSku } from './validation';
import type {
  CartItem,
  PaymentMethod,
  Product,
  ProductFormInput,
  Sale,
  SaleItem,
  StockMovement,
  StockMovementType,
  StoreProfile,
} from '../types/pos';

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_\-]/g, '_');
}

export async function ensureStoreProfile(uid: string): Promise<StoreProfile> {
  const path = `stores/${uid}`;
  try {
    const storeRef = doc(db, 'stores', uid);
    const snap = await getDoc(storeRef);
    if (snap.exists()) {
      return { id: snap.id, ...(snap.data() as Omit<StoreProfile, 'id'>) };
    }
    const defaultProfile = {
      ownerId: uid,
      storeName: 'Nsika Mobile Accessories',
      location: 'Area 3, Lilongwe, Malawi',
      phone: '+265 999 000 000',
      receiptFooter: '7-day replacement warranty on chargers with receipt. Thank you!',
      nextReceiptSeq: 1001,
      seededDemo: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(storeRef, defaultProfile);
    const createdSnap = await getDoc(storeRef);
    return { id: createdSnap.id, ...(createdSnap.data() as Omit<StoreProfile, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateStoreProfile(
  uid: string,
  updates: { storeName: string; location: string; phone: string; receiptFooter: string },
): Promise<void> {
  const path = `stores/${uid}`;
  try {
    const storeRef = doc(db, 'stores', uid);
    await updateDoc(storeRef, {
      storeName: clampText(updates.storeName, FIELD_LIMITS.STORE_NAME_MAX) || 'Nsika Mobile Accessories',
      location: clampText(updates.location, FIELD_LIMITS.LOCATION_MAX) || 'Lilongwe, Malawi',
      phone: clampText(updates.phone, FIELD_LIMITS.PHONE_MAX),
      receiptFooter: clampText(updates.receiptFooter, FIELD_LIMITS.RECEIPT_FOOTER_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function seedStarterInventory(uid: string): Promise<void> {
  const storePath = `stores/${uid}`;
  try {
    const storeRef = doc(db, 'stores', uid);
    const storeSnap = await getDoc(storeRef);
    if (storeSnap.exists() && storeSnap.data()?.seededDemo === true) {
      return;
    }

    const batch = writeBatch(db);
    for (const item of MALAWI_STARTER_PRODUCTS) {
      const productId = `${item.id}_${uid.slice(0, 8)}`;
      const productRef = doc(db, 'products', productId);
      batch.set(productRef, {
        ownerId: uid,
        sku: sanitizeSku(item.sku),
        name: clampText(item.name, FIELD_LIMITS.NAME_MAX),
        category: item.category,
        compatibleModel: clampText(item.compatibleModel, FIELD_LIMITS.MODEL_MAX),
        costPriceMwk: Math.round(item.costPriceMwk),
        sellingPriceMwk: Math.round(item.sellingPriceMwk),
        stockQty: item.stockQty,
        lowStockThreshold: item.lowStockThreshold,
        imageUrl: clampText(item.imageUrl, FIELD_LIMITS.IMAGE_URL_MAX),
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const movementRef = doc(db, 'stockMovements', makeDocId('mov'));
      batch.set(movementRef, {
        ownerId: uid,
        productId,
        productName: clampText(item.name, FIELD_LIMITS.NAME_MAX),
        sku: sanitizeSku(item.sku),
        type: 'restock',
        quantityDelta: item.stockQty,
        previousStock: 0,
        newStock: item.stockQty,
        note: 'Initial Malawi accessory stock load',
        saleId: '',
        createdAt: serverTimestamp(),
      });
    }

    batch.update(storeRef, {
      seededDemo: true,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, storePath);
  }
}

export async function createProduct(uid: string, input: ProductFormInput): Promise<string> {
  const productId = makeDocId('prod');
  const path = `products/${productId}`;
  try {
    const batch = writeBatch(db);
    const productRef = doc(db, 'products', productId);
    const cleanSku = sanitizeSku(input.sku);
    const cleanName = clampText(input.name, FIELD_LIMITS.NAME_MAX);
    const stockQty = Math.max(0, Math.floor(input.stockQty));

    batch.set(productRef, {
      ownerId: uid,
      sku: cleanSku,
      name: cleanName,
      category: input.category,
      compatibleModel: clampText(input.compatibleModel, FIELD_LIMITS.MODEL_MAX),
      costPriceMwk: Math.max(0, Math.round(input.costPriceMwk)),
      sellingPriceMwk: Math.max(1, Math.round(input.sellingPriceMwk)),
      stockQty,
      lowStockThreshold: Math.max(0, Math.floor(input.lowStockThreshold)),
      imageUrl: clampText(input.imageUrl, FIELD_LIMITS.IMAGE_URL_MAX),
      active: input.active,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (stockQty > 0) {
      const movRef = doc(db, 'stockMovements', makeDocId('mov'));
      batch.set(movRef, {
        ownerId: uid,
        productId,
        productName: cleanName,
        sku: cleanSku,
        type: 'restock',
        quantityDelta: stockQty,
        previousStock: 0,
        newStock: stockQty,
        note: 'Opening stock added',
        saleId: '',
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return productId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProduct(
  uid: string,
  product: Product,
  input: ProductFormInput,
): Promise<void> {
  const path = `products/${product.id}`;
  try {
    const batch = writeBatch(db);
    const productRef = doc(db, 'products', product.id);
    const cleanSku = sanitizeSku(input.sku);
    const cleanName = clampText(input.name, FIELD_LIMITS.NAME_MAX);
    const nextQty = Math.max(0, Math.floor(input.stockQty));

    batch.update(productRef, {
      sku: cleanSku,
      name: cleanName,
      category: input.category,
      compatibleModel: clampText(input.compatibleModel, FIELD_LIMITS.MODEL_MAX),
      costPriceMwk: Math.max(0, Math.round(input.costPriceMwk)),
      sellingPriceMwk: Math.max(1, Math.round(input.sellingPriceMwk)),
      stockQty: nextQty,
      lowStockThreshold: Math.max(0, Math.floor(input.lowStockThreshold)),
      imageUrl: clampText(input.imageUrl, FIELD_LIMITS.IMAGE_URL_MAX),
      active: input.active,
      updatedAt: serverTimestamp(),
    });

    const delta = nextQty - product.stockQty;
    if (delta !== 0) {
      const movRef = doc(db, 'stockMovements', makeDocId('mov'));
      batch.set(movRef, {
        ownerId: uid,
        productId: product.id,
        productName: cleanName,
        sku: cleanSku,
        type: delta > 0 ? 'restock' : 'adjustment',
        quantityDelta: delta,
        previousStock: product.stockQty,
        newStock: nextQty,
        note: 'Edited in inventory catalog',
        saleId: '',
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adjustProductStock(
  uid: string,
  productId: string,
  quantityDelta: number,
  type: Extract<StockMovementType, 'restock' | 'adjustment'>,
  note: string,
): Promise<void> {
  const path = `products/${productId}`;
  try {
    await runTransaction(db, async (tx) => {
      const productRef = doc(db, 'products', productId);
      const snap = await tx.get(productRef);
      if (!snap.exists()) {
        throw new Error('Product no longer exists.');
      }
      const data = snap.data() as Omit<Product, 'id'>;
      const previousStock = data.stockQty;
      const newStock = previousStock + Math.trunc(quantityDelta);
      if (newStock < 0) {
        throw new Error(`Insufficient stock for ${data.name}. Available: ${previousStock}.`);
      }
      tx.update(productRef, {
        stockQty: newStock,
        updatedAt: serverTimestamp(),
      });

      const movRef = doc(db, 'stockMovements', makeDocId('mov'));
      tx.set(movRef, {
        ownerId: uid,
        productId,
        productName: clampText(data.name, FIELD_LIMITS.NAME_MAX),
        sku: sanitizeSku(data.sku),
        type,
        quantityDelta: Math.trunc(quantityDelta),
        previousStock,
        newStock,
        note: clampText(note, FIELD_LIMITS.NOTE_MAX) || (type === 'restock' ? 'Manual restock' : 'Stock count adjustment'),
        saleId: '',
        createdAt: serverTimestamp(),
      });
    });
  } catch (error) {
    if (error instanceof Error && (error.message.includes('Insufficient stock') || error.message.includes('no longer exists'))) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeProduct(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface CheckoutInput {
  cart: CartItem[];
  paymentMethod: PaymentMethod;
  paymentRef: string;
  customerName: string;
  discountMwk: number;
  amountTenderedMwk: number;
}

export async function completePosSale(
  uid: string,
  input: CheckoutInput,
): Promise<{ sale: Sale; items: SaleItem[] }> {
  const saleId = makeDocId('sale');
  const salePath = `sales/${saleId}`;

  try {
    const result = await runTransaction(db, async (tx) => {
      const storeRef = doc(db, 'stores', uid);
      const storeSnap = await tx.get(storeRef);
      const currentSeq = storeSnap.exists() ? (storeSnap.data().nextReceiptSeq as number) || 1001 : 1001;
      const receiptNumber = `MW-${String(currentSeq).padStart(5, '0')}`;

      const productSnapshots = await Promise.all(
        input.cart.map(async (entry) => {
          const prodRef = doc(db, 'products', entry.product.id);
          const snap = await tx.get(prodRef);
          return { entry, prodRef, snap };
        }),
      );

      let subtotalMwk = 0;
      let totalCostMwk = 0;
      let itemCount = 0;
      const summaryParts: string[] = [];

      const verifiedLines = productSnapshots.map(({ entry, prodRef, snap }) => {
        if (!snap.exists()) {
          throw new Error(`${entry.product.name} is no longer in inventory.`);
        }
        const live = snap.data() as Omit<Product, 'id'>;
        if (live.stockQty < entry.quantity) {
          throw new Error(`Only ${live.stockQty} unit(s) left for ${live.name}.`);
        }
        const lineTotalMwk = Math.round(live.sellingPriceMwk) * entry.quantity;
        const lineCostMwk = Math.round(live.costPriceMwk) * entry.quantity;
        subtotalMwk += lineTotalMwk;
        totalCostMwk += lineCostMwk;
        itemCount += entry.quantity;
        summaryParts.push(`${live.name} x${entry.quantity}`);

        return {
          prodRef,
          productId: snap.id,
          live,
          quantity: entry.quantity,
          previousStock: live.stockQty,
          newStock: live.stockQty - entry.quantity,
          lineTotalMwk,
        };
      });

      const discountMwk = Math.max(0, Math.min(subtotalMwk, Math.round(input.discountMwk)));
      const totalMwk = Math.max(0, subtotalMwk - discountMwk);
      const amountTenderedMwk =
        input.paymentMethod === 'cash'
          ? Math.max(totalMwk, Math.round(input.amountTenderedMwk))
          : totalMwk;
      const changeDueMwk = input.paymentMethod === 'cash' ? Math.max(0, amountTenderedMwk - totalMwk) : 0;

      const itemsSummary = clampText(summaryParts.join(', '), FIELD_LIMITS.ITEMS_SUMMARY_MAX);
      const saleRef = doc(db, 'sales', saleId);

      const salePayload = {
        ownerId: uid,
        receiptNumber,
        paymentMethod: input.paymentMethod,
        paymentRef: clampText(input.paymentRef, FIELD_LIMITS.PAYMENT_REF_MAX),
        customerName: clampText(input.customerName, FIELD_LIMITS.CUSTOMER_NAME_MAX),
        subtotalMwk,
        discountMwk,
        totalMwk,
        totalCostMwk,
        amountTenderedMwk,
        changeDueMwk,
        itemCount,
        itemsSummary,
        status: 'completed' as const,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      tx.set(saleRef, salePayload);

      if (storeSnap.exists()) {
        tx.update(storeRef, {
          nextReceiptSeq: currentSeq + 1,
          updatedAt: serverTimestamp(),
        });
      }

      const createdItems: SaleItem[] = [];

      for (const line of verifiedLines) {
        tx.update(line.prodRef, {
          stockQty: line.newStock,
          updatedAt: serverTimestamp(),
        });

        const itemId = makeDocId('item');
        const itemRef = doc(db, 'sales', saleId, 'items', itemId);
        const itemPayload = {
          ownerId: uid,
          saleId,
          productId: line.productId,
          sku: sanitizeSku(line.live.sku),
          productName: clampText(line.live.name, FIELD_LIMITS.NAME_MAX),
          category: line.live.category,
          quantity: line.quantity,
          unitPriceMwk: Math.round(line.live.sellingPriceMwk),
          unitCostMwk: Math.round(line.live.costPriceMwk),
          lineTotalMwk: line.lineTotalMwk,
          createdAt: serverTimestamp(),
        };
        tx.set(itemRef, itemPayload);

        createdItems.push({
          id: itemId,
          ownerId: uid,
          saleId,
          productId: line.productId,
          sku: itemPayload.sku,
          productName: itemPayload.productName,
          category: itemPayload.category,
          quantity: itemPayload.quantity,
          unitPriceMwk: itemPayload.unitPriceMwk,
          unitCostMwk: itemPayload.unitCostMwk,
          lineTotalMwk: itemPayload.lineTotalMwk,
        });

        const movRef = doc(db, 'stockMovements', makeDocId('mov'));
        tx.set(movRef, {
          ownerId: uid,
          productId: line.productId,
          productName: itemPayload.productName,
          sku: itemPayload.sku,
          type: 'sale',
          quantityDelta: -line.quantity,
          previousStock: line.previousStock,
          newStock: line.newStock,
          note: `POS Sale ${receiptNumber}`,
          saleId,
          createdAt: serverTimestamp(),
        });
      }

      const localSale: Sale = {
        id: saleId,
        ownerId: uid,
        receiptNumber,
        paymentMethod: input.paymentMethod,
        paymentRef: salePayload.paymentRef,
        customerName: salePayload.customerName,
        subtotalMwk,
        discountMwk,
        totalMwk,
        totalCostMwk,
        amountTenderedMwk,
        changeDueMwk,
        itemCount,
        itemsSummary,
        status: 'completed',
      };

      return { sale: localSale, items: createdItems };
    });

    return result;
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('unit(s) left') || error.message.includes('no longer in inventory'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, salePath);
  }
}

export async function fetchSaleItems(uid: string, saleId: string): Promise<SaleItem[]> {
  const path = `sales/${saleId}/items`;
  try {
    const q = query(
      collection(db, 'sales', saleId, 'items'),
      where('ownerId', '==', uid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<SaleItem, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function voidSaleAndRestoreStock(uid: string, sale: Sale): Promise<void> {
  const salePath = `sales/${sale.id}`;
  try {
    const items = await fetchSaleItems(uid, sale.id);
    await runTransaction(db, async (tx) => {
      const saleRef = doc(db, 'sales', sale.id);
      const saleSnap = await tx.get(saleRef);
      if (!saleSnap.exists() || saleSnap.data()?.status === 'voided') {
        throw new Error('This sale is already voided.');
      }

      const productReads = await Promise.all(
        items.map(async (item) => {
          const prodRef = doc(db, 'products', item.productId);
          const prodSnap = await tx.get(prodRef);
          return { item, prodRef, prodSnap };
        }),
      );

      tx.update(saleRef, {
        status: 'voided',
        updatedAt: serverTimestamp(),
      });

      for (const { item, prodRef, prodSnap } of productReads) {
        if (!prodSnap.exists()) continue;
        const previousStock = (prodSnap.data().stockQty as number) || 0;
        const newStock = previousStock + item.quantity;

        tx.update(prodRef, {
          stockQty: newStock,
          updatedAt: serverTimestamp(),
        });

        const movRef = doc(db, 'stockMovements', makeDocId('mov'));
        tx.set(movRef, {
          ownerId: uid,
          productId: item.productId,
          productName: item.productName,
          sku: item.sku,
          type: 'void_restore',
          quantityDelta: item.quantity,
          previousStock,
          newStock,
          note: `Voided receipt ${sale.receiptNumber}`,
          saleId: sale.id,
          createdAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('already voided')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, salePath);
  }
}

export async function fetchStockMovements(uid: string): Promise<StockMovement[]> {
  const path = 'stockMovements';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(80),
    );
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<StockMovement, 'id'>),
    }));
    rows.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
    return rows;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
