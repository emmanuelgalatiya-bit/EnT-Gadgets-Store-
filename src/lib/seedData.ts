import type { ProductCategory } from '../types/pos';

export interface SeedProductSpec {
  id: string;
  sku: string;
  name: string;
  category: ProductCategory;
  compatibleModel: string;
  costPriceMwk: number;
  sellingPriceMwk: number;
  stockQty: number;
  lowStockThreshold: number;
  imageUrl: string;
}

export const GENERATED_PRODUCT_PRESETS: { label: string; imageUrl: string; category: ProductCategory }[] = [
  {
    label: 'MagSafe Silicone Case',
    imageUrl: '/src/assets/images/case_magsafe_silicone_1797142356695.jpg',
    category: 'cases',
  },
  {
    label: 'Rugged Armor Case',
    imageUrl: '/src/assets/images/case_rugged_armor_1797142356547.jpg',
    category: 'cases',
  },
  {
    label: 'Clear Shockproof Case',
    imageUrl: '/src/assets/images/case_clear_bumper_1797142356807.jpg',
    category: 'cases',
  },
  {
    label: '65W GaN Type-G Charger',
    imageUrl: '/src/assets/images/charger_gan_65w_1797142357071.jpg',
    category: 'chargers',
  },
  {
    label: 'Dual Metal Car Charger',
    imageUrl: '/src/assets/images/charger_car_dual_1797142356979.jpg',
    category: 'chargers',
  },
  {
    label: 'Braided USB-C Cable',
    imageUrl: '/src/assets/images/cable_usbc_braided_1797142357501.jpg',
    category: 'cables',
  },
];

export const MALAWI_STARTER_PRODUCTS: SeedProductSpec[] = [
  {
    id: 'seed_case_ip15_blk',
    sku: 'CASE-IP15-BLK',
    name: 'MagSafe Matte Silicone Case',
    category: 'cases',
    compatibleModel: 'iPhone 15 Pro / 15 Pro Max',
    costPriceMwk: 9500,
    sellingPriceMwk: 18500,
    stockQty: 14,
    lowStockThreshold: 5,
    imageUrl: '/src/assets/images/case_magsafe_silicone_1797142356695.jpg',
  },
  {
    id: 'seed_case_sam_a55',
    sku: 'CASE-SAM-A55',
    name: 'Rugged Armor Shockproof Case',
    category: 'cases',
    compatibleModel: 'Samsung Galaxy A55 / A35',
    costPriceMwk: 7000,
    sellingPriceMwk: 14000,
    stockQty: 4,
    lowStockThreshold: 5,
    imageUrl: '/src/assets/images/case_rugged_armor_1797142356547.jpg',
  },
  {
    id: 'seed_case_tecno_sp20',
    sku: 'CASE-TEC-SP20',
    name: 'Crystal Clear Anti-Yellow Case',
    category: 'cases',
    compatibleModel: 'Tecno Spark 20 / Infinix Hot 40',
    costPriceMwk: 3500,
    sellingPriceMwk: 8500,
    stockQty: 22,
    lowStockThreshold: 6,
    imageUrl: '/src/assets/images/case_clear_bumper_1797142356807.jpg',
  },
  {
    id: 'seed_case_redmi_n13',
    sku: 'CASE-RED-N13',
    name: 'Clear Raised-Camera Bumper Case',
    category: 'cases',
    compatibleModel: 'Xiaomi Redmi Note 13 / 13 Pro',
    costPriceMwk: 4000,
    sellingPriceMwk: 9500,
    stockQty: 3,
    lowStockThreshold: 5,
    imageUrl: '/src/assets/images/case_clear_bumper_1797142356807.jpg',
  },
  {
    id: 'seed_chg_gan_65w',
    sku: 'CHG-GAN-65W',
    name: '65W GaN Fast Wall Charger (UK 3-Pin)',
    category: 'chargers',
    compatibleModel: 'USB-C PD Phones & Laptops (Type G)',
    costPriceMwk: 24000,
    sellingPriceMwk: 42000,
    stockQty: 9,
    lowStockThreshold: 4,
    imageUrl: '/src/assets/images/charger_gan_65w_1797142357071.jpg',
  },
  {
    id: 'seed_chg_pd_20w',
    sku: 'CHG-PD-20W',
    name: '20W USB-C PD Fast Adapter (Type G)',
    category: 'chargers',
    compatibleModel: 'iPhone / Samsung / Tecno Fast Charge',
    costPriceMwk: 9000,
    sellingPriceMwk: 17500,
    stockQty: 2,
    lowStockThreshold: 5,
    imageUrl: '/src/assets/images/charger_gan_65w_1797142357071.jpg',
  },
  {
    id: 'seed_chg_car_36w',
    sku: 'CHG-CAR-36W',
    name: '36W Dual-Port Metal Car Charger',
    category: 'chargers',
    compatibleModel: 'USB-C PD 30W + USB-A QC 3.0',
    costPriceMwk: 8000,
    sellingPriceMwk: 16000,
    stockQty: 11,
    lowStockThreshold: 4,
    imageUrl: '/src/assets/images/charger_car_dual_1797142356979.jpg',
  },
  {
    id: 'seed_cbl_usbc_2m',
    sku: 'CBL-USBC-2M',
    name: '2m Braided USB-C to USB-C 100W Cable',
    category: 'cables',
    compatibleModel: 'Universal USB-C Fast Charge & Data',
    costPriceMwk: 4500,
    sellingPriceMwk: 10000,
    stockQty: 18,
    lowStockThreshold: 6,
    imageUrl: '/src/assets/images/cable_usbc_braided_1797142357501.jpg',
  },
];
