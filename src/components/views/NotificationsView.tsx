/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { 
  Check, 
  CheckCheck, 
  Trash2, 
  AlertTriangle, 
  CheckCircle2, 
  Info, 
  Search, 
  X, 
  Inbox,
  Clock,
  ChevronDown
} from 'lucide-react';
import { NotificationItem, UserSettings } from '../../types';
import { formatNotificationDateTime } from '../../lib/formatters';
import { 
  getEffectiveThemeColor, 
  getReadableAccentColor, 
  getThemeSoftBg, 
  getThemeSoftBorder 
} from '../../lib/theme';
import { getRadiusClass } from '../../lib/themeStyles';
import { CurvedHeaderBanner, getBannerOverlapClass, getBannerContentGapClass, getBannerCardRadiusClass } from '../CurvedHeaderBanner';
import { PaginationControls } from '../PaginationControls';

interface NotificationsViewProps {
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onClearAll: () => void;
  onToggleRead: (id: string) => void;
  onDeleteOne: (id: string) => void;
  onBack?: () => void;
  getCardClasses: () => string;
  getAccentBg: () => string;
  settings: UserSettings;
}

const PAGE_SIZE = 5;

export const NotificationsView: React.FC<NotificationsViewProps> = ({
  notifications,
  onMarkAllRead,
  onClearAll,
  onToggleRead,
  onDeleteOne,
  getCardClasses,
  settings
}) => {
  const [statusFilter, setStatusFilter] = useState<'semua' | 'unread' | 'read'>('semua');
  const [activeType, setActiveType] = useState<'success' | 'warning' | 'info'>(() => {
    if (notifications.some(n => n.type === 'success')) return 'success';
    if (notifications.some(n => n.type === 'warning')) return 'warning';
    if (notifications.some(n => n.type !== 'success' && n.type !== 'warning')) return 'info';
    return 'success';
  });
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);

  const unreadCount = useMemo(() => notifications.filter(n => !n.isRead).length, [notifications]);
  const warningCount = useMemo(() => notifications.filter(n => n.type === 'warning').length, [notifications]);

  const filteredNotifications = useMemo(() => {
    return notifications.filter(n => {
      if (statusFilter === 'unread' && n.isRead) return false;
      if (statusFilter === 'read' && !n.isRead) return false;

      if (activeType === 'success' && n.type !== 'success') return false;
      if (activeType === 'warning' && n.type !== 'warning') return false;
      if (activeType === 'info' && (n.type === 'success' || n.type === 'warning')) return false;

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesTitle = n.title.toLowerCase().includes(query);
        const matchesMessage = n.message.toLowerCase().includes(query);
        if (!matchesTitle && !matchesMessage) return false;
      }

      return true;
    });
  }, [notifications, statusFilter, activeType, searchQuery]);

  // Reset to page 1 whenever filters or selected type pill change
  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, activeType, searchQuery]);

  const totalPages = useMemo(() => {
    return Math.max(1, Math.ceil(filteredNotifications.length / PAGE_SIZE));
  }, [filteredNotifications.length]);

  const safeCurrentPage = Math.min(currentPage, totalPages);

  const displayedNotifications = useMemo(() => {
    const startIdx = (safeCurrentPage - 1) * PAGE_SIZE;
    return filteredNotifications.slice(startIdx, startIdx + PAGE_SIZE);
  }, [filteredNotifications, safeCurrentPage]);

  const emptyPlaceholderCount =
    totalPages > 1 ? Math.max(0, PAGE_SIZE - displayedNotifications.length) : 0;

  const isDark = !!settings?.isDarkMode;
  const isClay = settings?.uiStyle === 'clay';
  const cardRadius = settings?.cardRadius || 'rounded';

  // Radius mengikuti kustomisasi tema: Tajam (sharp), Bulat (rounded), Ekstra Bulat (extra)
  const pillRadiusClass =
    cardRadius === 'sharp' ? 'rounded-none' : cardRadius === 'extra' ? 'rounded-full' : 'rounded-xl';
  const pillGroupContainerRadius =
    cardRadius === 'sharp' ? 'rounded-none' : cardRadius === 'extra' ? 'rounded-full' : 'rounded-2xl';
  const iconRadiusClass = getRadiusClass('icon', cardRadius);

  const effectiveThemeColor = getEffectiveThemeColor(settings);
  const readableAccent = getReadableAccentColor(effectiveThemeColor, isDark);
  const themeSoftBg = getThemeSoftBg(effectiveThemeColor, isDark);
  const themeSoftBorder = getThemeSoftBorder(effectiveThemeColor, isDark);

  const getTypeVisuals = (type: string) => {
    if (type === 'success') {
      return {
        icon: CheckCircle2,
        cardIconBg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20',
        cardIconColor: 'text-emerald-600 dark:text-emerald-400',
        label: 'Sukses',
      };
    }
    if (type === 'warning') {
      return {
        icon: AlertTriangle,
        cardIconBg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20',
        cardIconColor: 'text-amber-600 dark:text-amber-400',
        label: 'Peringatan',
      };
    }
    return {
      icon: Info,
      cardIconBg: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20',
      cardIconColor: 'text-sky-600 dark:text-sky-400',
      label: 'Informasi',
    };
  };

  const searchOverlapClass = getBannerOverlapClass(settings?.cardRadius);
  const contentGapClass = getBannerContentGapClass(settings?.cardRadius);
  const searchRadiusClass = getBannerCardRadiusClass(settings?.cardRadius);

  return (
    <div className="flex flex-col pb-32" id="view-notifications-full">
      {/* Banner Navbar Header Melengkung ke Bawah (Seragam di semua menu) */}
      <CurvedHeaderBanner settings={settings} />

      {/* 1. Search Bar di Atas — Menimpa Bagian Bawah Banner Navbar Header */}
      <div className={`relative z-20 ${searchOverlapClass}`}>
        <Search className={`w-4 h-4 text-slate-400 absolute ${cardRadius === 'extra' ? 'left-4' : 'left-3.5'} top-1/2 -translate-y-1/2 pointer-events-none`} />
        <input
          type="text"
          placeholder="Cari notifikasi berdasarkan judul atau pesan..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className={`w-full h-[54px] ${cardRadius === 'extra' ? 'pl-11 pr-10' : 'pl-10 pr-9'} py-2.5 text-xs font-medium ${searchRadiusClass} border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 transition shadow-sm`}
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Konten Utama Notifikasi */}
      <div className={`flex flex-col gap-3.5 ${contentGapClass}`}>
      {/* 2. Ringkasan 3 Kartu (Di Bawah Search Bar) */}
      <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
        <div className={`${getCardClasses()} p-2.5 sm:p-3 flex flex-col justify-center`}>
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 dark:text-slate-400">Total Notifikasi</span>
          <p className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-0.5">
            {notifications.length}
          </p>
        </div>

        <div className={`${getCardClasses()} p-2.5 sm:p-3 flex flex-col justify-center`}>
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 dark:text-slate-400">Belum Dibaca</span>
          <p
            className="text-base sm:text-lg font-black mt-0.5 text-slate-900 dark:text-white"
            style={unreadCount > 0 ? { color: readableAccent } : undefined}
          >
            {unreadCount}
          </p>
        </div>

        <div className={`${getCardClasses()} p-2.5 sm:p-3 flex flex-col justify-center`}>
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 dark:text-slate-400">Peringatan</span>
          <p className="text-base sm:text-lg font-black text-amber-600 dark:text-amber-400 mt-0.5">
            {warningCount}
          </p>
        </div>
      </div>

      {/* 3. Pill Pilihan Kelompok Tipe Notifikasi (Bertiga: Sukses, Peringatan, Informasi — Tanpa Ikon & Tanpa Angka) */}
      <div
        className={`grid grid-cols-3 gap-1 p-1 ${pillGroupContainerRadius} ${
          isClay
            ? 'clay-panel'
            : 'bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs'
        } select-none`}
        role="tablist"
        aria-label="Kelompok tipe notifikasi"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeType === 'success'}
          onClick={() => setActiveType('success')}
          className={`py-2 px-2 ${pillRadiusClass} text-xs font-bold text-center border transition-all cursor-pointer truncate ${
            activeType === 'success'
              ? isClay
                ? 'clay-pill-emerald border-emerald-300/60 dark:border-emerald-700/50 shadow-xs'
                : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/60 shadow-xs'
              : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/40'
          }`}
        >
          Sukses
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeType === 'warning'}
          onClick={() => setActiveType('warning')}
          className={`py-2 px-2 ${pillRadiusClass} text-xs font-bold text-center border transition-all cursor-pointer truncate ${
            activeType === 'warning'
              ? isClay
                ? 'clay-pill-amber border-amber-300/60 dark:border-amber-700/50 shadow-xs'
                : 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/60 shadow-xs'
              : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/40'
          }`}
        >
          Peringatan
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeType === 'info'}
          onClick={() => setActiveType('info')}
          className={`py-2 px-2 ${pillRadiusClass} text-xs font-bold text-center border transition-all cursor-pointer truncate ${
            activeType === 'info'
              ? isClay
                ? 'clay-pill-blue border-sky-300/60 dark:border-sky-700/50 shadow-xs'
                : 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border-sky-200/80 dark:border-sky-800/60 shadow-xs'
              : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/40'
          }`}
        >
          Informasi
        </button>
      </div>

      {/* 4. Dropdown Filter Status di Sebelah Tombol Tandai Semua Dibaca */}
      <div className="flex items-center justify-between gap-2 w-full">
        <div
          className={`relative flex-1 min-w-0 sm:flex-initial sm:min-w-[165px] py-2 px-8 ${pillRadiusClass} flex items-center justify-center ${
            isClay
              ? 'clay-button text-slate-700 dark:text-slate-200'
              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200/90 dark:border-slate-700 shadow-xs'
          }`}
        >
          <span className="text-xs font-bold text-center truncate pointer-events-none select-none">
            {statusFilter === 'semua'
              ? 'Semua'
              : statusFilter === 'unread'
              ? 'Belum Dibaca'
              : 'Sudah Dibaca'}
          </span>
          <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'semua' | 'unread' | 'read')}
            aria-label="Filter status notifikasi"
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
          >
            <option value="semua">Semua</option>
            <option value="unread">Belum Dibaca</option>
            <option value="read">Sudah Dibaca</option>
          </select>
        </div>

        {notifications.length > 0 && unreadCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className={`px-3 py-2 ${pillRadiusClass} bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border border-slate-200/60 dark:border-slate-700 shrink-0 whitespace-nowrap`}
            id="notif-mark-all-read-btn"
          >
            <CheckCheck className="w-3.5 h-3.5" style={{ color: readableAccent }} />
            <span>Tandai Semua Dibaca</span>
          </button>
        )}
      </div>

      {/* 5. Jumlah Notifikasi (Sebelah Kiri) Sejajar dengan Tombol Hapus Semua (Sebelah Kanan) */}
      <div className="flex items-center justify-between gap-2 px-0.5 min-h-[32px]">
        <span className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400">
          <strong className="font-mono font-black text-slate-900 dark:text-white">
            {filteredNotifications.length}
          </strong>{' '}
          notifikasi {getTypeVisuals(activeType).label.toLowerCase()}
        </span>

        {notifications.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className={`px-3 py-1.5 ${pillRadiusClass} bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/30 dark:hover:bg-rose-900/40 text-rose-600 dark:text-rose-400 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border border-rose-200/60 dark:border-rose-900/40 shrink-0 whitespace-nowrap`}
            id="notif-clear-all-btn"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Hapus Semua</span>
          </button>
        )}
      </div>

      {/* 6. Daftar Notifikasi Sesuai Pill Pilihan dengan Pagination 5 per Halaman & Tinggi Tetap */}
      <div className="flex flex-col gap-2.5">
        {filteredNotifications.length === 0 ? (
          <div className={`${getCardClasses()} p-8 text-center flex flex-col items-center justify-center gap-2.5`}>
            <div className={`w-11 h-11 ${iconRadiusClass} bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400`}>
              <Inbox className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-xs sm:text-sm text-slate-800 dark:text-slate-200">
                {notifications.length === 0
                  ? 'Belum Ada Notifikasi'
                  : `Tidak Ada Notifikasi ${getTypeVisuals(activeType).label}`}
              </h3>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 max-w-sm">
                {notifications.length === 0 
                  ? 'Pemberitahuan terkait anggaran dan transaksi akan otomatis tercatat di sini.'
                  : 'Coba pilih kategori pill lain atau ubah filter status/pencarian.'}
              </p>
            </div>
            {(statusFilter !== 'semua' || searchQuery !== '') && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('semua');
                  setSearchQuery('');
                }}
                className={`mt-1 px-3.5 py-1.5 ${pillRadiusClass} text-xs font-bold border transition cursor-pointer`}
                style={{
                  color: readableAccent,
                  backgroundColor: themeSoftBg,
                  borderColor: themeSoftBorder,
                }}
              >
                Reset Filter
              </button>
            )}
          </div>
        ) : (
          <>
            {displayedNotifications.map((n) => {
              const { icon: IconComp, cardIconBg, cardIconColor } = getTypeVisuals(n.type);

              return (
                <div
                  key={n.id}
                  className={`${getCardClasses()} h-[146px] sm:h-[106px] p-3 sm:p-3.5 transition-all duration-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 relative overflow-hidden`}
                  style={!n.isRead ? { boxShadow: `inset 0 0 0 1px ${themeSoftBorder}` } : undefined}
                >
                  {/* Unread Left Border / Indicator */}
                  {!n.isRead && (
                    <div
                      className="absolute top-0 bottom-0 left-0 w-1"
                      style={{ backgroundColor: readableAccent }}
                    />
                  )}

                  <div className="flex items-start gap-2.5 flex-1 min-w-0 pl-0.5 overflow-hidden">
                    {/* Type Icon */}
                    <div className={`w-8 h-8 ${iconRadiusClass} flex items-center justify-center shrink-0 mt-0.5 ${cardIconBg}`}>
                      <IconComp className={`w-4 h-4 ${cardIconColor}`} />
                    </div>

                    {/* Body Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <h4 className={`text-xs text-slate-900 dark:text-white leading-snug truncate ${n.isRead ? 'font-semibold' : 'font-extrabold'}`}>
                          {n.title}
                        </h4>
                        {!n.isRead && (
                          <span
                            className={`text-[9.5px] font-black px-2 py-0.5 ${pillRadiusClass} border leading-none shrink-0`}
                            style={{
                              color: readableAccent,
                              backgroundColor: themeSoftBg,
                              borderColor: themeSoftBorder,
                            }}
                          >
                            Baru
                          </span>
                        )}
                      </div>

                      <p className="text-[11.5px] text-slate-700 dark:text-slate-300 mt-0.5 leading-snug font-sans break-words font-medium line-clamp-2">
                        {n.message}
                      </p>

                      <div className="flex items-center gap-1.5 mt-1 text-slate-500 dark:text-slate-400">
                        <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                        <span className="text-[10px] sm:text-[10.5px] font-semibold tracking-tight truncate">
                          {formatNotificationDateTime(n.createdAt || n.date, n.id, settings.language || 'id')}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-end gap-1.5 shrink-0 pt-1.5 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => onToggleRead(n.id)}
                      className={`px-2.5 py-1 ${pillRadiusClass} text-[11px] font-bold flex items-center gap-1 transition cursor-pointer whitespace-nowrap ${
                        n.isRead
                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                          : 'border'
                      }`}
                      style={
                        !n.isRead
                          ? {
                              color: readableAccent,
                              backgroundColor: themeSoftBg,
                              borderColor: themeSoftBorder,
                            }
                          : undefined
                      }
                      title={n.isRead ? 'Tandai belum dibaca' : 'Tandai sudah dibaca'}
                    >
                      <Check className="w-3 h-3" />
                      <span>{n.isRead ? 'Belum Dibaca' : 'Sudah Dibaca'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteOne(n.id)}
                      className={`p-1.5 ${pillRadiusClass} text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:text-rose-600 dark:hover:text-rose-400 transition cursor-pointer`}
                      title="Hapus notifikasi"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}

            {emptyPlaceholderCount > 0 &&
              Array.from({ length: emptyPlaceholderCount }).map((_, emptyIdx) => (
                <div
                  key={`notif-placeholder-${emptyIdx}`}
                  aria-hidden="true"
                  className={`${getCardClasses()} h-[146px] sm:h-[106px] p-3 sm:p-3.5 invisible pointer-events-none select-none`}
                />
              ))}

            {totalPages > 1 && (
              <div className="pt-1">
                <PaginationControls
                  currentPage={safeCurrentPage}
                  totalPages={totalPages}
                  onPageChange={(page) => setCurrentPage(page)}
                  settings={settings}
                />
              </div>
            )}
          </>
        )}
      </div>
      </div>
    </div>
  );
};


