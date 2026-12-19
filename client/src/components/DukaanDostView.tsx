import React, { useEffect, useState } from 'react';
import {
  Check,
  ClipboardList,
  FileUp,
  Package,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import { apiDelete, apiGet, apiPatch, apiPost, apiPut, apiUpload } from '../lib/api';
import type { Language, Product, PurchaseOrder, Sale, ShopProfile } from '../types';

interface Props {
  language: Language;
  onDataChanged: () => void;
}

type SubTab = 'inventory' | 'sales' | 'invoices' | 'pos' | 'profile';

export const DukaanDostView: React.FC<Props> = ({ onDataChanged }) => {
  const [subTab, setSubTab] = useState<SubTab>('inventory');
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [pos, setPos] = useState<PurchaseOrder[]>([]);
  const [shop, setShop] = useState<ShopProfile | null>(null);
  const [toast, setToast] = useState('');

  // Product form
  const [newProd, setNewProd] = useState({
    name: '',
    category: 'Grains & Staples',
    unit: 'unit',
    purchasePrice: 0,
    sellingPrice: 0,
    stockQuantity: 10,
    minStock: 5,
    supplierName: '',
  });

  // Natural language sale entry
  const [nlText, setNlText] = useState('');
  const [nlParsing, setNlParsing] = useState(false);
  const [nlDraft, setNlDraft] = useState<{
    items: Array<{ productName: string; quantity: number; unitPrice?: number }>;
    paymentMode: 'cash' | 'upi' | 'card' | 'credit';
    customerName?: string;
  } | null>(null);

  // Invoice extraction
  const [invUploading, setInvUploading] = useState(false);
  const [invDraft, setInvDraft] = useState<{
    supplierName: string;
    invoiceNumber: string;
    invoiceDate: string;
    items: Array<{ name: string; quantity: number; unitPrice: number; total: number; category?: string }>;
    totalAmount: number;
  } | null>(null);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const loadAll = async () => {
    const [p, s, po, sh] = await Promise.all([
      apiGet<Product[]>('/api/products'),
      apiGet<Sale[]>('/api/sales'),
      apiGet<PurchaseOrder[]>('/api/purchase-orders'),
      apiGet<ShopProfile>('/api/shop'),
    ]);
    setProducts(p);
    setSales(s);
    setPos(po);
    setShop(sh);
  };

  useEffect(() => {
    loadAll().catch(() => {});
  }, []);

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProd.name.trim()) return;
    await apiPost('/api/products', newProd);
    setNewProd({
      name: '',
      category: 'Grains & Staples',
      unit: 'unit',
      purchasePrice: 0,
      sellingPrice: 0,
      stockQuantity: 10,
      minStock: 5,
      supplierName: '',
    });
    await loadAll();
    onDataChanged();
    flash('Product saved to inventory.');
  };

  const handleDeleteProduct = async (id: string) => {
    await apiDelete(`/api/products/${id}`);
    await loadAll();
    onDataChanged();
    flash('Product removed.');
  };

  const handleParseSale = async () => {
    if (!nlText.trim()) return;
    setNlParsing(true);
    try {
      const parsed = await apiPost<typeof nlDraft>('/api/sales/parse', { text: nlText });
      setNlDraft(parsed);
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Could not parse sale text');
    } finally {
      setNlParsing(false);
    }
  };

  const handleConfirmSale = async () => {
    if (!nlDraft) return;
    await apiPost('/api/sales', { ...nlDraft, source: 'natural_language', rawText: nlText });
    setNlDraft(null);
    setNlText('');
    await loadAll();
    onDataChanged();
    flash('Sale recorded and inventory updated.');
  };

  const handleExtractInvoice = async (file: File) => {
    setInvUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiUpload<typeof invDraft>('/api/invoices/extract', fd);
      setInvDraft(res);
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Invoice extraction failed');
    } finally {
      setInvUploading(false);
    }
  };

  const handleSaveInvoice = async () => {
    if (!invDraft) return;
    await apiPost('/api/invoices', invDraft);
    setInvDraft(null);
    await loadAll();
    onDataChanged();
    flash('Verified invoice saved and stock updated.');
  };

  const handleCreatePODraft = async () => {
    await apiPost('/api/purchase-orders/draft', {});
    await loadAll();
    onDataChanged();
    flash('Purchase order draft created from low-stock items.');
  };

  const handlePOStatus = async (id: string, status: PurchaseOrder['status']) => {
    await apiPatch(`/api/purchase-orders/${id}/status`, { status });
    await loadAll();
    onDataChanged();
    flash(`Purchase order marked as ${status}.`);
  };

  const handleSaveShop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shop) return;
    await apiPut('/api/shop', shop);
    onDataChanged();
    flash('Shop profile updated.');
  };

  const tabs: Array<{ id: SubTab; label: string; icon: React.ElementType }> = [
    { id: 'inventory', label: 'Inventory', icon: Package },
    { id: 'sales', label: 'Sales Entry', icon: ShoppingBag },
    { id: 'invoices', label: 'Invoices', icon: FileUp },
    { id: 'pos', label: 'Purchase Orders', icon: ClipboardList },
    { id: 'profile', label: 'Shop Profile', icon: Store },
  ];

  return (
    <div className="space-y-5">
      {toast && (
        <div className="bg-navy-900 text-white text-sm px-4 py-2.5 rounded-xl shadow-md">
          {toast}
        </div>
      )}

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
                active
                  ? 'bg-saffron-500 text-white shadow-sm'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* INVENTORY */}
      {subTab === 'inventory' && (
        <div className="space-y-5">
          <form
            onSubmit={handleAddProduct}
            className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
          >
            <input
              required
              placeholder="Product name"
              value={newProd.name}
              onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
              className="border border-slate-200 rounded-xl px-3 py-2 text-sm"
            />
            <input
              placeholder="Category"
              value={newProd.category}
              onChange={(e) => setNewProd({ ...newProd, category: e.target.value })}
              className="border border-slate-200 rounded-xl px-3 py-2 text-sm"
            />
            <input
              type="number"
              placeholder="Purchase ₹"
              value={newProd.purchasePrice || ''}
              onChange={(e) => setNewProd({ ...newProd, purchasePrice: Number(e.target.value) })}
              className="border border-slate-200 rounded-xl px-3 py-2 text-sm"
            />
            <input
              type="number"
              placeholder="Selling ₹"
              value={newProd.sellingPrice || ''}
              onChange={(e) => setNewProd({ ...newProd, sellingPrice: Number(e.target.value) })}
              className="border border-slate-200 rounded-xl px-3 py-2 text-sm"
            />
            <input
              type="number"
              placeholder="Stock Qty"
              value={newProd.stockQuantity}
              onChange={(e) => setNewProd({ ...newProd, stockQuantity: Number(e.target.value) })}
              className="border border-slate-200 rounded-xl px-3 py-2 text-sm"
            />
            <input
              type="number"
              placeholder="Min Stock"
              value={newProd.minStock}
              onChange={(e) => setNewProd({ ...newProd, minStock: Number(e.target.value) })}
              className="border border-slate-200 rounded-xl px-3 py-2 text-sm"
            />
            <input
              placeholder="Supplier"
              value={newProd.supplierName}
              onChange={(e) => setNewProd({ ...newProd, supplierName: e.target.value })}
              className="border border-slate-200 rounded-xl px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="bg-navy-900 hover:bg-navy-800 text-white rounded-xl px-4 py-2 text-sm font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Add Product
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Buy / Sell</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((p) => {
                  const low = p.stockQuantity <= p.minStock;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-navy-900">{p.name}</td>
                      <td className="px-4 py-3 text-slate-600">{p.category}</td>
                      <td className="px-4 py-3">
                        ₹{p.purchasePrice} / <span className="font-semibold">₹{p.sellingPrice}</span>
                      </td>
                      <td className="px-4 py-3">
                        {p.stockQuantity} {p.unit} (min {p.minStock})
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                            low ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {low ? 'Low Stock' : 'In Stock'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleDeleteProduct(p.id)}
                          className="text-slate-400 hover:text-red-600"
                          title="Delete product"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* NATURAL LANGUAGE SALES */}
      {subTab === 'sales' && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <h3 className="font-bold text-navy-900">
              Natural Language Sales Entry (Hindi / Marathi / English)
            </h3>
            <p className="text-xs text-slate-500">
              Example: &quot;2 Basmati Rice aur 3 Sunflower Oil UPI se becha&quot; or &quot;Sold 5 kg sugar cash&quot;
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                value={nlText}
                onChange={(e) => setNlText(e.target.value)}
                placeholder="Type your sale in Hindi, Marathi, or English..."
                className="flex-1 border border-slate-200 rounded-xl px-4 py-2.5 text-sm"
              />
              <button
                onClick={handleParseSale}
                disabled={nlParsing}
                className="bg-saffron-500 hover:bg-saffron-600 text-white font-semibold px-5 py-2.5 rounded-xl text-sm disabled:opacity-50"
              >
                {nlParsing ? 'Parsing...' : 'Parse with AI'}
              </button>
            </div>

            {nlDraft && (
              <div className="mt-3 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-sm">
                <p className="font-semibold text-navy-900">Review before saving:</p>
                {nlDraft.items.map((it, idx) => (
                  <p key={idx} className="text-slate-700">
                    • {it.productName} × {it.quantity}
                  </p>
                ))}
                <p className="text-xs text-slate-500">Payment Mode: {nlDraft.paymentMode}</p>
                <div className="flex gap-2 pt-2">
                  <button
                    onClick={handleConfirmSale}
                    className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-xs font-semibold"
                  >
                    Confirm &amp; Update Inventory
                  </button>
                  <button
                    onClick={() => setNlDraft(null)}
                    className="bg-white border border-slate-300 px-4 py-2 rounded-lg text-xs font-semibold"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h3 className="font-bold text-navy-900 mb-3">Sales History</h3>
            <div className="divide-y divide-slate-100">
              {sales.map((s) => (
                <div key={s.id} className="py-3 flex justify-between items-center text-sm">
                  <div>
                    <p className="font-semibold text-navy-900">
                      {s.items.map((i) => `${i.productName} ×${i.quantity}`).join(', ')}
                    </p>
                    <p className="text-xs text-slate-500">
                      {s.paymentMode.toUpperCase()} • {s.source} • {new Date(s.createdAt).toLocaleString('en-IN')}
                    </p>
                  </div>
                  <span className="font-bold text-emerald-700">₹{s.totalAmount.toLocaleString('en-IN')}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* INVOICE EXTRACTION */}
      {subTab === 'invoices' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-navy-900">Supplier Invoice Upload (Gemini Multimodal)</h3>
              <p className="text-xs text-slate-500">
                Upload an invoice image or PDF. Review and edit the extracted values before saving to inventory.
              </p>
            </div>
            <label className="bg-navy-900 hover:bg-navy-800 text-white px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer inline-flex items-center gap-2 shrink-0">
              <FileUp className="w-4 h-4" />
              {invUploading ? 'Extracting...' : 'Upload Invoice'}
              <input
                type="file"
                accept="image/*,.pdf"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleExtractInvoice(file);
                }}
              />
            </label>
          </div>

          {invDraft && (
            <div className="border border-saffron-200 bg-saffron-50/40 rounded-xl p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  value={invDraft.supplierName}
                  onChange={(e) => setInvDraft({ ...invDraft, supplierName: e.target.value })}
                  placeholder="Supplier Name"
                  className="border border-slate-300 bg-white rounded-lg px-3 py-2 text-sm"
                />
                <input
                  value={invDraft.invoiceNumber}
                  onChange={(e) => setInvDraft({ ...invDraft, invoiceNumber: e.target.value })}
                  placeholder="Invoice Number"
                  className="border border-slate-300 bg-white rounded-lg px-3 py-2 text-sm"
                />
                <input
                  type="date"
                  value={invDraft.invoiceDate}
                  onChange={(e) => setInvDraft({ ...invDraft, invoiceDate: e.target.value })}
                  className="border border-slate-300 bg-white rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-2">
                {invDraft.items.map((item, idx) => (
                  <div key={idx} className="grid grid-cols-4 gap-2 text-sm">
                    <input
                      value={item.name}
                      onChange={(e) => {
                        const items = [...invDraft.items];
                        items[idx] = { ...item, name: e.target.value };
                        setInvDraft({ ...invDraft, items });
                      }}
                      className="col-span-2 border border-slate-300 bg-white rounded-lg px-2 py-1.5"
                    />
                    <input
                      type="number"
                      value={item.quantity}
                      onChange={(e) => {
                        const items = [...invDraft.items];
                        const qty = Number(e.target.value);
                        items[idx] = { ...item, quantity: qty, total: qty * item.unitPrice };
                        setInvDraft({ ...invDraft, items });
                      }}
                      className="border border-slate-300 bg-white rounded-lg px-2 py-1.5"
                    />
                    <input
                      type="number"
                      value={item.unitPrice}
                      onChange={(e) => {
                        const items = [...invDraft.items];
                        const price = Number(e.target.value);
                        items[idx] = { ...item, unitPrice: price, total: item.quantity * price };
                        setInvDraft({ ...invDraft, items });
                      }}
                      className="border border-slate-300 bg-white rounded-lg px-2 py-1.5"
                    />
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="font-bold text-navy-900">
                  Total: ₹{invDraft.totalAmount.toLocaleString('en-IN')}
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={handleSaveInvoice}
                    className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-semibold"
                  >
                    Verify &amp; Save to Stock
                  </button>
                  <button
                    onClick={() => setInvDraft(null)}
                    className="border border-slate-300 bg-white px-3 py-2 rounded-lg text-sm"
                  >
                    Discard
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* PURCHASE ORDERS */}
      {subTab === 'pos' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={handleCreatePODraft}
              className="bg-navy-900 hover:bg-navy-800 text-white px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Generate Draft PO from Low Stock
            </button>
          </div>
          {pos.map((po) => (
            <div key={po.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-navy-900">{po.supplierName}</h4>
                  <p className="text-xs text-slate-500">
                    PO ID: {po.id} • Est. Total: ₹{po.totalEstimatedCost.toLocaleString('en-IN')}
                  </p>
                </div>
                <span className="text-xs font-bold uppercase px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                  {po.status}
                </span>
              </div>
              <ul className="text-sm text-slate-700 space-y-1">
                {po.items.map((item) => (
                  <li key={item.productId}>
                    • {item.productName}: Order <b>{item.suggestedQuantity}</b> (Current: {item.currentStock}) — Est. ₹
                    {item.estimatedTotal.toLocaleString('en-IN')}
                  </li>
                ))}
              </ul>
              {po.status === 'draft' && (
                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => handlePOStatus(po.id, 'approved')}
                    className="bg-emerald-600 text-white px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" /> Approve
                  </button>
                  <button
                    onClick={() => handlePOStatus(po.id, 'rejected')}
                    className="bg-red-50 text-red-700 border border-red-200 px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" /> Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* SHOP PROFILE */}
      {subTab === 'profile' && shop && (
        <form
          onSubmit={handleSaveShop}
          className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          <div>
            <label className="text-xs font-semibold text-slate-500">Shop Name</label>
            <input
              value={shop.name}
              onChange={(e) => setShop({ ...shop, name: e.target.value })}
              className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-500">Owner Name</label>
            <input
              value={shop.ownerName}
              onChange={(e) => setShop({ ...shop, ownerName: e.target.value })}
              className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-500">Business Type</label>
            <input
              value={shop.businessType}
              onChange={(e) => setShop({ ...shop, businessType: e.target.value })}
              className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-500">City &amp; State</label>
            <div className="flex gap-2 mt-1">
              <input
                value={shop.city}
                onChange={(e) => setShop({ ...shop, city: e.target.value })}
                className="w-1/2 border border-slate-200 rounded-xl px-3 py-2 text-sm"
              />
              <input
                value={shop.state}
                onChange={(e) => setShop({ ...shop, state: e.target.value })}
                className="w-1/2 border border-slate-200 rounded-xl px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex items-center gap-6 md:col-span-2 pt-2">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={shop.udyamRegistered}
                onChange={(e) => setShop({ ...shop, udyamRegistered: e.target.checked })}
                className="accent-saffron-500"
              />
              Udyam Registered
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={shop.gstRegistered}
                onChange={(e) => setShop({ ...shop, gstRegistered: e.target.checked })}
                className="accent-saffron-500"
              />
              GST Registered
            </label>
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              className="bg-saffron-500 hover:bg-saffron-600 text-white px-6 py-2.5 rounded-xl text-sm font-semibold"
            >
              Save Shop Profile
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
