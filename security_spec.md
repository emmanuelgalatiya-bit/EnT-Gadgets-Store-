# Security Specification (Phase 0)

## 1. Data Invariants

1. **Tenant Isolation**: Every `stores/{storeId}`, `products/{productId}`, `sales/{saleId}`, `sales/{saleId}/items/{itemId}`, and `stockMovements/{movementId}` document belongs to a single verified `ownerId` matching `request.auth.uid` and `request.auth.token.email_verified == true`.
2. **Master Gate for Line Items**: A `SaleItem` under `/sales/{saleId}/items/{itemId}` cannot be read unless the parent `/sales/{saleId}` exists and has `ownerId == request.auth.uid`, and cannot be created unless the parent `/sales/{saleId}` exists after the atomic write with `ownerId == request.auth.uid`.
3. **Referential Integrity on Stock Movements**: A `StockMovement` cannot be created unless its referenced `productId` exists after the atomic write and belongs to `request.auth.uid`.
4. **Financial & Stock Integrity**: Prices (`sellingPriceMwk > 0`, `costPriceMwk >= 0`), stock counts (`stockQty >= 0`), sale quantities (`quantity > 0`), and totals (`totalMwk >= 0`, `discountMwk >= 0`, `discountMwk <= subtotalMwk`) are strictly typed and bounded.
5. **Terminal State Locking**: Once a `Sale` reaches `status == "voided"`, no subsequent update can un-void it or mutate financial totals.
6. **Temporal Integrity & Immutability**: `createdAt` and `updatedAt` must equal `request.time` on creation, `createdAt` and `ownerId` are immutable on update, and `updatedAt` must equal `request.time` on update.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)

1. **Unauthenticated Product Read**: `GET /products/prod_1` with `auth == null`.
2. **Unverified Email Product Create**: `CREATE /products/prod_1` with `email_verified: false`.
3. **Cross-Tenant Product Spoof**: `CREATE /products/prod_1` with `ownerId: "victim_uid"` while authenticated as `"attacker_uid"`.
4. **Shadow Field Injection on Product**: `CREATE /products/prod_1` with valid fields plus `"isAdmin": true`.
5. **Oversized ID Poisoning**: `CREATE /products/${"a".repeat(200)}` (exceeds `128` char `isValidId` guard).
6. **Negative Stock Manipulation**: `UPDATE /products/prod_1` setting `stockQty: -5`.
7. **Zero/Negative Selling Price**: `CREATE /products/prod_1` setting `sellingPriceMwk: 0`.
8. **Client Timestamp Forgery**: `CREATE /sales/sale_1` with `createdAt: "2020-01-01T00:00:00Z"` instead of server `request.time`.
9. **Orphaned SaleItem Creation**: `CREATE /sales/nonexistent_sale/items/item_1` without a valid parent `Sale` owned by caller.
10. **Cross-Tenant SaleItem Read**: `GET /sales/victim_sale/items/item_1` while authenticated as `"attacker_uid"`.
11. **Terminal State Bypass on Voided Sale**: `UPDATE /sales/voided_sale` attempting to change `status: "completed"` or mutate `totalMwk`.
12. **Blanket List Query Scraping**: `LIST /products` without `where("ownerId", "==", auth.uid)` filter.
