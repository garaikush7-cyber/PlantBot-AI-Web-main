import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../services/api';
import { generateDiagnosticPDF } from '../services/pdfService';
import {
  Search, Scan, Loader2, AlertCircle, Inbox, Download, FileText,
  Calendar, X, RefreshCw, Image as ImageIcon, Leaf, ChevronRight,
  ShieldCheck, AlertTriangle, Clipboard
} from 'lucide-react';

const toList = (value) => {
  if (value == null) return [];
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') return [value];
  return [value];
};

const getImageUrl = (scan) => {
  if (!scan || !scan.image_path) return null;
  const base = (api.defaults.baseURL || '').replace(/\/$/, '');
  const path = scan.image_path.startsWith('/') ? scan.image_path : `/${scan.image_path}`;
  return `${base}${path}`;
};

const formatDate = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString();
};

const formatDateTime = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString();
};

const matchesQuery = (scan, query) => {
  const term = (query || '').trim().toLowerCase();
  if (!term) return true;
  const dates = [];
  if (scan.created_at) {
    const d = new Date(scan.created_at);
    if (!Number.isNaN(d.getTime())) {
      dates.push(d.toISOString().slice(0, 10));
      dates.push(d.toLocaleDateString());
      dates.push(d.toLocaleDateString('en-CA'));
    }
  }
  return (
    (scan.plant || '').toLowerCase().includes(term) ||
    (scan.disease || '').toLowerCase().includes(term) ||
    (scan.status || '').toLowerCase().includes(term) ||
    dates.some((date) => date && date.toLowerCase().includes(term))
  );
};

const SafeImage = ({ src, alt, className, placeholderClassName }) => {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className={`flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 ${placeholderClassName || ''}`}>
        <ImageIcon className="w-1/2 h-1/2" />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      className={className}
      onError={() => setFailed(true)}
      loading="lazy"
    />
  );
};

