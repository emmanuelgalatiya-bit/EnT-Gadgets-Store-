// Security Rules Verification Suite (Phase 0 TDD)
// Covers the Dirty Dozen adversarial payloads against firestore.rules.

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  authUid: string | null;
  emailVerified: boolean;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Product Read',
    operation: 'get',
    path: '/products/prod_case_1',
    authUid: null,
    emailVerified: false,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Email Product Create',
    operation: 'create',
    path: '/products/prod_case_1',
    authUid: 'user_1',
    emailVerified: false,
    payload: { ownerId: 'user_1', name: 'Test Case' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-Tenant Owner Spoof',
    operation: 'create',
    path: '/products/prod_case_2',
    authUid: 'attacker_uid',
    emailVerified: true,
    payload: { ownerId: 'victim_uid', sku: 'CASE-01', name: 'Spoofed Case' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow Field Injection',
    operation: 'create',
    path: '/products/prod_case_3',
    authUid: 'user_1',
    emailVerified: true,
    payload: { ownerId: 'user_1', sku: 'CASE-01', name: 'Case', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Oversized Document ID Poisoning',
    operation: 'create',
    path: `/products/${'x'.repeat(150)}`,
    authUid: 'user_1',
    emailVerified: true,
    payload: { ownerId: 'user_1', sku: 'CASE-01', name: 'Long ID' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Negative Stock Update',
    operation: 'update',
    path: '/products/prod_case_1',
    authUid: 'user_1',
    emailVerified: true,
    payload: { stockQty: -10 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Non-Positive Selling Price',
    operation: 'create',
    path: '/products/prod_case_4',
    authUid: 'user_1',
    emailVerified: true,
    payload: { ownerId: 'user_1', sellingPriceMwk: 0 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Client Timestamp Forgery',
    operation: 'create',
    path: '/sales/sale_1',
    authUid: 'user_1',
    emailVerified: true,
    payload: { ownerId: 'user_1', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Orphaned SaleItem Creation',
    operation: 'create',
    path: '/sales/missing_sale/items/item_1',
    authUid: 'user_1',
    emailVerified: true,
    payload: { ownerId: 'user_1', saleId: 'missing_sale', productId: 'prod_1', quantity: 1 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Cross-Tenant SaleItem Read',
    operation: 'get',
    path: '/sales/victim_sale/items/item_1',
    authUid: 'attacker_uid',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Terminal State Bypass on Voided Sale',
    operation: 'update',
    path: '/sales/voided_sale',
    authUid: 'user_1',
    emailVerified: true,
    payload: { status: 'completed', totalMwk: 1 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Unscoped List Query Scraping',
    operation: 'list',
    path: '/products',
    authUid: 'user_1',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
];
