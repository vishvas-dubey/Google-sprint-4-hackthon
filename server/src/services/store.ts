import crypto from 'node:crypto';
import { getDb } from '../config/firebase.js';
import type {
  Invoice,
  Product,
  PurchaseOrder,
  Sale,
  ShopProfile,
} from '../types/index.js';

const DEMO_SHOP_ID = 'demo-shop-pune-01';
const DEMO_OWNER_ID = 'demo-user';

function nowIso(): string {
  return new Date().toISOString();
}

function makeId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

// Initial clearly-labelled demo data for immediate local/hackathon preview
const demoShop: ShopProfile = {
  id: DEMO_SHOP_ID,
  ownerId: DEMO_OWNER_ID,
  name: 'Shri Ganesh Kirana & General Stores (Demo)',
  ownerName: 'Rajesh Sharma',
  businessType: 'Kirana & General Store',
  city: 'Pune',
  state: 'Maharashtra',
  gstRegistered: false,
  udyamRegistered: false,
  monthlyTurnover: 185000,
  employees: 2,
  phone: '+91 98765 43210',
  isDemo: true,
  updatedAt: nowIso(),
};

const demoProducts: Product[] = [
  {
    id: 'prod-rice-5kg',
    shopId: DEMO_SHOP_ID,
    name: 'Basmati Rice (5kg)',
    category: 'Grains & Staples',
    unit: 'bag',
    purchasePrice: 380,
    sellingPrice: 450,
    stockQuantity: 18,
    minStock: 10,
    supplierName: 'Kulkarni Agro Traders',
    isDemo: true,
    updatedAt: nowIso(),
  },
  {
    id: 'prod-oil-1l',
    shopId: DEMO_SHOP_ID,
    name: 'Sunflower Cooking Oil (1L)',
    category: 'Edible Oils',
    unit: 'bottle',
    purchasePrice: 122,
    sellingPrice: 145,
    stockQuantity: 6,
    minStock: 15,
    supplierName: 'Sahyadri Oil Depot',
    isDemo: true,
    updatedAt: nowIso(),
  },
  {
    id: 'prod-atta-10kg',
    shopId: DEMO_SHOP_ID,
    name: 'Chakki Fresh Atta (10kg)',
    category: 'Grains & Staples',
    unit: 'bag',
    purchasePrice: 360,
    sellingPrice: 420,
    stockQuantity: 4,
    minStock: 8,
    supplierName: 'Kulkarni Agro Traders',
    isDemo: true,
    updatedAt: nowIso(),
  },
  {
    id: 'prod-sugar-1kg',
    shopId: DEMO_SHOP_ID,
    name: 'Refined Sugar (1kg)',
    category: 'Grains & Staples',
    unit: 'kg',
    purchasePrice: 39,
    sellingPrice: 46,
    stockQuantity: 32,
    minStock: 20,
    supplierName: 'Deccan Sugar Co.',
    isDemo: true,
    updatedAt: nowIso(),
  },
  {
    id: 'prod-tea-250g',
    shopId: DEMO_SHOP_ID,
    name: 'Assam Tea Powder (250g)',
    category: 'Beverages',
    unit: 'pack',
    purchasePrice: 95,
    sellingPrice: 120,
    stockQuantity: 5,
    minStock: 12,
    supplierName: 'Deshmukh Distributors',
    isDemo: true,
    updatedAt: nowIso(),
  },
  {
    id: 'prod-tur-dal',
    shopId: DEMO_SHOP_ID,
    name: 'Tur Dal (1kg)',
    category: 'Pulses',
    unit: 'kg',
    purchasePrice: 128,
    sellingPrice: 155,
    stockQuantity: 14,
    minStock: 10,
    supplierName: 'Kulkarni Agro Traders',
    isDemo: true,
    updatedAt: nowIso(),
  },
  {
    id: 'prod-soap-pack',
    shopId: DEMO_SHOP_ID,
    name: 'Bath Soap Pack (4x100g)',
    category: 'Personal Care',
    unit: 'pack',
    purchasePrice: 112,
    sellingPrice: 138,
    stockQuantity: 22,
    minStock: 10,
    supplierName: 'Deshmukh Distributors',
    isDemo: true,
    updatedAt: nowIso(),
  },
  {
    id: 'prod-biscuit',
    shopId: DEMO_SHOP_ID,
    name: 'Glucose Biscuits (Family Pack)',
    category: 'Snacks',
    unit: 'pack',
    purchasePrice: 24,
    sellingPrice: 30,
    stockQuantity: 9,
    minStock: 20,
    supplierName: 'Deshmukh Distributors',
    isDemo: true,
    updatedAt: nowIso(),
  },
];

