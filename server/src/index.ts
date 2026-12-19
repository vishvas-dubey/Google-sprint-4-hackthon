import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { env } from './config/env.js';
import { getFirebaseStatus } from './config/firebase.js';
import { getGeminiClient, getGeminiModelName, getGeminiStatus } from './config/gemini.js';
import { attachAuth } from './middleware/auth.js';
import { VERIFIED_SCHEMES } from './data/schemes.js';
import {
  createPurchaseOrderDraft,
  deleteProduct,
  getShop,
  isUsingFirestore,
  listInvoices,
  listProducts,
  listPurchaseOrders,
  listSales,
  recordSaleInStore,
  saveInvoice,
  updatePurchaseOrderStatus,
  updateShop,
  upsertProduct,
} from './services/store.js';
import { agentToolDeclarations, executeAgentTool } from './services/tools.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB limit
});

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '2mb' }));

// Health & system configuration status
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'dukaansahayak-ai',
    storage: isUsingFirestore() ? 'firestore' : 'demo_memory',
    firebase: getFirebaseStatus(),
    gemini: getGeminiStatus(),
    timestamp: new Date().toISOString(),
  });
});

// Attach Firebase auth (or isolated demo session) for all shop routes
app.use('/api', attachAuth);

// --- Dashboard ---
app.get('/api/dashboard', async (req, res) => {
  try {
    const ctx = req.authContext!;
    const [shop, products, sales, purchaseOrders] = await Promise.all([
      getShop(ctx.shopId, ctx.uid),
      listProducts(ctx.shopId),
      listSales(ctx.shopId),
      listPurchaseOrders(ctx.shopId),
    ]);

    const todayStr = new Date().toDateString();
    const todaySales = sales.filter((s) => new Date(s.createdAt).toDateString() === todayStr);
    const todayRevenue = Number(todaySales.reduce((acc, s) => acc + s.totalAmount, 0).toFixed(2));
    const lowStockAlerts = products.filter((p) => p.stockQuantity <= p.minStock);
    const pendingPOs = purchaseOrders.filter((po) => po.status === 'draft');

    // Last 7 days sales chart series
    const chartMap = new Map<string, number>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      chartMap.set(d.toLocaleDateString('en-IN', { weekday: 'short' }), 0);
    }
    for (const s of sales) {
      const d = new Date(s.createdAt);
      const diffDays = (Date.now() - d.getTime()) / (1000 * 60 * 60 * 24);
      if (diffDays <= 7) {
        const label = d.toLocaleDateString('en-IN', { weekday: 'short' });
        chartMap.set(label, (chartMap.get(label) || 0) + s.totalAmount);
      }
    }
    const salesChart = Array.from(chartMap.entries()).map(([day, revenue]) => ({
      day,
      revenue: Number(revenue.toFixed(2)),
    }));

    const relevantSchemes = VERIFIED_SCHEMES.filter(
      (s) => s.level === 'central' || (shop.state.toLowerCase() === 'maharashtra' && s.level === 'maharashtra')
    ).slice(0, 4);

    res.json({
      mode: isUsingFirestore() ? 'firestore' : 'demo',
      shop,
      metrics: {
        todayRevenue,
        todayTransactions: todaySales.length,
        productCount: products.length,
        lowStockCount: lowStockAlerts.length,
        pendingPOCount: pendingPOs.length,
      },
      lowStockAlerts,
      recentTransactions: sales.slice(0, 6),
      pendingPOs,
      relevantSchemes,
      salesChart,
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load dashboard' });
  }
});

// --- Shop Profile ---
app.get('/api/shop', async (req, res) => {
  const ctx = req.authContext!;
  res.json(await getShop(ctx.shopId, ctx.uid));
});

app.put('/api/shop', async (req, res) => {
  try {
    const schema = z.object({
      name: z.string().min(2).max(120).optional(),
      ownerName: z.string().min(2).max(100).optional(),
      businessType: z.string().min(2).max(100).optional(),
      city: z.string().min(2).max(80).optional(),
      state: z.string().min(2).max(80).optional(),
      gstRegistered: z.boolean().optional(),
      udyamRegistered: z.boolean().optional(),
      monthlyTurnover: z.number().nonnegative().optional(),
      employees: z.number().int().nonnegative().optional(),
      phone: z.string().max(30).optional(),
    });
    const parsed = schema.parse(req.body);
    const ctx = req.authContext!;
    res.json(await updateShop(ctx.shopId, ctx.uid, parsed));
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid shop profile' });
  }
});

// --- Products CRUD ---
app.get('/api/products', async (req, res) => {
  res.json(await listProducts(req.authContext!.shopId));
});

app.post('/api/products', async (req, res) => {
  try {
    const schema = z.object({
      id: z.string().optional(),
      name: z.string().min(1).max(120),
      category: z.string().min(1).max(80),
      unit: z.string().min(1).max(30).default('unit'),
      purchasePrice: z.number().nonnegative(),
      sellingPrice: z.number().nonnegative(),
      stockQuantity: z.number().nonnegative(),
      minStock: z.number().nonnegative(),
      supplierName: z.string().max(120).optional(),
    });
    const parsed = schema.parse(req.body);
    res.status(201).json(await upsertProduct(req.authContext!.shopId, parsed));
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid product data' });
  }
});

app.delete('/api/products/:id', async (req, res) => {
  const deleted = await deleteProduct(req.authContext!.shopId, req.params.id);
  if (!deleted) return res.status(404).json({ error: 'Product not found' });
  res.json({ ok: true });
});

// --- Sales ---
app.get('/api/sales', async (req, res) => {
  res.json(await listSales(req.authContext!.shopId));
});

app.post('/api/sales', async (req, res) => {
  try {
    const schema = z.object({
      items: z
        .array(
          z.object({
            productId: z.string().optional(),
            productName: z.string().min(1),
            quantity: z.number().positive(),
            unitPrice: z.number().nonnegative().optional(),
          })
        )
        .min(1),
      paymentMode: z.enum(['cash', 'upi', 'card', 'credit']).default('cash'),
      customerName: z.string().max(100).optional(),
      source: z.enum(['manual', 'natural_language', 'agent']).default('manual'),
      rawText: z.string().optional(),
    });
    const parsed = schema.parse(req.body);
    const result = await recordSaleInStore(req.authContext!.shopId, parsed);
    res.status(201).json(result);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid sale data' });
  }
});

// Natural language sales parsing via Gemini (Hindi / Marathi / English)
app.post('/api/sales/parse', async (req, res) => {
  try {
    const { text, language = 'en' } = z
      .object({ text: z.string().min(2).max(500), language: z.enum(['en', 'hi', 'mr']).optional() })
      .parse(req.body);
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server. Add it to .env to enable AI natural-language sales parsing.',
      });
    }
    const products = await listProducts(req.authContext!.shopId);
    const productList = products.map((p) => `${p.name} (₹${p.sellingPrice}/${p.unit})`).join(', ');
    const response = await ai.models.generateContent({
      model: getGeminiModelName(),
      contents: `Parse this shop sale note (may be in Hindi, Marathi, or English) into strict JSON.
Available shop products: ${productList}
Sale note: "${text}"
Language preference: ${language}

Return ONLY valid JSON with shape:
{"items":[{"productName":"...","quantity":1,"unitPrice":0}],"paymentMode":"cash|upi|card|credit","customerName":""}`,
      config: { responseMimeType: 'application/json' },
    });
    const parsed = JSON.parse(response.text || '{}');
    res.json(parsed);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to parse sale text' });
  }
});

