import { Type, type FunctionDeclaration } from '@google/genai';
import { z } from 'zod';
import { VERIFIED_SCHEMES } from '../data/schemes.js';
import {
  createPurchaseOrderDraft,
  getShop,
  listProducts,
  listSales,
  recordSaleInStore,
  upsertProduct,
} from './store.js';

export const agentToolDeclarations: FunctionDeclaration[] = [
  {
    name: 'getInventory',
    description: 'Fetch current shop inventory, product prices, stock quantities, and deterministic low-stock alerts.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        lowStockOnly: {
          type: Type.BOOLEAN,
          description: 'If true, return only items where stockQuantity <= minStock.',
        },
        query: {
          type: Type.STRING,
          description: 'Optional product name or category filter.',
        },
      },
    },
  },
  {
    name: 'recordSale',
    description: 'Record a completed sale in the shop and deterministically deduct sold quantities from inventory.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        items: {
          type: Type.ARRAY,
          description: 'List of items sold.',
          items: {
            type: Type.OBJECT,
            properties: {
              productName: { type: Type.STRING },
              quantity: { type: Type.NUMBER },
              unitPrice: { type: Type.NUMBER },
            },
            required: ['productName', 'quantity'],
          },
        },
        paymentMode: {
          type: Type.STRING,
          description: 'Payment mode: cash, upi, card, or credit.',
        },
        customerName: {
          type: Type.STRING,
        },
      },
      required: ['items', 'paymentMode'],
    },
  },
  {
    name: 'extractInvoice',
    description: 'Guidance tool indicating that supplier invoice images/PDFs should be uploaded via the Invoice Upload panel for Gemini multimodal extraction.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        note: { type: Type.STRING },
      },
    },
  },
  {
    name: 'updateInventory',
    description: 'Update the stock quantity or selling/purchase price of an existing product, or add a new product.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        productName: { type: Type.STRING },
        stockQuantity: { type: Type.NUMBER },
        purchasePrice: { type: Type.NUMBER },
        sellingPrice: { type: Type.NUMBER },
        minStock: { type: Type.NUMBER },
        category: { type: Type.STRING },
      },
      required: ['productName'],
    },
  },
  {
    name: 'getSalesSummary',
    description: 'Compute deterministic daily or weekly sales summary including total revenue, transaction count, and payment breakdown.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        period: {
          type: Type.STRING,
          description: 'today or week',
        },
      },
    },
  },
  {
    name: 'generatePurchaseOrderDraft',
    description: 'Generate a purchase order draft for low-stock items. Requires human approval before ordering.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        supplierName: {
          type: Type.STRING,
          description: 'Optional supplier name filter.',
        },
      },
    },
  },
  {
    name: 'searchSchemes',
    description: 'Search verified Indian Central and Maharashtra government schemes relevant to small shopkeepers.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: { type: Type.STRING },
        level: { type: Type.STRING, description: 'central, maharashtra, or all' },
        category: { type: Type.STRING, description: 'loan, subsidy, insurance, registration, pension, digital' },
      },
    },
  },
  {
    name: 'checkEligibility',
    description: 'Assess potential (non-guaranteed) relevance and eligibility criteria of a specific government scheme against the shop profile.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        schemeId: { type: Type.STRING },
      },
      required: ['schemeId'],
    },
  },
  {
    name: 'getDocumentChecklist',
    description: 'Get the required documents checklist and official application steps for a verified government scheme.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        schemeId: { type: Type.STRING },
      },
      required: ['schemeId'],
    },
  },
];

