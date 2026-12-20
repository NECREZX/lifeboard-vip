/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Trash2, AlertTriangle, Edit2, ChevronDown, Layers, Wallet as WalletIcon, ShieldCheck, ShieldAlert, PieChart, AlertCircle, ArrowUpRight, CheckCircle2, X, Receipt, Search } from 'lucide-react';
import { Budget, Category, Transaction, Wallet } from '../../types';
import { IconRenderer } from '../IconRenderer';
import { formatIDR } from '../../lib/formatters';
import { 
  isAllCategoriesBudget, 
  isAllWalletsBudget, 
  isCategoryMatch, 
  isWalletMatch, 
  getBudgetCategories, 
  getBudgetWallets 
} from '../../lib/budgetUtils';
import { 
  getRadiusClass, 
  getSegmentedTabClass, 
  CLAY_PALETTE 
} from '../../lib/themeStyles';
import { CurvedHeaderBanner, getBannerOverlapClass, getBannerContentGapClass, getBannerCardRadiusClass } from '../CurvedHeaderBanner';

interface BudgetsViewProps {
  budgets: Budget[];
  categories: Category[];
  transactions: Transaction[];
  wallets: Wallet[];
  uiStyle?: string;
  getCardClasses: () => string;
  handleDeleteBudget: (id: string) => void;
  onEdit: (budget: Budget) => void;
  onAdd?: () => void;
  settings?: any;
  handleDeleteTransaction?: (id: string) => void;
  onEditTransaction?: (transaction: Transaction) => void;
}

// Helper for consistent badge and threshold calculation
// Rule: < 70% = green, 70% - 99% = yellow, >= 100% = red
const getBudgetStatus = (spend: number, limit: number) => {
  if (limit <= 0) {
    return {
      pctText: '0%',
      status: 'green' as const,
      isOver: false,
      remaining: 0,
      pctValue: 0,
    };
  }
  const rawPct = (spend / limit) * 100;
  const isOver = spend >= limit;
  const remaining = limit - spend;

  if (isOver) {
    const rounded = Math.round(rawPct);
    return {
      pctText: `${rounded}%`,
      status: 'red' as const,
      isOver: true,
      remaining,
      pctValue: 100,
    };
  }

  // Under limit: never display 100% if remaining > 0 (e.g. 99.58% -> 99%)
  const displayVal = Math.min(Math.floor(rawPct), 99);
  const status = rawPct >= 70 ? ('yellow' as const) : ('green' as const);

  return {
    pctText: `${displayVal}%`,
    status,
    isOver: false,
    remaining,
    pctValue: rawPct,
  };
};

// Vertical Temperature / Thermometer Gauge Chart Component for Budgeting (Unified Seamless Glass SVG)
interface BudgetThermometerChartProps {
  limit: number;
  spend: number;
  status: ReturnType<typeof getBudgetStatus>;
  isEn?: boolean;
}