// --- Invoices ---
app.get('/api/invoices', async (req, res) => {
  res.json(await listInvoices(req.authContext!.shopId));
});

app.post('/api/invoices/extract', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No invoice file uploaded.' });
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server. Add it to .env to extract supplier invoices with Gemini.',
      });
    }
    const base64 = req.file.buffer.toString('base64');
    const response = await ai.models.generateContent({
      model: getGeminiModelName(),
      contents: [
        {
          role: 'user',
          parts: [
            {
              inlineData: {
                mimeType: req.file.mimetype,
                data: base64,
              },
            },
            {
              text: `Extract supplier invoice data from this image/PDF as strict JSON.
If a field is not visible, use empty string or 0. Do not invent values.
Return JSON shape:
{
  "supplierName": "",
  "invoiceNumber": "",
  "invoiceDate": "YYYY-MM-DD",
  "items": [{"name": "", "quantity": 1, "unitPrice": 0, "total": 0, "category": "General"}],
  "totalAmount": 0
}`,
            },
          ],
        },
      ],
      config: { responseMimeType: 'application/json' },
    });
    res.json(JSON.parse(response.text || '{}'));
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Invoice extraction failed' });
  }
});

app.post('/api/invoices', async (req, res) => {
  try {
    const schema = z.object({
      supplierName: z.string().min(1),
      invoiceNumber: z.string().default('N/A'),
      invoiceDate: z.string().default(new Date().toISOString().slice(0, 10)),
      items: z
        .array(
          z.object({
            name: z.string().min(1),
            quantity: z.number().positive(),
            unitPrice: z.number().nonnegative(),
            total: z.number().nonnegative(),
            category: z.string().optional(),
          })
        )
        .min(1),
      totalAmount: z.number().nonnegative(),
    });
    const parsed = schema.parse(req.body);
    const saved = await saveInvoice(req.authContext!.shopId, {
      ...parsed,
      status: 'verified',
    });
    res.status(201).json(saved);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid invoice data' });
  }
});

