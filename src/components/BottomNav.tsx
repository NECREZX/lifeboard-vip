import React, { useState, useEffect, useRef } from 'react';
import { Plus, PieChart, SlidersHorizontal, Calendar, Menu, X, FileChartColumnIncreasing } from 'lucide-react';
import { DashboardNavIcon, TransaksiIcon, TabunganIcon } from './CustomIcons';
import { UIStyle, Language, CardRadius } from '../types';
import { t } from '../lib/i18n';
import { getThemeContrastColor } from '../lib/theme';

interface BottomNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  accentColor: string;
  onAddClick: () => void;
  uiStyle?: UIStyle;
  cardRadius?: CardRadius;
  cardStyle?: 'flat' | 'bordered' | 'shadowed';
  isDarkMode?: boolean;
  language?: Language;
  onMenuOpenChange?: (isOpen: boolean) => void;
}

export default function BottomNav({
  activeTab,
  setActiveTab,
  accentColor,
  onAddClick,
  cardRadius = 'rounded',
  isDarkMode,
  language = 'id',
  onMenuOpenChange,
}: BottomNavProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const dockRadiusClass =
    cardRadius === 'sharp'
      ? 'rounded-none'
      : cardRadius === 'extra'
      ? 'rounded-full'
      : 'rounded-2xl';

  const tabButtonRadiusClass =
    cardRadius === 'sharp'
      ? 'rounded-none'
      : cardRadius === 'extra'
      ? 'rounded-full'
      : 'rounded-xl';

  const circleToggleRadiusClass =
    cardRadius === 'sharp'
      ? 'rounded-none'
      : cardRadius === 'extra'
      ? 'rounded-full'
      : 'rounded-2xl';

  const menuItemRadiusClass =
    cardRadius === 'sharp'
      ? 'rounded-none'
      : cardRadius === 'extra'
      ? 'rounded-full'
      : 'rounded-2xl';

  const indicatorDotRadiusClass =
    cardRadius === 'sharp' ? 'rounded-none' : 'rounded-full';

  const isHex = accentColor.startsWith('#');

  const getAccentColor = () => {
    if (isHex) return accentColor;
    switch (accentColor) {
      case 'emerald': return '#10b981';
      case 'amber': return '#f59e0b';
      case 'rose': return '#f43f5e';
      case 'classic': return '#0f172a';
      case 'indigo':
      default: return '#FF5E5E';
    }
  };

  const resolvedAccent = getAccentColor();
  const isObsidianDark =
    !!isDarkMode &&
    (resolvedAccent.toLowerCase() === '#0f172a' || resolvedAccent.toLowerCase() === '#020617');

  // Warna aksen untuk teks & ikon di atas permukaan putih/gelap
  const surfaceAccent = isObsidianDark ? '#ffffff' : resolvedAccent;
  // Warna tombol bulat kanan & ikon di dalamnya
  const circleBg = isObsidianDark ? '#ffffff' : resolvedAccent;
  const circleFg = isObsidianDark ? '#0f172a' : getThemeContrastColor(resolvedAccent);

  // Sinkronkan status menu terbuka ke App (agar Scroll-to-Top ikut terkunci/terblur)
  useEffect(() => {
    onMenuOpenChange?.(isMenuOpen);
    return () => {
      onMenuOpenChange?.(false);
    };
  }, [isMenuOpen, onMenuOpenChange]);

  // Kunci scroll halaman sepenuhnya & dengarkan Escape saat menu terbuka
  useEffect(() => {
    if (!isMenuOpen) return;

    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverscroll = document.documentElement.style.overscrollBehavior;
    const prevBodyOverscroll = document.body.style.overscrollBehavior;
    const prevBodyTouchAction = document.body.style.touchAction;

    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overscrollBehavior = 'none';
    document.body.style.overscrollBehavior = 'none';
    document.body.style.touchAction = 'none';

    const preventTouchMove = (e: TouchEvent) => {
      e.preventDefault();
    };

    const preventWheel = (e: WheelEvent) => {
      e.preventDefault();
    };

    document.addEventListener('touchmove', preventTouchMove, { passive: false });
    document.addEventListener('wheel', preventWheel, { passive: false });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overscrollBehavior = prevHtmlOverscroll;
      document.body.style.overscrollBehavior = prevBodyOverscroll;
      document.body.style.touchAction = prevBodyTouchAction;
      document.removeEventListener('touchmove', preventTouchMove);
      document.removeEventListener('wheel', preventWheel);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMenuOpen]);

  // 4 tab utama yang tampil di dalam pill kiri: Dashboard, Transaksi, Laporan, Pengaturan
  const mainPillTabs = [
    { id: 'dashboard', label: t('nav_dashboard', language), icon: DashboardNavIcon },
    { id: 'transaksi', label: t('nav_transactions', language), icon: TransaksiIcon },
    { id: 'laporan', label: language === 'en' ? 'Report' : 'Laporan', icon: FileChartColumnIncreasing },
    { id: 'kelola', label: t('nav_manage', language), icon: SlidersHorizontal },
  ];

  // Menu yang muncul saat tombol lingkaran kanan diklik
  // Urutan dari paling bawah ke atas: Tambah Data -> Budgeting -> Aktivitas -> Tabungan
  const floatingMenuItems = [
    {
      id: 'tabungan',
      label: t('nav_savings', language),
      icon: TabunganIcon,
      isAction: false,
    },
    {
      id: 'aktivitas',
      label: t('nav_activities', language),
      icon: Calendar,
      isAction: false,
    },
    {
      id: 'anggaran',
      label: t('nav_budgeting', language),
      icon: PieChart,
      isAction: false,
    },
    {
      id: 'tambah',
      label: language === 'en' ? 'Add Data' : 'Tambah Data',
      icon: Plus,
      isAction: true,
    },
  ];

  const isDrawerTabActive =
    activeTab === 'tabungan' || activeTab === 'anggaran' || activeTab === 'aktivitas';

  return (
    <>
      {/* Backdrop blur menutupi seluruh layar termasuk header & konten saat menu terbuka */}
      {isMenuOpen && (
        <div
          onClick={() => setIsMenuOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/25 dark:bg-black/50 backdrop-blur-[4px] touch-none no-print"
          aria-hidden="true"
        />
      )}

      {/* Wrapper Floating Bottom Nav (Fixed / Sticky tidak ikut bergerak saat scroll) */}
      <div
        ref={containerRef}
        className="fixed bottom-0 left-0 right-0 z-50 no-print pointer-events-none select-none px-3 sm:px-6"
        style={{
          paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 14px)',
          paddingLeft: 'max(env(safe-area-inset-left, 0px), 12px)',
          paddingRight: 'max(env(safe-area-inset-right, 0px), 12px)',
        }}
      >
        <div className="w-full max-w-md mx-auto relative flex items-center gap-2 sm:gap-3">
          {/* Menu Pop-up Mengambang di atas tombol lingkaran kanan (tanpa animasi agar instan) */}
          {isMenuOpen && (
            <div
              className="absolute bottom-[calc(100%+12px)] right-0 flex flex-col items-end gap-2.5 pointer-events-auto z-50"
              role="menu"
              aria-label="Menu Tambahan"
            >
              {floatingMenuItems.map((item) => {
                const Icon = item.icon;
                const isActive = !item.isAction && activeTab === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsMenuOpen(false);
                      if (item.isAction) {
                        onAddClick();
                      } else {
                        setActiveTab(item.id);
                      }
                    }}
                    id={`nav-menu-item-${item.id}`}
                    className={`flex items-center gap-3 px-5 py-3 ${menuItemRadiusClass} cursor-pointer touch-manipulation focus:outline-none whitespace-nowrap ${
                      isDarkMode
                        ? 'bg-[#1e1e20] text-slate-100'
                        : 'bg-white text-slate-800'
                    }`}
                    style={{
                      border: isActive
                        ? `1.5px solid ${surfaceAccent}`
                        : isDarkMode
                        ? '1.5px solid rgba(255, 255, 255, 0.14)'
                        : `1.5px solid ${resolvedAccent}2E`,
                      boxShadow: isDarkMode
                        ? '0 8px 24px rgba(0, 0, 0, 0.55)'
                        : `0 6px 22px rgba(0, 0, 0, 0.08), 0 2px 8px ${resolvedAccent}14`,
                    }}
                  >
                    <span
                      className="flex items-center justify-center shrink-0"
                      style={{ color: surfaceAccent }}
                    >
                      <Icon className={`w-5 h-5 ${item.isAction ? 'stroke-[2.6]' : 'stroke-[2.1]'}`} />
                    </span>
                    <span
                      className={`text-sm tracking-tight leading-none ${
                        isActive ? 'font-extrabold' : 'font-bold'
                      }`}
                      style={isActive ? { color: surfaceAccent } : undefined}
                    >
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Pill Kiri: 4 Menu Utama (Dashboard, Transaksi, Laporan, Pengaturan) */}
          <nav
            id="bottom-dock-nav"
            aria-label="Navigasi Utama"
            className={`pointer-events-auto flex-1 h-[58px] sm:h-[64px] ${dockRadiusClass} grid grid-cols-4 items-center px-1.5 sm:px-3 ${
              isDarkMode ? 'bg-[#1e1e20]/95' : 'bg-white/95'
            }`}
            style={{
              border: isDarkMode
                ? '1.5px solid rgba(255, 255, 255, 0.12)'
                : `1.5px solid ${resolvedAccent}2E`,
              boxShadow: isDarkMode
                ? '0 10px 30px rgba(0, 0, 0, 0.55)'
                : `0 8px 28px rgba(0, 0, 0, 0.08), 0 2px 8px ${resolvedAccent}14`,
            }}
          >
            {mainPillTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  type="button"
                  id={`nav-tab-${tab.id}`}
                  aria-label={tab.label}
                  onClick={() => {
                    setIsMenuOpen(false);
                    setActiveTab(tab.id);
                  }}
                  className={`group relative flex flex-col items-center justify-center gap-1 h-full w-full ${tabButtonRadiusClass} focus:outline-none select-none touch-manipulation cursor-pointer px-0.5`}
                >
                  <div
                    className="flex items-center justify-center"
                    style={isActive ? { color: surfaceAccent } : undefined}
                  >
                    <Icon
                      className={`w-[19px] h-[19px] sm:w-[21px] sm:h-[21px] ${
                        isActive
                          ? 'stroke-[2.3]'
                          : 'stroke-[1.9] text-slate-500 dark:text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200'
                      }`}
                    />
                  </div>
                  <span
                    className={`text-[9.5px] sm:text-[10.5px] tracking-tight leading-none whitespace-nowrap ${
                      isActive
                        ? 'font-extrabold'
                        : 'font-semibold text-slate-500 dark:text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200'
                    }`}
                    style={isActive ? { color: surfaceAccent } : undefined}
                  >
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Tombol Kanan: Mengikuti sudut kustomisasi tema (Tajam / Bulat / Ekstra) */}
          <button
            type="button"
            id="bottom-nav-menu-toggle"
            aria-label={isMenuOpen ? 'Tutup Menu' : 'Buka Menu Lainnya'}
            aria-expanded={isMenuOpen}
            onClick={() => setIsMenuOpen((prev) => !prev)}
            className={`pointer-events-auto relative w-[58px] h-[58px] sm:w-[64px] sm:h-[64px] ${circleToggleRadiusClass} shrink-0 flex items-center justify-center cursor-pointer focus:outline-none select-none touch-manipulation`}
            style={{
              backgroundColor: circleBg,
              color: circleFg,
              boxShadow: isObsidianDark
                ? '0 8px 24px rgba(255, 255, 255, 0.18)'
                : `0 8px 24px ${resolvedAccent}52`,
            }}
          >
            {isMenuOpen ? (
              <X className="w-6 h-6 stroke-[2.5]" />
            ) : (
              <Menu className="w-6 h-6 stroke-[2.4]" />
            )}

            {/* Titik penanda kecil jika tab aktif berada di dalam menu ini (Tabungan/Aktivitas/Budgeting) */}
            {!isMenuOpen && isDrawerTabActive && (
              <span
                className={`absolute top-1 right-1 w-3 h-3 ${indicatorDotRadiusClass} border-2 border-white dark:border-[#121212] bg-emerald-400 shadow-xs`}
                aria-hidden="true"
              />
            )}
          </button>
        </div>
      </div>
    </>
  );
}