const BudgetThermometerChart: React.FC<BudgetThermometerChartProps> = ({ limit, spend, status, isEn }) => {
  const isOver = status.isOver;
  const pctValue = status.pctValue; // 0 to 100+
  const clampedPct = Math.min(Math.max(pctValue, 0), 100);

  // Active vertical stem range: y=106 (0%) to y=32 (100%) -> total height 74px
  const stemBottomY = 106;
  const stemHeight = 74;
  const spendY = stemBottomY - (clampedPct / 100) * stemHeight;
  const limitY = stemBottomY - stemHeight; // y = 32

  // Rounded percentages to avoid long floating point strings like 73.49907999999999%
  const remainingPct = Math.max(0, Math.round(100 - clampedPct));
  const overPct = Math.max(0, Math.round(pctValue - 100));

  // Colors requested: Kuning (Batas Total), Hijau (Terpakai), Biru (Sisa)
  const spendColor = isOver ? '#ef4444' : '#22c55e'; // Hijau (or Merah if over)
  const remainingColor = '#3b82f6'; // Biru
  const limitColor = '#eab308'; // Kuning

  // Dead-center X coordinates: SVG width = 200, center = 100
  const cx = 100;

  return (
    <div className="flex flex-col items-center justify-center w-full py-1">
      {/* Centered Thermometer SVG - Perfectly centered at cx = 100 */}
      <div className="relative flex items-center justify-center w-full">
        <svg width="200" height="145" viewBox="0 0 200 145" className="overflow-visible">
          <defs>
            {/* Seamless Thermometer Clip Path centered at cx = 100 */}
            <clipPath id="thermometerClip">
              <path d="M 92,20 A 8,8 0 0,1 108,20 L 108,106 A 16,16 0 1,1 92,106 Z" />
            </clipPath>
          </defs>

          {/* Scale Ticks along Left Side (0%, 25%, 50%, 75%, 100%) */}
          {[0, 25, 50, 75, 100].map((tPct) => {
            const tickY = stemBottomY - (tPct / 100) * stemHeight;
            return (
              <g key={tPct}>
                <line
                  x1={cx - 20}
                  y1={tickY}
                  x2={cx - 12}
                  y2={tickY}
                  stroke="currentColor"
                  strokeWidth="1.5"
                  className={tPct === 100 ? 'text-yellow-500' : 'text-slate-300 dark:text-slate-600'}
                />
                <text
                  x={cx - 24}
                  y={tickY + 3}
                  textAnchor="end"
                  className={`text-[9px] font-mono font-bold ${
                    tPct === 100 ? 'fill-yellow-600 dark:fill-yellow-400 font-extrabold' : 'fill-slate-400 dark:fill-slate-500'
                  }`}
                >
                  {tPct}%
                </text>
              </g>
            );
          })}

          {/* Background Glass Tube (Batas Total / Capacity) */}
          <path
            d="M 92,20 A 8,8 0 0,1 108,20 L 108,106 A 16,16 0 1,1 92,106 Z"
            fill="currentColor"
            className="text-slate-100 dark:text-slate-800"
          />

          {/* Liquid Contents Clipped Inside the Thermometer */}
          <g clipPath="url(#thermometerClip)">
            {/* 1. Bulb Base Liquid (Always filled with Terpakai Fluid) */}
            <circle cx={cx} cy="116" r="18" fill={spendColor} />

            {/* 2. Terpakai Liquid Column (from stemBottomY up to spendY) */}
            <rect
              x={cx - 10}
              y={spendY}
              width="20"
              height={Math.max(0, stemBottomY - spendY + 5)}
              fill={spendColor}
            />

            {/* 3. Sisa Budget Column (from spendY up to 100% Limit Line y=32) - Only if within limit */}
            {!isOver && clampedPct < 100 && (
              <rect
                x={cx - 10}
                y={limitY}
                width="20"
                height={Math.max(0, spendY - limitY)}
                fill={remainingColor}
              />
            )}

            {/* 4. Kelebihan Column (above 100% Limit Line y=32 up to top) - Only if over budget */}
            {isOver && (
              <rect
                x={cx - 10}
                y="10"
                width="20"
                height={Math.max(0, limitY - 10 + 2)}
                fill="#dc2626"
              />
            )}
          </g>

          {/* Seamless Glass Tube Outer Border */}
          <path
            d="M 92,20 A 8,8 0 0,1 108,20 L 108,106 A 16,16 0 1,1 92,106 Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            className="text-slate-300 dark:text-slate-700"
          />

          {/* Gloss highlight on bottom bulb */}
          <circle cx={cx - 4} cy="113" r="4" fill="#ffffff" opacity="0.6" />

          {/* Batas Total 100% Horizontal Marker Line Across Tube */}
          <line
            x1={cx - 12}
            y1={limitY}
            x2={cx + 12}
            y2={limitY}
            stroke={limitColor}
            strokeWidth="3"
            strokeLinecap="round"
          />

          {/* Pointer callout label for Batas Total at 100% */}
          <text
            x={cx + 18}
            y={limitY + 3}
            textAnchor="start"
            className="text-[9px] font-black fill-yellow-600 dark:fill-yellow-400 font-mono"
          >
            100% (Limit)
          </text>
        </svg>
      </div>

      {/* Small, Compact Badge Rows Underneath (Same style as Savings Speedometer) */}
      <div className="w-full grid grid-cols-1 gap-1.5 mt-3">
        {/* 1. Batas Total (Kuning) */}
        <div className="p-1.5 px-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-800/40 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full shrink-0 bg-yellow-500" />
            <span className="font-bold text-slate-800 dark:text-slate-200 truncate">
              {isEn ? 'Total Limit' : 'Batas Total'}
            </span>
          </div>
          <div className="flex items-center gap-2 font-mono shrink-0 pl-2">
            <span className="font-extrabold text-slate-900 dark:text-slate-100">
              {formatIDR(limit)}
            </span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md text-yellow-600 dark:text-yellow-400">
              100%
            </span>
          </div>
        </div>

        {/* 2. Terpakai (Hijau / Merah) */}
        <div className="p-1.5 px-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-800/40 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${isOver ? 'bg-rose-500' : 'bg-emerald-500'}`} />
            <span className="font-bold text-slate-800 dark:text-slate-200 truncate">
              {isEn ? 'Spent' : 'Terpakai'}
            </span>
          </div>
          <div className="flex items-center gap-2 font-mono shrink-0 pl-2">
            <span className="font-extrabold text-slate-900 dark:text-slate-100">
              {formatIDR(spend)}
            </span>
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${isOver ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
              {status.pctText}
            </span>
          </div>
        </div>

        {/* 3. Sisa Budget (Biru) / Kelebihan (Merah) */}
        <div className="p-1.5 px-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-800/40 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${isOver ? 'bg-rose-600' : 'bg-blue-500'}`} />
            <span className="font-bold text-slate-800 dark:text-slate-200 truncate">
              {isOver ? (isEn ? 'Over Budget' : 'Kelebihan Anggaran') : (isEn ? 'Remaining' : 'Sisa Budget')}
            </span>
          </div>
          <div className="flex items-center gap-2 font-mono shrink-0 pl-2">
            <span className={`font-extrabold ${isOver ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-slate-100'}`}>
              {isOver ? `-${formatIDR(Math.abs(status.remaining))}` : formatIDR(status.remaining)}
            </span>
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${isOver ? 'text-rose-600 dark:text-rose-400' : 'text-blue-600 dark:text-blue-400'}`}>
              {isOver ? `${overPct}% Over` : `${remainingPct}%`}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export const BudgetsView: React.FC<BudgetsViewProps> = ({
  budgets,
  categories,
  transactions,
  wallets,
  uiStyle,
  getCardClasses,
  handleDeleteBudget,
  onEdit,
  settings,
  handleDeleteTransaction,
  onEditTransaction
}) => {
  const isEn = settings?.language === 'en';

  const [selectedMonth, setSelectedMonth] = React.useState<string>(() => {
    return new Date().toISOString().slice(0, 7); // "YYYY-MM"
  });

  const [selectedWalletId, setSelectedWalletId] = React.useState<string>('all');
  const [inspectingModal, setInspectingModal] = React.useState<{
    title: string;
    transactions: Transaction[];
  } | null>(null);
  const [modalSearchQuery, setModalSearchQuery] = React.useState<string>('');
  const [canScrollDown, setCanScrollDown] = React.useState<boolean>(false);
  const [activeSummaryTab, setActiveSummaryTab] = React.useState<'global' | 'specific'>('global');
  const modalListRef = React.useRef<HTMLDivElement>(null);

  const checkModalScroll = React.useCallback(() => {
    if (!modalListRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = modalListRef.current;
    // Show arrow if remaining scroll distance is greater than 12px
    setCanScrollDown(scrollHeight - scrollTop - clientHeight > 12);
  }, []);

  const openInspectingModal = (title: string, txs: Transaction[]) => {
    setModalSearchQuery('');
    setInspectingModal({ title, transactions: txs });
  };

  const filteredModalTransactions = React.useMemo(() => {
    if (!inspectingModal) return [];
    if (!modalSearchQuery.trim()) return inspectingModal.transactions;
    const q = modalSearchQuery.toLowerCase();
    return inspectingModal.transactions.filter(t => {
      const cat = categories.find(c => c.id === t.categoryId)?.name?.toLowerCase() || '';
      const wal = wallets.find(w => w.id === t.walletId)?.name?.toLowerCase() || '';
      const desc = (t.description || '').toLowerCase();
      const amountStr = t.amount.toString();
      return desc.includes(q) || cat.includes(q) || wal.includes(q) || amountStr.includes(q);
    });
  }, [inspectingModal, modalSearchQuery, categories, wallets]);

  React.useEffect(() => {
    if (inspectingModal) {
      const timer = setTimeout(() => {
        checkModalScroll();
      }, 60);
      window.addEventListener('resize', checkModalScroll);
      return () => {
        clearTimeout(timer);
        window.removeEventListener('resize', checkModalScroll);
      };
    } else {
      setCanScrollDown(false);
    }
  }, [inspectingModal, filteredModalTransactions, checkModalScroll]);

  const getIndonesianMonthName = (monthStr: string) => {
    if (!monthStr) return '';
    const parts = monthStr.split('-');
    if (parts.length < 2) return monthStr;
    const [year, month] = parts;
    const months = isEn
      ? ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
      : ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    const monthIndex = parseInt(month, 10) - 1;
    return `${months[monthIndex] || ''} ${year}`;
  };

  const isTransactionInMonth = (txDate: string, targetMonth: string) => {
    if (!txDate || !targetMonth) return false;
    if (txDate.startsWith(targetMonth)) return true;
    try {
      const d = new Date(txDate);
      if (!isNaN(d.getTime())) {
        return d.toISOString().slice(0, 7) === targetMonth;
      }
    } catch {
      // ignore
    }
    return false;
  };

  const filteredBudgets = budgets.filter((b) => {
    const matchesMonth = b.month === selectedMonth;
    const matchesWallet = selectedWalletId === 'all' || isWalletMatch(b, selectedWalletId);
    return matchesMonth && matchesWallet;
  });

  // Calculate spending for each budget rule
  const getBudgetSpend = (b: Budget) => {
    return transactions
      .filter((t) => {
        const isExpense = t.type === 'pengeluaran';
        const isSameMonth = isTransactionInMonth(t.date, b.month);
        const matchCategory = isCategoryMatch(b, t.categoryId);
        const matchWallet = isWalletMatch(b, t.walletId);
        return isExpense && isSameMonth && matchCategory && matchWallet;
      })
      .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  };

  // Specific vs Global Budget separation
  const grandTotalBudgets = filteredBudgets.filter(b => isAllCategoriesBudget(b) && isAllWalletsBudget(b));
  const specificBudgets = filteredBudgets.filter(b => !(isAllCategoriesBudget(b) && isAllWalletsBudget(b)));

  const hasGrandTotal = grandTotalBudgets.length > 0;
  const hasSpecific = specificBudgets.length > 0;
  const grandTotalBudget = grandTotalBudgets[0];

  // 1. Calculation for Specific Budgets (Pos Spesifik)
  const totalSpecificBudgeted = specificBudgets.reduce((sum, b) => sum + b.limitAmount, 0);
  const coveredSpecificTransactions = transactions.filter((t) => {
    if (t.type !== 'pengeluaran' || !isTransactionInMonth(t.date, selectedMonth)) return false;
    if (selectedWalletId !== 'all' && t.walletId !== selectedWalletId) return false;
    return specificBudgets.some((b) => {
      const matchCat = isCategoryMatch(b, t.categoryId);
      const matchWal = isWalletMatch(b, t.walletId);
      return matchCat && matchWal;
    });
  });
  const specificSpend = coveredSpecificTransactions.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  const specificStatus = getBudgetStatus(specificSpend, totalSpecificBudgeted);

  // 2. Calculation for Grand Total Budget (Semua Dompet & Semua Kategori)
  const grandTotalLimit = grandTotalBudgets.reduce((sum, b) => sum + b.limitAmount, 0);
  const allExpenseTransactions = transactions.filter((t) => {
    if (t.type !== 'pengeluaran' || !isTransactionInMonth(t.date, selectedMonth)) return false;
    if (selectedWalletId !== 'all' && t.walletId !== selectedWalletId) return false;
    return true;
  });
  const grandTotalSpend = allExpenseTransactions.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  const grandStatus = getBudgetStatus(grandTotalSpend, grandTotalLimit);

  const currentWalletName = selectedWalletId === 'all'
    ? (isEn ? 'All Wallets' : 'Seluruh Dompet')
    : (wallets.find(w => w.id === selectedWalletId)?.name || 'Dompet Terpilih');

  const isClay = settings?.uiStyle === 'clay';
  const cardRadius = settings?.cardRadius || 'rounded';
  const cardRadiusClass = getRadiusClass('card', cardRadius);
  const btnRadius = getRadiusClass('button', cardRadius);
  const pillRadius = getRadiusClass('pill', cardRadius);
  const iconRadius = getRadiusClass('icon', cardRadius);
  const filterOverlapClass = getBannerOverlapClass(settings?.cardRadius);
  const contentGapClass = getBannerContentGapClass(settings?.cardRadius);
  const filterCardRadius = getBannerCardRadiusClass(settings?.cardRadius);
  const selectedWalletShortLabel = selectedWalletId === 'all' ? (isEn ? 'All Wallets' : 'Semua Dompet') : currentWalletName;

  return (
    <div className="flex flex-col" id="view-budgeting">
      {/* Banner Navbar Header Melengkung ke Bawah (Seragam di semua menu) */}
      <CurvedHeaderBanner settings={settings} />

      {/* Filter Bar Terpadu & Simetris (Teks Saja, Menimpa Banner Header) */}
      <div
        className={`relative z-20 ${filterOverlapClass} w-full bg-white dark:bg-slate-900 ${filterCardRadius} border border-slate-200/90 dark:border-slate-800 shadow-sm overflow-hidden`}
      >
        <div className="grid grid-cols-2 divide-x divide-slate-200/80 dark:divide-slate-800 min-h-[52px]">
          {/* Kiri: Filter Dompet */}
          <label className={`relative flex items-center justify-between gap-2 ${cardRadius === 'extra' ? 'pl-5 pr-4 sm:pl-6 sm:pr-4' : 'px-4'} py-2 cursor-pointer hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors min-w-0 select-none`}>
            <div className="flex flex-col min-w-0 flex-1 leading-tight">
              <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500">
                {isEn ? 'Wallet' : 'Dompet'}
              </span>
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate mt-0.5">
                {selectedWalletShortLabel}
              </span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
            <select
              value={selectedWalletId}
              onChange={(e) => setSelectedWalletId(e.target.value)}
              aria-label={isEn ? 'Filter Wallet' : 'Filter Dompet'}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            >
              <option value="all">{isEn ? 'All Wallets' : 'Semua Dompet'}</option>
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
          </label>

          {/* Kanan: Filter Periode */}
          <label className={`relative flex items-center justify-between gap-2 ${cardRadius === 'extra' ? 'pl-4 pr-5 sm:pl-4 sm:pr-6' : 'px-4'} py-2 cursor-pointer hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors min-w-0 select-none`}>
            <div className="flex flex-col min-w-0 flex-1 leading-tight">
              <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500">
                {isEn ? 'Period' : 'Periode'}
              </span>
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate mt-0.5">
                {getIndonesianMonthName(selectedMonth)}
              </span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              aria-label={isEn ? 'Filter Period' : 'Filter Periode'}
              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
            />
          </label>
        </div>
      </div>

      {/* Konten Utama Budgeting */}
      <div className={`flex flex-col gap-5 ${contentGapClass}`}>
      {/* Unified Summary Card */}
      {(hasGrandTotal || hasSpecific) && (() => {
        const effectiveTab = (hasGrandTotal && !hasSpecific) 
          ? 'global' 
          : (!hasGrandTotal && hasSpecific) 
            ? 'specific' 
            : activeSummaryTab;
        const isGlobal = effectiveTab === 'global';

        const currLimit = isGlobal ? grandTotalLimit : totalSpecificBudgeted;
        const currSpend = isGlobal ? grandTotalSpend : specificSpend;
        const currTxs = isGlobal ? allExpenseTransactions : coveredSpecificTransactions;
        const currStatus = isGlobal ? grandStatus : specificStatus;
        const modalTitle = isGlobal
          ? (isEn ? 'Global Budget' : 'Anggaran Total Bulanan')
          : (isEn ? 'Specific Budgets' : 'Pos Anggaran Spesifik');

        return (
          <div className={`${isClay ? `clay-card-purple ${cardRadiusClass}` : getCardClasses()} p-4 sm:p-5 relative overflow-hidden`}>
            {/* Header: Tab Switcher (if both exist) or Title + Status Badge */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              {hasGrandTotal && hasSpecific ? (
                <div className={`inline-flex items-center p-1 ${pillRadius} ${isClay ? 'clay-panel' : 'bg-slate-100 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60'}`}>
                  <button
                    type="button"
                    onClick={() => setActiveSummaryTab('global')}
                    className={`px-3 py-1 text-xs cursor-pointer ${getSegmentedTabClass(settings, effectiveTab === 'global', 'purple')}`}
                  >
                    {isEn ? 'Global Budget' : 'Anggaran Global'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSummaryTab('specific')}
                    className={`px-3 py-1 text-xs cursor-pointer ${getSegmentedTabClass(settings, effectiveTab === 'specific', 'purple')}`}
                  >
                    {isEn ? 'Specific Budget' : 'Anggaran Spesifik'}
                  </button>
                </div>
              ) : (
                <span className={`text-xs font-bold ${isClay ? 'text-purple-900 dark:text-purple-200' : 'text-slate-500 dark:text-slate-400'} uppercase tracking-wider`}>
                  {hasGrandTotal 
                    ? (isEn ? 'Global Budget' : 'Anggaran Global') 
                    : (isEn ? 'Specific Budget' : 'Anggaran Spesifik')}
                </span>
              )}

              {/* Status Badge */}
              {currStatus.status === 'red' ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/40 shrink-0">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{currStatus.pctText} {isEn ? 'Over' : 'Melebihi'}</span>
                </span>
              ) : currStatus.status === 'yellow' ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-900/40 shrink-0">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                  <span>{currStatus.pctText} {isEn ? 'Used' : 'Terpakai'}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/40 shrink-0">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>{currStatus.pctText} {isEn ? 'Used' : 'Terpakai'}</span>
                </span>
              )}
            </div>

            {/* Content: Grafik Termometer Suhu Ditengah */}
            <div className="mt-3.5 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-col items-center justify-center">
              {/* Grafik Termometer Suhu (Temperature Gauge Chart) */}
              <BudgetThermometerChart limit={currLimit} spend={currSpend} status={currStatus} isEn={isEn} />
            </div>

            {/* Action Row: Rincian Transaksi */}
            <div className="border-t border-slate-100 dark:border-slate-800/80 pt-2.5 mt-3.5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => openInspectingModal(modalTitle, currTxs)}
                className="flex-1 flex items-center justify-between py-2 px-3 rounded-xl bg-white hover:bg-slate-50 dark:bg-slate-800/40 dark:hover:bg-slate-800/70 border border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-2">
                  <span>{isEn ? 'Transaction Details' : 'Rincian Transaksi'}</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded-md bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 font-extrabold border border-slate-200/60 dark:border-slate-700">
                    {currTxs.length}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-[11px] text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                  <span>{isEn ? 'View Details' : 'Lihat Rincian'}</span>
                  <ChevronDown className="w-3.5 h-3.5 -rotate-90 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </button>
            </div>
          </div>
        );
      })()}

      {/* Budget Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredBudgets.length === 0 ? (
          <div className={getCardClasses() + " p-8 text-center flex flex-col items-center justify-center col-span-full border-dashed py-12"}>
            <div className="w-12 h-12 rounded-2xl bg-slate-50 dark:bg-slate-950 flex items-center justify-center mb-3.5 shadow-sm">
              <span className="text-xl">📅</span>
            </div>
            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">
              {isEn ? 'No Budgets Created' : 'Belum Ada Anggaran'}
            </h3>
            <p className="text-xs text-slate-400 max-w-sm mt-1 leading-relaxed">
              {isEn
                ? `You have not set any spending budget limits for ${getIndonesianMonthName(selectedMonth)}. Tap the (+) button on the bottom navigation bar to create a budget.`
                : `Anda belum menentukan batas anggaran pengeluaran untuk bulan ${getIndonesianMonthName(selectedMonth)}. Gunakan tombol (+) pada bilah navigasi bawah untuk menambahkan anggaran.`}
            </p>
          </div>
        ) : (
          filteredBudgets.map((b, bIdx) => {
            const isAllCat = isAllCategoriesBudget(b);
            const isAllWal = isAllWalletsBudget(b);
            const budgetCats = getBudgetCategories(b, categories);
            const budgetWals = getBudgetWallets(b, wallets);

            const matchingTxs = transactions.filter((t) => {
              const isExpense = t.type === 'pengeluaran';
              const isSameMonth = isTransactionInMonth(t.date, b.month);
              const matchCategory = isCategoryMatch(b, t.categoryId);
              const matchWallet = isWalletMatch(b, t.walletId);
              return isExpense && isSameMonth && matchCategory && matchWallet;
            });
            const currentSpend = matchingTxs.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
            const itemStatus = getBudgetStatus(currentSpend, b.limitAmount);

            // Category title
            let categoryTitle = '';
            if (isAllCat) {
              categoryTitle = isEn ? 'All Categories' : 'Semua Kategori';
            } else if (budgetCats.length === 1) {
              categoryTitle = budgetCats[0]?.name || (isEn ? 'Category' : 'Kategori');
            } else if (budgetCats.length === 2) {
              categoryTitle = `${budgetCats[0]?.name}, ${budgetCats[1]?.name}`;
            } else if (budgetCats.length > 2) {
              categoryTitle = `${budgetCats[0]?.name}, ${budgetCats[1]?.name} (+${budgetCats.length - 2})`;
            } else {
              categoryTitle = isEn ? 'Deleted Category' : 'Kategori Terhapus';
            }

            const fullCategoryNames = isAllCat 
              ? (isEn ? 'All Categories' : 'Semua Kategori') 
              : budgetCats.map(c => c.name).join(', ');

            // Wallet title
            let walletName = '';
            if (isAllWal) {
              walletName = isEn ? 'All Wallets' : 'Semua Dompet';
            } else if (budgetWals.length === 1) {
              walletName = budgetWals[0]?.name || (isEn ? 'Wallet' : 'Dompet');
            } else if (budgetWals.length === 2) {
              walletName = `${budgetWals[0]?.name}, ${budgetWals[1]?.name}`;
            } else if (budgetWals.length > 2) {
              walletName = `${budgetWals[0]?.name}, ${budgetWals[1]?.name} (+${budgetWals.length - 2})`;
            } else {
              walletName = isEn ? 'Deleted Wallet' : 'Dompet Terhapus';
            }

            const fullWalletNames = isAllWal
              ? (isEn ? 'All Wallets' : 'Semua Dompet')
              : budgetWals.map(w => w.name).join(', ');

            // Scope classification badge
            let scopeLabel = '';
            let scopeClass = '';
            if (isAllWal && isAllCat) {
              scopeLabel = isEn ? 'All Expenses' : 'Total Belanja';
              scopeClass = 'bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 border-purple-200 dark:border-purple-800/40';
            } else if (!isAllWal && isAllCat) {
              scopeLabel = budgetWals.length > 1 ? `${budgetWals.length} Dompet` : (isEn ? 'Wallet' : 'Dompet');
              scopeClass = 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800/40';
            } else if (isAllWal && !isAllCat) {
              scopeLabel = budgetCats.length > 1 ? `${budgetCats.length} Kategori` : (isEn ? 'Category' : 'Kategori');
              scopeClass = 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/40';
            } else {
              scopeLabel = (budgetWals.length > 1 || budgetCats.length > 1)
                ? `${budgetWals.length} Dompet • ${budgetCats.length} Kategori`
                : (isEn ? 'Specific' : 'Spesifik');
              scopeClass = 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800/40';
            }

            // Icon determination
            const primaryColor = isAllCat
              ? (!isAllWal && budgetWals[0] ? budgetWals[0].color : '#8b5cf6')
              : (budgetCats[0]?.color || '#3b82f6');
            const itemTone = CLAY_PALETTE[bIdx % CLAY_PALETTE.length];
            const cardClass = isClay ? `clay-card-${itemTone} ${cardRadiusClass}` : getCardClasses();

            return (
              <div key={b.id} className={`${cardClass} p-4 sm:p-5 flex flex-col justify-between gap-3.5 relative overflow-hidden transition-all duration-200`}>
                {/* Header Row: Category, Wallet & Actions */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div 
                      className={`w-10 h-10 ${iconRadius} flex items-center justify-center shrink-0 shadow-sm relative mt-0.5 ${isClay ? 'bg-white/80 dark:bg-black/30 shadow-xs' : ''}`}
                      style={{ backgroundColor: isClay ? undefined : `${primaryColor || '#3b82f6'}20` }}
                    >
                      {isAllCat ? (
                        !isAllWal && budgetWals.length === 1 && budgetWals[0]?.icon ? (
                          <IconRenderer name={budgetWals[0].icon} className="w-5 h-5" style={{ color: budgetWals[0].color || '#3b82f6' }} />
                        ) : isAllWal ? (
                          <Layers className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                        ) : (
                          <WalletIcon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                        )
                      ) : (
                        budgetCats.length === 1 && budgetCats[0]?.icon ? (
                          <IconRenderer name={budgetCats[0].icon} className="w-5 h-5" style={{ color: budgetCats[0].color }} />
                        ) : (
                          <Layers className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                        )
                      )}
                    </div>
                    <div className="min-w-0 flex-1 flex flex-col justify-center gap-1 py-0.5">
                      {/* Line 1: Title + Scope Badge */}
                      <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                        <h4 className="font-bold text-sm text-slate-800 dark:text-slate-200 leading-snug">
                          {isAllCat
                            ? (isEn ? 'All Categories' : 'Semua Kategori')
                            : budgetCats.length === 1
                              ? (budgetCats[0]?.name || (isEn ? 'Category' : 'Kategori'))
                              : (isEn ? `${budgetCats.length} Categories Selected` : `${budgetCats.length} Kategori Dipilih`)}
                        </h4>
                        <span className={`text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-full border shrink-0 ${scopeClass}`}>
                          {scopeLabel}
                        </span>
                      </div>

                      {/* Line 2: Category Chips (Side by side horizontally) */}
                      {!isAllCat && budgetCats.length > 1 && (
                        <div className="flex flex-row flex-wrap items-center gap-1 pt-0.5">
                          {budgetCats.map(c => (
                            <span 
                              key={c.id} 
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700/70 shrink-0"
                            >
                              <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: c.color || '#10b981' }} />
                              <span className="whitespace-nowrap">{c.name}</span>
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Line 3: Month & Wallet Chips (Horizontal on the same row) */}
                      <div className="flex flex-row flex-wrap items-center gap-1.5 text-[11px] text-slate-400 font-semibold leading-normal pt-0.5">
                        <span className="shrink-0">{getIndonesianMonthName(b.month)}</span>
                        <span className="text-slate-300 dark:text-slate-700 shrink-0">•</span>
                        {!isAllWal && budgetWals.length > 1 ? (
                          <div className="inline-flex flex-row flex-wrap items-center gap-1">
                            {budgetWals.map(w => (
                              <span 
                                key={w.id} 
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/60 shrink-0"
                              >
                                <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: w.color || '#3b82f6' }} />
                                <span className="whitespace-nowrap">{w.name}</span>
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="font-bold text-indigo-500 dark:text-indigo-400 truncate">
                            {walletName}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => onEdit(b)}
                      className="p-1.5 text-slate-400 hover:text-indigo-600 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
                      title={isEn ? "Edit" : "Ubah"}
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteBudget(b.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
                      title={isEn ? "Delete" : "Hapus"}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Middle Content: Progress & Numbers */}
                <div className="bg-white dark:bg-slate-800/40 p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800/80">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-slate-500 dark:text-slate-400 text-[11px]">
                      {isEn ? 'Counted Expenses:' : 'Terpakai saat ini:'}
                    </span>
                    <span className="font-mono font-bold text-xs sm:text-sm">
                      <span className={itemStatus.isOver ? 'text-rose-500' : 'text-blue-600 dark:text-blue-400'}>
                        {formatIDR(currentSpend)}
                      </span>{' '}
                      <span className="text-slate-400 font-mono font-normal">/ {formatIDR(b.limitAmount)}</span>
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full bg-slate-200/80 dark:bg-slate-700/80 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        itemStatus.status === 'red' ? 'bg-rose-500' : itemStatus.status === 'yellow' ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${itemStatus.pctValue}%` }}
                    />
                  </div>

                  {/* Remaining & Percentage */}
                  <div className="flex items-center justify-between mt-1.5 text-[10px] font-bold text-slate-400">
                    <span className={`font-mono ${itemStatus.isOver ? 'text-rose-500' : itemStatus.status === 'yellow' ? 'text-amber-600 dark:text-amber-400' : ''}`}>
                      {itemStatus.isOver ? (isEn ? 'OVER LIMIT!' : 'MELEBIHI LIMIT!') : `${isEn ? 'Sisa:' : 'Sisa:'} ${formatIDR(itemStatus.remaining)}`}
                    </span>
                    <span className={`font-mono ${itemStatus.status === 'red' ? 'text-rose-500' : itemStatus.status === 'yellow' ? 'text-amber-600 dark:text-amber-400' : ''}`}>
                      {itemStatus.pctText}
                    </span>
                  </div>
                </div>

                {/* Action Row: Rincian Transaksi */}
                <div className="border-t border-slate-100 dark:border-slate-800/80 pt-2.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const fullCatNames = isAllCat ? (isEn ? 'All Categories' : 'Semua Kategori') : budgetCats.map(c => c.name).join(', ');
                      const fullWalNames = isAllWal ? (isEn ? 'All Wallets' : 'Semua Dompet') : budgetWals.map(w => w.name).join(', ');
                      openInspectingModal(
                        `${fullCatNames} (${fullWalNames})`,
                        matchingTxs
                      );
                    }}
                    className="flex-1 flex items-center justify-between py-2 px-3 rounded-xl bg-white hover:bg-slate-50 dark:bg-slate-800/40 dark:hover:bg-slate-800/70 border border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-2">
                      <span>{isEn ? 'Transaction Details' : 'Rincian Transaksi'}</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded-md bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 font-extrabold border border-slate-200/60 dark:border-slate-700">
                        {matchingTxs.length}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                      <span>{isEn ? 'View Details' : 'Lihat Rincian'}</span>
                      <ChevronDown className="w-3.5 h-3.5 -rotate-90 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Inspecting Transactions Modal (Portaled to document.body to prevent any bottom nav clipping or z-index collisions) */}
      {inspectingModal && typeof document !== 'undefined' && createPortal(
        <div 
          className="fixed inset-0 z-[100] flex flex-col justify-end sm:justify-center p-0 sm:p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-200 overflow-hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setInspectingModal(null);
              setModalSearchQuery('');
            }
          }}
        >
          <div className={`relative w-full max-w-lg mx-auto rounded-t-[28px] sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col h-[78vh] sm:h-[560px] max-h-[85vh] sm:max-h-[80vh] border-t sm:border border-slate-200/90 dark:border-slate-800 ${
            uiStyle === 'clay'
              ? 'clay-card'
              : 'bg-white dark:bg-slate-900'
          }`}>
            {/* Mobile Sheet Drag Indicator */}
            <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mt-2.5 mb-1 sm:hidden shrink-0" />

            {/* Header */}
            <div className="px-4 sm:px-5 pt-3.5 sm:pt-4 pb-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100 leading-snug">
                    {isEn ? 'Counted Expenses Detail' : 'Rincian Transaksi Terpakai'}
                  </h3>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                    {inspectingModal.transactions.length} trx
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-normal">
                  {inspectingModal.title} • {getIndonesianMonthName(selectedMonth)}
                </p>
              </div>
            </div>

            {/* Quick Search for when there are multiple transactions */}
            {inspectingModal.transactions.length > 2 && (
              <div className="px-4 sm:px-5 pt-2.5 pb-1 shrink-0">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={modalSearchQuery}
                    onChange={(e) => setModalSearchQuery(e.target.value)}
                    placeholder={isEn ? "Search transaction, wallet, or category..." : "Cari transaksi, dompet, atau kategori..."}
                    className="w-full pl-8 pr-8 py-1.5 text-xs rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                  {modalSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setModalSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
                {modalSearchQuery && (
                  <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 pl-1">
                    {isEn
                      ? `Showing ${filteredModalTransactions.length} of ${inspectingModal.transactions.length} trx`
                      : `Menampilkan ${filteredModalTransactions.length} dari ${inspectingModal.transactions.length} trx`}
                  </div>
                )}
              </div>
            )}

            {/* High-Efficiency Compact Transactions List */}
            <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
              <div 
                ref={modalListRef}
                onScroll={checkModalScroll}
                className="flex-1 overflow-y-auto min-h-0 px-3 sm:px-4 py-2 flex flex-col gap-2 overscroll-contain scrollbar-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
              >
                {filteredModalTransactions.length === 0 ? (
                  <div className="text-center py-12 text-slate-400 text-xs font-medium">
                    {modalSearchQuery
                      ? (isEn ? 'No transactions match your search.' : 'Tidak ada transaksi yang cocok dengan pencarian.')
                      : (isEn ? 'No expense transactions recorded yet for this budget.' : 'Belum ada transaksi pengeluaran tercatat untuk anggaran ini.')
                    }
                  </div>
                ) : (
                  filteredModalTransactions.map((tx) => {
                    const txCat = categories.find(c => c.id === tx.categoryId);
                    const txWal = wallets.find(w => w.id === tx.walletId);

                    return (
                      <div
                        key={tx.id}
                        className="min-h-[64px] py-2.5 px-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 flex items-center justify-between gap-3 transition shrink-0 shadow-2xs"
                      >
                        {/* Left Side: Category Icon + Description & Info */}
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div
                            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-2xs"
                            style={{ backgroundColor: `${txCat?.color || '#ef4444'}18` }}
                          >
                            {txCat?.icon ? (
                              <IconRenderer name={txCat.icon} className="w-4 h-4" style={{ color: txCat.color }} />
                            ) : (
                              <Receipt className="w-4 h-4 text-rose-500" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1 flex flex-col justify-center gap-1.5 py-0.5">
                            <div className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 leading-normal">
                              {tx.description || (isEn ? 'Expense' : 'Pengeluaran')}
                            </div>
                            <div className="text-[10.5px] sm:text-xs text-slate-400 dark:text-slate-500 flex items-center gap-1.5 leading-normal">
                              <span className="shrink-0">{new Date(tx.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</span>
                              <span className="shrink-0">•</span>
                              <span className="text-indigo-600 dark:text-indigo-400 font-semibold truncate max-w-[100px]">{txWal?.name || 'Dompet'}</span>
                              <span className="shrink-0">•</span>
                              <span className="truncate">{txCat?.name || 'Kategori'}</span>
                            </div>
                          </div>
                        </div>

                        {/* Right Side: Amount & Inline Action Buttons */}
                        <div className="flex items-center gap-2.5 shrink-0">
                          <span className="text-xs sm:text-sm font-mono font-bold text-rose-600 dark:text-rose-400 whitespace-nowrap">
                            -{formatIDR(tx.amount)}
                          </span>
                          <div className="flex items-center gap-0.5 shrink-0">
                            {onEditTransaction && (
                              <button
                                type="button"
                                onClick={() => {
                                  setInspectingModal(null);
                                  setModalSearchQuery('');
                                  onEditTransaction(tx);
                                }}
                                className="p-1.5 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-lg hover:bg-white dark:hover:bg-slate-700 transition"
                                title={isEn ? "Edit" : "Ubah"}
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {handleDeleteTransaction && (
                              <button
                                type="button"
                                onClick={() => {
                                  handleDeleteTransaction(tx.id);
                                  setInspectingModal(prev => prev ? {
                                    ...prev,
                                    transactions: prev.transactions.filter(t => t.id !== tx.id)
                                  } : null);
                                }}
                                className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-white dark:hover:bg-slate-700 transition"
                                title={isEn ? "Delete" : "Hapus"}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Footer Summary with Close Button and Centered Scroll Down Arrow */}
            <div className="relative px-4 sm:px-5 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom,20px))] sm:pb-3.5 flex items-center justify-between text-xs shrink-0 bg-white dark:bg-slate-900">
              <div>
                <span className="text-[10px] text-slate-400 dark:text-slate-500 block">
                  {isEn ? 'Total Counted Spent' : 'Total Terpakai'}
                </span>
                <span className="font-mono font-bold text-sm text-blue-600 dark:text-blue-400">
                  {formatIDR(inspectingModal.transactions.reduce((s, t) => s + (Number(t.amount) || 0), 0))}
                </span>
              </div>

              {/* Tanda Panah ke Bawah Sejajar di Tengah Footer */}
              {canScrollDown && (
                <button
                  type="button"
                  onClick={() => {
                    if (modalListRef.current) {
                      modalListRef.current.scrollBy({ top: 180, behavior: 'smooth' });
                    }
                  }}
                  className="absolute left-1/2 -translate-x-1/2 flex items-center justify-center w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 shadow-2xs transition cursor-pointer"
                  title={isEn ? "Scroll down for more" : "Masih ada transaksi di bawah"}
                  aria-label="Scroll ke bawah"
                >
                  <ChevronDown className="w-4 h-4 stroke-[2.5]" />
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setInspectingModal(null);
                  setModalSearchQuery('');
                }}
                className={`px-5 py-2 text-xs font-bold ${btnRadius} bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 transition shadow-2xs`}
              >
                {isEn ? 'Close' : 'Tutup'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
      </div>
    </div>
  );
};