// --- Purchase Orders ---
app.get('/api/purchase-orders', async (req, res) => {
  res.json(await listPurchaseOrders(req.authContext!.shopId));
});

app.post('/api/purchase-orders/draft', async (req, res) => {
  const po = await createPurchaseOrderDraft(req.authContext!.shopId, req.body?.supplierName);
  res.status(201).json(po);
});

app.patch('/api/purchase-orders/:id/status', async (req, res) => {
  const parsed = z.object({ status: z.enum(['draft', 'approved', 'rejected', 'ordered']) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid status' });
  const updated = await updatePurchaseOrderStatus(req.authContext!.shopId, req.params.id, parsed.data.status);
  if (!updated) return res.status(404).json({ error: 'Purchase order not found' });
  res.json(updated);
});

// --- JanSahayak: Schemes & Circular Upload ---
app.get('/api/schemes', (req, res) => {
  const { q, level, category } = req.query as Record<string, string | undefined>;
  let schemes = VERIFIED_SCHEMES;
  if (level && level !== 'all') {
    schemes = schemes.filter((s) => s.level === level);
  }
  if (category && category !== 'all') {
    schemes = schemes.filter((s) => s.category === category);
  }
  if (q) {
    const query = q.toLowerCase();
    schemes = schemes.filter(
      (s) =>
        s.name.toLowerCase().includes(query) ||
        s.nameHi.includes(q) ||
        s.nameMr.includes(q) ||
        s.summary.toLowerCase().includes(query) ||
        s.tags.some((t) => t.toLowerCase().includes(query))
    );
  }
  res.json({ schemes });
});

app.post('/api/documents/analyze', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No government circular or notice uploaded.' });
    const language = (req.body?.language as string) || 'en';
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server. Add it to .env to analyze government circulars.',
      });
    }
    const base64 = req.file.buffer.toString('base64');
    const response = await ai.models.generateContent({
      model: getGeminiModelName(),
      contents: [
        {
          role: 'user',
          parts: [
            { inlineData: { mimeType: req.file.mimetype, data: base64 } },
            {
              text: `Analyze this government circular/notice for a small Indian shopkeeper. Respond in language code "${language}" (en=English, hi=Hindi, mr=Marathi).
Never invent facts or deadlines not in the document.
Return strict JSON:
{
  "title": "",
  "issuingAuthority": "",
  "summary": "",
  "importantDates": [""],
  "actionItems": [""],
  "warnings": [""]
}`,
            },
          ],
        },
      ],
      config: { responseMimeType: 'application/json' },
    });
    res.json(JSON.parse(response.text || '{}'));
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Document analysis failed' });
  }
});