function daysAgo(days: number, hours = 11): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hours, 15, 0, 0);
  return d.toISOString();
}

const demoSales: Sale[] = [
  {
    id: 'sale-001',
    shopId: DEMO_SHOP_ID,
    items: [
      { productId: 'prod-rice-5kg', productName: 'Basmati Rice (5kg)', quantity: 2, unitPrice: 450, total: 900 },
      { productId: 'prod-oil-1l', productName: 'Sunflower Cooking Oil (1L)', quantity: 3, unitPrice: 145, total: 435 },
    ],
    totalAmount: 1335,
    paymentMode: 'upi',
    customerName: 'Sunita Patil',
    source: 'manual',
    isDemo: true,
    createdAt: daysAgo(0, 10),
  },
  {
    id: 'sale-002',
    shopId: DEMO_SHOP_ID,
    items: [
      { productId: 'prod-atta-10kg', productName: 'Chakki Fresh Atta (10kg)', quantity: 1, unitPrice: 420, total: 420 },
      { productId: 'prod-sugar-1kg', productName: 'Refined Sugar (1kg)', quantity: 5, unitPrice: 46, total: 230 },
    ],
    totalAmount: 650,
    paymentMode: 'cash',
    customerName: 'Walk-in Customer',
    source: 'natural_language',
    rawText: '1 atta 10kg aur 5 kg chini cash me becha',
    isDemo: true,
    createdAt: daysAgo(0, 12),
  },
  {
    id: 'sale-003',
    shopId: DEMO_SHOP_ID,
    items: [
      { productId: 'prod-tur-dal', productName: 'Tur Dal (1kg)', quantity: 4, unitPrice: 155, total: 620 },
      { productId: 'prod-tea-250g', productName: 'Assam Tea Powder (250g)', quantity: 2, unitPrice: 120, total: 240 },
    ],
    totalAmount: 860,
    paymentMode: 'upi',
    customerName: 'Anil Joshi',
    source: 'manual',
    isDemo: true,
    createdAt: daysAgo(1, 16),
  },
  {
    id: 'sale-004',
    shopId: DEMO_SHOP_ID,
    items: [
      { productId: 'prod-soap-pack', productName: 'Bath Soap Pack (4x100g)', quantity: 5, unitPrice: 138, total: 690 },
      { productId: 'prod-biscuit', productName: 'Glucose Biscuits (Family Pack)', quantity: 10, unitPrice: 30, total: 300 },
    ],
    totalAmount: 990,
    paymentMode: 'cash',
    source: 'manual',
    isDemo: true,
    createdAt: daysAgo(2, 14),
  },
  {
    id: 'sale-005',
    shopId: DEMO_SHOP_ID,
    items: [
      { productId: 'prod-rice-5kg', productName: 'Basmati Rice (5kg)', quantity: 4, unitPrice: 450, total: 1800 },
    ],
    totalAmount: 1800,
    paymentMode: 'upi',
    source: 'manual',
    isDemo: true,
    createdAt: daysAgo(3, 11),
  },
  {
    id: 'sale-006',
    shopId: DEMO_SHOP_ID,
    items: [
      { productId: 'prod-oil-1l', productName: 'Sunflower Cooking Oil (1L)', quantity: 8, unitPrice: 145, total: 1160 },
      { productId: 'prod-sugar-1kg', productName: 'Refined Sugar (1kg)', quantity: 10, unitPrice: 46, total: 460 },
    ],
    totalAmount: 1620,
    paymentMode: 'card',
    source: 'manual',
    isDemo: true,
    createdAt: daysAgo(4, 15),
  },
];

