import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';

export type PillToastType = 'success' | 'warning' | 'error' | 'info';

export interface PillToastPayload {
  title: string;
  message?: string;
  type?: PillToastType;
  duration?: number;
}

interface ActiveToast extends PillToastPayload {
  id: number;
  type: PillToastType;
}

const PILL_TOAST_EVENT = 'lifeboard:pill-toast';

export function showPillToast(payload: PillToastPayload) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<PillToastPayload>(PILL_TOAST_EVENT, { detail: payload }));
}

interface TopPillToastProps {
  isDarkMode?: boolean;
}

export const TopPillToast: React.FC<TopPillToastProps> = ({ isDarkMode }) => {
  const [toast, setToast] = useState<ActiveToast | null>(null);
  const timerRef = useRef<number | null>(null);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    const handleEvent = (e: Event) => {
      const customEvent = e as CustomEvent<PillToastPayload>;
      const detail = customEvent.detail;
      if (!detail) return;

      clearTimer();

      const nextToast: ActiveToast = {
        id: Date.now() + Math.random(),
        title: detail.title,
        message: detail.message,
        type: detail.type || 'info',
        duration: detail.duration,
      };

      setToast(nextToast);

      const autoDuration =
        detail.duration ??
        (detail.message && detail.message.length > 95 ? 5200 : 3600);

      timerRef.current = window.setTimeout(() => {
        setToast((prev) => (prev?.id === nextToast.id ? null : prev));
      }, autoDuration);
    };

    window.addEventListener(PILL_TOAST_EVENT, handleEvent);
    return () => {
      clearTimer();
      window.removeEventListener(PILL_TOAST_EVENT, handleEvent);
    };
  }, []);

  const dismiss = () => {
    clearTimer();
    setToast(null);
  };

  const getVisuals = (type: PillToastType) => {
    switch (type) {
      case 'success':
        return {
          icon: CheckCircle2,
          badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
        };
      case 'warning':
        return {
          icon: AlertTriangle,
          badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
        };
      case 'error':
        return {
          icon: XCircle,
          badgeClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
        };
      case 'info':
      default:
        return {
          icon: Info,
          badgeClass: 'bg-sky-500/15 text-sky-600 dark:text-sky-400',
        };
    }
  };

  const visuals = toast ? getVisuals(toast.type) : null;
  const Icon = visuals?.icon || Info;
  const isCompact = !toast?.message || toast.message.length <= 72;

  return (
    <div
      className="fixed top-0 inset-x-0 z-[999999] flex justify-center pointer-events-none px-3 sm:px-4 no-print"
      style={{
        paddingTop: 'max(env(safe-area-inset-top, 0px), 12px)',
      }}
      aria-live="polite"
      aria-atomic="true"
    >
      <AnimatePresence mode="wait">
        {toast && visuals && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -28, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -22, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 440, damping: 32, mass: 0.85 }}
            onClick={dismiss}
            role="status"
            className={`pointer-events-auto cursor-pointer select-none max-w-[calc(100vw-24px)] sm:max-w-md w-auto min-w-[240px] flex items-center gap-2.5 pl-2.5 pr-3 py-2 ${
              isCompact ? 'rounded-full' : 'rounded-[26px]'
            } border transition-colors ${
              isDarkMode
                ? 'bg-[#1e1e20] text-slate-100 border-white/15 shadow-[0_12px_32px_rgba(0,0,0,0.55)]'
                : 'bg-white text-slate-900 border-slate-200/90 shadow-[0_10px_30px_rgba(15,23,42,0.16)]'
            }`}
          >
            <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${visuals.badgeClass}`}>
              <Icon className="w-4 h-4 stroke-[2.3]" />
            </div>

            <div className="flex-1 min-w-0 pr-1 text-left">
              <p className="text-xs font-extrabold leading-tight truncate">
                {toast.title}
              </p>
              {toast.message && (
                <p
                  className={`text-[11px] font-medium leading-snug mt-0.5 whitespace-pre-line ${
                    isDarkMode ? 'text-slate-300' : 'text-slate-500'
                  } ${isCompact ? 'line-clamp-2' : 'line-clamp-4'}`}
                >
                  {toast.message}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                dismiss();
              }}
              aria-label="Tutup notifikasi"
              className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition cursor-pointer ${
                isDarkMode
                  ? 'text-slate-400 hover:text-white hover:bg-white/10'
                  : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
              }`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