// --- Unified AI Agent (Gemini Function Calling) ---
app.post('/api/agent/chat', async (req, res) => {
  try {
    const schema = z.object({
      message: z.string().min(1).max(1500),
      language: z.enum(['en', 'hi', 'mr']).default('en'),
      history: z
        .array(
          z.object({
            role: z.enum(['user', 'model']),
            text: z.string(),
          })
        )
        .optional()
        .default([]),
    });
    const { message, language, history } = schema.parse(req.body);
    const ai = getGeminiClient();

    if (!ai) {
      return res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Add your Gemini API key in .env to enable live DukaanDost & JanSahayak AI responses.',
      });
    }

    const ctx = req.authContext!;
    const shop = await getShop(ctx.shopId, ctx.uid);
    const langName = language === 'hi' ? 'Hindi (Devanagari)' : language === 'mr' ? 'Marathi (Devanagari)' : 'English';

    const systemInstruction = `You are DukaanSahayak AI, a helpful multilingual assistant for small Indian shopkeepers.
Respond strictly in ${langName}.
You coordinate two specialized agents:
- DukaanDost: inventory, sales, invoices, purchase orders, business reports.
- JanSahayak: verified Indian Central and Maharashtra government schemes, eligibility guidance, and required documents.

Shop profile: ${shop.name}, ${shop.businessType}, ${shop.city}, ${shop.state}. Udyam registered: ${shop.udyamRegistered}. GST registered: ${shop.gstRegistered}.

Rules:
- ALWAYS use the provided tools to read/modify shop data or search government schemes. Never fabricate database results, scheme amounts, deadlines, or links.
- Never guarantee government scheme eligibility or approval. Always remind the user that final decisions belong to the official authority.
- If a request is ambiguous, ask a brief clarifying question before calling a mutating tool.`;

    const contents: any[] = [
      ...history.slice(-8).map((h) => ({
        role: h.role,
        parts: [{ text: h.text }],
      })),
      { role: 'user', parts: [{ text: message }] },
    ];

    const toolCallsMade: Array<{
      name: string;
      agent: 'dukaandost' | 'jansahayak';
      requiresApproval?: boolean;
      args: Record<string, unknown>;
      result: unknown;
    }> = [];

    let finalReply = '';
    for (let step = 0; step < 8; step++) {
      const response = await ai.models.generateContent({
        model: getGeminiModelName(),
        contents,
        config: {
          systemInstruction,
          tools: [{ functionDeclarations: agentToolDeclarations }],
        },
      });

      const functionCalls = response.functionCalls;
      if (!functionCalls || functionCalls.length === 0) {
        finalReply = response.text || '';
        break;
      }

      const modelParts = response.candidates?.[0]?.content?.parts || [];
      contents.push({ role: 'model', parts: modelParts });

      const responseParts = [];
      for (const call of functionCalls) {
        const callName = call.name || '';
        const callArgs = (call.args || {}) as Record<string, unknown>;
        const exec = await executeAgentTool(callName, callArgs, {
          shopId: ctx.shopId,
          ownerId: ctx.uid,
        });
        toolCallsMade.push({
          name: callName,
          agent: exec.agent,
          requiresApproval: exec.requiresApproval,
          args: callArgs,
          result: exec.result,
        });
        responseParts.push({
          functionResponse: {
            name: callName,
            response: exec.result as Record<string, unknown>,
          },
        });
      }
      contents.push({ role: 'user', parts: responseParts });
    }

    if (!finalReply && toolCallsMade.length > 0) {
      const summaryResponse = await ai.models.generateContent({
        model: getGeminiModelName(),
        contents: [
          ...contents,
          {
            role: 'user',
            parts: [
              {
                text: `Please provide a clear, concise final answer in ${langName} based strictly on the tool results above. Do not call any more tools.`,
              },
            ],
          },
        ],
        config: { systemInstruction },
      });
      finalReply = summaryResponse.text || '';
    }

    const activeAgent = toolCallsMade.some((t) => t.agent === 'jansahayak')
      ? toolCallsMade.some((t) => t.agent === 'dukaandost')
        ? 'both'
        : 'jansahayak'
      : 'dukaandost';

    res.json({
      reply: finalReply || 'Done. I have processed your request using the verified backend tools.',
      agent: activeAgent,
      toolCalls: toolCallsMade,
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Agent request failed' });
  }
});

// --- Serve built frontend in production (Google Cloud Run) ---
const clientDist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.listen(env.PORT, () => {
  console.log(`[DukaanSahayak AI] Server listening on http://localhost:${env.PORT}`);
  console.log(`[DukaanSahayak AI] Storage: ${isUsingFirestore() ? 'Cloud Firestore' : 'In-memory Demo Mode'}`);
  console.log(`[DukaanSahayak AI] Gemini API: ${getGeminiStatus().configured ? 'Configured' : 'Not configured (set GEMINI_API_KEY)'}`);
});