export async function executeAgentTool(
  name: string,
  rawArgs: Record<string, unknown>,
  ctx: { shopId: string; ownerId: string }
): Promise<{ result: unknown; agent: 'dukaandost' | 'jansahayak'; requiresApproval?: boolean }> {
  switch (name) {
    case 'getInventory': {
      const args = z
        .object({ lowStockOnly: z.boolean().optional(), query: z.string().optional() })
        .parse(rawArgs);
      let products = await listProducts(ctx.shopId);
      if (args.query) {
        const q = args.query.toLowerCase();
        products = products.filter(
          (p) => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
        );
      }
      if (args.lowStockOnly) {
        products = products.filter((p) => p.stockQuantity <= p.minStock);
      }
      return {
        agent: 'dukaandost',
        result: {
          count: products.length,
          lowStockCount: products.filter((p) => p.stockQuantity <= p.minStock).length,
          products: products.map((p) => ({
            name: p.name,
            category: p.category,
            stockQuantity: p.stockQuantity,
            minStock: p.minStock,
            sellingPrice: p.sellingPrice,
            isLowStock: p.stockQuantity <= p.minStock,
          })),
        },
      };
    }

    case 'recordSale': {
      const args = z
        .object({
          items: z.array(
            z.object({
              productName: z.string().min(1),
              quantity: z.number().positive(),
              unitPrice: z.number().nonnegative().optional(),
            })
          ).min(1),
          paymentMode: z.enum(['cash', 'upi', 'card', 'credit']).default('cash'),
          customerName: z.string().optional(),
        })
        .parse(rawArgs);
      const recorded = await recordSaleInStore(ctx.shopId, {
        ...args,
        source: 'agent',
      });
      return {
        agent: 'dukaandost',
        result: {
          status: 'recorded',
          saleId: recorded.sale.id,
          totalAmount: recorded.sale.totalAmount,
          paymentMode: recorded.sale.paymentMode,
          inventoryUpdates: recorded.inventoryUpdates,
        },
      };
    }

    case 'extractInvoice': {
      return {
        agent: 'dukaandost',
        result: {
          message:
            'Please upload the supplier invoice image or PDF in the DukaanDost -> Invoices tab so Gemini can extract all line items for your review before saving.',
        },
      };
    }

    case 'updateInventory': {
      const args = z
        .object({
          productName: z.string().min(1),
          stockQuantity: z.number().nonnegative().optional(),
          purchasePrice: z.number().nonnegative().optional(),
          sellingPrice: z.number().nonnegative().optional(),
          minStock: z.number().nonnegative().optional(),
          category: z.string().optional(),
        })
        .parse(rawArgs);
      const products = await listProducts(ctx.shopId);
      const existing = products.find((p) =>
        p.name.toLowerCase().includes(args.productName.toLowerCase())
      );
      const updated = await upsertProduct(ctx.shopId, {
        id: existing?.id,
        name: existing?.name ?? args.productName,
        category: args.category ?? existing?.category ?? 'General',
        unit: existing?.unit ?? 'unit',
        purchasePrice: args.purchasePrice ?? existing?.purchasePrice ?? 0,
        sellingPrice: args.sellingPrice ?? existing?.sellingPrice ?? 0,
        stockQuantity: args.stockQuantity ?? existing?.stockQuantity ?? 0,
        minStock: args.minStock ?? existing?.minStock ?? 5,
        supplierName: existing?.supplierName,
      });
      return {
        agent: 'dukaandost',
        result: {
          status: existing ? 'updated' : 'created',
          product: updated,
        },
      };
    }

    case 'getSalesSummary': {
      const args = z.object({ period: z.enum(['today', 'week']).default('today') }).parse(rawArgs);
      const sales = await listSales(ctx.shopId);
      const now = new Date();
      const filtered = sales.filter((s) => {
        const d = new Date(s.createdAt);
        if (args.period === 'today') {
          return d.toDateString() === now.toDateString();
        }
        const diffDays = (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
        return diffDays <= 7;
      });
      const totalRevenue = Number(filtered.reduce((sum, s) => sum + s.totalAmount, 0).toFixed(2));
      const byPayment: Record<string, number> = {};
      for (const s of filtered) {
        byPayment[s.paymentMode] = (byPayment[s.paymentMode] || 0) + s.totalAmount;
      }
      return {
        agent: 'dukaandost',
        result: {
          period: args.period,
          transactionCount: filtered.length,
          totalRevenue,
          byPayment,
        },
      };
    }

    case 'generatePurchaseOrderDraft': {
      const args = z.object({ supplierName: z.string().optional() }).parse(rawArgs);
      const po = await createPurchaseOrderDraft(ctx.shopId, args.supplierName);
      return {
        agent: 'dukaandost',
        requiresApproval: true,
        result: {
          status: 'draft_created',
          purchaseOrderId: po.id,
          supplierName: po.supplierName,
          itemCount: po.items.length,
          totalEstimatedCost: po.totalEstimatedCost,
          note: 'Draft created and awaiting shop owner approval in DukaanDost -> Purchase Orders.',
        },
      };
    }

    case 'searchSchemes': {
      const args = z
        .object({
          query: z.string().optional(),
          level: z.enum(['central', 'maharashtra', 'all']).optional(),
          category: z.string().optional(),
        })
        .parse(rawArgs);
      let matches = VERIFIED_SCHEMES;
      if (args.level && args.level !== 'all') {
        matches = matches.filter((s) => s.level === args.level);
      }
      if (args.category) {
        matches = matches.filter((s) => s.category === args.category);
      }
      if (args.query) {
        const q = args.query.toLowerCase();
        matches = matches.filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            s.summary.toLowerCase().includes(q) ||
            s.tags.some((t) => t.toLowerCase().includes(q))
        );
      }
      return {
        agent: 'jansahayak',
        result: {
          count: matches.length,
          disclaimer: 'Information is for discovery only; final eligibility is decided by the official authority.',
          schemes: matches.map((s) => ({
            id: s.id,
            name: s.name,
            level: s.level,
            category: s.category,
            authority: s.authority,
            officialUrl: s.officialUrl,
            lastVerifiedDate: s.lastVerifiedDate,
            summary: s.summary,
          })),
        },
      };
    }

    case 'checkEligibility': {
      const args = z.object({ schemeId: z.string() }).parse(rawArgs);
      const scheme = VERIFIED_SCHEMES.find((s) => s.id === args.schemeId);
      if (!scheme) {
        return { agent: 'jansahayak', result: { error: `Scheme not found: ${args.schemeId}` } };
      }
      const shop = await getShop(ctx.shopId, ctx.ownerId);
      const checks: string[] = [];
      if (scheme.level === 'maharashtra') {
        checks.push(
          shop.state.toLowerCase() === 'maharashtra'
            ? 'State matches: Shop is located in Maharashtra.'
            : `Note: Scheme is for Maharashtra, but shop profile state is ${shop.state}.`
        );
      }
      if (!shop.udyamRegistered && scheme.id === 'cgtmse') {
        checks.push('Action suggested: Udyam Registration is typically required before applying for CGTMSE.');
      }
      return {
        agent: 'jansahayak',
        result: {
          schemeName: scheme.name,
          authority: scheme.authority,
          officialUrl: scheme.officialUrl,
          lastVerifiedDate: scheme.lastVerifiedDate,
          guaranteed: false,
          profileChecks: checks,
          criteriaToVerify: scheme.eligibilityCriteria,
          disclaimer: 'Final eligibility and approval are determined solely by the official authority or lender.',
        },
      };
    }

    case 'getDocumentChecklist': {
      const args = z.object({ schemeId: z.string() }).parse(rawArgs);
      const scheme = VERIFIED_SCHEMES.find((s) => s.id === args.schemeId);
      if (!scheme) {
        return { agent: 'jansahayak', result: { error: `Scheme not found: ${args.schemeId}` } };
      }
      return {
        agent: 'jansahayak',
        result: {
          schemeName: scheme.name,
          requiredDocuments: scheme.requiredDocuments,
          applicationSteps: scheme.applicationSteps,
          officialUrl: scheme.officialUrl,
          lastVerifiedDate: scheme.lastVerifiedDate,
        },
      };
    }

    default:
      return {
        agent: 'dukaandost',
        result: { error: `Unknown tool: ${name}` },
      };
  }
}
