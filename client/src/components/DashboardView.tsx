import React from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  ClipboardList,
  IndianRupee,
  Landmark,
  Package,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TRANSLATIONS } from '../lib/i18n';
import type { GovernmentScheme, Language, Product, PurchaseOrder, Sale, ShopProfile } from '../types';

export interface DashboardData {
  mode: 'firestore' | 'demo';
  shop: ShopProfile;
  metrics: {
    todayRevenue: number;
    todayTransactions: number;
    productCount: number;
    lowStockCount: number;
    pendingPOCount: number;
  };
  lowStockAlerts: Product[];
  recentTransactions: Sale[];
  pendingPOs: PurchaseOrder[];
  relevantSchemes: GovernmentScheme[];
  salesChart: Array<{ day: string; revenue: number }>;
}

interface Props {
  data: DashboardData | null;
  language: Language;
  onNavigate: (tab: 'dashboard' | 'dukaandost' | 'jansahayak' | 'agent') => void;
}

export const DashboardView: React.FC<Props> = ({ data, language, onNavigate }) => {
  const t = TRANSLATIONS[language];

  if (!data) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 animate-pulse">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 bg-white rounded-2xl border border-slate-200" />
        ))}
      </div>
    );
  }

  const statCards = [
    {
      label: t.todaySales,
      value: `₹${data.metrics.todayRevenue.toLocaleString('en-IN')}`,
      sub: `${data.metrics.todayTransactions} transactions`,
      icon: IndianRupee,
      accent: 'bg-saffron-50 text-saffron-600',
    },
    {
      label: t.totalProducts,
      value: data.metrics.productCount,
      sub: data.shop.businessType,
      icon: Package,
      accent: 'bg-blue-50 text-blue-700',
    },
    {
      label: t.lowStockAlerts,
      value: data.metrics.lowStockCount,
      sub: 'Needs reorder review',
      icon: AlertTriangle,
      accent: data.metrics.lowStockCount > 0 ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600',
    },
    {
      label: t.pendingOrders,
      value: data.metrics.pendingPOCount,
      sub: 'Awaiting owner approval',
      icon: ClipboardList,
      accent: 'bg-indigo-50 text-indigo-700',
    },
  ];

  const getSchemeName = (s: GovernmentScheme) =>
    language === 'hi' ? s.nameHi : language === 'mr' ? s.nameMr : s.name;

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    {card.label}
                  </p>
                  <p className="text-2xl font-bold text-navy-900 mt-1">{card.value}</p>
                  <p className="text-xs text-slate-500 mt-1">{card.sub}</p>
                </div>
                <div className={`p-2.5 rounded-xl ${card.accent}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Chart + Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-navy-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-saffron-500" />
              {t.weeklySalesTrend}
            </h3>
            <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
              {data.mode === 'demo' ? 'Demo Data' : 'Live Firestore'}
            </span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.salesChart}>
                <defs>
                  <linearGradient id="saffronGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F97316" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#F97316" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip
                  formatter={(value: number) => [`₹${value.toLocaleString('en-IN')}`, 'Revenue']}
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#EA580C"
                  strokeWidth={2.5}
                  fill="url(#saffronGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Business Insights & Low Stock */}
        <div className="bg-navy-900 text-white rounded-2xl p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="w-5 h-5 text-saffron-400" />
              <h3 className="text-base font-bold">{t.businessInsights}</h3>
            </div>
            <ul className="space-y-3 text-sm text-slate-200">
              <li className="bg-white/10 rounded-xl p-3">
                <span className="font-semibold text-saffron-300">{data.metrics.lowStockCount} items</span>{' '}
                are at or below minimum stock. Draft a purchase order in DukaanDost to prevent stockouts.
              </li>
              {!data.shop.udyamRegistered && (
                <li className="bg-white/10 rounded-xl p-3">
                  Your shop profile shows <span className="font-semibold text-white">no Udyam Registration</span> yet. Free MSME registration unlocks access to Mudra and CGTMSE loans.
                </li>
              )}
              <li className="bg-white/10 rounded-xl p-3">
                Use the <span className="font-semibold text-saffron-300">AI Assistant</span> in Hindi, Marathi, or English to record sales and check scheme documents.
              </li>
            </ul>
          </div>
          <button
            onClick={() => onNavigate('agent')}
            className="mt-4 w-full bg-saffron-500 hover:bg-saffron-600 text-white font-semibold py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2 text-sm"
          >
            Open Unified AI Assistant
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom Row: Recent Sales + Relevant Schemes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-navy-900">{t.recentTransactions}</h3>
            <button
              onClick={() => onNavigate('dukaandost')}
              className="text-xs font-semibold text-saffron-600 hover:text-saffron-700"
            >
              {t.viewAll} →
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {data.recentTransactions.map((sale) => (
              <div key={sale.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-navy-900">
                    {sale.items.map((i) => `${i.productName} ×${i.quantity}`).join(', ')}
                  </p>
                  <p className="text-xs text-slate-500">
                    {sale.customerName || 'Walk-in'} • {sale.paymentMode.toUpperCase()} •{' '}
                    {new Date(sale.createdAt).toLocaleDateString('en-IN')}
                  </p>
                </div>
                <span className="text-sm font-bold text-emerald-700 shrink-0">
                  ₹{sale.totalAmount.toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-navy-900 flex items-center gap-2">
              <Landmark className="w-4 h-4 text-saffron-500" />
              {t.relevantSchemes}
            </h3>
            <button
              onClick={() => onNavigate('jansahayak')}
              className="text-xs font-semibold text-saffron-600 hover:text-saffron-700"
            >
              {t.viewAll} →
            </button>
          </div>
          <div className="space-y-3">
            {data.relevantSchemes.map((s) => (
              <div
                key={s.id}
                className="p-3 rounded-xl border border-slate-200 hover:border-saffron-300 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-navy-900">{getSchemeName(s)}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{s.authority}</p>
                  </div>
                  <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 shrink-0">
                    {s.level}
                  </span>
                </div>
                <div className="flex items-center justify-between mt-2 text-xs">
                  <span className="text-slate-400">
                    {t.lastVerified}: {s.lastVerifiedDate}
                  </span>
                  <a
                    href={s.officialUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-saffron-600 font-semibold hover:underline inline-flex items-center gap-1"
                  >
                    {t.officialPortal} <ArrowUpRight className="w-3 h-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
