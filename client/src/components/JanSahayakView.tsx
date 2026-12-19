import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FileSearch,
  Landmark,
  Search,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import { apiGet, apiUpload } from '../lib/api';
import { TRANSLATIONS } from '../lib/i18n';
import type { GovernmentScheme, Language } from '../types';

interface Props {
  language: Language;
}

export const JanSahayakView: React.FC<Props> = ({ language }) => {
  const t = TRANSLATIONS[language];
  const [schemes, setSchemes] = useState<GovernmentScheme[]>([]);
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState('all');
  const [category, setCategory] = useState('all');
  const [selected, setSelected] = useState<GovernmentScheme | null>(null);
  const [checkedDocs, setCheckedDocs] = useState<Record<string, boolean>>({});

  // Circular/Notice upload analysis
  const [uploading, setUploading] = useState(false);
  const [analysisError, setAnalysisError] = useState('');
  const [analysis, setAnalysis] = useState<{
    title?: string;
    issuingAuthority?: string;
    summary?: string;
    importantDates?: string[];
    actionItems?: string[];
    warnings?: string[];
  } | null>(null);

  useEffect(() => {
    const params = new URLSearchParams();
    if (query) params.set('q', query);
    if (level !== 'all') params.set('level', level);
    if (category !== 'all') params.set('category', category);
    apiGet<{ schemes: GovernmentScheme[] }>(`/api/schemes?${params.toString()}`)
      .then((res) => setSchemes(res.schemes))
      .catch(() => {});
  }, [query, level, category]);

  const getSchemeName = (s: GovernmentScheme) =>
    language === 'hi' ? s.nameHi : language === 'mr' ? s.nameMr : s.name;

  const handleAnalyzeCircular = async (file: File) => {
    setUploading(true);
    setAnalysisError('');
    setAnalysis(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('language', language);
      const res = await apiUpload<typeof analysis>('/api/documents/analyze', fd);
      setAnalysis(res);
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : 'Failed to analyze document');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Disclaimer Banner */}
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3 text-sm text-amber-900">
        <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <p>{t.disclaimer}</p>
      </div>

      {/* Circular Upload Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-navy-900 flex items-center gap-2">
              <FileSearch className="w-5 h-5 text-saffron-500" />
              Government Circular / Notice Analyzer (Gemini AI)
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Upload an image or PDF of a government notice to extract key dates, summary, and action items.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-sm font-semibold cursor-pointer shrink-0">
            <Upload className="w-4 h-4" />
            {uploading ? 'Analyzing...' : 'Upload Notice'}
            <input
              type="file"
              accept="image/*,.pdf"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleAnalyzeCircular(file);
              }}
            />
          </label>
        </div>

        {analysisError && (
          <p className="mt-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl p-3">
            {analysisError}
          </p>
        )}

        {analysis && (
          <div className="mt-4 bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-sm">
            <h4 className="font-bold text-navy-900">{analysis.title || 'Analyzed Notice'}</h4>
            <p className="text-xs text-slate-500">{analysis.issuingAuthority}</p>
            <p className="text-slate-700">{analysis.summary}</p>
            {analysis.importantDates && analysis.importantDates.length > 0 && (
              <div>
                <p className="font-semibold text-navy-900 text-xs uppercase mt-2">Important Dates</p>
                <ul className="list-disc pl-5 text-slate-700">
                  {analysis.importantDates.map((d, i) => (
                    <li key={i}>{d}</li>
                  ))}
                </ul>
              </div>
            )}
            {analysis.actionItems && analysis.actionItems.length > 0 && (
              <div>
                <p className="font-semibold text-navy-900 text-xs uppercase mt-2">Action Items</p>
                <ul className="list-disc pl-5 text-slate-700">
                  {analysis.actionItems.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search schemes (Mudra, Udyam, Shop Act, CMEGP, insurance...)"
            className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-saffron-500"
          />
        </div>
        <select
          value={level}
          onChange={(e) => setLevel(e.target.value)}
          className="px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
        >
          <option value="all">All Levels</option>
          <option value="central">Central Govt</option>
          <option value="maharashtra">Maharashtra State</option>
        </select>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
        >
          <option value="all">All Categories</option>
          <option value="loan">Loans</option>
          <option value="subsidy">Subsidy</option>
          <option value="registration">Registration</option>
          <option value="insurance">Insurance</option>
          <option value="pension">Pension</option>
          <option value="digital">Digital Portals</option>
        </select>
      </div>

      {/* Scheme Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {schemes.map((s) => (
          <div
            key={s.id}
            className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:border-saffron-400 transition-colors flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-saffron-500 shrink-0" />
                  <h4 className="font-bold text-navy-900">{getSchemeName(s)}</h4>
                </div>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-saffron-50 text-saffron-700 shrink-0">
                  {s.level}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">{s.authority}</p>
              <p className="text-sm text-slate-700 mt-3">{s.summary}</p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
              <span className="text-xs text-slate-400">
                {t.lastVerified}: {s.lastVerifiedDate}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setSelected(s)}
                  className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-navy-900 text-white hover:bg-navy-800"
                >
                  Checklist &amp; Details
                </button>
                <a
                  href={s.officialUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-saffron-300 text-saffron-700 hover:bg-saffron-50 inline-flex items-center gap-1"
                >
                  {t.officialPortal} <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Scheme Detail & Document Checklist Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-navy-900">{getSchemeName(selected)}</h3>
                <p className="text-xs text-slate-500">{selected.authority}</p>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="text-slate-400 hover:text-slate-700 text-sm font-semibold"
              >
                Close ✕
              </button>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">Key Benefits</h4>
              <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1">
                {selected.benefits.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">
                Eligibility Criteria (Non-Guaranteed)
              </h4>
              <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1">
                {selected.eligibilityCriteria.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">
                Required Document Checklist
              </h4>
              <div className="space-y-2">
                {selected.requiredDocuments.map((doc) => {
                  const key = `${selected.id}-${doc}`;
                  return (
                    <label
                      key={key}
                      className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(checkedDocs[key])}
                        onChange={(e) =>
                          setCheckedDocs((prev) => ({ ...prev, [key]: e.target.checked }))
                        }
                        className="accent-saffron-500 w-4 h-4"
                      />
                      <span className={checkedDocs[key] ? 'line-through text-slate-400' : 'text-slate-800'}>
                        {doc}
                      </span>
                      {checkedDocs[key] && <CheckCircle2 className="w-4 h-4 text-emerald-500 ml-auto" />}
                    </label>
                  );
                })}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">Application Steps</h4>
              <ol className="list-decimal pl-5 text-sm text-slate-700 space-y-1">
                {selected.applicationSteps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-200">
              <span className="text-xs text-slate-500">
                {t.lastVerified}: {selected.lastVerifiedDate}
              </span>
              <a
                href={selected.officialUrl}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 rounded-xl bg-saffron-500 hover:bg-saffron-600 text-white text-sm font-semibold inline-flex items-center gap-2"
              >
                Open {t.officialPortal} <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
