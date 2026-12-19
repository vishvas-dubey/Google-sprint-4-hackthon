export type Language = 'en' | 'hi' | 'mr';

export interface ShopProfile {
  id: string;
  ownerId: string;
  name: string;
  ownerName: string;
  businessType: string;
  city: string;
  state: string;
  gstRegistered: boolean;
  udyamRegistered: boolean;
  monthlyTurnover: number;
  employees: number;
  phone?: string;
  isDemo?: boolean;
  updatedAt: string;
}

export interface Product {
  id: string;
  shopId: string;
  name: string;
  category: string;
  unit: string;
  purchasePrice: number;
  sellingPrice: number;
  stockQuantity: number;
  minStock: number;
  supplierName?: string;
  isDemo?: boolean;
  updatedAt: string;
}

export interface SaleItem {
  productId?: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface Sale {
  id: string;
  shopId: string;
  items: SaleItem[];
  totalAmount: number;
  paymentMode: 'cash' | 'upi' | 'card' | 'credit';
  customerName?: string;
  source: 'manual' | 'natural_language' | 'agent';
  rawText?: string;
  isDemo?: boolean;
  createdAt: string;
}

export interface InvoiceItem {
  name: string;
  quantity: number;
  unitPrice: number;
  total: number;
  category?: string;
}

export interface Invoice {
  id: string;
  shopId: string;
  supplierName: string;
  invoiceNumber: string;
  invoiceDate: string;
  items: InvoiceItem[];
  totalAmount: number;
  status: 'verified' | 'pending_review';
  createdAt: string;
}

export interface PurchaseOrderItem {
  productId: string;
  productName: string;
  currentStock: number;
  suggestedQuantity: number;
  estimatedUnitCost: number;
  estimatedTotal: number;
}

export interface PurchaseOrder {
  id: string;
  shopId: string;
  supplierName: string;
  items: PurchaseOrderItem[];
  totalEstimatedCost: number;
  status: 'draft' | 'approved' | 'rejected' | 'ordered';
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface GovernmentScheme {
  id: string;
  name: string;
  nameHi: string;
  nameMr: string;
  authority: string;
  level: 'central' | 'maharashtra';
  category: 'loan' | 'subsidy' | 'insurance' | 'registration' | 'pension' | 'digital';
  summary: string;
  benefits: string[];
  eligibilityCriteria: string[];
  requiredDocuments: string[];
  applicationSteps: string[];
  officialUrl: string;
  lastVerifiedDate: string;
  verificationStatus: 'verified' | 'needs_review';
  tags: string[];
}