const demoPOs: PurchaseOrder[] = [
  {
    id: 'po-demo-01',
    shopId: DEMO_SHOP_ID,
    supplierName: 'Sahyadri Oil Depot',
    items: [
      {
        productId: 'prod-oil-1l',
        productName: 'Sunflower Cooking Oil (1L)',
        currentStock: 6,
        suggestedQuantity: 24,
        estimatedUnitCost: 122,
        estimatedTotal: 2928,
      },
    ],
    totalEstimatedCost: 2928,
    status: 'draft',
    notes: 'Auto-suggested because stock (6) is below minimum stock (15).',
    createdAt: daysAgo(0, 9),
    updatedAt: daysAgo(0, 9),
  },
];

// In-memory store state (used when Firestore is not configured)
const mem = {
  shops: new Map<string, ShopProfile>([[DEMO_SHOP_ID, demoShop]]),
  products: new Map<string, Product>(demoProducts.map((p) => [p.id, p])),
  sales: new Map<string, Sale>(demoSales.map((s) => [s.id, s])),
  invoices: new Map<string, Invoice>(),
  purchaseOrders: new Map<string, PurchaseOrder>(demoPOs.map((po) => [po.id, po])),
};

export function isUsingFirestore(): boolean {
  return Boolean(getDb());
}

export async function getShop(shopId: string, ownerId: string): Promise<ShopProfile> {
  const db = getDb();
  if (db) {
    const snap = await db.collection('shops').doc(shopId).get();
    if (snap.exists) {
      const data = snap.data() as ShopProfile;
      if (data.ownerId === ownerId || ownerId === DEMO_OWNER_ID) return data;
    }
    const created: ShopProfile = {
      ...demoShop,
      id: shopId,
      ownerId,
      name: 'My Shop',
      isDemo: false,
      updatedAt: nowIso(),
    };
    await db.collection('shops').doc(shopId).set(created);
    return created;
  }
  const existing = mem.shops.get(shopId);
  if (existing) return existing;
  const created: ShopProfile = { ...demoShop, id: shopId, ownerId, updatedAt: nowIso() };
  mem.shops.set(shopId, created);
  return created;
}

export async function updateShop(shopId: string, ownerId: string, patch: Partial<ShopProfile>): Promise<ShopProfile> {
  const current = await getShop(shopId, ownerId);
  const updated: ShopProfile = {
    ...current,
    ...patch,
    id: shopId,
    ownerId: current.ownerId,
    isDemo: false,
    updatedAt: nowIso(),
  };
  const db = getDb();
  if (db) {
    await db.collection('shops').doc(shopId).set(updated, { merge: true });
  } else {
    mem.shops.set(shopId, updated);
  }
  return updated;
}

export async function listProducts(shopId: string): Promise<Product[]> {
  const db = getDb();
  if (db) {
    const snap = await db.collection('products').where('shopId', '==', shopId).get();
    return snap.docs.map((d) => d.data() as Product);
  }
  return Array.from(mem.products.values()).filter((p) => p.shopId === shopId);
}

export async function upsertProduct(
  shopId: string,
  input: Omit<Product, 'id' | 'shopId' | 'updatedAt'> & { id?: string }
): Promise<Product> {
  const id = input.id || makeId('prod');
  const product: Product = {
    ...input,
    id,
    shopId,
    isDemo: false,
    updatedAt: nowIso(),
  };
  const db = getDb();
  if (db) {
    await db.collection('products').doc(id).set(product, { merge: true });
  } else {
    mem.products.set(id, product);
  }
  return product;
}

