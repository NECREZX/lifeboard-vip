import React from 'react';
import { CardRadius, UserSettings } from '../types';
import { getEffectiveThemeColor, isNearWhiteColor } from '../lib/theme';

interface CurvedHeaderBannerProps {
  settings?: Partial<UserSettings>;
}

/**
 * Downward-curving themed navbar header banner (100% consistent size across ALL 6 menus).
 *
 * Uses exact circular pixel radii on a fixed 56px box (52px visible below header after -mt-1)
 * so left & right curves are dead-symmetrical across every viewport width. Every overlapping
 * card starts at y=14px (-mt-[38px]) and has outer height 54px (bottom >= 68px), so the bottom
 * of the banner is ALWAYS cleanly covered with zero ugly sliver peeking out underneath.
 *
 * - sharp:   0px flat edge
 * - rounded: 24px circular corners (curves from y=28px to y=52px)
 * - extra:   44px circular corners (sweeping curve from y=8px to y=52px)
 */
export const CurvedHeaderBanner: React.FC<CurvedHeaderBannerProps> = ({ settings }) => {
  const cardRadius: CardRadius = settings?.cardRadius || 'rounded';
  const activeThemeColor = getEffectiveThemeColor(settings);
  const isNearWhite = !settings?.isDarkMode && isNearWhiteColor(activeThemeColor);

  const cornerRadius =
    cardRadius === 'sharp' ? '0px' : cardRadius === 'extra' ? '44px' : '24px';

  return (
    <div
      className="relative -mx-4 sm:-mx-6 -mt-1 z-0 pointer-events-none select-none h-[56px]"
      style={{
        backgroundColor: activeThemeColor,
        borderBottomLeftRadius: cornerRadius,
        borderBottomRightRadius: cornerRadius,
        borderBottom: isNearWhite ? '1px solid rgba(15, 23, 42, 0.12)' : undefined,
      }}
      aria-hidden="true"
    />
  );
};

/**
 * Consistent negative top margin so every overlapping card starts at y=14px below the header
 * and cleanly covers the bottom of CurvedHeaderBanner (52px visible).
 */
export function getBannerOverlapClass(
  _cardRadius?: CardRadius,
  _size?: 'compact' | 'tall'
): string {
  return '-mt-[38px]';
}

/**
 * Consistent top spacing for content directly below the overlapping card across all 6 menus.
 */
export function getBannerContentGapClass(
  _cardRadius?: CardRadius,
  _size?: 'compact' | 'tall'
): string {
  return 'mt-4';
}

/**
 * Shared radius class for the unified floating card overlapping CurvedHeaderBanner.
 */
export function getBannerCardRadiusClass(cardRadius?: CardRadius): string {
  if (cardRadius === 'sharp') return 'rounded-none';
  if (cardRadius === 'extra') return 'rounded-full';
  return 'rounded-2xl';
}

interface SubMenuFloatingSheetProps {
  settings?: Partial<UserSettings>;
  id?: string;
  children: React.ReactNode;
  contentClassName?: string;
  icon?: React.ReactNode;
  iconBgColor?: string;
  iconColor?: string;
}

/**
 * Upward-curving floating sheet with a centered concave scoop (or sharp recessed notch)
 * housing each sub-menu's dedicated icon badge. Uses uniform lowered vertical geometry
 * across ALL 8 Pengaturan sub-menus and ALL 3 cardRadius modes (`sharp`, `rounded`, `extra`),
 * with 1:1 non-stretched SVG outer corners and a `1fr auto 1fr` grid so left & right curves
 * are dead-symmetrical on every viewport width and DPR.
 */
