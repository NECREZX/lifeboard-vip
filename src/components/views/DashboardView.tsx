/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  LayoutDashboard, 
  CheckSquare, 
  ShoppingBag, 
  Target, 
  PieChart, 
  Receipt, 
  Eye, 
  EyeOff, 
  ShieldCheck,
  Sparkles,
  ArrowUpRight,
  ChevronRight,
  ArrowLeftRight,
  SlidersHorizontal,
  Calendar,
  BarChart3,
  Printer,
  BellRing,
  Wallet as WalletIcon,
  Bot
} from 'lucide-react';
import { IconRenderer } from '../IconRenderer';
import { BRAND_LOGOS_MAP } from '../BankLogos';
import { Transaction, Wallet, Saving, Budget, Activity, Wishlist } from '../../types';
import { CategoryPieChart, SourcePieChart } from '../InteractiveCharts';
import { FinancialHealthCard } from '../FinancialHealthCard';
import { formatIDR } from '../../lib/formatters';
import { t } from '../../lib/i18n';
import { isCategoryMatch, isWalletMatch, getBudgetCategoryLabel } from '../../lib/budgetUtils';
import { getEffectiveThemeColor, getThemeContrastColor } from '../../lib/theme';
import { BannerMotifOverlay } from '../BannerMotif';
import { BannerShapeDivider } from '../BannerShapeDivider';

// ... (DashboardView component remains largely the same)

// Inside DashboardView:
// ... (Row 1-3)
// ...
// Tables (Row 3):
// Fix text colors in tables
// ...

// Row 4: Charts
// ...
// Add 5 charts


