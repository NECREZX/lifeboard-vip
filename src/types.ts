/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type WalletCategory = 'Bank' | 'E-Wallet' | 'Tunai';

export interface Wallet {
  id: string;
  name: string;
  initialBalance: number;
  currentBalance?: number; // optional for backward compatibility
  icon: string;
  color: string;
  category?: WalletCategory | string;
  order?: number;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export interface IncomeSource {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export type TransactionType = 'pemasukan' | 'pengeluaran' | 'transfer';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  adminFee?: number; // Biaya admin transfer (opsional)
  description: string;
  date: string; // YYYY-MM-DD
  walletId: string;
  categoryId?: string; // Only for 'pengeluaran'
  sourceId?: string; // Only for 'pemasukan'
  toWalletId?: string; // Only for 'transfer'
}

export interface Saving {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string; // YYYY-MM-DD
  color: string;
}

export interface SavingLog {
  id: string;
  savingId: string;
  type: 'setor' | 'tarik';
  amount: number;
  walletId: string;
  date: string; // YYYY-MM-DD
  notes?: string;
  createdAt?: string;
}

export interface Budget {
  id: string;
  categoryId: string;
  categoryIds?: string[];
  limitAmount: number;
  month: string; // YYYY-MM
  walletId?: string; // Optional for backward compatibility
  walletIds?: string[];
}

export interface Activity {
  id: string;
  title: string;
  description: string;
  deadline: string; // YYYY-MM-DD
  status: 'pending' | 'completed';
}

export interface Wishlist {
  id: string;
  title: string;
  isPurchased: boolean;
  month: string; // YYYY-MM
  price?: number;
  notes?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  date: string; // Formatted date string (Hari, Tanggal Bulan Tahun • Jam WIB)
  createdAt?: number; // Real-time timestamp epoch in ms
  isRead: boolean;
  type: 'info' | 'warning' | 'success';
}

export type UIStyle = 'modern' | 'minimal' | 'glass' | 'clay';
export type CardStyle = 'flat' | 'bordered' | 'shadowed';
export type CardRadius = 'sharp' | 'rounded' | 'extra';
export type TableStyle = 'compact' | 'spacious' | 'striped';
export type FontStyle = 'sans' | 'mono' | 'serif' | 'instagram' | 'sfpro' | 'jakarta' | 'grotesk' | 'spotify' | 'ios' | 'petit' | 'manrope' | 'playwrite' | 'flamenco' | 'pompiere' | 'rye' | 'architect' | 'badscript' | 'neobrutalism' | 'pixel' | 'slabo' | 'iceberg';
export type ThemeColor = 'classic' | 'emerald' | 'amber' | 'indigo' | 'rose' | 'custom';
export type BannerMotif = 'polos' | 'songket' | 'kawung' | 'damask' | 'artdeco' | 'moroccan' | 'dots' | 'stripes' | 'hexagon';
export type BannerStyle = 'curve' | 'tirai' | 'stepped' | 'wave' | 'chamfer' | 'straight' | 'crown' | 'facet' | 'slant' | 'chevron';

export interface UserProfile {
  name: string;
  avatar: string;
  email?: string;
  phone?: string;
  address?: string;
}

export type KelolaSubPage = 'menu' | 'profil' | 'dompet' | 'kategori' | 'sumber' | 'tampilan' | 'cadangan' | 'ekspor' | 'bahaya' | 'kustomisasi_ui';

export type Language = 'id' | 'en';

export interface UserSettings {
  uiStyle: UIStyle;
  cardStyle: CardStyle;
  cardRadius: CardRadius;
  tableStyle: TableStyle;
  fontStyle: FontStyle;
  themeColor: ThemeColor;
  customAccentColor?: string;
  isDarkMode: boolean;
  language?: Language;
  bannerMotif?: BannerMotif;
  bannerStyle?: BannerStyle;
}