export const SubMenuFloatingSheet: React.FC<SubMenuFloatingSheetProps> = ({
  settings,
  id,
  children,
  contentClassName = 'flex flex-col gap-4',
  icon,
  iconBgColor,
  iconColor = '#ffffff',
}) => {
  const cardRadius: CardRadius = settings?.cardRadius || 'rounded';
  const isDark = !!settings?.isDarkMode;
  const activeThemeColor = getEffectiveThemeColor(settings);
  const isNearWhite = !isDark && isNearWhiteColor(activeThemeColor);
  const sheetFill = isDark ? '#121212' : '#ffffff';
  const nearWhiteStroke = 'rgba(15, 23, 42, 0.12)';

  // Uniform lowered vertical geometry across ALL sub-menus and ALL cardRadius modes
  const BACKDROP_H = 120;
  const CAP_TOP_Y = 66;
  const CAP_H = BACKDROP_H - CAP_TOP_Y; // 54px exact
  const BADGE_SIZE = 58;
  const BADGE_CENTER_Y = CAP_TOP_Y + 6; // 72px (badge spans y=43..101; 39px below header)
  const BADGE_TOP_PX = BADGE_CENTER_Y - BADGE_SIZE / 2; // 43px

  // Exact 1:1 tangent-continuous SVG paths (viewBox height === rendered height === CAP_H = 54)
  // Badge radius = 29, concentric gap = 8 -> scoop radius R = 37, scoop center cy = 6 -> bottom y = 43
  const scoopConfig =
    cardRadius === 'sharp'
      ? {
          outerR: 0,
          svgW: 104,
          badgeRadiusClass: 'rounded-none',
          topPath: 'M 0 0 L 15 0 L 15 43 L 89 43 L 89 0 L 104 0',
          fillPath: 'M 0 0 L 15 0 L 15 43 L 89 43 L 89 0 L 104 0 L 104 54 L 0 54 Z',
        }
      : cardRadius === 'extra'
        ? {
            outerR: 44,
            svgW: 168,
            badgeRadiusClass: 'rounded-full',
            // s = 28, R = 37, cy = 6, cx = 84 -> dx = 61.164, t = 28/65 = 0.43077
            topPath:
              'M 0 0 L 22.836 0 A 28 28 0 0 1 49.184 18.523 A 37 37 0 0 0 118.816 18.523 A 28 28 0 0 1 145.164 0 L 168 0',
            fillPath:
              'M 0 0 L 22.836 0 A 28 28 0 0 1 49.184 18.523 A 37 37 0 0 0 118.816 18.523 A 28 28 0 0 1 145.164 0 L 168 0 L 168 54 L 0 54 Z',
          }
        : {
            outerR: 32,
            svgW: 156,
            badgeRadiusClass: 'rounded-full',
            // s = 20, R = 37, cy = 6, cx = 78 -> dx = 55.254, t = 20/57 = 0.35088
            topPath:
              'M 0 0 L 22.746 0 A 20 20 0 0 1 42.134 15.088 A 37 37 0 0 0 113.866 15.088 A 20 20 0 0 1 133.254 0 L 156 0',
            fillPath:
              'M 0 0 L 22.746 0 A 20 20 0 0 1 42.134 15.088 A 37 37 0 0 0 113.866 15.088 A 20 20 0 0 1 133.254 0 L 156 0 L 156 54 L 0 54 Z',
          };

  const bridgeShadow = isNearWhite
    ? `-0.5px 0 0 ${sheetFill}, 0.5px 0 0 ${sheetFill}, inset 0 1px 0 ${nearWhiteStroke}`
    : `-0.5px 0 0 ${sheetFill}, 0.5px 0 0 ${sheetFill}`;

  const leftOuterFillPath = `M 0 ${scoopConfig.outerR} A ${scoopConfig.outerR} ${scoopConfig.outerR} 0 0 1 ${scoopConfig.outerR} 0 L ${scoopConfig.outerR} ${CAP_H} L 0 ${CAP_H} Z`;
  const leftOuterStrokePath = `M 0 ${scoopConfig.outerR} A ${scoopConfig.outerR} ${scoopConfig.outerR} 0 0 1 ${scoopConfig.outerR} 0`;
  const rightOuterFillPath = `M 0 0 A ${scoopConfig.outerR} ${scoopConfig.outerR} 0 0 1 ${scoopConfig.outerR} ${scoopConfig.outerR} L ${scoopConfig.outerR} ${CAP_H} L 0 ${CAP_H} Z`;
  const rightOuterStrokePath = `M 0 0 A ${scoopConfig.outerR} ${scoopConfig.outerR} 0 0 1 ${scoopConfig.outerR} ${scoopConfig.outerR}`;

  return (
    <div className="flex flex-col" id={id}>
      <div
        className="relative -mx-4 sm:-mx-6 -mt-1 z-0 select-none overflow-x-clip"
        style={{
          height: `${BACKDROP_H}px`,
          backgroundColor: activeThemeColor,
        }}
        aria-hidden="true"
      >
        {/* Symmetric 1fr - auto - 1fr grid cap locked at CAP_TOP_Y with 1:1 non-stretched SVGs */}
        {icon ? (
          <div
            className="absolute inset-x-0 bottom-0 grid grid-cols-[1fr_auto_1fr] items-end pointer-events-none"
            style={{ height: `${CAP_H}px` }}
          >
            {/* Left wing (exact circular outer corner SVG + flat bridge) */}
            <div className="flex items-end min-w-0 h-full">
              {scoopConfig.outerR > 0 && (
                <svg
                  width={scoopConfig.outerR}
                  height={CAP_H}
                  viewBox={`0 0 ${scoopConfig.outerR} ${CAP_H}`}
                  className="shrink-0 block"
                >
                  <path d={leftOuterFillPath} fill={sheetFill} />
                  {isNearWhite && (
                    <path d={leftOuterStrokePath} fill="none" stroke={nearWhiteStroke} strokeWidth={1} />
                  )}
                </svg>
              )}
              <div
                className="flex-1 min-w-0 h-full"
                style={{
                  backgroundColor: sheetFill,
                  boxShadow: bridgeShadow,
                }}
              />
            </div>

            {/* Center scoop SVG (fixed 1:1 pixel ratio, dead-centered) */}
            <svg
              width={scoopConfig.svgW}
              height={CAP_H}
              viewBox={`0 0 ${scoopConfig.svgW} ${CAP_H}`}
              className="shrink-0 block relative z-[1]"
            >
              <path d={scoopConfig.fillPath} fill={sheetFill} />
              {isNearWhite && (
                <path d={scoopConfig.topPath} fill="none" stroke={nearWhiteStroke} strokeWidth={1} />
              )}
            </svg>

            {/* Right wing (flat bridge + exact mirrored circular outer corner SVG) */}
            <div className="flex items-end min-w-0 h-full">
              <div
                className="flex-1 min-w-0 h-full"
                style={{
                  backgroundColor: sheetFill,
                  boxShadow: bridgeShadow,
                }}
              />
              {scoopConfig.outerR > 0 && (
                <svg
                  width={scoopConfig.outerR}
                  height={CAP_H}
                  viewBox={`0 0 ${scoopConfig.outerR} ${CAP_H}`}
                  className="shrink-0 block"
                >
                  <path d={rightOuterFillPath} fill={sheetFill} />
                  {isNearWhite && (
                    <path d={rightOuterStrokePath} fill="none" stroke={nearWhiteStroke} strokeWidth={1} />
                  )}
                </svg>
              )}
            </div>
          </div>
        ) : (
          cardRadius !== 'sharp' && (
            <div
              className="absolute inset-x-0 bottom-0 bg-white dark:bg-[#121212]"
              style={{
                height: `${CAP_H}px`,
                borderTopLeftRadius: `${scoopConfig.outerR}px`,
                borderTopRightRadius: `${scoopConfig.outerR}px`,
                borderTop: isNearWhite ? `1px solid ${nearWhiteStroke}` : undefined,
              }}
            />
          )
        )}

        {/* Centered sub-menu icon badge seated symmetrically inside the scoop */}
        {icon && (
          <div
            className={`absolute left-1/2 -translate-x-1/2 z-10 flex items-center justify-center pointer-events-none ${scoopConfig.badgeRadiusClass}`}
            style={{
              top: `${BADGE_TOP_PX}px`,
              width: `${BADGE_SIZE}px`,
              height: `${BADGE_SIZE}px`,
              backgroundColor: iconBgColor || activeThemeColor,
              color: iconColor,
              boxShadow: '0 6px 18px rgba(0, 0, 0, 0.22)',
              border: '1.5px solid rgba(255, 255, 255, 0.22)',
            }}
          >
            {icon}
          </div>
        )}
      </div>

      {/* Main sheet body welded 1px upward to eliminate any horizontal hairline seam */}
      <div
        className={`relative z-10 -mx-4 sm:-mx-6 -mt-px bg-white dark:bg-[#121212] min-h-[calc(100dvh-112px)] px-4 sm:px-5 pt-4 sm:pt-5 pb-28 overflow-x-clip ${contentClassName}`}
      >
        {children}
      </div>
    </div>
  );
};