export async function deleteProduct(shopId: string, productId: string): Promise<boolean> {
  const db = getDb();
  if (db) {
    const ref = db.collection('products').doc(productId);
    const snap = await ref.get();
    if (!snap.exists || (snap.data() as Product).shopId !== shopId) return false;
    await ref.delete();
    return true;
  }
  const existing = mem.products.get(productId);
  if (!existing || existing.shopId !== shopId) return false;
  mem.products.delete(productId);
  return true;
}

export async function listSales(shopId: string): Promise<Sale[]> {
  const db = getDb();
  if (db) {
    const snap = await db.collection('sales').where('shopId', '==', shopId).get();
    return snap.docs
      .map((d) => d.data() as Sale)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  return Array.from(mem.sales.values())
    .filter((s) => s.shopId === shopId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function recordSaleInStore(
  shopId: string,
  input: {
    items: Array<{ productName: string; productId?: string; quantity: number; unitPrice?: number }>;
    paymentMode: 'cash' | 'upi' | 'card' | 'credit';
    customerName?: string;
    source: 'manual' | 'natural_language' | 'agent';
    rawText?: string;
  }
): Promise<{ sale: Sale; inventoryUpdates: Array<{ productName: string; oldStock: number; newStock: number }> }> {
  const products = await listProducts(shopId);
  const inventoryUpdates: Array<{ productName: string; oldStock: number; newStock: number }> = [];
  const saleItems: Sale['items'] = [];
  let totalAmount = 0;

  for (const item of input.items) {
    const match = products.find(
      (p) =>
        (item.productId && p.id === item.productId) ||
        p.name.toLowerCase().includes(item.productName.toLowerCase()) ||
        item.productName.toLowerCase().includes(p.name.toLowerCase())
    );
    const unitPrice = item.unitPrice ?? match?.sellingPrice ?? 0;
    const total = Number((unitPrice * item.quantity).toFixed(2));
    totalAmount += total;

    saleItems.push({
      productId: match?.id,
      productName: match?.name ?? item.productName,
      quantity: item.quantity,
      unitPrice,
      total,
    });

    if (match) {
      const oldStock = match.stockQuantity;
      const newStock = Math.max(0, oldStock - item.quantity);
      await upsertProduct(shopId, { ...match, stockQuantity: newStock });
      inventoryUpdates.push({ productName: match.name, oldStock, newStock });
    }
  }

  const sale: Sale = {
    id: makeId('sale'),
    shopId,
    items: saleItems,
    totalAmount: Number(totalAmount.toFixed(2)),
    paymentMode: input.paymentMode,
    customerName: input.customerName,
    source: input.source,
    rawText: input.rawText,
    isDemo: false,
    createdAt: nowIso(),
  };

  const db = getDb();
  if (db) {
    await db.collection('sales').doc(sale.id).set(sale);
  } else {
    mem.sales.set(sale.id, sale);
  }

  return { sale, inventoryUpdates };
}

export async function saveInvoice(
  shopId: string,
  invoice: Omit<Invoice, 'id' | 'shopId' | 'createdAt'>
): Promise<{ invoice: Invoice; updatedProducts: number }> {
  const saved: Invoice = {
    ...invoice,
    id: makeId('inv'),
    shopId,
    createdAt: nowIso(),
  };
  const db = getDb();
  if (db) {
    await db.collection('invoices').doc(saved.id).set(saved);
  } else {
    mem.invoices.set(saved.id, saved);
  }

  // Update or add inventory items from the verified invoice
  const products = await listProducts(shopId);
  let updatedProducts = 0;
  for (const item of saved.items) {
    const existing = products.find(
      (p) => p.name.toLowerCase() === item.name.toLowerCase()
    );
    if (existing) {
      await upsertProduct(shopId, {
        ...existing,
        stockQuantity: existing.stockQuantity + item.quantity,
        purchasePrice: item.unitPrice > 0 ? item.unitPrice : existing.purchasePrice,
        supplierName: saved.supplierName || existing.supplierName,
      });
    } else {
      await upsertProduct(shopId, {
        name: item.name,
        category: item.category || 'General',
        unit: 'unit',
        purchasePrice: item.unitPrice,
        sellingPrice: Math.round(item.unitPrice * 1.15),
        stockQuantity: item.quantity,
        minStock: 5,
        supplierName: saved.supplierName,
      });
    }
    updatedProducts++;
  }
  return { invoice: saved, updatedProducts };
}

export async function listInvoices(shopId: string): Promise<Invoice[]> {
  const db = getDb();
  if (db) {
    const snap = await db.collection('invoices').where('shopId', '==', shopId).get();
    return snap.docs.map((d) => d.data() as Invoice);
  }
  return Array.from(mem.invoices.values()).filter((i) => i.shopId === shopId);
}

export async function listPurchaseOrders(shopId: string): Promise<PurchaseOrder[]> {
  const db = getDb();
  if (db) {
    const snap = await db.collection('purchaseOrders').where('shopId', '==', shopId).get();
    return snap.docs.map((d) => d.data() as PurchaseOrder);
  }
  return Array.from(mem.purchaseOrders.values()).filter((p) => p.shopId === shopId);
}

export async function createPurchaseOrderDraft(
  shopId: string,
  supplierName?: string
): Promise<PurchaseOrder> {
  const products = await listProducts(shopId);
  const lowStock = products.filter((p) => p.stockQuantity <= p.minStock);
  const targetProducts = supplierName
    ? lowStock.filter((p) => (p.supplierName || '').toLowerCase().includes(supplierName.toLowerCase()))
    : lowStock;

  const items = targetProducts.map((p) => {
    const suggestedQuantity = Math.max(p.minStock * 2 - p.stockQuantity, p.minStock);
    return {
      productId: p.id,
      productName: p.name,
      currentStock: p.stockQuantity,
      suggestedQuantity,
      estimatedUnitCost: p.purchasePrice,
      estimatedTotal: Number((suggestedQuantity * p.purchasePrice).toFixed(2)),
    };
  });

  const po: PurchaseOrder = {
    id: makeId('po'),
    shopId,
    supplierName: supplierName || targetProducts[0]?.supplierName || 'Preferred Supplier',
    items,
    totalEstimatedCost: Number(items.reduce((acc, i) => acc + i.estimatedTotal, 0).toFixed(2)),
    status: 'draft',
    notes: 'Draft generated from deterministic low-stock calculation. Requires owner approval.',
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };

  const db = getDb();
  if (db) {
    await db.collection('purchaseOrders').doc(po.id).set(po);
  } else {
    mem.purchaseOrders.set(po.id, po);
  }
  return po;
}

export async function updatePurchaseOrderStatus(
  shopId: string,
  poId: string,
  status: PurchaseOrder['status']
): Promise<PurchaseOrder | null> {
  const db = getDb();
  let existing: PurchaseOrder | undefined;
  if (db) {
    const snap = await db.collection('purchaseOrders').doc(poId).get();
    if (snap.exists) existing = snap.data() as PurchaseOrder;
  } else {
    existing = mem.purchaseOrders.get(poId);
  }
  if (!existing || existing.shopId !== shopId) return null;

  const updated: PurchaseOrder = { ...existing, status, updatedAt: nowIso() };
  if (db) {
    await db.collection('purchaseOrders').doc(poId).set(updated, { merge: true });
  } else {
    mem.purchaseOrders.set(poId, updated);
  }
  return updated;
}

export function getDemoShopId(): string {
  return DEMO_SHOP_ID;
}
