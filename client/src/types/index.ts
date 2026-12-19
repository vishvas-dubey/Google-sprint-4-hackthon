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

export interface PurchaseOrder {
  id: string;
  shopId: string;
  supplierName: string;
  items: Array<{
    productId: string;
    productName: string;
    currentStock: number;
    suggestedQuantity: number;
    estimatedUnitCost: number;
    estimatedTotal: number;
  }>;
  totalEstimatedCost: number;
  status: 'draft' | 'approved' | 'rejected' | 'ordered';
  notes?: string;
  createdAt: string;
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
