import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, AlertTriangle, XCircle, Info } from 'lucide-react';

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
  const [activeToast, setActiveToast] = useState<ActiveToast | null>(null);
  const activeToastRef = useRef<ActiveToast | null>(null);
  const activeShownAtRef = useRef<number>(0);
  const queueRef = useRef<ActiveToast[]>([]);
  const timerRef = useRef<number | null>(null);
  const gapTimerRef = useRef<number | null>(null);

  const clearTimers = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (gapTimerRef.current !== null) {
      window.clearTimeout(gapTimerRef.current);
      gapTimerRef.current = null;
    }
  };

  const scheduleDismiss = (toast: ActiveToast, delayMs: number) => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      if (activeToastRef.current?.id !== toast.id) return;

      activeToastRef.current = null;
      setActiveToast(null);

      if (queueRef.current.length > 0) {
        gapTimerRef.current = window.setTimeout(() => {
          gapTimerRef.current = null;
          const next = queueRef.current.shift();
          if (next) {
            presentToast(next);
          }
        }, 180);
      }
    }, delayMs);
  };

  const presentToast = (toast: ActiveToast) => {
    activeToastRef.current = toast;
    activeShownAtRef.current = Date.now();
    setActiveToast(toast);

    const hasQueued = queueRef.current.length > 0;
    const defaultDuration = hasQueued
      ? 2200
      : toast.message && toast.message.length > 95
      ? 4800
      : 3500;
    const duration = toast.duration ?? defaultDuration;

    scheduleDismiss(toast, duration);
  };

  useEffect(() => {
    const handleEvent = (e: Event) => {
      const customEvent = e as CustomEvent<PillToastPayload>;
      const detail = customEvent.detail;
      if (!detail) return;

      const nextToast: ActiveToast = {
        id: Date.now() + Math.random(),
        title: detail.title,
        message: detail.message,
        type: detail.type || 'info',
        duration: detail.duration,
      };

      if (!activeToastRef.current && gapTimerRef.current === null) {
        presentToast(nextToast);
      } else {
        queueRef.current.push(nextToast);
        // Shorten current toast slightly if it was going to linger long while others wait
        if (activeToastRef.current) {
          const elapsed = Date.now() - activeShownAtRef.current;
          const remainingCap = Math.max(400, 1800 - elapsed);
          scheduleDismiss(activeToastRef.current, remainingCap);
        }
      }
    };

    window.addEventListener(PILL_TOAST_EVENT, handleEvent);
    return () => {
      window.removeEventListener(PILL_TOAST_EVENT, handleEvent);
      clearTimers();
    };
  }, []);

  const dismissNow = () => {
    const current = activeToastRef.current;
    if (!current) return;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    activeToastRef.current = null;
    setActiveToast(null);

    if (queueRef.current.length > 0) {
      gapTimerRef.current = window.setTimeout(() => {
        gapTimerRef.current = null;
        const next = queueRef.current.shift();
        if (next) {
          presentToast(next);
        }
      }, 160);
    }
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

  const visuals = activeToast ? getVisuals(activeToast.type) : null;
  const Icon = visuals?.icon || Info;
  const isCompact = !activeToast?.message || activeToast.message.length <= 72;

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
        {activeToast && visuals && (
          <motion.div
            key={activeToast.id}
            initial={{ opacity: 0, y: -28, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -22, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 440, damping: 32, mass: 0.85 }}
            onClick={dismissNow}
            role="status"
            className={`pointer-events-auto cursor-pointer select-none max-w-[calc(100vw-24px)] sm:max-w-md w-auto min-w-[240px] flex items-center gap-2.5 pl-2.5 pr-4 py-2 ${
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

            <div className="flex-1 min-w-0 text-left">
              <p className="text-xs font-extrabold leading-tight truncate">
                {activeToast.title}
              </p>
              {activeToast.message && (
                <p
                  className={`text-[11px] font-medium leading-snug mt-0.5 whitespace-pre-line ${
                    isDarkMode ? 'text-slate-300' : 'text-slate-500'
                  } ${isCompact ? 'line-clamp-2' : 'line-clamp-4'}`}
                >
                  {activeToast.message}
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
