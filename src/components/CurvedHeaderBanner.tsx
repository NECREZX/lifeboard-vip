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
}

/**
 * Upward-curving Flutter-style floating sheet rising consistently right up to the fixed navbar header.
 * Uses a seamless borderless curved cap welded directly onto the sheet body so corners are razor-sharp,
 * dead-symmetrical, free of border halos, and identical in height across all Pengaturan sub-menus.
 */
export const SubMenuFloatingSheet: React.FC<SubMenuFloatingSheetProps> = ({
  settings,
  id,
  children,
  contentClassName = 'flex flex-col gap-4',
}) => {
  const cardRadius: CardRadius = settings?.cardRadius || 'rounded';
  const activeThemeColor = getEffectiveThemeColor(settings);
  const isNearWhite = !settings?.isDarkMode && isNearWhiteColor(activeThemeColor);

  // Sheet apex sits uniformly 48px below the fixed navbar header —
  // lower and more breathable than hugging the navbar, yet clearly taller than main Pengaturan (127–164px).
  const capConfig =
    cardRadius === 'sharp'
      ? { backdropH: 48, capH: 0, cornerR: 0 }
      : cardRadius === 'extra'
        ? { backdropH: 96, capH: 48, cornerR: 48 }
        : { backdropH: 76, capH: 28, cornerR: 28 };

  return (
    <div className="flex flex-col" id={id}>
      <div
        className="relative -mx-4 sm:-mx-6 -mt-1 z-0 pointer-events-none select-none overflow-hidden"
        style={{
          height: `${capConfig.backdropH + 4}px`,
          backgroundColor: activeThemeColor,
          borderBottom: isNearWhite && cardRadius === 'sharp' ? '1px solid rgba(15, 23, 42, 0.12)' : undefined,
        }}
        aria-hidden="true"
      >
        {cardRadius !== 'sharp' && (
          <div
            className="absolute inset-x-0 -bottom-px bg-white dark:bg-[#121212]"
            style={{
              height: `${capConfig.capH + 1}px`,
              borderTopLeftRadius: `${capConfig.cornerR}px`,
              borderTopRightRadius: `${capConfig.cornerR}px`,
              borderTop: isNearWhite ? '1px solid rgba(15, 23, 42, 0.12)' : undefined,
            }}
          />
        )}
      </div>

      <div
        className={`relative z-10 -mx-4 sm:-mx-6 bg-white dark:bg-[#121212] min-h-[calc(100dvh-112px)] px-4 sm:px-5 ${
          cardRadius === 'sharp' ? 'pt-5 sm:pt-6' : 'pt-2 sm:pt-3'
        } pb-28 overflow-x-clip ${contentClassName}`}
      >
        {children}
      </div>
    </div>
  );
};
