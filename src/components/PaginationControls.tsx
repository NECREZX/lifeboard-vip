/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { UserSettings } from '../types';
import { getCardStyleClass, getRadiusClass } from '../lib/themeStyles';

interface PaginationControlsProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  settings?: Partial<UserSettings>;
}

export const PaginationControls: React.FC<PaginationControlsProps> = ({
  currentPage,
  totalPages,
  onPageChange,
  settings,
}) => {
  if (totalPages <= 1) return null;

  const cardRadius = settings?.cardRadius || 'rounded';
  const isClay = settings?.uiStyle === 'clay';

  const btnRadiusClass = getRadiusClass('button', cardRadius);
  const containerClass = getCardStyleClass(settings);

  return (
    <div
      className={`${containerClass} px-3.5 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between gap-3 select-none`}
      aria-label="Navigasi Halaman"
    >
      {/* Kiri: Info halaman berapa dari berapa */}
      <span className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400 truncate">
        Halaman{' '}
        <strong className="font-mono font-black text-slate-900 dark:text-white">
          {currentPage}
        </strong>{' '}
        dari{' '}
        <strong className="font-mono font-bold text-slate-700 dark:text-slate-200">
          {totalPages}
        </strong>
      </span>

      {/* Kanan: Tombol Previous & Next bersebelahan */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage <= 1}
          aria-label="Halaman Sebelumnya"
          title="Sebelumnya"
          className={`w-9 h-9 ${btnRadiusClass} flex items-center justify-center shrink-0 transition active:scale-95 ${
            currentPage <= 1
              ? 'opacity-35 cursor-not-allowed bg-slate-100/70 dark:bg-slate-800/40 text-slate-400 dark:text-slate-600 border border-slate-200/60 dark:border-slate-800'
              : isClay
              ? 'clay-button text-slate-800 dark:text-slate-100 cursor-pointer'
              : 'bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200/90 dark:border-slate-700 shadow-2xs cursor-pointer'
          }`}
        >
          <ChevronLeft className="w-4 h-4 stroke-[2.3]" />
        </button>

        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage >= totalPages}
          aria-label="Halaman Berikutnya"
          title="Berikutnya"
          className={`w-9 h-9 ${btnRadiusClass} flex items-center justify-center shrink-0 transition active:scale-95 ${
            currentPage >= totalPages
              ? 'opacity-35 cursor-not-allowed bg-slate-100/70 dark:bg-slate-800/40 text-slate-400 dark:text-slate-600 border border-slate-200/60 dark:border-slate-800'
              : isClay
              ? 'clay-button text-slate-800 dark:text-slate-100 cursor-pointer'
              : 'bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200/90 dark:border-slate-700 shadow-2xs cursor-pointer'
          }`}
        >
          <ChevronRight className="w-4 h-4 stroke-[2.3]" />
        </button>
      </div>
    </div>
  );
};
