/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';

interface AvatarCropperProps {
  imageSrc: string;
  isSharp?: boolean;
  accentColor: string;
  contrastColor: string;
  surfaceBorder?: string;
  buttonRadiusClass: string;
  cardRadiusClass: string;
  onCancel: () => void;
  onConfirm: (croppedDataUrl: string) => void;
}

const STAGE_SIZE = 220;
const OUTPUT_SIZE = 256;
const MIN_ZOOM = 1;
const MAX_ZOOM = 4;

export const AvatarCropper: React.FC<AvatarCropperProps> = ({
  imageSrc,
  isSharp = false,
  accentColor,
  contrastColor,
  surfaceBorder,
  buttonRadiusClass,
  cardRadiusClass,
  onCancel,
  onConfirm,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  // Mirror state in refs so native touch/mouse/wheel listeners always read fresh values
  const naturalSizeRef = useRef<{ w: number; h: number } | null>(null);
  const zoomRef = useRef(1);
  const panRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  naturalSizeRef.current = naturalSize;
  zoomRef.current = zoom;
  panRef.current = pan;

  const getBaseScale = useCallback(
    (nat: { w: number; h: number }) => Math.max(STAGE_SIZE / nat.w, STAGE_SIZE / nat.h),
    []
  );

  const clampPanValue = useCallback(
    (x: number, y: number, targetZoom: number, nat: { w: number; h: number } | null) => {
      if (!nat) return { x: 0, y: 0 };
      const scale = getBaseScale(nat) * targetZoom;
      const drawW = nat.w * scale;
      const drawH = nat.h * scale;
      const maxX = Math.max(0, (drawW - STAGE_SIZE) / 2);
      const maxY = Math.max(0, (drawH - STAGE_SIZE) / 2);
      return {
        x: Math.min(maxX, Math.max(-maxX, x)),
        y: Math.min(maxY, Math.max(-maxY, y)),
      };
    },
    [getBaseScale]
  );

  const updateZoomAndPan = useCallback(
    (nextZoom: number, nextX: number, nextY: number) => {
      const clampedZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, nextZoom));
      const clampedPan = clampPanValue(nextX, nextY, clampedZoom, naturalSizeRef.current);
      zoomRef.current = clampedZoom;
      panRef.current = clampedPan;
      setZoom(clampedZoom);
      setPan(clampedPan);
    },
    [clampPanValue]
  );

  const applyZoom = useCallback(
    (nextZoom: number) => {
      const prevZoom = zoomRef.current || 1;
      const clampedZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, nextZoom));
      // Keep the current focal point centered when zooming in/out
      const ratio = clampedZoom / prevZoom;
      updateZoomAndPan(clampedZoom, panRef.current.x * ratio, panRef.current.y * ratio);
    },
    [updateZoomAndPan]
  );

  // Reliably read natural image dimensions even for cached/instant data URLs
  useEffect(() => {
    let cancelled = false;
    zoomRef.current = 1;
    panRef.current = { x: 0, y: 0 };
    setZoom(1);
    setPan({ x: 0, y: 0 });

    const applySize = (w: number, h: number) => {
      if (cancelled || w <= 0 || h <= 0) return;
      naturalSizeRef.current = { w, h };
      setNaturalSize({ w, h });
    };

    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0 && el.naturalHeight > 0) {
      applySize(el.naturalWidth, el.naturalHeight);
      return () => {
        cancelled = true;
      };
    }

    setNaturalSize(null);
    naturalSizeRef.current = null;

    const loader = new Image();
    loader.onload = () => {
      applySize(loader.naturalWidth, loader.naturalHeight);
    };
    loader.src = imageSrc;

    return () => {
      cancelled = true;
    };
  }, [imageSrc]);

  // Native non-passive touch (1-finger drag + 2-finger pinch-to-zoom) & wheel zoom
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    let activeTouchMode: 'none' | 'drag' | 'pinch' = 'none';
    let lastTouchX = 0;
    let lastTouchY = 0;
    let pinchStartDist = 0;
    let pinchStartZoom = 1;
    let pinchStartPan = { x: 0, y: 0 };
    let pinchStartMid = { x: 0, y: 0 };

    const getDist = (t1: Touch, t2: Touch) =>
      Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);

    const getMid = (t1: Touch, t2: Touch) => ({
      x: (t1.clientX + t2.clientX) / 2,
      y: (t1.clientY + t2.clientY) / 2,
    });

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        e.preventDefault();
        activeTouchMode = 'drag';
        lastTouchX = e.touches[0].clientX;
        lastTouchY = e.touches[0].clientY;
        setIsDragging(true);
      } else if (e.touches.length >= 2) {
        e.preventDefault();
        activeTouchMode = 'pinch';
        pinchStartDist = Math.max(1, getDist(e.touches[0], e.touches[1]));
        pinchStartZoom = zoomRef.current;
        pinchStartPan = { ...panRef.current };
        pinchStartMid = getMid(e.touches[0], e.touches[1]);
        setIsDragging(true);
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (activeTouchMode === 'pinch' && e.touches.length >= 2) {
        e.preventDefault();
        const dist = getDist(e.touches[0], e.touches[1]);
        const mid = getMid(e.touches[0], e.touches[1]);
        const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, pinchStartZoom * (dist / pinchStartDist)));
        const zoomRatio = nextZoom / pinchStartZoom;
        const nextX = pinchStartPan.x * zoomRatio + (mid.x - pinchStartMid.x);
        const nextY = pinchStartPan.y * zoomRatio + (mid.y - pinchStartMid.y);
        updateZoomAndPan(nextZoom, nextX, nextY);
      } else if (activeTouchMode === 'drag' && e.touches.length === 1) {
        e.preventDefault();
        const dx = e.touches[0].clientX - lastTouchX;
        const dy = e.touches[0].clientY - lastTouchY;
        lastTouchX = e.touches[0].clientX;
        lastTouchY = e.touches[0].clientY;
        updateZoomAndPan(zoomRef.current, panRef.current.x + dx, panRef.current.y + dy);
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        activeTouchMode = 'drag';
        lastTouchX = e.touches[0].clientX;
        lastTouchY = e.touches[0].clientY;
      } else if (e.touches.length === 0) {
        activeTouchMode = 'none';
        setIsDragging(false);
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.12 : -0.12;
      applyZoom(zoomRef.current + delta);
    };

    // Mouse drag support for desktop
    let mouseDragging = false;
    let lastMouseX = 0;
    let lastMouseY = 0;

    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      mouseDragging = true;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      setIsDragging(true);
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!mouseDragging) return;
      const dx = e.clientX - lastMouseX;
      const dy = e.clientY - lastMouseY;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      updateZoomAndPan(zoomRef.current, panRef.current.x + dx, panRef.current.y + dy);
    };

    const onMouseUp = () => {
      if (!mouseDragging) return;
      mouseDragging = false;
      setIsDragging(false);
    };

    stage.addEventListener('touchstart', onTouchStart, { passive: false });
    stage.addEventListener('touchmove', onTouchMove, { passive: false });
    stage.addEventListener('touchend', onTouchEnd);
    stage.addEventListener('touchcancel', onTouchEnd);
    stage.addEventListener('wheel', onWheel, { passive: false });
    stage.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    return () => {
      stage.removeEventListener('touchstart', onTouchStart);
      stage.removeEventListener('touchmove', onTouchMove);
      stage.removeEventListener('touchend', onTouchEnd);
      stage.removeEventListener('touchcancel', onTouchEnd);
      stage.removeEventListener('wheel', onWheel);
      stage.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [applyZoom, updateZoomAndPan]);

  const handleReset = () => {
    updateZoomAndPan(1, 0, 0);
  };

  const renderCroppedDataUrl = (img: HTMLImageElement, natW: number, natH: number): string => {
    const canvas = document.createElement('canvas');
    canvas.width = OUTPUT_SIZE;
    canvas.height = OUTPUT_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) return imageSrc;

    const currentZoom = zoomRef.current;
    const currentPan = panRef.current;
    const scale = Math.max(STAGE_SIZE / natW, STAGE_SIZE / natH) * currentZoom;
    const drawW = natW * scale;
    const drawH = natH * scale;
    const imgLeft = STAGE_SIZE / 2 - drawW / 2 + currentPan.x;
    const imgTop = STAGE_SIZE / 2 - drawH / 2 + currentPan.y;

    const rawSx = -imgLeft / scale;
    const rawSy = -imgTop / scale;
    const rawS = STAGE_SIZE / scale;

    const sSize = Math.min(rawS, natW, natH);
    const sx = Math.max(0, Math.min(natW - sSize, rawSx));
    const sy = Math.max(0, Math.min(natH - sSize, rawSy));

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, sSize, sSize, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
    return canvas.toDataURL('image/jpeg', 0.88);
  };

  const handleConfirm = () => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0 && el.naturalHeight > 0) {
      try {
        onConfirm(renderCroppedDataUrl(el, el.naturalWidth, el.naturalHeight));
        return;
      } catch {
        // fall through to loader
      }
    }

    const loader = new Image();
    loader.onload = () => {
      try {
        onConfirm(renderCroppedDataUrl(loader, loader.naturalWidth, loader.naturalHeight));
      } catch {
        onConfirm(imageSrc);
      }
    };
    loader.onerror = () => onConfirm(imageSrc);
    loader.src = imageSrc;
  };

  const scale = naturalSize ? getBaseScale(naturalSize) * zoom : 1;
  const drawW = naturalSize ? naturalSize.w * scale : STAGE_SIZE;
  const drawH = naturalSize ? naturalSize.h * scale : STAGE_SIZE;

  return (
    <div
      className={`p-4 ${cardRadiusClass} border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 flex flex-col items-center gap-3.5`}
    >
      <div className="w-full flex items-center justify-between gap-2">
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
          Atur Crop & Zoom Foto
        </span>
        <button
          type="button"
          onClick={handleReset}
          className="flex items-center gap-1 text-[10px] font-bold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reset</span>
        </button>
      </div>

      {/* Interactive Crop Viewport */}
      <div
        ref={stageRef}
        style={{ width: `${STAGE_SIZE}px`, height: `${STAGE_SIZE}px`, touchAction: 'none' }}
        className={`relative overflow-hidden bg-slate-900 select-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        } ${isSharp ? 'rounded-none' : 'rounded-2xl'}`}
      >
        <img
          ref={imgRef}
          src={imageSrc}
          alt="Preview Crop"
          draggable={false}
          onLoad={(e) => {
            const el = e.currentTarget;
            if (el.naturalWidth > 0 && el.naturalHeight > 0) {
              naturalSizeRef.current = { w: el.naturalWidth, h: el.naturalHeight };
              setNaturalSize({ w: el.naturalWidth, h: el.naturalHeight });
            }
          }}
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: `${drawW}px`,
            height: `${drawH}px`,
            maxWidth: 'none',
            maxHeight: 'none',
            transform: `translate(calc(-50% + ${pan.x}px), calc(-50% + ${pan.y}px))`,
            willChange: 'transform, width, height',
          }}
          className="pointer-events-none select-none"
        />

        {/* Cutout guide overlay matching final avatar shape */}
        <div
          className={`pointer-events-none absolute inset-0 border-2 border-white/90 ${
            isSharp ? 'rounded-none' : 'rounded-full'
          }`}
          style={{ boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.56)' }}
        />
      </div>

      <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 text-center">
        Geser foto untuk mengatur posisi atau cubit/geser slider untuk zoom
      </span>

      {/* Zoom Controls */}
      <div className="w-full max-w-[260px] flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => applyZoom(zoom - 0.2)}
          aria-label="Perkecil"
          className={`w-8 h-8 ${buttonRadiusClass} bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0 cursor-pointer`}
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>

        <input
          type="range"
          min={MIN_ZOOM}
          max={MAX_ZOOM}
          step={0.01}
          value={zoom}
          onChange={(e) => applyZoom(parseFloat(e.target.value))}
          className="flex-1 cursor-pointer h-1.5"
          style={{ accentColor }}
          aria-label="Zoom Foto"
        />

        <button
          type="button"
          onClick={() => applyZoom(zoom + 0.2)}
          aria-label="Perbesar"
          className={`w-8 h-8 ${buttonRadiusClass} bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0 cursor-pointer`}
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>

        <span className="text-[10px] font-mono font-bold text-slate-600 dark:text-slate-300 w-8 text-right shrink-0">
          {zoom.toFixed(1)}×
        </span>
      </div>

      {/* Confirm / Cancel Buttons */}
      <div className="w-full flex gap-2 pt-0.5">
        <button
          type="button"
          onClick={onCancel}
          className={`flex-1 py-2.5 ${buttonRadiusClass} text-xs font-bold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 cursor-pointer`}
        >
          Batal
        </button>
        <button
          type="button"
          onClick={handleConfirm}
          style={{
            backgroundColor: accentColor,
            color: contrastColor,
            border: surfaceBorder,
          }}
          className={`flex-1 py-2.5 ${buttonRadiusClass} text-xs font-bold shadow-xs cursor-pointer`}
        >
          Terapkan Foto
        </button>
      </div>
    </div>
  );
};