interface DashboardViewProps {
  profileName: string;
  transactions: Transaction[];
  wallets: Wallet[];
  categories: any[];
  sources: any[];
  savings: Saving[];
  budgets: Budget[];
  activities: Activity[];
  wishlists: Wishlist[];
  totalSaldoUtama: number;
  totalWalletBalance: number;
  totalIncome: number;
  totalExpense: number;
  totalTransferAdminFees: number;
  getCardClasses: () => string;
  getAccentBg: () => string;
  isInstallable: boolean;
  triggerPWAInstall: () => void;
  setActiveTab: (tab: string) => void;
  onOpenWalletManage?: () => void;
  onOpenNotifications?: () => void;
  unreadNotificationsCount?: number;
  settings?: any;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profileName,
  transactions,
  wallets,
  categories,
  sources,
  savings,
  budgets,
  activities,
  wishlists,
  totalSaldoUtama,
  totalWalletBalance,
  totalIncome,
  totalExpense,
  totalTransferAdminFees,
  getCardClasses,
  getAccentBg,
  isInstallable,
  triggerPWAInstall,
  setActiveTab,
  onOpenWalletManage,
  onOpenNotifications,
  unreadNotificationsCount = 0,
  settings
}) => {
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [tempMonth, setTempMonth] = useState(selectedMonth);
  const [tempYear, setTempYear] = useState(selectedYear);

  // Eye Toggle & Admin Fee mode state
  const [showHideBalance, setShowHideBalance] = useState<boolean>(() => {
    return localStorage.getItem('lifeboard_hide_balance') === 'true';
  });
  const [includeAdminFee, setIncludeAdminFee] = useState<boolean>(true);
  const [selectedWalletForModal, setSelectedWalletForModal] = useState<Wallet | null>(null);
  const [expandedWalletId, setExpandedWalletId] = useState<string | null>(null);

  const currentLang = settings?.language || 'id';

  const isDark = !!settings?.isDarkMode;
  const rawThemeColor = getEffectiveThemeColor(settings);
  const activeThemeColor = rawThemeColor;
  const contrastColor = getThemeContrastColor(rawThemeColor);

  const toggleHideBalance = () => {
    setShowHideBalance(prev => {
      const next = !prev;
      localStorage.setItem('lifeboard_hide_balance', next.toString());
      return next;
    });
  };

  const saldoWithAdmin = totalSaldoUtama; // Includes admin fee deduction
  const saldoWithoutAdmin = totalSaldoUtama + totalTransferAdminFees; // Raw total before admin fee deduction
  const activeDisplaySaldo = includeAdminFee ? saldoWithAdmin : saldoWithoutAdmin;

  // Current month's report calculations (GoPay style)
  const currentMonthDate = new Date();
  const currentMonthKey = `${currentMonthDate.getFullYear()}-${String(currentMonthDate.getMonth() + 1).padStart(2, '0')}`;
  const currentMonthName = currentLang === 'en' 
    ? currentMonthDate.toLocaleDateString('en-US', { month: 'long' })
    : currentMonthDate.toLocaleDateString('id-ID', { month: 'long' });

  const currentMonthExpenses = transactions
    .filter(t => t.type === 'pengeluaran' && t.date && t.date.startsWith(currentMonthKey))
    .reduce((sum, t) => sum + t.amount, 0);

  const currentMonthIncomes = transactions
    .filter(t => t.type === 'pemasukan' && t.date && t.date.startsWith(currentMonthKey))
    .reduce((sum, t) => sum + t.amount, 0);

  // Grouping wallets by category (Bank, E-Wallet, Tunai) while maintaining user priority order
  const groupedWallets = React.useMemo(() => {
    const detectGroup = (w: any): 'Bank' | 'E-Wallet' | 'Tunai' => {
      if (w.category === 'Bank' || w.category === 'E-Wallet' || w.category === 'Tunai') {
        return w.category;
      }
      const clean = ((w.name || '') + ' ' + (w.icon || '')).toLowerCase();
      if (clean.includes('tunai') || clean.includes('cash') || w.icon === 'Cash' || w.icon === 'cash') return 'Tunai';
      if (['gopay', 'ovo', 'dana', 'shopee', 'linkaja', 'astrapay', 'isaku', 'paypal'].some(k => clean.includes(k))) return 'E-Wallet';
      return 'Bank';
    };

    const groups: { key: string; label: string; items: any[] }[] = [
      { key: 'Bank', label: 'Bank', items: [] },
      { key: 'E-Wallet', label: 'E-Wallet', items: [] },
      { key: 'Tunai', label: 'Tunai', items: [] }
    ];

    wallets.forEach((w: any) => {
      const cat = detectGroup(w);
      const grp = groups.find(g => g.key === cat);
      if (grp) {
        grp.items.push(w);
      } else {
        groups.push({ key: cat, label: cat, items: [w] });
      }
    });

    return groups.filter(g => g.items.length > 0);
  }, [wallets]);

  const handleApplyFilter = () => {
    setSelectedMonth(tempMonth);
    setSelectedYear(tempYear);
    setIsFilterModalOpen(false);
  };

  const handleResetFilter = () => {
    setTempMonth(new Date().getMonth() + 1);
    setTempYear(new Date().getFullYear());
  };

  const months = [
    { value: 1, label: currentLang === 'en' ? 'Jan' : 'Jan' },
    { value: 2, label: currentLang === 'en' ? 'Feb' : 'Feb' },
    { value: 3, label: currentLang === 'en' ? 'Mar' : 'Mar' },
    { value: 4, label: currentLang === 'en' ? 'Apr' : 'Apr' },
    { value: 5, label: currentLang === 'en' ? 'May' : 'Mei' },
    { value: 6, label: currentLang === 'en' ? 'Jun' : 'Jun' },
    { value: 7, label: currentLang === 'en' ? 'Jul' : 'Jul' },
    { value: 8, label: currentLang === 'en' ? 'Aug' : 'Agu' },
    { value: 9, label: currentLang === 'en' ? 'Sep' : 'Sep' },
    { value: 10, label: currentLang === 'en' ? 'Oct' : 'Okt' },
    { value: 11, label: currentLang === 'en' ? 'Nov' : 'Nov' },
    { value: 12, label: currentLang === 'en' ? 'Dec' : 'Des' },
  ];
  
  const fullMonths = currentLang === 'en' ? [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ] : [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  const years = Array.from({ length: 50 }, (_, i) => 2020 + i);

  return (
    <div className="flex flex-col" id="view-dashboard">
      {/* 1. Hero Banner: Total Saldo Utama (Identik & Sejajar 100% dengan Pengaturan, Tambah Data & Lifeboard AI) */}
      <div 
        className="relative -mx-4 sm:-mx-6 -mt-1 z-0 overflow-hidden text-white rounded-b-none pt-2.5 sm:pt-2 px-4 sm:px-6 h-[200px] sm:h-[215px] lg:h-[230px] transition-colors duration-200"
        style={{
          backgroundColor: activeThemeColor,
          color: contrastColor
        }}
      >
        {/* Authentic Indonesian Songket Weave Vector Motif (Pure Songket geometric diamond-grid without circular ring lines) */}
        <div 
          className="absolute inset-0 w-full h-full pointer-events-none"
          style={{
            maskImage: 'linear-gradient(to bottom, transparent 0%, transparent 30%, rgba(0, 0, 0, 0.4) 55%, rgba(0, 0, 0, 0.9) 100%)',
            WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, transparent 30%, rgba(0, 0, 0, 0.4) 55%, rgba(0, 0, 0, 0.9) 100%)'
          }}
        >
          <BannerMotifOverlay motif={settings?.bannerMotif} idPrefix="dashboard-banner" />
          
          {/* Subtle luminous atmospheric glow in the lower corners matching activeThemeColor */}
          <div 
            className="absolute right-0 bottom-0 w-72 h-40 rounded-full blur-3xl pointer-events-none"
            style={{ backgroundColor: `${activeThemeColor}40` }}
          />
          <div 
            className="absolute left-10 bottom-0 w-64 h-32 rounded-full blur-3xl pointer-events-none"
            style={{ backgroundColor: `${activeThemeColor}30` }}
          />
        </div>

        {/* Foreground Content: Total Saldo Utama */}
        <div className="relative z-10">
          {/* Top Row: Badge TOTAL SALDO UTAMA (Kiri) + Notifikasi (Kanan sejajar) */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/20 border border-white/25 backdrop-blur-md text-white shadow-3xs w-fit">
              <ShieldCheck className="w-2.5 h-2.5 text-rose-100 shrink-0" />
              <span className="text-[8px] sm:text-[9px] font-bold tracking-wider uppercase whitespace-nowrap">
                {t('dash_total_balance', currentLang).toUpperCase()}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onOpenNotifications ? onOpenNotifications() : setActiveTab('notifikasi')}
              className="relative w-7 h-7 text-white hover:opacity-80 flex items-center justify-center cursor-pointer select-none shrink-0 mr-[17px] sm:mr-[19px] drop-shadow-xs"
              title="Buka Pusat Notifikasi"
              aria-label="Notifikasi"
            >
              <BellRing className="w-[21px] h-[21px] sm:w-[22px] sm:h-[22px] stroke-[2.2]" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-amber-300 ring-[1.5px] ring-white/75" />
              )}
            </button>
          </div>

          {/* Saldo Display Row: Nominal Total Saldo Utama */}
          <div className="mt-3.5 sm:mt-2 lg:mt-2.5 flex items-center justify-between gap-3">
            <div className="relative inline-flex items-center min-w-0">
              <h2 
                className={`text-2xl xs:text-[28px] sm:text-3xl lg:text-[34px] font-black tracking-tight leading-none font-mono text-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.2)] transition-opacity duration-150 truncate ${
                  showHideBalance ? 'opacity-0 select-none pointer-events-none' : 'opacity-100'
                }`}
                aria-hidden={showHideBalance}
              >
                {formatIDR(activeDisplaySaldo)}
              </h2>

              {showHideBalance && (
                <div className="absolute inset-0 flex items-center overflow-hidden">
                  <span className="text-xl xs:text-2xl sm:text-3xl font-black tracking-wider text-white font-mono drop-shadow-[0_4px_12px_rgba(0,0,0,0.2)] select-none">
                    ••••••••
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Banner Row: Rekap Bulanan (Kiri) + Admin & Mata (Kanan sejajar) */}
          <div className="mt-3.5 sm:mt-2 lg:mt-2.5 flex items-center justify-between gap-2 select-none">
            <div className="flex items-center gap-2 min-w-0 flex-1 text-white text-left">
              {/* 3 mini vertical bars icon matching GoPay */}
              <div className="flex items-end gap-0.5 h-3.5 w-3 pb-0.5 shrink-0 text-white drop-shadow-3xs">
                <div className="w-1 h-1.5 bg-white rounded-xs" />
                <div className="w-1 h-3.5 bg-white rounded-xs" />
                <div className="w-1 h-2 bg-white rounded-xs" />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs leading-tight">
                  <span className="font-bold text-white tracking-tight drop-shadow-3xs font-mono shrink-0">
                    {showHideBalance ? '••••••' : formatIDR(currentMonthExpenses)}
                  </span>
                  <span className="text-white/90 font-normal drop-shadow-3xs text-[10px] sm:text-[11px] truncate">
                    {currentLang === 'en' ? `spent in ${currentMonthName}` : `udah terpakai di ${currentMonthName}`}
                  </span>
                </div>

                {currentMonthIncomes > 0 && (
                  <div className="flex items-center gap-1 text-[10px] text-white/85 leading-tight mt-0.5 truncate">
                    <span className="shrink-0">{currentLang === 'en' ? 'Total Income:' : 'Total Pendapatan:'}</span>
                    <span className="font-bold text-emerald-200 font-mono drop-shadow-3xs truncate">
                      {showHideBalance ? '••••••' : `+${formatIDR(currentMonthIncomes)}`}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Control Row: Admin Toggle & Eye Toggle sejajar dengan rekap bulanan */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setIncludeAdminFee(prev => !prev)}
                className={`flex items-center gap-1.5 px-2.5 py-1 ${settings?.cardRadius === 'sharp' ? 'rounded-none' : 'rounded-xl'} bg-white/20 hover:bg-white/30 border border-white/30 text-white backdrop-blur-md cursor-pointer transition-all active:scale-95 text-[10px] sm:text-[11px] font-bold shadow-xs select-none whitespace-nowrap`}
                title={includeAdminFee ? "Biaya admin transfer: Aktif (dipotong) • Klik untuk ubah" : "Biaya admin transfer: Nonaktif • Klik untuk ubah"}
              >
                <div className={`w-2 h-2 rounded-full ${includeAdminFee ? 'bg-emerald-300' : 'bg-white/40'}`} />
                <span>Admin</span>
              </button>

              <button
                type="button"
                onClick={toggleHideBalance}
                title={showHideBalance ? (currentLang === 'en' ? "Show Main Balance" : "Tampilkan Saldo Utama") : (currentLang === 'en' ? "Hide Main Balance" : "Sembunyikan Saldo Utama")}
                className={`p-1.5 ${settings?.cardRadius === 'sharp' ? 'rounded-none' : 'rounded-xl'} transition-all flex items-center justify-center cursor-pointer shadow-xs active:scale-95 bg-white/20 hover:bg-white/30 text-white border border-white/30 backdrop-blur-md shrink-0`}
              >
                {showHideBalance ? <EyeOff className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Eye className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Siluet Gaya Banner (Hanya aktif jika Sudut Kartu === 'sharp') */}
      <BannerShapeDivider 
        style={settings?.bannerStyle} 
        color={activeThemeColor} 
        cardRadius={settings?.cardRadius} 
      />

      {/* 2. Main Enclosing Card (GoPay style Sheet Card: -mt-20 sm:-mt-22 lg:-mt-24 -> -mt-[80px] sm:-mt-[88px] lg:-mt-[96px]) */}
      {/* Overlaps the top banner halfway and wraps: */}
      {/* - Card persegi panjang (Pendapatan, Admin Transfer, Pengeluaran) */}
      {/* - Saldo Dompet */}
      {/* - Card Aktivitas, Wishlist, Tabungan, Anggaran */}
      {/* - Seluruh visualisasi chart di dashboard */}
      {(() => {
        let enclosingCardRadiusClass = "rounded-t-[40px] sm:rounded-t-[40px] rounded-b-none";
        let metricCardRadiusClass = "rounded-2xl sm:rounded-3xl";

        if (settings?.cardRadius === 'sharp') {
          enclosingCardRadiusClass = "rounded-none";
          metricCardRadiusClass = "rounded-none";
        } else if (settings?.cardRadius === 'extra') {
          enclosingCardRadiusClass = "rounded-t-[48px] sm:rounded-t-[56px] rounded-b-none";
          metricCardRadiusClass = "rounded-3xl sm:rounded-[32px]";
        }

        const enclosingCardBgClass = "bg-white dark:bg-[#121212] border-t sm:border border-slate-200/90 dark:border-slate-800 shadow-none";

        let metricCardBgClass = "bg-white dark:bg-slate-900 ";
        if (settings?.uiStyle === 'clay') {
          metricCardBgClass = "clay-card ";
        } else if (settings?.uiStyle === 'glass') {
          metricCardBgClass = "bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800/70 shadow-xs";
        } else if (settings?.uiStyle === 'minimal') {
          metricCardBgClass = "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-none";
        } else {
          if (settings?.cardStyle === 'bordered') {
            metricCardBgClass += "border-2 border-slate-300 dark:border-slate-700 shadow-none";
          } else if (settings?.cardStyle === 'shadowed') {
            metricCardBgClass += "border border-slate-200/80 dark:border-slate-800/80 shadow-xs";
          } else {
            metricCardBgClass += "border border-slate-200/90 dark:border-slate-800/80 shadow-none";
          }
        }

        const isObsidianDark =
          isDark &&
          (activeThemeColor.toLowerCase() === '#0f172a' || activeThemeColor.toLowerCase() === '#020617');
        const aiDisplayColor = isObsidianDark ? '#ffffff' : activeThemeColor;

        return (
          <>
            {/* Tombol Lifeboard AI Mengambang di atas Card Admin Transfer (setengah di banner, setengah di card melengkung) */}
            <div className="relative z-30 h-0 overflow-visible flex justify-center pointer-events-none">
              <button
                type="button"
                onClick={() => setActiveTab('lifeboard_ai')}
                title="Buka Lifeboard AI"
                className={`pointer-events-auto absolute top-[-36px] sm:top-[-88px] lg:top-[-96px] -translate-y-1/2 flex items-center gap-2 px-4 sm:px-5 h-9 sm:h-10 ${
                  settings?.cardRadius === 'sharp' ? 'rounded-none' : 'rounded-full'
                } ${
                  settings?.uiStyle === 'clay'
                    ? 'clay-button'
                    : isDark
                    ? 'bg-[#1c1c1e] text-white'
                    : 'bg-white text-slate-900'
                } cursor-pointer select-none transition-transform hover:scale-105 active:scale-95`}
                style={
                  settings?.uiStyle === 'clay'
                    ? undefined
                    : {
                        border: isDark
                          ? '1.5px solid rgba(255, 255, 255, 0.16)'
                          : `1.5px solid ${activeThemeColor}40`,
                        boxShadow: isDark
                          ? '0 8px 24px rgba(0, 0, 0, 0.55)'
                          : `0 6px 20px rgba(0, 0, 0, 0.12), 0 2px 8px ${activeThemeColor}24`,
                      }
                }
              >
                <div
                  className="w-5.5 h-5.5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: isObsidianDark ? 'rgba(255,255,255,0.14)' : `${activeThemeColor}1F`,
                    color: aiDisplayColor,
                  }}
                >
                  <Bot className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </div>
                <span
                  className="text-xs sm:text-sm font-black tracking-wider uppercase leading-none"
                  style={{ color: aiDisplayColor }}
                >
                  AI
                </span>
              </button>
            </div>

            <div 
              className={`relative z-10 -mx-4 sm:-mx-6 -mt-[36px] sm:-mt-[88px] lg:-mt-[96px] ${enclosingCardRadiusClass} ${enclosingCardBgClass} px-4 sm:px-5 pt-8 sm:pt-9 pb-20 space-y-6 sm:space-y-8`}>
              {/* 1. Secondary Metrics: 3 Direct Cards (Pendapatan [Kiri], Admin Transfer [Tengah], Pengeluaran [Kanan]) */}
              <div className="grid grid-cols-3 gap-2 xs:gap-3 sm:gap-4 items-center justify-center w-full relative z-10">
                {/* Card 1: Total Pendapatan (Kiri) */}
                <div 
                  className={`aspect-square ${metricCardRadiusClass} ${settings?.uiStyle === 'clay' ? 'clay-card-emerald' : metricCardBgClass} p-2 xs:p-2.5 sm:p-4 flex flex-col justify-between items-center text-center group hover:shadow-md hover:border-emerald-300 dark:hover:border-emerald-600 transition-all select-none overflow-hidden relative`}
                >
                  <div className={`w-7 h-7 xs:w-8 xs:h-8 sm:w-10 sm:h-10 rounded-full ${settings?.uiStyle === 'clay' ? 'bg-white/90 dark:bg-black/30 shadow-xs text-emerald-700 dark:text-emerald-300' : 'bg-emerald-100/90 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 shadow-3xs'} flex items-center justify-center shrink-0 transition-transform group-hover:scale-110`}>
                    <TrendingUp className="w-3.5 h-3.5 xs:w-4 xs:h-4 sm:w-5 sm:h-5" />
                  </div>
                  <div className="w-full my-auto px-0.5">
                    <span className="block font-mono font-black text-[11px] xs:text-xs sm:text-base lg:text-lg text-slate-800 dark:text-slate-100 tracking-tight truncate">
                      {showHideBalance ? '••••••' : formatIDR(totalIncome)}
                    </span>
                  </div>
                  <span className={`text-[9px] xs:text-[10px] sm:text-xs font-bold ${settings?.uiStyle === 'clay' ? 'text-emerald-900 dark:text-emerald-200' : 'text-slate-500 dark:text-slate-400'} uppercase tracking-wider block truncate`}>
                    Pendapatan
                  </span>
                </div>

                {/* Card 2: Biaya Admin Transfer (Tengah) */}
                <div 
                  className={`aspect-square ${metricCardRadiusClass} ${settings?.uiStyle === 'clay' ? 'clay-card-blue' : metricCardBgClass} p-2 xs:p-2.5 sm:p-4 flex flex-col justify-between items-center text-center group hover:shadow-md hover:border-sky-300 dark:hover:border-sky-600 transition-all select-none overflow-hidden relative cursor-pointer`}
                  onClick={() => setIncludeAdminFee(prev => !prev)}
                  title="Klik untuk ubah pemotongan biaya admin"
                >
                  <div className={`w-7 h-7 xs:w-8 xs:h-8 sm:w-10 sm:h-10 rounded-full ${settings?.uiStyle === 'clay' ? 'bg-white/90 dark:bg-black/30 shadow-xs text-sky-700 dark:text-sky-300' : 'bg-sky-100/90 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 shadow-3xs'} flex items-center justify-center shrink-0 transition-transform group-hover:scale-110`}>
                    <Receipt className="w-3.5 h-3.5 xs:w-4 xs:h-4 sm:w-5 sm:h-5" />
                  </div>
                  <div className="w-full my-auto px-0.5">
                    <span className="block font-mono font-black text-[11px] xs:text-xs sm:text-base lg:text-lg text-slate-800 dark:text-slate-100 tracking-tight truncate">
                      {showHideBalance ? '••••••' : formatIDR(totalTransferAdminFees)}
                    </span>
                  </div>
                  <span className={`text-[9px] xs:text-[10px] sm:text-xs font-bold ${settings?.uiStyle === 'clay' ? 'text-sky-900 dark:text-sky-200' : 'text-slate-500 dark:text-slate-400'} uppercase tracking-wider block truncate`}>
                    Admin Transfer
                  </span>
                </div>

                {/* Card 3: Total Pengeluaran (Kanan) */}
                <div 
                  className={`aspect-square ${metricCardRadiusClass} ${settings?.uiStyle === 'clay' ? 'clay-card-rose' : metricCardBgClass} p-2 xs:p-2.5 sm:p-4 flex flex-col justify-between items-center text-center group hover:shadow-md hover:border-rose-300 dark:hover:border-rose-600 transition-all select-none overflow-hidden relative`}
                >
                  <div className={`w-7 h-7 xs:w-8 xs:h-8 sm:w-10 sm:h-10 rounded-full ${settings?.uiStyle === 'clay' ? 'bg-white/90 dark:bg-black/30 shadow-xs text-rose-700 dark:text-rose-300' : 'bg-rose-100/90 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 shadow-3xs'} flex items-center justify-center shrink-0 transition-transform group-hover:scale-110`}>
                    <TrendingDown className="w-3.5 h-3.5 xs:w-4 xs:h-4 sm:w-5 sm:h-5" />
                  </div>
                  <div className="w-full my-auto px-0.5">
                    <span className="block font-mono font-black text-[11px] xs:text-xs sm:text-base lg:text-lg text-slate-800 dark:text-slate-100 tracking-tight truncate">
                      {showHideBalance ? '••••••' : formatIDR(totalExpense)}
                    </span>
                  </div>
                  <span className={`text-[9px] xs:text-[10px] sm:text-xs font-bold ${settings?.uiStyle === 'clay' ? 'text-rose-900 dark:text-rose-200' : 'text-slate-500 dark:text-slate-400'} uppercase tracking-wider block truncate`}>
                    Pengeluaran
                  </span>
                </div>
              </div>

            {/* 2. Section Saldo Dompet - Masing-masing Kategori memiliki Card Pembungkus Tersendiri (Grid 4 Kolom) */}
            <div className="space-y-4 pt-1 sm:pt-2">
              {wallets.length === 0 ? (
                <div className={`p-6 text-center ${getCardClasses()} border border-slate-200/80 dark:border-slate-800 shadow-none rounded-2xl`}>
                  <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-2">Belum ada dompet tersimpan</p>
                  <button
                    type="button"
                    onClick={() => onOpenWalletManage ? onOpenWalletManage() : setActiveTab('kelola')}
                    className="px-4 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors"
                  >
                    Tambah Dompet Baru
                  </button>
                </div>
              ) : (
                groupedWallets.map(group => {
                  const isSharp = settings?.cardRadius === 'sharp';
                  const isExtra = settings?.cardRadius === 'extra';
                  const isClay = settings?.uiStyle === 'clay';

                  // Distinct, unmistakable radius scale across Sharp / Rounded / Extra
                  const cardRadius = isSharp ? 'rounded-none' : isExtra ? 'rounded-3xl' : 'rounded-xl';
                  const bankTopRadius = isSharp ? 'rounded-none' : isExtra ? 'rounded-t-3xl' : 'rounded-t-xl';
                  const bankBottomRadius = isSharp ? 'rounded-none' : isExtra ? 'rounded-b-3xl' : 'rounded-b-xl';
                  const logoRadius = isSharp ? 'rounded-none' : isExtra ? 'rounded-full' : 'rounded-xl';
                  const pillRadius = isSharp ? 'rounded-none' : isExtra ? 'rounded-full' : 'rounded-lg';

                  const clayWalletPalettes = [
                    'clay-card-blue',
                    'clay-card-purple',
                    'clay-card-emerald',
                    'clay-card-amber',
                    'clay-card-teal',
                    'clay-card-indigo',
                    'clay-card-rose'
                  ];

                  return (
                    <div key={group.key} className={`p-4 sm:p-5 ${isClay ? 'clay-panel' : getCardClasses() + ' border border-slate-200/80 dark:border-slate-800 shadow-none'} space-y-3`}>
                      {/* Header Kelompok: Bersih, Minimalis */}
                      <div className="flex items-center justify-between px-0.5">
                        <span className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          {group.label}
                        </span>
                      </div>

                      {group.key === 'Bank' ? (
                        /* BANK: Kartu Putih Bertumpuk Presisi — bagian bawah kartu atas rata agar tak ada sudut ganda menonjol */
                        <div className="relative flex flex-col">
                          {group.items.map((w: any, wIdx: number) => {
                            const balanceVal = w.currentBalance ?? w.initialBalance;
                            const cardColor = w.color || '#0284c7';
                            const isBrandLogo = !!BRAND_LOGOS_MAP[w.icon];
                            const isLast = wIdx === group.items.length - 1;
                            const walletBgClass = isClay
                              ? clayWalletPalettes[wIdx % clayWalletPalettes.length]
                              : 'bg-white dark:bg-[#18181b] border border-slate-200/90 dark:border-slate-800';

                            // Exact corner-matched overlap: every visible card has identical height & zero double-corner gap
                            const bankOverlapClass =
                              wIdx === 0
                                ? ''
                                : isSharp
                                  ? '-mt-px'
                                  : isExtra
                                    ? '-mt-6'
                                    : '-mt-3';

                            const bankPaddingClass = isExtra
                              ? isLast
                                ? 'pl-4 pr-3.5 py-4'
                                : 'pl-4 pr-3.5 pt-4 pb-[40px]'
                              : isSharp
                                ? 'px-3.5 py-3.5'
                                : isLast
                                  ? 'px-3.5 py-3.5'
                                  : 'px-3.5 pt-3.5 pb-[26px]';

                            const bankCornerClass = isLast
                              ? `${bankTopRadius} ${bankBottomRadius}`
                              : `${bankTopRadius} rounded-b-none border-b-0`;

                            return (
                              <div
                                key={w.id}
                                onClick={() => onOpenWalletManage ? onOpenWalletManage() : setActiveTab('kelola')}
                                style={{ zIndex: wIdx + 1 }}
                                className={`group relative overflow-hidden ${bankCornerClass} ${walletBgClass} ${bankOverlapClass} ${
                                  wIdx > 0
                                    ? 'shadow-[0_-4px_12px_rgba(15,23,42,0.08)] dark:shadow-[0_-6px_16px_rgba(0,0,0,0.45)]'
                                    : ''
                                } ${bankPaddingClass} flex items-center justify-between gap-3 hover:border-slate-300 dark:hover:border-slate-700 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer select-none active:scale-[0.99]`}
                                title={`Klik untuk kelola dompet ${w.name}`}
                              >
                                {/* Left Indicator Strip */}
                                {!isClay && (
                                  <div
                                    className="absolute left-0 inset-y-0 w-1"
                                    style={{ backgroundColor: cardColor }}
                                  />
                                )}

                                {/* Sisi Kiri: Logo Presisi & Nama Bank */}
                                <div className="flex items-center gap-3 min-w-0 pl-1">
                                  <div
                                    className={`w-10 h-10 ${logoRadius} flex items-center justify-center shrink-0 overflow-hidden transition-transform group-hover:scale-105 ${
                                      isBrandLogo
                                        ? 'ring-1 ring-inset ring-black/10 dark:ring-white/12'
                                        : isClay
                                          ? 'bg-white/90 dark:bg-black/30 shadow-xs'
                                          : ''
                                    }`}
                                    style={isBrandLogo ? undefined : { backgroundColor: isClay ? undefined : `${cardColor}18`, color: cardColor }}
                                  >
                                    <IconRenderer
                                      name={w.icon || 'Wallet'}
                                      className={isBrandLogo ? 'w-full h-full block object-cover rounded-none scale-[1.08]' : 'w-5 h-5'}
                                    />
                                  </div>
                                  <h4 className="font-bold text-slate-800 dark:text-slate-100 text-xs sm:text-sm leading-snug truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                                    {w.name}
                                  </h4>
                                </div>

                                {/* Sisi Kanan: Nominal Saldo */}
                                <div
                                  className={`shrink-0 ${
                                    isClay
                                      ? 'bg-white dark:bg-black/25 border border-slate-200/80 dark:border-white/5'
                                      : 'bg-slate-50/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800'
                                  } py-1.5 ${isExtra ? 'px-3.5' : 'px-3'} ${pillRadius}`}
                                >
                                  <span className="block font-bold font-mono text-slate-900 dark:text-white text-xs sm:text-sm tracking-tight whitespace-nowrap tabular-nums">
                                    {showHideBalance ? '••••••••' : formatIDR(balanceVal)}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : group.key === 'E-Wallet' ? (
                        /* E-WALLET: Grid 2 Kolom Sejajar (Lanjut Numpuk Kebawah jika > 2), Icon + Nama di Atas & Nominal di Bawah */
                        <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                          {group.items.map((w: any, wIdx: number) => {
                            const balanceVal = w.currentBalance ?? w.initialBalance;
                            const cardColor = w.color || '#0284c7';
                            const isBrandLogo = !!BRAND_LOGOS_MAP[w.icon];
                            const walletBgClass = isClay
                              ? clayWalletPalettes[wIdx % clayWalletPalettes.length]
                              : 'bg-white dark:bg-[#18181b] border border-slate-200/90 dark:border-slate-800';

                            return (
                              <div
                                key={w.id}
                                onClick={() => onOpenWalletManage ? onOpenWalletManage() : setActiveTab('kelola')}
                                className={`group relative overflow-hidden ${cardRadius} ${walletBgClass} ${
                                  isExtra ? 'px-4 py-3.5' : 'p-3 sm:p-3.5'
                                } flex flex-col justify-between gap-3 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-xs transition-all cursor-pointer select-none active:scale-[0.98] min-h-[100px] sm:min-h-[108px]`}
                                title={`Klik untuk kelola dompet ${w.name}`}
                              >
                                {/* Garis Aksen Atas */}
                                {!isClay && (
                                  <div
                                    className="absolute top-0 inset-x-0 h-1"
                                    style={{ backgroundColor: cardColor }}
                                  />
                                )}

                                {/* Atas: Icon Presisi & Nama E-Wallet */}
                                <div className="flex items-center gap-2.5 min-w-0 pt-0.5">
                                  <div
                                    className={`w-9 h-9 sm:w-10 sm:h-10 ${logoRadius} flex items-center justify-center shrink-0 overflow-hidden transition-transform group-hover:scale-105 ${
                                      isBrandLogo
                                        ? 'ring-1 ring-inset ring-black/10 dark:ring-white/12'
                                        : isClay
                                          ? 'bg-white/90 dark:bg-black/30 shadow-xs'
                                          : ''
                                    }`}
                                    style={isBrandLogo ? undefined : { backgroundColor: isClay ? undefined : `${cardColor}18`, color: cardColor }}
                                  >
                                    <IconRenderer
                                      name={w.icon || 'Wallet'}
                                      className={isBrandLogo ? 'w-full h-full block object-cover rounded-none scale-[1.08]' : 'w-4.5 h-4.5 sm:w-5 sm:h-5'}
                                    />
                                  </div>
                                  <h4 className="font-bold text-slate-800 dark:text-slate-100 text-xs sm:text-sm leading-tight truncate flex-1 min-w-0 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                                    {w.name}
                                  </h4>
                                </div>

                                {/* Bawah: Nominal Saldo */}
                                <div
                                  className={`w-full ${
                                    isClay
                                      ? 'bg-white dark:bg-black/25 border border-slate-200/80 dark:border-white/5'
                                      : 'bg-slate-50/90 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800'
                                  } py-1.5 ${isExtra ? 'px-3.5' : 'px-2.5'} ${pillRadius}`}
                                >
                                  <span className="block font-bold font-mono text-slate-900 dark:text-white text-xs sm:text-sm tracking-tight truncate w-full tabular-nums">
                                    {showHideBalance ? '••••••' : formatIDR(balanceVal)}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        /* TUNAI (& kategori lain): Memanjang Horizontal dengan List Warna di Pinggir Kiri (Tanpa Subjudul) */
                        <div className="flex flex-col gap-2 sm:gap-2.5">
                          {group.items.map((w: any, wIdx: number) => {
                            const balanceVal = w.currentBalance ?? w.initialBalance;
                            const cardColor = w.color || '#10b981';
                            const isBrandLogo = !!BRAND_LOGOS_MAP[w.icon];
                            const walletBgClass = isClay
                              ? clayWalletPalettes[wIdx % clayWalletPalettes.length]
                              : 'bg-white dark:bg-[#18181b] border border-slate-200/90 dark:border-slate-800';

                            return (
                              <div
                                key={w.id}
                                onClick={() => onOpenWalletManage ? onOpenWalletManage() : setActiveTab('kelola')}
                                className={`group relative overflow-hidden ${cardRadius} ${walletBgClass} ${
                                  isExtra ? 'pl-4 pr-3.5 py-4' : 'px-3.5 py-3.5'
                                } flex items-center justify-between gap-3 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-xs transition-all cursor-pointer select-none active:scale-[0.99]`}
                                title={`Klik untuk kelola dompet ${w.name}`}
                              >
                                {/* Left Indicator Strip */}
                                {!isClay && (
                                  <div
                                    className="absolute left-0 inset-y-0 w-1"
                                    style={{ backgroundColor: cardColor }}
                                  />
                                )}

                                {/* Sisi Kiri: Logo Presisi & Nama Dompet */}
                                <div className="flex items-center gap-3 min-w-0 pl-1">
                                  <div
                                    className={`w-10 h-10 ${logoRadius} flex items-center justify-center shrink-0 overflow-hidden transition-transform group-hover:scale-105 ${
                                      isBrandLogo
                                        ? 'ring-1 ring-inset ring-black/10 dark:ring-white/12'
                                        : isClay
                                          ? 'bg-white/90 dark:bg-black/30 shadow-xs'
                                          : ''
                                    }`}
                                    style={isBrandLogo ? undefined : { backgroundColor: isClay ? undefined : `${cardColor}18`, color: cardColor }}
                                  >
                                    <IconRenderer
                                      name={w.icon || 'Wallet'}
                                      className={isBrandLogo ? 'w-full h-full block object-cover rounded-none scale-[1.08]' : 'w-5 h-5'}
                                    />
                                  </div>
                                  <h4 className="font-bold text-slate-800 dark:text-slate-100 text-xs sm:text-sm leading-snug truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                                    {w.name}
                                  </h4>
                                </div>

                                {/* Sisi Kanan: Nominal Saldo */}
                                <div
                                  className={`shrink-0 ${
                                    isClay
                                      ? 'bg-white dark:bg-black/25 border border-slate-200/80 dark:border-white/5'
                                      : 'bg-slate-50/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800'
                                  } py-1.5 ${isExtra ? 'px-3.5' : 'px-3'} ${pillRadius}`}
                                >
                                  <span className="block font-bold font-mono text-slate-900 dark:text-white text-xs sm:text-sm tracking-tight whitespace-nowrap tabular-nums">
                                    {showHideBalance ? '••••••••' : formatIDR(balanceVal)}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Kondisi Finansial / Kesehatan Keuangan (Modern, Simpel, Colorfull & Dinamis) */}
            <div id="dashboard-financial-health" className="scroll-mt-20">
              <FinancialHealthCard
                transactions={transactions}
                budgets={budgets}
                activeDisplaySaldo={activeDisplaySaldo}
                currentMonthIncomes={currentMonthIncomes}
                currentMonthExpenses={currentMonthExpenses}
                currentMonthName={currentMonthName}
                showHideBalance={showHideBalance}
                formatIDR={formatIDR}
                currentLang={currentLang}
                getCardClasses={getCardClasses}
                onNavigateToBudgets={() => setActiveTab('anggaran')}
                onNavigateToLaporan={() => setActiveTab('laporan')}
                uiStyle={settings?.uiStyle}
              />
            </div>

            {/* 3. Charts Section: Visualisasi alokasi & sumber di menu dashboard */}
            <div id="dashboard-charts" className="grid grid-cols-1 lg:grid-cols-2 gap-6 scroll-mt-20">
                <div className={`${getCardClasses()} p-5 lg:p-6`}>
                  <div className="flex items-center justify-between mb-6">
                    <h4 className="text-sm font-semibold tracking-tight text-slate-700 dark:text-slate-300">Alokasi Pengeluaran Keseluruhan</h4>
                  </div>
                  <CategoryPieChart transactions={transactions} categories={categories} />
                </div>
                <div className={`${getCardClasses()} p-5 lg:p-6`}>
                  <div className="flex items-center justify-between mb-6">
                    <h4 className="text-sm font-semibold tracking-tight text-slate-700 dark:text-slate-300">Sumber Pendapatan Keseluruhan</h4>
                  </div>
                  <SourcePieChart transactions={transactions} sources={sources} />
                </div>
              </div>

              {/* 4. Secondary Insights Tables: Aktivitas, Wishlist, Tabungan, Anggaran */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-slate-700 dark:text-slate-300">
                <div className={`${settings?.uiStyle === 'clay' ? 'clay-card-indigo' : getCardClasses()} p-4`}>
                   <div className="flex justify-between items-center mb-2">
                     <h4 className={`text-xs font-bold uppercase tracking-wider ${settings?.uiStyle === 'clay' ? 'text-indigo-900 dark:text-indigo-200' : 'text-slate-400'}`}>Aktivitas</h4>
                     <button onClick={() => setActiveTab('aktivitas')} className={`text-[10px] font-bold ${settings?.uiStyle === 'clay' ? 'text-indigo-700 dark:text-indigo-300 font-black' : 'text-indigo-500'} hover:underline`}>Lihat Semua</button>
                   </div>
                   <table className="w-full text-[11px]">
                     <thead>
                       <tr className={`${settings?.uiStyle === 'clay' ? 'text-indigo-800 dark:text-indigo-300 border-b border-indigo-200/60 dark:border-indigo-800/60' : 'text-slate-500 border-b border-slate-100 dark:border-slate-800'}`}>
                         <th className="text-left font-normal pb-1">Judul</th>
                         <th className="text-right font-normal pb-1">Status</th>
                       </tr>
                     </thead>
                     <tbody>
                       {activities.slice(0, 3).map(a => (
                         <tr key={a.id} className={`${settings?.uiStyle === 'clay' ? 'border-b border-indigo-200/40 dark:border-indigo-800/40' : 'border-b border-slate-100 dark:border-slate-800'}`}>
                           <td className="py-2 truncate max-w-[100px] text-slate-700 dark:text-slate-200">{a.title}</td>
                           <td className={`py-2 text-right font-bold ${a.status === 'completed' ? 'text-emerald-500' : 'text-amber-500 dark:text-amber-400'}`}>{a.status === 'completed' ? 'Selesai' : 'Pending'}</td>
                         </tr>
                       ))}
                     </tbody>
                   </table>
                </div>

                <div className={`${settings?.uiStyle === 'clay' ? 'clay-card-purple' : getCardClasses()} p-4`}>
                   <div className="flex justify-between items-center mb-2">
                     <h4 className={`text-xs font-bold uppercase tracking-wider ${settings?.uiStyle === 'clay' ? 'text-purple-900 dark:text-purple-200' : 'text-slate-400'}`}>Wishlist</h4>
                     <button onClick={() => setActiveTab('aktivitas')} className={`text-[10px] font-bold ${settings?.uiStyle === 'clay' ? 'text-purple-700 dark:text-purple-300 font-black' : 'text-indigo-500'} hover:underline`}>Lihat Semua</button>
                   </div>
                   <table className="w-full text-[11px]">
                     <thead>
                       <tr className={`${settings?.uiStyle === 'clay' ? 'text-purple-800 dark:text-purple-300 border-b border-purple-200/60 dark:border-purple-800/60' : 'text-slate-500 border-b border-slate-100 dark:border-slate-800'}`}>
                         <th className="text-left font-normal pb-1">Barang</th>
                         <th className="text-right font-normal pb-1">Target</th>
                       </tr>
                     </thead>
                     <tbody>
                       {wishlists
                        .filter(w => w.month === `${selectedYear}-${String(selectedMonth).padStart(2, '0')}` && !w.isPurchased)
                        .slice(0, 3).map(w => (
                         <tr key={w.id} className={`${settings?.uiStyle === 'clay' ? 'border-b border-purple-200/40 dark:border-purple-800/40' : 'border-b border-slate-100 dark:border-slate-800'}`}>
                           <td className="py-2 truncate max-w-[100px] text-slate-700 dark:text-slate-200">{w.title}</td>
                           <td className="py-2 text-right font-bold text-slate-800 dark:text-slate-100">{w.month}</td>
                         </tr>
                       ))}
                     </tbody>
                   </table>
                </div>

                <div className={`${settings?.uiStyle === 'clay' ? 'clay-card-emerald' : getCardClasses()} p-4`}>
                   <div className="flex justify-between items-center mb-2">
                     <h4 className={`text-xs font-bold uppercase tracking-wider ${settings?.uiStyle === 'clay' ? 'text-emerald-900 dark:text-emerald-200' : 'text-slate-400'}`}>Tabungan</h4>
                     <button onClick={() => setActiveTab('tabungan')} className={`text-[10px] font-bold ${settings?.uiStyle === 'clay' ? 'text-emerald-700 dark:text-emerald-300 font-black' : 'text-indigo-500'} hover:underline`}>Lihat Semua</button>
                   </div>
                   <table className="w-full text-[11px]">
                     <thead>
                       <tr className={`${settings?.uiStyle === 'clay' ? 'text-emerald-800 dark:text-emerald-300 border-b border-emerald-200/60 dark:border-emerald-800/60' : 'text-slate-500 border-b border-slate-100 dark:border-slate-800'}`}>
                         <th className="text-left font-normal pb-1">Target</th>
                         <th className="text-right font-normal pb-1">Progres</th>
                       </tr>
                     </thead>
                     <tbody>
                       {savings.slice(0, 3).map(s => (
                         <tr key={s.id} className={`${settings?.uiStyle === 'clay' ? 'border-b border-emerald-200/40 dark:border-emerald-800/40' : 'border-b border-slate-100 dark:border-slate-800'}`}>
                           <td className="py-2 truncate max-w-[80px] text-slate-700 dark:text-slate-200">{s.name}</td>
                           <td className="py-2 text-right font-bold text-emerald-700 dark:text-emerald-300">{Math.round((s.currentAmount / s.targetAmount) * 100)}%</td>
                         </tr>
                       ))}
                     </tbody>
                   </table>
                </div>
                
                <div className={`${settings?.uiStyle === 'clay' ? 'clay-card-amber' : getCardClasses()} p-4`}>
                   <div className="flex justify-between items-center mb-2">
                     <h4 className={`text-xs font-bold uppercase tracking-wider ${settings?.uiStyle === 'clay' ? 'text-amber-900 dark:text-amber-200' : 'text-slate-400'}`}>Anggaran</h4>
                     <button onClick={() => setActiveTab('anggaran')} className={`text-[10px] font-bold ${settings?.uiStyle === 'clay' ? 'text-amber-700 dark:text-amber-300 font-black' : 'text-indigo-500'} hover:underline`}>Lihat Semua</button>
                   </div>
                   <table className="w-full text-[11px]">
                     <thead>
                       <tr className={`${settings?.uiStyle === 'clay' ? 'text-amber-800 dark:text-amber-300 border-b border-amber-200/60 dark:border-amber-800/60' : 'text-slate-500 border-b border-slate-100 dark:border-slate-800'}`}>
                         <th className="text-left font-normal pb-1">Kategori</th>
                         <th className="text-right font-normal pb-1">Sisa</th>
                       </tr>
                     </thead>
                     <tbody>
                       {budgets
                        .filter(b => b.month === `${selectedYear}-${String(selectedMonth).padStart(2, '0')}`)
                        .slice(0, 3).map(b => {
                          const spent = transactions
                            .filter(t => t.type === 'pengeluaran' && isCategoryMatch(b, t.categoryId) && t.date.startsWith(`${selectedYear}-${String(selectedMonth).padStart(2, '0')}`) && isWalletMatch(b, t.walletId))
                            .reduce((sum, t) => sum + t.amount, 0);
                          const categoryName = getBudgetCategoryLabel(b, categories);
                          return (
                            <tr key={b.id} className={`${settings?.uiStyle === 'clay' ? 'border-b border-amber-200/40 dark:border-amber-800/40' : 'border-b border-slate-100 dark:border-slate-800'}`}>
                              <td className="py-2 truncate max-w-[80px] text-slate-700 dark:text-slate-200">{categoryName}</td>
                              <td className="py-2 text-right font-mono font-bold text-amber-900 dark:text-amber-100">{formatIDR(Math.max(0, b.limitAmount - spent))}</td>
                            </tr>
                          );
                        })}
                     </tbody>
                   </table>
                </div>
              </div>

          </div>
          </>
        );
      })()}
    </div>
  );
};