const StatusBadge = ({ status }) => {
  const healthy = (status || '').toLowerCase() === 'healthy';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
      healthy
        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
        : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
    }`}>
      {healthy ? 'Healthy' : 'Diseased'}
    </span>
  );
};

const InfoSection = ({ title, items, icon: Icon, className = '' }) => {
  const list = toList(items);
  return (
    <div className={`p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 ${className}`}>
      <h4 className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
        {Icon && <Icon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
        {title}
      </h4>
      {list.length > 0 ? (
        <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
          {list.map((item, idx) => (
            <li key={idx} className="flex gap-2">
              <span className="text-emerald-600 dark:text-emerald-400 mt-1.5 flex-shrink-0">•</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-slate-400 dark:text-slate-500">—</p>
      )}
    </div>
  );
};

const ScanHistoryPage = () => {
  const { t } = useTranslation();
  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);

  const fetchScans = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/predictions');
      const data = Array.isArray(res.data) ? res.data : [];
      setScans(data.map((scan) => {
        let ai = scan.ai_analysis;
        if (typeof ai === 'string') {
          try { ai = JSON.parse(ai); } catch (e) { ai = null; }
        }
        return { ...scan, ai_analysis: ai };
      }));
    } catch (err) {
      setError(err.response?.data?.detail || t('history.error'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchScans();
  }, [fetchScans]);

  const filtered = useMemo(
    () => scans.filter((scan) => matchesQuery(scan, query)),
    [scans, query]
  );

  const openScan = (scan) => {
    setSelected(scan);
    setDetailLoading(true);
    api.get(`/predictions/${scan.id}`)
      .then((res) => {
        if (res.data) {
          let ai = res.data.ai_analysis;
          if (typeof ai === 'string') {
            try { ai = JSON.parse(ai); } catch (e) { ai = null; }
          }
          setSelected({ ...res.data, ai_analysis: ai });
        }
      })
      .catch(() => {})
      .finally(() => setDetailLoading(false));
  };

  const closeModal = () => setSelected(null);

  const handleDownloadPdf = async () => {
    if (!selected || pdfLoading) return;
    setPdfLoading(true);
    try {
      await generateDiagnosticPDF(selected, {
        imageUrl: getImageUrl(selected),
        scanDate: selected.created_at,
        scanId: selected.id,
      });
    } catch (e) {
      console.error('Failed to generate PDF', e);
    } finally {
      setPdfLoading(false);
    }
  };

  useEffect(() => {
    if (!selected) return;
    const onKey = (e) => {
      if (e.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected]);

  const hasScans = scans.length > 0;

  return (
    <div className="min-h-screen py-10 sm:py-12 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold uppercase tracking-wider border border-emerald-500/20 mb-2">
              <Scan className="w-4 h-4" /> {t('history.badge')}
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">{t('history.title')}</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">{t('history.subtitle')}</p>
          </div>
          <Link
            to="/detect"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow-md shadow-emerald-600/25 transition-all self-start sm:self-auto"
          >
            <Scan className="w-4 h-4" /> {t('history.newDetection')}
          </Link>
        </div>

        <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('history.searchPlaceholder')}
              className="w-full pl-10 pr-10 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm font-medium text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-400"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                aria-label={t('history.clearSearch')}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          {hasScans && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {filtered.length} {filtered.length === 1 ? t('history.scan') : t('history.scans')}
              {query ? ` ${t('history.matching')} “${query}”` : ''} of {scans.length} {scans.length === 1 ? t('history.scan') : t('history.scans')}
            </p>
          )}
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-24 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
            <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
            <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">{t('history.loading')}</p>
          </div>
        ) : error ? (
          <div className="rounded-3xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 p-6 text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
            <p className="text-sm font-semibold text-rose-700 dark:text-rose-300">{error}</p>
            <button
              type="button"
              onClick={fetchScans}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
            >
              <RefreshCw className="w-4 h-4" /> {t('history.retry')}
            </button>
          </div>
        ) : !hasScans ? (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-8 text-center space-y-3">
            <Inbox className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
            <h3 className="font-bold text-base">{t('history.empty')}</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">{t('history.emptyHint')}</p>
            <Link to="/detect" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">
              <Scan className="w-4 h-4" /> {t('history.goDetect')}
            </Link>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-8 text-center space-y-3">
            <Search className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
            <h3 className="font-bold text-base">{t('history.emptySearch')}</h3>
            <button
              type="button"
              onClick={() => setQuery('')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {t('history.clearSearch')}
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((scan) => (
              <div
                key={scan.id}
                className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center gap-4 hover:border-emerald-300 dark:hover:border-emerald-800 transition-colors"
              >
                <SafeImage
                  src={getImageUrl(scan)}
                  alt={`${scan.plant} - ${scan.disease}`}
                  className="w-20 h-20 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 flex-shrink-0"
                  placeholderClassName="w-20 h-20 rounded-2xl border border-slate-200 dark:border-slate-700"
                />
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold text-slate-900 dark:text-white truncate">{scan.plant}</p>
                    <StatusBadge status={scan.status} />
                  </div>
                  <p className="text-sm text-emerald-600 dark:text-emerald-400 font-semibold truncate">{scan.disease}</p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" /> {formatDate(scan.created_at)}
                    </span>
                    <span className="font-mono font-bold text-slate-700 dark:text-slate-300">{scan.confidence}%</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openScan(scan)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold transition-all flex-shrink-0"
                >
                  <FileText className="w-4 h-4" /> {t('history.viewMore')}
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-0 sm:p-4"
          onClick={closeModal}
        >
          <div
            className="bg-white dark:bg-slate-900 w-full sm:max-w-3xl max-h-[92vh] sm:max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                <div className="min-w-0">
                  <h2 className="font-extrabold text-slate-900 dark:text-white truncate">{t('history.reportTitle')}</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {t('history.scanId')}: {selected.id} · {formatDateTime(selected.created_at)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                {detailLoading && <RefreshCw className="w-4 h-4 text-emerald-600 animate-spin" />}
                <button
                  type="button"
                  onClick={closeModal}
                  className="p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label={t('history.close')}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-6 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-1">
                  <SafeImage
                    src={getImageUrl(selected)}
                    alt={`${selected.plant} - ${selected.disease}`}
                    className="w-full h-full min-h-[180px] max-h-[320px] object-cover rounded-2xl border border-slate-200 dark:border-slate-700"
                    placeholderClassName="w-full min-h-[180px] max-h-[320px] rounded-2xl border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div className="md:col-span-2 grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">{t('history.crop')}</p>
                    <p className="font-bold text-slate-900 dark:text-white text-sm mt-0.5">{selected.plant}</p>
                  </div>
                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">{t('history.disease')}</p>
                    <p className="font-bold text-emerald-600 dark:text-emerald-400 text-sm mt-0.5">{selected.disease}</p>
                  </div>
                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">{t('history.status')}</p>
                    <div className="mt-1"><StatusBadge status={selected.status} /></div>
                  </div>
                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">{t('history.confidence')}</p>
                    <p className="font-black text-slate-900 dark:text-white text-sm mt-0.5 font-mono">{selected.confidence}%</p>
                  </div>
                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 col-span-2">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">{t('history.scanDate')}</p>
                    <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm mt-0.5">{formatDateTime(selected.created_at)}</p>
                  </div>
                </div>
              </div>

              <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                <h3 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                  <Leaf className="w-4 h-4 text-emerald-600" /> {t('history.aiAnalysis')}
                </h3>
                <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line">
                  {selected.ai_analysis?.description || '—'}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <InfoSection title={t('history.symptoms')} items={selected.ai_analysis?.symptoms} icon={Leaf} />
                <InfoSection title={t('history.causes')} items={selected.ai_analysis?.causes} icon={AlertTriangle} />
                <InfoSection
                  title={t('history.treatment')}
                  items={selected.ai_analysis?.treatment}
                  icon={Clipboard}
                  className="md:col-span-2"
                />
                <InfoSection title={t('history.prevention')} items={selected.ai_analysis?.prevention} icon={ShieldCheck} />
                <InfoSection title={t('history.careTips')} items={selected.ai_analysis?.care_tips} icon={Leaf} />
              </div>
            </div>

            <div className="sticky bottom-0 z-10 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 px-4 sm:px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur">
              <Link
                to="/detect"
                onClick={closeModal}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Scan className="w-4 h-4" /> {t('history.newDetection')}
              </Link>
              <button
                type="button"
                onClick={closeModal}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" /> {t('history.close')}
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={pdfLoading}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-extrabold shadow-md shadow-emerald-600/25 transition-all"
              >
                {pdfLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                {pdfLoading ? t('history.downloading') : t('history.downloadPdf')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ScanHistoryPage;
