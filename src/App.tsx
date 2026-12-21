/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import Swal from 'sweetalert2';
import {
  Plus,
  Bell,
  Trash2,
  Edit2,
  Filter,
  Download,
  CheckCircle,
  Circle,
  AlertTriangle,
  X,
  PlusCircle,
  TrendingUp,
  TrendingDown,
  Briefcase,
  Layers,
  Sparkles,
  Search,
  Calendar,
  Check,
  CheckSquare,
  Bookmark,
  Share2,
  Tv,
  ArrowUpRight,
  ChevronRight,
  ChevronLeft,
  Info,
  Palette,
  ChevronUp,
  ArrowUp,
  ArrowLeft
} from 'lucide-react';

import {
  Wallet,
  Category,
  IncomeSource,
  Transaction,
  Saving,
  SavingLog,
  Budget,
  Activity,
  Wishlist,
  NotificationItem,
  UserProfile,
  UserSettings,
  ThemeColor,
  FontStyle,
  UIStyle,
  CardStyle,
  CardRadius,
  TableStyle,
  KelolaSubPage
} from './types';

import { IconRenderer } from './components/IconRenderer';
import { 
  isCategoryMatch, 
  isWalletMatch, 
  getBudgetCategoryLabel, 
  getBudgetWalletLabel,
  isAllCategoriesBudget,
  isAllWalletsBudget
} from './lib/budgetUtils';

import {
  DEFAULT_WALLETS,
  DEFAULT_CATEGORIES,
  DEFAULT_SOURCES,
  DEFAULT_TRANSACTIONS,
  DEFAULT_BUDGETS,
  DEFAULT_SAVINGS,
  DEFAULT_SAVING_LOGS,
  DEFAULT_ACTIVITIES,
  DEFAULT_WISHLISTS,
  DEFAULT_NOTIFICATIONS
} from './data';

import BottomNav from './components/BottomNav';
import WalletCard from './components/WalletCard';
import NotificationPanel from './components/NotificationPanel';
import ProfileDropdown from './components/ProfileDropdown';
import FormsModal from './components/FormsModal';
import { TrendChart, CategoryPieChart, SourcePieChart } from './components/InteractiveCharts';

import { formatIDR, formatNotificationDateTime } from './lib/formatters';
import { t } from './lib/i18n';
import { getEffectiveThemeColor, getReadableAccentColor, getThemeContrastColor, getThemeSoftBg, getThemeSoftBorder, getThemeSurfaceBorder, THEME_PRESETS, normalizeHexColor } from './lib/theme';
import { getRadiusClass } from './lib/themeStyles';

import { DashboardView } from './components/views/DashboardView';
import { TransactionsView } from './components/views/TransactionsView';
import { SavingsView } from './components/views/SavingsView';
import { BudgetsView } from './components/views/BudgetsView';
import { ActivitiesView } from './components/views/ActivitiesView';
import { KelolaView } from './components/views/KelolaView';
import { LaporanView } from './components/views/LaporanView';
import { NotificationsView } from './components/views/NotificationsView';

import { SplashView } from './components/views/SplashView';
import { AuthView } from './components/views/AuthView';
import { TambahDataView } from './components/views/TambahDataView';
import { LifeboardAIView } from './components/views/LifeboardAIView';

export default function App() {
  const [appState, setAppState] = useState<'splash' | 'auth' | 'main'>('splash');
  
  // --- Persistent States ---
  const [wallets, setWallets] = useState<Wallet[]>(() => {
    const saved = localStorage.getItem('fin_wallets');
    return saved ? JSON.parse(saved) : DEFAULT_WALLETS;
  });

  const [categories, setCategories] = useState<Category[]>(() => {
    const saved = localStorage.getItem('fin_categories');
    return saved ? JSON.parse(saved) : DEFAULT_CATEGORIES;
  });

  const [sources, setSources] = useState<IncomeSource[]>(() => {
    const saved = localStorage.getItem('fin_sources');
    return saved ? JSON.parse(saved) : DEFAULT_SOURCES;
  });

  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem('fin_transactions');
    return saved ? JSON.parse(saved) : DEFAULT_TRANSACTIONS;
  });

  const [savings, setSavings] = useState<Saving[]>(() => {
    const saved = localStorage.getItem('fin_savings');
    return saved ? JSON.parse(saved) : DEFAULT_SAVINGS;
  });

  const [savingLogs, setSavingLogs] = useState<SavingLog[]>(() => {
    const saved = localStorage.getItem('fin_saving_logs');
    return saved ? JSON.parse(saved) : DEFAULT_SAVING_LOGS;
  });

  const [budgets, setBudgets] = useState<Budget[]>(() => {
    const saved = localStorage.getItem('fin_budgets');
    return saved ? JSON.parse(saved) : DEFAULT_BUDGETS;
  });

  const [activities, setActivities] = useState<Activity[]>(() => {
    const saved = localStorage.getItem('fin_activities');
    return saved ? JSON.parse(saved) : DEFAULT_ACTIVITIES;
  });

  const [wishlists, setWishlists] = useState<Wishlist[]>(() => {
    const saved = localStorage.getItem('fin_wishlists');
    return saved ? JSON.parse(saved) : DEFAULT_WISHLISTS;
  });

  const [notifications, setNotifications] = useState<NotificationItem[]>(() => {
    const saved = localStorage.getItem('fin_notifications');
    if (!saved) return DEFAULT_NOTIFICATIONS;
    try {
      const parsed: NotificationItem[] = JSON.parse(saved);
      // Migrasi notifikasi lama yang masih bertuliskan "Baru saja" ke tanggal & waktu aktual
      return parsed.map((n) => {
        let ts = n.createdAt;
        if (!ts && n.id && n.id.startsWith('n-')) {
          const raw = parseInt(n.id.slice(2), 10);
          if (!isNaN(raw) && raw > 1600000000000) {
            ts = raw;
          }
        }
        if (!ts) ts = Date.now();
        const dateStr = (!n.date || n.date.trim().toLowerCase() === 'baru saja' || n.date.trim().toLowerCase() === 'just now')
          ? formatNotificationDateTime(ts, n.id, 'id')
          : n.date;
        return {
          ...n,
          createdAt: ts,
          date: dateStr
        };
      });
    } catch {
      return DEFAULT_NOTIFICATIONS;
    }
  });

  const [profile, setProfile] = useState<UserProfile>(() => {
    const saved = localStorage.getItem('fin_profile');
    if (saved) {
      const parsed = JSON.parse(saved);
      // Migration: fix old paths that contained /src/assets/images
      if (parsed.avatar && typeof parsed.avatar === 'string' && parsed.avatar.includes('/src/assets/images')) {
        parsed.avatar = parsed.avatar.includes('male') ? '/male_avatar.jpg' : '/female_avatar.jpg';
        localStorage.setItem('fin_profile', JSON.stringify(parsed));
      }
      if (!parsed.email) {
        parsed.email = 'rifqithoohaa12@gmail.com';
      }
      return parsed;
    }
    return { name: 'Rifqi Thoohaa', avatar: '/male_avatar.jpg', email: 'rifqithoohaa12@gmail.com' };
  });

  const [settings, setSettings] = useState<UserSettings>(() => {
    const isSystemDark = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const saved = localStorage.getItem('fin_settings');
    const defaultSettings: UserSettings = {
      uiStyle: 'glass',
      cardStyle: 'shadowed',
      cardRadius: 'rounded',
      tableStyle: 'compact',
      fontStyle: 'instagram',
      themeColor: 'indigo',
      bannerMotif: 'songket',
      bannerStyle: 'curve',
      isDarkMode: isSystemDark
    };

    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.fontStyle === 'sfpro' || parsed.fontStyle === 'sans' || parsed.fontStyle === 'jakarta') {
          parsed.fontStyle = 'instagram';
        }
        // Merge saved settings with defaults, prioritizing system dark mode setting
        return { ...defaultSettings, ...parsed, isDarkMode: isSystemDark };
      } catch (e) {
        return defaultSettings;
      }
    }
    
    return defaultSettings;
  });

  // --- UI/Interaction States ---
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [prevTabBeforeAdd, setPrevTabBeforeAdd] = useState<string>('dashboard');
  const [kelolaSubPage, setKelolaSubPage] = useState<KelolaSubPage>('menu');
  const [activeActivitiesSubTab, setActiveActivitiesSubTab] = useState<'all' | 'agenda' | 'wishlist'>('all');
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isLifeboardDetailActive, setIsLifeboardDetailActive] = useState(false);
  const [lifeboardBackTrigger, setLifeboardBackTrigger] = useState(0);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [modalFormTab, setModalFormTab] = useState<'pengeluaran' | 'pemasukan' | 'transfer' | 'budgeting' | 'tabungan' | 'aktivitas' | 'wishlist'>('pengeluaran');
  const [modalEditData, setModalEditData] = useState<any>(null);
  
  // PWA Install prompt state
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstallable, setIsInstallable] = useState(false);

  // Edit states
  const [editingWallet, setEditingWallet] = useState<Wallet | null>(null);
  
  // Filters States
  const [txTypeFilter, setTxTypeFilter] = useState<'semua' | 'pemasukan' | 'pengeluaran' | 'transfer'>('semua');
  const [txCategoryFilter, setTxCategoryFilter] = useState<string>('semua');
  const [txWalletFilter, setTxWalletFilter] = useState<string>('semua');
  const [txSearch, setTxSearch] = useState<string>('');
  const [txDateFilter, setTxDateFilter] = useState<string>('');
  const [txMonthFilter, setTxMonthFilter] = useState<string>('');
  const [txYearFilter, setTxYearFilter] = useState<string>('');

  // Saving filter
  const [savingFilter, setSavingFilter] = useState<'semua' | 'berjalan' | 'tercapai'>('semua');

  // Transaction show all toggle
  const [showAllTransactions, setShowAllTransactions] = useState<boolean>(false);

  // Scroll to top state
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  const showConfirm = (title: string, message: string, onConfirm: () => void, type: 'danger' | 'warning' | 'info' = 'warning') => {
    const isDark = settings.isDarkMode;
    Swal.fire({
      title: title,
      text: message,
      showCancelButton: true,
      confirmButtonText: 'Konfirmasi',
      cancelButtonText: 'Batal',
      confirmButtonColor: type === 'danger' ? '#ef4444' : type === 'warning' ? '#f59e0b' : '#6366f1',
      cancelButtonColor: '#94a3b8',
      background: isDark ? '#1e293b' : '#ffffff',
      color: isDark ? '#f8fafc' : '#1e293b',
      customClass: {
        popup: 'rounded-2xl border border-slate-100 dark:border-slate-800 shadow-xl',
      }
    }).then((result) => {
      if (result.isConfirmed) {
        onConfirm();
      }
    });
  };

  const showAlert = (title: string, message: string) => {
    const isDark = settings.isDarkMode;
    Swal.fire({
      title: title,
      text: message,
      confirmButtonText: 'Selesai',
      confirmButtonColor: '#6366f1',
      background: isDark ? '#1e293b' : '#ffffff',
      color: isDark ? '#f8fafc' : '#1e293b',
      customClass: {
        popup: 'rounded-2xl border border-slate-100 dark:border-slate-800 shadow-xl',
      }
    });
  };

  // --- Sync to LocalStorage ---
  useEffect(() => {
    localStorage.setItem('fin_wallets', JSON.stringify(wallets));
  }, [wallets]);

  useEffect(() => {
    localStorage.setItem('fin_categories', JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem('fin_sources', JSON.stringify(sources));
  }, [sources]);

  useEffect(() => {
    localStorage.setItem('fin_transactions', JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem('fin_savings', JSON.stringify(savings));
  }, [savings]);

  useEffect(() => {
    localStorage.setItem('fin_saving_logs', JSON.stringify(savingLogs));
  }, [savingLogs]);

  useEffect(() => {
    localStorage.setItem('fin_budgets', JSON.stringify(budgets));
  }, [budgets]);

  useEffect(() => {
    localStorage.setItem('fin_activities', JSON.stringify(activities));
  }, [activities]);

  useEffect(() => {
    localStorage.setItem('fin_wishlists', JSON.stringify(wishlists));
  }, [wishlists]);

  useEffect(() => {
    localStorage.setItem('fin_notifications', JSON.stringify(notifications));
  }, [notifications]);

  useEffect(() => {
    localStorage.setItem('fin_profile', JSON.stringify(profile));
  }, [profile]);

  // --- Dynamic Phone System Dark/Light Mode Listener ---
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    // Sinkronisasi awal status tema sistem HP saat komponen di-mount
    const initialDark = mediaQuery.matches;
    setSettings(prev => prev.isDarkMode !== initialDark ? { ...prev, isDarkMode: initialDark } : prev);

    const handleSystemThemeChange = (e: MediaQueryListEvent | MediaQueryList) => {
      const isSystemDark = e.matches;
      setSettings(prev => {
        if (prev.isDarkMode !== isSystemDark) {
          return { ...prev, isDarkMode: isSystemDark };
        }
        return prev;
      });
    };

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleSystemThemeChange);
    } else {
      mediaQuery.addListener(handleSystemThemeChange);
    }

    return () => {
      if (mediaQuery.removeEventListener) {
        mediaQuery.removeEventListener('change', handleSystemThemeChange);
      } else {
        mediaQuery.removeListener(handleSystemThemeChange);
      }
    };
  }, []);

  useEffect(() => {
    localStorage.setItem('fin_settings', JSON.stringify(settings));
    const rawThemeColor = getEffectiveThemeColor(settings);
    const effectiveThemeColor = rawThemeColor;
    const contrastColor = getThemeContrastColor(rawThemeColor);
    const isDark = !!settings.isDarkMode;
    const sysBgColor = isDark ? '#121212' : '#ffffff';

    // Status bar HP bawaan (bagian atas) WAJIB mengikuti kustomisasi tema banner yang sedang diterapkan
    const metaThemeColors = document.querySelectorAll("meta[name=theme-color]");
    if (metaThemeColors.length === 0) {
      const meta = document.createElement("meta");
      meta.name = "theme-color";
      meta.content = effectiveThemeColor;
      document.head.appendChild(meta);
    } else {
      metaThemeColors.forEach((meta) => {
        meta.setAttribute("content", effectiveThemeColor);
      });
    }

    const msMeta = document.querySelector("meta[name=msapplication-navbutton-color]");
    if (msMeta) msMeta.setAttribute("content", effectiveThemeColor);

    const colorSchemeMeta = document.getElementById('meta-color-scheme') || document.querySelector('meta[name=color-scheme]');
    if (isDark) {
      document.documentElement.classList.add('dark');
      document.documentElement.style.colorScheme = 'dark';
      document.documentElement.style.backgroundColor = '#121212';
      document.body.style.backgroundColor = '#121212';
      if (colorSchemeMeta) colorSchemeMeta.setAttribute('content', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.style.colorScheme = 'light';
      document.documentElement.style.backgroundColor = '#ffffff';
      document.body.style.backgroundColor = '#ffffff';
      if (colorSchemeMeta) colorSchemeMeta.setAttribute('content', 'light');
    }

    // Apply font
    const effectiveFontStyle = (settings.fontStyle === 'iceberg' || settings.fontStyle === 'pixel' || settings.fontStyle === 'slabo' || settings.fontStyle === 'rye' || settings.fontStyle === 'pompiere' || settings.fontStyle === 'flamenco' || settings.fontStyle === 'playwrite' || settings.fontStyle === 'manrope')
      ? 'manrope'
      : (settings.fontStyle === 'badscript' || settings.fontStyle === 'neobrutalism' || settings.fontStyle === 'architect' || settings.fontStyle === 'petit')
      ? 'petit'
      : settings.fontStyle;

    let fontFamilyStr = "'Instagram Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
    switch (effectiveFontStyle) {
      case 'instagram':
      case 'sfpro':
      case 'jakarta':
      case 'sans':
        fontFamilyStr = "'Instagram Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
        break;
      case 'spotify':
      case 'ios':
      case 'serif':
        fontFamilyStr = "'SpotifyMix', 'Spotify Circular', 'Circular', 'Circular Std', 'Figtree', 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif";
        break;
      case 'grotesk': fontFamilyStr = "'DM Sans', sans-serif"; break;
      case 'petit': fontFamilyStr = "'Petit Formal Script', cursive"; break;
      case 'manrope': fontFamilyStr = "'Manrope', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"; break;
      case 'mono': fontFamilyStr = "'JetBrains Mono', monospace"; break;
      default: fontFamilyStr = "'Instagram Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"; break;
    }
    document.body.style.fontFamily = fontFamilyStr;
    document.documentElement.style.setProperty('--font-sans', fontFamilyStr);
    document.documentElement.style.setProperty('--font-display', fontFamilyStr);
    document.documentElement.style.setProperty('--font-mono', fontFamilyStr);
    document.documentElement.style.setProperty('--font-numeric', fontFamilyStr);
    document.documentElement.setAttribute('data-font-style', effectiveFontStyle);
    document.body.setAttribute('data-font-style', effectiveFontStyle);
    document.body.style.fontWeight = '';

    // Apply accent color CSS variables
    document.documentElement.style.setProperty('--app-accent', effectiveThemeColor);
    document.documentElement.style.setProperty('--app-accent-contrast', contrastColor);
    document.documentElement.style.setProperty('--accent-color', effectiveThemeColor);
    
    if (settings.cardRadius) {
      document.documentElement.setAttribute('data-card-radius', settings.cardRadius);
    }
    if (settings.uiStyle) {
      document.documentElement.setAttribute('data-ui-style', settings.uiStyle);
    }
  }, [settings]);

  // Scroll to top effect and scroll handler
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 8);
      if (window.scrollY > 400) {
        setShowScrollTop(true);
      } else {
        setShowScrollTop(false);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const handleScrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  };

  // --- Clean slate check on mount ---
  useEffect(() => {
    const hasCleared = localStorage.getItem('fin_clean_slate_2026_v5');
    if (!hasCleared) {
      localStorage.setItem('fin_clean_slate_2026_v5', 'true');
      
      // Reset inputs to clean slate
      localStorage.setItem('fin_transactions', JSON.stringify([]));
      localStorage.setItem('fin_savings', JSON.stringify([]));
      localStorage.setItem('fin_budgets', JSON.stringify([]));
      localStorage.setItem('fin_activities', JSON.stringify([]));
      localStorage.setItem('fin_wishlists', JSON.stringify([]));
      localStorage.setItem('fin_notifications', JSON.stringify([]));
      
      setTransactions([]);
      setSavings([]);
      setBudgets([]);
      setActivities([]);
      setWishlists([]);
      setNotifications([]);
      
      // Set to single default wallet
      localStorage.setItem('fin_wallets', JSON.stringify(DEFAULT_WALLETS));
      setWallets(DEFAULT_WALLETS);
    }
  }, []);

  // --- Manage Wallet Form States & Handlers ---
  const [walletEditId, setWalletEditId] = useState<string | null>(null);
  const [walletFormName, setWalletFormName] = useState<string>('');
  const [walletFormBalance, setWalletFormBalance] = useState<string>('');
  const [walletFormIcon, setWalletFormIcon] = useState<string>('Wallet');
  const [walletFormColor, setWalletFormColor] = useState<string>('#10b981');
  const [walletFormCategory, setWalletFormCategory] = useState<string>('Bank');

  const detectDefaultWalletCategory = (icon: string, name: string): string => {
    const clean = ((name || '') + ' ' + (icon || '')).toLowerCase();
    if (clean.includes('tunai') || clean.includes('cash') || icon === 'Cash' || icon === 'cash') return 'Tunai';
    if (['gopay', 'ovo', 'dana', 'shopee', 'linkaja', 'astra', 'paypal'].some(k => clean.includes(k))) return 'E-Wallet';
    return 'Bank';
  };

  const startEditWallet = (w: Wallet) => {
    setWalletEditId(w.id);
    setWalletFormName(w.name);
    setWalletFormBalance(w.initialBalance.toString());
    setWalletFormIcon(w.icon || 'Wallet');
    setWalletFormColor(w.color || '#10b981');
    setWalletFormCategory(w.category || detectDefaultWalletCategory(w.icon, w.name));
  };

  const resetWalletForm = () => {
    setWalletEditId(null);
    setWalletFormName('');
    setWalletFormBalance('');
    setWalletFormIcon('Wallet');
    setWalletFormColor('#10b981');
    setWalletFormCategory('Bank');
  };

  const handleSaveWallet = (e: React.FormEvent) => {
    e.preventDefault();
    const balance = parseFloat(walletFormBalance) || 0;
    const cat = walletFormCategory || 'Bank';
    if (walletEditId) {
      // Editing
      setWallets(prev => prev.map(w => w.id === walletEditId ? { 
        ...w, 
        name: walletFormName, 
        initialBalance: balance, 
        icon: walletFormIcon, 
        color: walletFormColor,
        category: cat
      } : w));
      triggerNotification('Dompet Diperbarui', `Dompet "${walletFormName}" berhasil disimpan.`, 'info');
    } else {
      // Adding
      const newWallet: Wallet = {
        id: `w-${Date.now()}`,
        name: walletFormName,
        initialBalance: balance,
        icon: walletFormIcon,
        color: walletFormColor || '#10b981',
        category: cat,
        order: wallets.length
      };
      setWallets(prev => [...prev, newWallet]);
      triggerNotification('Dompet Ditambahkan', `Dompet baru "${walletFormName}" telah aktif.`, 'success');
    }
    resetWalletForm();
  };

  const handleMoveWallet = (fromIndex: number, toIndex: number) => {
    if (fromIndex < 0 || fromIndex >= wallets.length || toIndex < 0 || toIndex >= wallets.length || fromIndex === toIndex) return;
    setWallets(prev => {
      const updated = [...prev];
      const [moved] = updated.splice(fromIndex, 1);
      updated.splice(toIndex, 0, moved);
      return updated;
    });
    triggerNotification(
      settings.language === 'en' ? 'Wallet Order Updated' : 'Urutan Dompet Diperbarui',
      settings.language === 'en' ? 'Wallet display order has been saved.' : 'Posisi urutan dompet berhasil disimpan.',
      'info'
    );
  };

  const handleUpdateWalletCategory = (walletId: string, category: 'Bank' | 'E-Wallet' | 'Tunai') => {
    setWallets(prev => prev.map(w => w.id === walletId ? { ...w, category } : w));
    triggerNotification(
      settings.language === 'en' ? 'Wallet Group Updated' : 'Kelompok Dompet Diperbarui',
      settings.language === 'en' ? `Moved to ${category}` : `Dompet dipindahkan ke kelompok ${category}`,
      'info'
    );
  };

  // --- Manage Category Form States & Handlers ---
  const [categoryEditId, setCategoryEditId] = useState<string | null>(null);
  const [categoryFormName, setCategoryFormName] = useState<string>('');
  const [categoryFormIcon, setCategoryFormIcon] = useState<string>('Utensils');
  const [categoryFormColor, setCategoryFormColor] = useState<string>('#ef4444');

  const startEditCategory = (c: Category) => {
    setCategoryEditId(c.id);
    setCategoryFormName(c.name);
    setCategoryFormIcon(c.icon || 'Utensils');
    setCategoryFormColor(c.color || '#ef4444');
  };

  const resetCategoryForm = () => {
    setCategoryEditId(null);
    setCategoryFormName('');
    setCategoryFormIcon('Utensils');
    setCategoryFormColor('#ef4444');
  };

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (categoryEditId) {
      setCategories(prev => prev.map(c => c.id === categoryEditId ? { ...c, name: categoryFormName, icon: categoryFormIcon, color: categoryFormColor } : c));
      triggerNotification('Kategori Diperbarui', `Kategori "${categoryFormName}" berhasil disimpan.`, 'info');
    } else {
      const newCategory: Category = {
        id: `c-${Date.now()}`,
        name: categoryFormName,
        icon: categoryFormIcon,
        color: categoryFormColor
      };
      setCategories(prev => [...prev, newCategory]);
      triggerNotification('Kategori Ditambahkan', `Kategori baru "${categoryFormName}" telah aktif.`, 'success');
    }
    resetCategoryForm();
  };

  const handleDeleteCategory = (id: string) => {
    if (categories.length <= 1) {
      showAlert('Aksi Ditolak', 'Sistem harus memiliki minimal satu kategori!');
      return;
    }
    showConfirm(
      'Hapus Kategori',
      'Yakin ingin menghapus kategori ini? Transaksi terkait tidak akan dihapus, namun mungkin kehilangan referensi kategori aslinya.',
      () => {
        setCategories(prev => prev.filter(c => c.id !== id));
        triggerNotification('Kategori Dihapus', 'Kategori berhasil dihapus.', 'info');
      },
      'danger'
    );
  };

  // --- Manage Source Form States & Handlers ---
  const [sourceEditId, setSourceEditId] = useState<string | null>(null);
  const [sourceFormName, setSourceFormName] = useState<string>('');
  const [sourceFormIcon, setSourceFormIcon] = useState<string>('Briefcase');
  const [sourceFormColor, setSourceFormColor] = useState<string>('#10b981');

  const startEditSource = (s: IncomeSource) => {
    setSourceEditId(s.id);
    setSourceFormName(s.name);
    setSourceFormIcon(s.icon || 'Briefcase');
    setSourceFormColor(s.color || '#10b981');
  };

  const resetSourceForm = () => {
    setSourceEditId(null);
    setSourceFormName('');
    setSourceFormIcon('Briefcase');
    setSourceFormColor('#10b981');
  };

  const handleSaveSource = (e: React.FormEvent) => {
    e.preventDefault();
    if (sourceEditId) {
      setSources(prev => prev.map(s => s.id === sourceEditId ? { ...s, name: sourceFormName, icon: sourceFormIcon, color: sourceFormColor } : s));
      triggerNotification('Sumber Diperbarui', `Sumber "${sourceFormName}" berhasil disimpan.`, 'info');
    } else {
      const newSource: IncomeSource = {
        id: `s-${Date.now()}`,
        name: sourceFormName,
        icon: sourceFormIcon,
        color: sourceFormColor
      };
      setSources(prev => [...prev, newSource]);
      triggerNotification('Sumber Ditambahkan', `Sumber pendapatan baru "${sourceFormName}" telah aktif.`, 'success');
    }
    resetSourceForm();
  };

  const handleDeleteSource = (id: string) => {
    if (sources.length <= 1) {
      showAlert('Aksi Ditolak', 'Sistem harus memiliki minimal satu sumber pendapatan!');
      return;
    }
    showConfirm(
      'Hapus Sumber',
      'Yakin ingin menghapus sumber pendapatan ini?',
      () => {
        setSources(prev => prev.filter(s => s.id !== id));
        triggerNotification('Sumber Dihapus', 'Sumber pendapatan berhasil dihapus.', 'info');
      },
      'danger'
    );
  };

  // Catch PWA beforeinstallprompt event
  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const triggerPWAInstall = () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then((choiceResult: any) => {
      if (choiceResult.outcome === 'accepted') {
        console.log('User menerima instalasi PWA');
        setIsInstallable(false);
      }
      setDeferredPrompt(null);
    });
  };

  // --- Math/Financial Computations ---
  // Wallets with calculated current balance based on transactions and savings deposits/withdrawals
  const walletsWithCurrentBalance = React.useMemo(() => {
    return wallets.map(w => {
      let incomes = 0;
      let expenses = 0;
      let incomingTransfers = 0;
      let outgoingTransfers = 0;

      for (let i = 0; i < transactions.length; i++) {
        const t = transactions[i];
        if (t.type === 'pemasukan' && t.walletId === w.id) {
          incomes += t.amount;
        } else if (t.type === 'pengeluaran' && t.walletId === w.id) {
          expenses += t.amount;
        } else if (t.type === 'transfer') {
          if (t.toWalletId === w.id) incomingTransfers += t.amount;
          if (t.walletId === w.id) outgoingTransfers += t.amount + (t.adminFee || 0);
        }
      }

      let savingsDeposits = 0;
      let savingsWithdrawals = 0;
      for (let i = 0; i < savingLogs.length; i++) {
        const l = savingLogs[i];
        if (l.walletId === w.id) {
          if (l.type === 'setor') savingsDeposits += l.amount;
          else if (l.type === 'tarik') savingsWithdrawals += l.amount;
        }
      }

      return {
        ...w,
        currentBalance: w.initialBalance + incomes - expenses + incomingTransfers - outgoingTransfers - savingsDeposits + savingsWithdrawals
      };
    });
  }, [wallets, transactions, savingLogs]);

  // Total Wallet Balance = Sum of all Wallet static initial balances
  const totalWalletBalance = React.useMemo(() => {
    return wallets.reduce((sum, w) => sum + w.initialBalance, 0);
  }, [wallets]);
  
  // Total Income = Sum of incomes
  const totalIncome = React.useMemo(() => {
    return transactions
      .filter((t) => t.type === 'pemasukan')
      .reduce((sum, t) => sum + t.amount, 0);
  }, [transactions]);

  // Total Expense = Sum of expenses
  const totalExpense = React.useMemo(() => {
    return transactions
      .filter((t) => t.type === 'pengeluaran')
      .reduce((sum, t) => sum + t.amount, 0);
  }, [transactions]);

  // Total Transfer Admin Fees
  const totalTransferAdminFees = React.useMemo(() => {
    return transactions
      .filter((t) => t.type === 'transfer')
      .reduce((sum, t) => sum + (t.adminFee || 0), 0);
  }, [transactions]);

  // Total Savings Deposits / Withdrawals across all wallets
  const totalSavingsDeposits = React.useMemo(() => {
    return savingLogs
      .filter((l) => l.type === 'setor')
      .reduce((sum, l) => sum + l.amount, 0);
  }, [savingLogs]);

  const totalSavingsWithdrawals = React.useMemo(() => {
    return savingLogs
      .filter((l) => l.type === 'tarik')
      .reduce((sum, l) => sum + l.amount, 0);
  }, [savingLogs]);

  // Total Main Balance (Total Saldo Utama) = Initial Wallets + Incomes - Expenses - Transfer Admin Fees - Savings Deposits + Savings Withdrawals
  const totalSaldoUtama = React.useMemo(() => {
    return totalWalletBalance + totalIncome - totalExpense - totalTransferAdminFees - totalSavingsDeposits + totalSavingsWithdrawals;
  }, [totalWalletBalance, totalIncome, totalExpense, totalTransferAdminFees, totalSavingsDeposits, totalSavingsWithdrawals]);

  // --- Notification triggers & warnings ---
  const triggerNotification = (title: string, message: string, type: 'info' | 'warning' | 'success') => {
    const now = Date.now();
    const formattedDate = formatNotificationDateTime(now, undefined, settings.language || 'id');
    const newNotif: NotificationItem = {
      id: `n-${now}`,
      title,
      message,
      date: formattedDate,
      createdAt: now,
      isRead: false,
      type
    };
    setNotifications(prev => [newNotif, ...prev]);

    // Standard SweetAlert without icon
    Swal.fire({
      title: title,
      text: message,
      confirmButtonText: 'OK',
      confirmButtonColor: '#6366f1',
      background: settings.isDarkMode ? '#1e293b' : '#ffffff',
      color: settings.isDarkMode ? '#f8fafc' : '#1e293b',
      customClass: {
        popup: 'rounded-2xl border border-slate-100 dark:border-slate-800 shadow-xl',
      }
    });
  };

  const openAddModal = (tab: 'pengeluaran' | 'pemasukan' | 'transfer' | 'budgeting' | 'tabungan' | 'aktivitas' | 'wishlist' = 'pengeluaran', editData: any = null) => {
    setModalFormTab(tab);
    setModalEditData(editData);
    if (activeTab !== 'tambah_data') {
      setPrevTabBeforeAdd(activeTab);
    }
    setActiveTab('tambah_data');
  };

  const checkBudgetLimit = (txData: {
    type: 'pemasukan' | 'pengeluaran' | 'transfer';
    amount: number;
    description: string;
    date: string;
    walletId: string;
    categoryId?: string;
    sourceId?: string;
  }, excludeTxId?: string, customTxList?: Transaction[]) => {
    if (txData.type === 'pengeluaran') {
      const txMonth = txData.date.slice(0, 7); // e.g. "2026-06"
      // Find ALL budgets that apply to this transaction (supports single, multiple, or all wallets & categories)
      const matchingBudgets = budgets.filter((b) => {
        const matchMonth = b.month === txMonth;
        const matchWallet = isWalletMatch(b, txData.walletId);
        const matchCategory = isCategoryMatch(b, txData.categoryId);
        return matchMonth && matchWallet && matchCategory;
      });

      if (matchingBudgets.length > 0) {
        const txList = customTxList || transactions;

        matchingBudgets.forEach((budget) => {
          const budgetLimit = budget.limitAmount;
          // Calculate all other expenses that match this budget's specific scope
          const totalExpensesForBudget = txList
            .filter((t) => {
              const isSameTx = t.id === excludeTxId;
              const isExpense = t.type === 'pengeluaran';
              const isSameMonth = t.date.slice(0, 7) === txMonth;
              const isSameCategory = isCategoryMatch(budget, t.categoryId);
              const isSameWallet = isWalletMatch(budget, t.walletId);
              return !isSameTx && isExpense && isSameMonth && isSameCategory && isSameWallet;
            })
            .reduce((sum, t) => sum + t.amount, 0) + txData.amount;

          const catName = getBudgetCategoryLabel(budget, categories, settings.language === 'en');
          const walletName = getBudgetWalletLabel(budget, wallets, settings.language === 'en');

          const isAllCat = isAllCategoriesBudget(budget);
          const isAllWal = isAllWalletsBudget(budget);

          let budgetLabel = '';
          if (isAllCat && isAllWal) {
            budgetLabel = settings.language === 'en'
              ? 'Grand Total Budget (All Wallets & Categories)'
              : 'Anggaran Total Bulanan (Semua Dompet & Kategori)';
          } else if (isAllCat) {
            budgetLabel = settings.language === 'en'
              ? `Wallet [ ${walletName} ]`
              : `Batas Dompet [ ${walletName} ]`;
          } else if (isAllWal) {
            budgetLabel = settings.language === 'en'
              ? `Category [ ${catName} ] (All Wallets)`
              : `Kategori [ ${catName} ] (Semua Dompet)`;
          } else {
            budgetLabel = settings.language === 'en'
              ? `Category [ ${catName} ] in Wallet [ ${walletName} ]`
              : `Kategori [ ${catName} ] di Dompet [ ${walletName} ]`;
          }

          if (totalExpensesForBudget > budgetLimit) {
            triggerNotification(
              settings.language === 'en' ? '🚨 Budget Limit Exceeded!' : '🚨 Anggaran Melebihi Batas!',
              settings.language === 'en'
                ? `Warning: Expenses for ${budgetLabel} exceeded limit of Rp ${budgetLimit.toLocaleString('id-ID')}! (Recorded: Rp ${totalExpensesForBudget.toLocaleString('id-ID')})`
                : `Peringatan: Pengeluaran untuk ${budgetLabel} telah melebihi batas anggaran Rp ${budgetLimit.toLocaleString('id-ID')}! (Tercatat: Rp ${totalExpensesForBudget.toLocaleString('id-ID')})`,
              'warning'
            );
            setTimeout(() => {
              showAlert(
                settings.language === 'en' ? 'BUDGET ALERT!' : 'NOTIFIKASI PERINGATAN!',
                settings.language === 'en'
                  ? `Expenses for ${budgetLabel} have EXCEEDED this month's budget limit!\n\nLimit: Rp ${budgetLimit.toLocaleString('id-ID')}\nTotal Spent: Rp ${totalExpensesForBudget.toLocaleString('id-ID')}`
                  : `Pengeluaran untuk ${budgetLabel} telah MELEBIHI batas anggaran bulan ini!\n\nBatas Anggaran: Rp ${budgetLimit.toLocaleString('id-ID')}\nTotal Pengeluaran: Rp ${totalExpensesForBudget.toLocaleString('id-ID')}`
              );
            }, 100);
          } else if (totalExpensesForBudget > budgetLimit * 0.8) {
            triggerNotification(
              settings.language === 'en' ? 'Budget Near Limit' : 'Anggaran Mendekati Limit',
              settings.language === 'en'
                ? `Expenses for ${budgetLabel} reached 80% of limit Rp ${budgetLimit.toLocaleString('id-ID')}`
                : `Pengeluaran untuk ${budgetLabel} telah mencapai 80% dari batas Rp ${budgetLimit.toLocaleString('id-ID')}`,
              'warning'
            );
          }
        });
      }
    }
  };

  const handleUpdateTransaction = (id: string, data: any) => {
    setTransactions(prev => {
      const updated = prev.map(t => t.id === id ? { ...t, ...data } : t);
      // Run budget limit check with the updated list to avoid stale state
      setTimeout(() => {
        checkBudgetLimit(data, id, updated);
      }, 50);
      return updated;
    });
    triggerNotification('Transaksi Diperbarui', 'Perubahan transaksi berhasil disimpan.', 'success');
  };

  const handleUpdateBudget = (id: string, data: any) => {
    setBudgets(prev => prev.map(b => b.id === id ? { ...b, ...data } : b));
    triggerNotification('Anggaran Diperbarui', 'Perubahan batas anggaran berhasil disimpan.', 'info');
  };

  const handleUpdateSaving = (id: string, data: any) => {
    setSavings(prev => prev.map(s => s.id === id ? { ...s, ...data } : s));
    triggerNotification('Target Tabungan Diperbarui', 'Perubahan target tabungan berhasil disimpan.', 'success');
  };

  const handleUpdateActivity = (id: string, data: any) => {
    setActivities(prev => prev.map(a => a.id === id ? { ...a, ...data } : a));
    triggerNotification('Aktivitas Diperbarui', 'Perubahan rencana aktivitas berhasil disimpan.', 'info');
  };

  const handleUpdateWishlist = (id: string, data: { title: string; month: string; price?: number; notes?: string }) => {
    setWishlists(prev => prev.map(w => w.id === id ? { ...w, ...data } : w));
    triggerNotification('Wishlist Diperbarui', 'Perubahan daftar keinginan berhasil disimpan.', 'info');
  };

  // --- Add Entities Handlers ---
  const handleAddTransaction = (data: {
    type: 'pemasukan' | 'pengeluaran' | 'transfer';
    amount: number;
    adminFee?: number;
    description: string;
    date: string;
    walletId: string;
    categoryId?: string;
    sourceId?: string;
    toWalletId?: string;
  }) => {
    const newTx: Transaction = {
      id: `t-${Date.now()}`,
      ...data
    };
    setTransactions(prev => [newTx, ...prev]);
    
    // Warn budget limits if expense added
    if (data.type === 'pengeluaran') {
      checkBudgetLimit(data);
    }

    let title = 'Pengeluaran Baru';
    if (data.type === 'pemasukan') title = 'Pemasukan Baru';
    else if (data.type === 'transfer') title = 'Transfer Saldo Berhasil';

    triggerNotification(
      title,
      `${data.description} sebesar ${formatIDR(data.amount)} berhasil dicatat.`,
      'success'
    );

    setActiveTab('transaksi');
    window.scrollTo(0, 0);
  };

  const handleAddBudget = (data: { categoryId: string; categoryIds?: string[]; limitAmount: number; month: string; walletId?: string; walletIds?: string[] }) => {
    const newBudget: Budget = {
      id: `b-${Date.now()}`,
      ...data
    };
    setBudgets(prev => [newBudget, ...prev]);
    triggerNotification('Anggaran Baru Diatur', 'Batas anggaran bulanan berhasil disimpan.', 'info');
    setActiveTab('anggaran');
    window.scrollTo(0, 0);
  };

  const handleAddSaving = (data: { name: string; targetAmount: number; currentAmount: number; deadline: string; color: string }) => {
    const newSaving: Saving = {
      id: `sv-${Date.now()}`,
      ...data
    };
    setSavings(prev => [newSaving, ...prev]);
    triggerNotification('Target Tabungan Baru', `Menabung untuk "${data.name}" berhasil dibuat.`, 'success');
    setActiveTab('tabungan');
    window.scrollTo(0, 0);
  };

  const handleAddActivity = (data: { title: string; description: string; deadline: string }) => {
    const newActivity: Activity = {
      id: `a-${Date.now()}`,
      ...data,
      status: 'pending'
    };
    setActivities(prev => [newActivity, ...prev]);
    triggerNotification('Aktivitas Harian Ditambah', `Aktivitas "${data.title}" siap dikerjakan.`, 'info');
    setActiveTab('aktivitas');
    window.scrollTo(0, 0);
  };

  const handleAddWishlist = (data: { title: string; month: string; price?: number; notes?: string }) => {
    const newWish: Wishlist = {
      id: `wl-${Date.now()}`,
      ...data,
      isPurchased: false
    };
    setWishlists(prev => [newWish, ...prev]);
    triggerNotification('Wishlist Ditambahkan', `Barang impian "${data.title}" masuk dalam daftar keinginan.`, 'info');
    setActiveTab('aktivitas');
    window.scrollTo(0, 0);
  };

  // --- Wallet Quick Actions ---

  // --- Edit/Delete Handlers ---
  const handleUpdateWallet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWallet) return;
    setWallets(prev => prev.map(w => w.id === editingWallet.id ? editingWallet : w));
    setEditingWallet(null);
    triggerNotification('Dompet Diperbarui', 'Detail dompet berhasil disimpan.', 'info');
  };

  const handleDeleteWallet = (id: string) => {
    if (wallets.length <= 1) {
      showAlert('Aksi Ditolak', 'Sistem harus memiliki minimal satu dompet utama!');
      return;
    }
    showConfirm(
      'Hapus Dompet',
      'Yakin ingin menghapus dompet ini? Transaksi yang berkaitan akan tetap ada namun dompet akan dihapus.',
      () => {
        setWallets(prev => prev.filter(w => w.id !== id));
        triggerNotification('Dompet Dihapus', 'Dompet berhasil dibersihkan dari sistem.', 'info');
      },
      'danger'
    );
  };

  const handleDeleteTransaction = (id: string) => {
    showConfirm(
      'Hapus Transaksi',
      'Hapus transaksi ini dari riwayat?',
      () => {
        setTransactions(prev => prev.filter(t => t.id !== id));
        triggerNotification('Transaksi Dihapus', 'Riwayat transaksi dibersihkan.', 'info');
      },
      'danger'
    );
  };

  const handleDeleteSaving = (id: string) => {
    const targetSaving = savings.find(s => s.id === id);
    const logsCount = savingLogs.filter(l => l.savingId === id).length;
    showConfirm(
      'Hapus Target Tabungan',
      targetSaving && targetSaving.currentAmount > 0
        ? `Target "${targetSaving.name}" memiliki dana terkumpul sebesar ${formatIDR(targetSaving.currentAmount)}. Menghapus target ini juga akan menghapus ${logsCount} riwayat transaksinya. Lanjutkan?`
        : 'Hapus target tabungan ini?',
      () => {
        setSavings(prev => prev.filter(s => s.id !== id));
        setSavingLogs(prev => prev.filter(l => l.savingId !== id));
        triggerNotification('Tabungan Dihapus', 'Target tabungan dan riwayat transaksinya dibersihkan.', 'info');
      },
      'danger'
    );
  };

  // --- Integrated Savings Deposit & Withdraw Handlers ---
  const handleDepositSaving = (savingId: string, walletId: string, amount: number, dateStr: string, notes?: string) => {
    if (amount <= 0) return;
    const targetSaving = savings.find(s => s.id === savingId);
    const sourceWallet = wallets.find(w => w.id === walletId);
    if (!targetSaving) return;

    // Jika target tabungan sudah mencapai atau melebihi targetAmount, tidak dapat disetor lagi
    if (targetSaving.currentAmount >= targetSaving.targetAmount) {
      showAlert('Target Tabungan Tercapai', `Target tabungan "${targetSaving.name}" sudah tercapai 100%. Anda tidak dapat menyetor saldo lagi ke tabungan ini.`);
      return;
    }

    const remainingNeeded = Math.max(0, targetSaving.targetAmount - targetSaving.currentAmount);
    if (amount > remainingNeeded) {
      showAlert('Melebihi Sisa Target', `Sisa target yang dibutuhkan untuk "${targetSaving.name}" adalah ${formatIDR(remainingNeeded)}. Anda tidak dapat menyetor lebih dari sisa target.`);
      return;
    }

    const newLog: SavingLog = {
      id: `sl-${Date.now()}`,
      savingId,
      type: 'setor',
      amount,
      walletId,
      date: dateStr || new Date().toISOString().split('T')[0],
      notes: notes || '',
      createdAt: new Date().toISOString()
    };

    setSavingLogs(prev => [newLog, ...prev]);

    const newCurrent = targetSaving.currentAmount + amount;
    setSavings(prev => prev.map(s => s.id === savingId ? { ...s, currentAmount: newCurrent } : s));

    const walletName = sourceWallet?.name || 'Dompet';
    triggerNotification(
      'Setor Tabungan Berhasil',
      `Berhasil menyetor ${formatIDR(amount)} dari ${walletName} ke tabungan "${targetSaving.name}". Saldo ${walletName} telah berkurang.`,
      'success'
    );

    if (newCurrent >= targetSaving.targetAmount && targetSaving.currentAmount < targetSaving.targetAmount) {
      setTimeout(() => {
        Swal.fire({
          title: 'Target Tabungan Tercapai!',
          text: `Selamat! Tabungan "${targetSaving.name}" telah berhasil mencapai target ${formatIDR(targetSaving.targetAmount)}!`,
          confirmButtonText: 'Luar Biasa!',
          confirmButtonColor: '#10b981',
          background: settings.isDarkMode ? '#1e293b' : '#ffffff',
          color: settings.isDarkMode ? '#f8fafc' : '#1e293b',
          customClass: {
            popup: 'rounded-2xl border border-slate-100 dark:border-slate-800 shadow-xl',
          }
        });
      }, 300);
    }
  };

  const handleWithdrawSaving = (savingId: string, walletId: string, amount: number, dateStr: string, notes?: string) => {
    if (amount <= 0) return;
    const targetSaving = savings.find(s => s.id === savingId);
    const destWallet = wallets.find(w => w.id === walletId);
    if (!targetSaving) return;

    if (amount > targetSaving.currentAmount) {
      showAlert('Saldo Tabungan Tidak Cukup', `Saldo tabungan saat ini adalah ${formatIDR(targetSaving.currentAmount)}. Anda tidak dapat menarik lebih dari saldo tersimpan.`);
      return;
    }

    const newLog: SavingLog = {
      id: `sl-${Date.now()}`,
      savingId,
      type: 'tarik',
      amount,
      walletId,
      date: dateStr || new Date().toISOString().split('T')[0],
      notes: notes || '',
      createdAt: new Date().toISOString()
    };

    setSavingLogs(prev => [newLog, ...prev]);

    const newCurrent = Math.max(0, targetSaving.currentAmount - amount);
    setSavings(prev => prev.map(s => s.id === savingId ? { ...s, currentAmount: newCurrent } : s));

    const walletName = destWallet?.name || 'Dompet';
    triggerNotification(
      'Tarik Tabungan Berhasil',
      `Berhasil menarik ${formatIDR(amount)} dari tabungan "${targetSaving.name}" ke ${walletName}. Saldo ${walletName} telah bertambah.`,
      'success'
    );
  };

  const handleUpdateSavingLog = (
    logId: string,
    walletId: string,
    amount: number,
    dateStr: string,
    notes?: string
  ) => {
    if (amount <= 0) return;
    const oldLog = savingLogs.find(l => l.id === logId);
    if (!oldLog) return;
    const targetSaving = savings.find(s => s.id === oldLog.savingId);
    if (!targetSaving) return;

    let newCurrentAmount = targetSaving.currentAmount;
    if (oldLog.type === 'setor') {
      const baseWithoutOld = targetSaving.currentAmount - oldLog.amount;
      const nextAmount = baseWithoutOld + amount;
      if (nextAmount > targetSaving.targetAmount) {
        showAlert(
          'Melebihi Target Tabungan',
          `Jumlah total tabungan (${formatIDR(nextAmount)}) akan melebihi target (${formatIDR(targetSaving.targetAmount)}). Maksimal nominal yang diizinkan untuk transaksi setoran ini adalah ${formatIDR(targetSaving.targetAmount - baseWithoutOld)}.`
        );
        return;
      }
      newCurrentAmount = nextAmount;
    } else {
      // Tarik
      const baseWithoutOld = targetSaving.currentAmount + oldLog.amount;
      if (amount > baseWithoutOld) {
        showAlert(
          'Saldo Tabungan Tidak Cukup',
          `Saldo tabungan yang tersedia untuk ditarik pada transaksi ini adalah maksimal ${formatIDR(baseWithoutOld)}.`
        );
        return;
      }
      newCurrentAmount = Math.max(0, baseWithoutOld - amount);
    }

    setSavingLogs(prev => prev.map(l => l.id === logId ? {
      ...l,
      walletId,
      amount,
      date: dateStr || l.date,
      notes: notes !== undefined ? notes : l.notes
    } : l));

    setSavings(prev => prev.map(s => s.id === targetSaving.id ? { ...s, currentAmount: newCurrentAmount } : s));

    triggerNotification(
      'Riwayat Transaksi Diperbarui',
      `Transaksi ${oldLog.type === 'setor' ? 'setoran' : 'penarikan'} sebesar ${formatIDR(amount)} berhasil diperbarui.`,
      'success'
    );
  };

  const handleDeleteSavingLog = (logId: string) => {
    const log = savingLogs.find(l => l.id === logId);
    if (!log) return;
    const targetSaving = savings.find(s => s.id === log.savingId);
    const targetWallet = wallets.find(w => w.id === log.walletId);
    const actionLabel = log.type === 'setor' ? 'setor' : 'tarik';

    showConfirm(
      'Batalkan Riwayat Tabungan',
      `Yakin ingin menghapus riwayat ${actionLabel} sebesar ${formatIDR(log.amount)}? Progres tabungan "${targetSaving?.name || ''}" dan saldo dompet "${targetWallet?.name || ''}" akan diselaraskan kembali secara otomatis.`,
      () => {
        setSavingLogs(prev => prev.filter(l => l.id !== logId));
        if (targetSaving) {
          if (log.type === 'setor') {
            setSavings(prev => prev.map(s => s.id === log.savingId ? { ...s, currentAmount: Math.max(0, s.currentAmount - log.amount) } : s));
          } else {
            setSavings(prev => prev.map(s => s.id === log.savingId ? { ...s, currentAmount: s.currentAmount + log.amount } : s));
          }
        }
        triggerNotification('Riwayat Dihapus', 'Transaksi tabungan dibatalkan dan saldo telah disesuaikan kembali.', 'info');
      },
      'danger'
    );
  };

  const handleToggleActivity = (id: string) => {
    setActivities(prev => prev.map(a => {
      if (a.id === id) {
        const nextStatus = a.status === 'completed' ? 'pending' : 'completed';
        if (nextStatus === 'completed') {
          triggerNotification('Aktivitas Selesai!', `Kerja bagus! Aktivitas "${a.title}" telah diselesaikan.`, 'success');
        }
        return { ...a, status: nextStatus };
      }
      return a;
    }));
  };

  const handleDeleteActivity = (id: string) => {
    setActivities(prev => prev.filter(a => a.id !== id));
  };

  const handleToggleWishlist = (id: string) => {
    setWishlists(prev => prev.map(w => {
      if (w.id === id) {
        const nextPurchased = !w.isPurchased;
        if (nextPurchased) {
          triggerNotification('Wishlist Terbeli!', `Selamat! Wishlist "${w.title}" telah Anda beli.`, 'success');
        }
        return { ...w, isPurchased: nextPurchased };
      }
      return w;
    }));
  };

  const handleDeleteWishlist = (id: string) => {
    setWishlists(prev => prev.filter(w => w.id !== id));
  };

  const handleSavingAddAmount = (id: string, amountStr: string) => {
    const val = parseFloat(amountStr);
    if (isNaN(val) || val <= 0) return;
    setSavings(prev => prev.map(s => {
      if (s.id === id) {
        const newAmt = s.currentAmount + val;
        if (newAmt >= s.targetAmount) {
          triggerNotification('Target Tabungan Selesai!', `Selamat! Tabungan "${s.name}" telah mencapai target Rp ${s.targetAmount.toLocaleString('id-ID')}!`, 'success');
        }
        return { ...s, currentAmount: newAmt };
      }
      return s;
    }));
  };

  // --- Reset/Export Actions ---
  const handleDeleteAllData = () => {
    showConfirm(
      'Hapus Seluruh Data',
      'PERINGATAN! Anda akan menghapus semua data transaksi, tabungan, aktivitas, wishlist, dan kustomisasi. Tindakan ini tidak dapat dibatalkan.',
      () => {
        showConfirm(
          'Konfirmasi Akhir',
          'Apakah Anda benar-benar yakin ingin menghapus keseluruhan data sistem secara permanen?',
          () => {
            localStorage.clear();
            setWallets(DEFAULT_WALLETS);
            setCategories(DEFAULT_CATEGORIES);
            setSources(DEFAULT_SOURCES);
            setTransactions([]);
            setSavings([]);
            setSavingLogs([]);
            setBudgets([]);
            setActivities([]);
            setWishlists([]);
            setNotifications([]);
            setSettings({
              uiStyle: 'modern',
              cardStyle: 'shadowed',
              cardRadius: 'rounded',
              tableStyle: 'compact',
              fontStyle: 'sans',
              themeColor: 'indigo',
              isDarkMode: false
            });
            triggerNotification('Reset Sistem Selesai', 'Seluruh database telah dikembalikan ke kondisi awal.', 'warning');
            showAlert('Sistem Berhasil Direset', 'Seluruh data di sistem Anda telah berhasil dihapus!');
          },
          'danger'
        );
      },
      'danger'
    );
  };

  const handleExportBackupJSON = () => {
    const backupPayload = {
      app: 'Lifeboard',
      version: '2.0',
      exportedAt: new Date().toISOString(),
      profile,
      wallets,
      categories,
      sources,
      transactions,
      savings,
      savingLogs,
      budgets,
      activities,
      wishlists,
      settings
    };

    const blob = new Blob([JSON.stringify(backupPayload, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `Lifeboard_Cadangan_Data_${new Date().toISOString().split('T')[0]}.json`;
    link.click();

    triggerNotification('Cadangan Berhasil Dibuat', 'Seluruh data keuangan dan catatan berhasil disimpan ke file cadangan.', 'success');
    showAlert(
      '💾 Cadangan Berhasil Diunduh!',
      'File cadangan (.json) telah tersimpan di HP Anda.\n\nFile ini menyimpan 100% data Anda: saldo dompet, transaksi, tabungan, anggaran bulanan, dan catatan. Anda bisa memulihkannya kapan saja dengan tombol "Pulihkan Data".'
    );
  };

  const handleRestoreBackupJSON = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const data = JSON.parse(content);

        if (!data || (!data.wallets && !data.transactions)) {
          showAlert('Format File Tidak Valid', 'File yang Anda pilih bukan file cadangan Lifeboard yang sah.');
          return;
        }

        showConfirm(
          'Pulihkan Cadangan Data?',
          `Cadangan dibuat pada ${data.exportedAt ? new Date(data.exportedAt).toLocaleDateString('id-ID') : 'sebelumnya'}. Semua data saat ini akan diselaraskan dengan isi file cadangan. Lanjutkan?`,
          () => {
            if (Array.isArray(data.wallets)) setWallets(data.wallets);
            if (Array.isArray(data.categories)) setCategories(data.categories);
            if (Array.isArray(data.sources)) setSources(data.sources);
            if (Array.isArray(data.transactions)) setTransactions(data.transactions);
            if (Array.isArray(data.savings)) setSavings(data.savings);
            if (Array.isArray(data.savingLogs)) setSavingLogs(data.savingLogs);
            if (Array.isArray(data.budgets)) setBudgets(data.budgets);
            if (Array.isArray(data.activities)) setActivities(data.activities);
            if (Array.isArray(data.wishlists)) setWishlists(data.wishlists);
            if (data.settings) setSettings(data.settings);
            if (data.profile) setProfile(data.profile);

            triggerNotification('Pemulihan Sukses', 'Semua data telah berhasil dipulihkan 100%!', 'success');
            showAlert('🎉 Pemulihan Selesai!', 'Seluruh transaksi, dompet, tabungan, dan anggaran telah kembali lengkap.');
          },
          'warning'
        );
      } catch (err) {
        showAlert('Gagal Membaca File', 'Terjadi kesalahan saat membaca file JSON cadangan.');
      }
    };
    reader.readAsText(file);
  };

  const handleExportCSV = () => {
    let csv = '\uFEFF'; // Excel UTF-8 BOM
    csv += '=== LAPORAN TRANSAKSI ===\n';
    csv += 'ID,Tipe,Nominal,Biaya Admin,Keterangan,Tanggal,Dompet,Kategori/Sumber\n';
    transactions.forEach(t => {
      let wallet = wallets.find(w => w.id === t.walletId)?.name || '';
      let catOrSrc = '';
      if (t.type === 'pengeluaran') {
        catOrSrc = categories.find(c => c.id === t.categoryId)?.name || '';
      } else if (t.type === 'pemasukan') {
        catOrSrc = sources.find(s => s.id === t.sourceId)?.name || '';
      } else if (t.type === 'transfer') {
        const toWallet = wallets.find(w => w.id === t.toWalletId)?.name || '';
        wallet = `${wallet} -> ${toWallet}`;
        catOrSrc = t.adminFee ? `Transfer Saldo (Admin: Rp ${t.adminFee.toLocaleString('id-ID')})` : 'Transfer Saldo';
      }
      csv += `"${t.id}","${t.type}",${t.amount},${t.adminFee || 0},"${t.description.replace(/"/g, '""')}","${t.date}","${wallet}","${catOrSrc}"\n`;
    });

    csv += '\n=== LAPORAN TABUNGAN ===\n';
    csv += 'Nama Target,Target Nominal,Terkumpul,Tenggat Waktu\n';
    savings.forEach(s => {
      csv += `"${s.name.replace(/"/g, '""')}",${s.targetAmount},${s.currentAmount},"${s.deadline}"\n`;
    });

    if (savingLogs.length > 0) {
      csv += '\n=== RIWAYAT SETOR & TARIK TABUNGAN ===\n';
      csv += 'Target Tabungan,Tipe,Nominal,Dompet Terkait,Tanggal,Catatan\n';
      savingLogs.forEach(l => {
        const sName = savings.find(s => s.id === l.savingId)?.name || '';
        const wName = wallets.find(w => w.id === l.walletId)?.name || '';
        csv += `"${sName.replace(/"/g, '""')}","${l.type.toUpperCase()}",${l.amount},"${wName.replace(/"/g, '""')}","${l.date}","${(l.notes || '').replace(/"/g, '""')}"\n`;
      });
    }

    csv += '\n=== ANGGARAN BULANAN ===\n';
    csv += 'Dompet,Kategori,Batas Belanja,Bulan\n';
    budgets.forEach(b => {
      const cat = getBudgetCategoryLabel(b, categories);
      const wal = getBudgetWalletLabel(b, wallets);
      csv += `"${wal.replace(/"/g, '""')}","${cat.replace(/"/g, '""')}",${b.limitAmount},"${b.month}"\n`;
    });

    csv += '\n=== AKTIVITAS HARIAN ===\n';
    csv += 'Judul,Deskripsi,Batas Waktu,Status\n';
    activities.forEach(a => {
      csv += `"${a.title.replace(/"/g, '""')}","${a.description.replace(/"/g, '""')}","${a.deadline}","${a.status}"\n`;
    });

    csv += '\n=== DAFTAR WISHLIST ===\n';
    csv += 'Barang Impian,Target Bulan,Status Dibeli\n';
    wishlists.forEach(w => {
      csv += `"${w.title.replace(/"/g, '""')}","${w.month}","${w.isPurchased ? 'Terbeli' : 'Rencana'}"\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `Laporan_Sistem_Keuangan_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  const handleExportPDF = (startDate: string, endDate: string) => {
    // Generate beautiful self-contained printable report HTML page with robust tables & style settings
    const dateStr = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    
    // Filter transactions by date range
    const filteredTransactions = transactions.filter(t => t.date >= startDate && t.date <= endDate);

    // Calculate deep insights
    const totalIncome = filteredTransactions.filter(t => t.type === 'pemasukan').reduce((sum, t) => sum + t.amount, 0);
    const totalExpense = filteredTransactions.filter(t => t.type === 'pengeluaran').reduce((sum, t) => sum + t.amount, 0);
    const netSavingsRate = totalIncome > 0 ? (((totalIncome - totalExpense) / totalIncome) * 100).toFixed(1) : '0.0';
    const completedActivities = activities.filter(a => a.status === 'selesai' || a.status === 'done').length;
    const purchasedWishlists = wishlists.filter(w => w.isPurchased).length;

    // 1. Transactions List Table rows
    let rowsHtml = '';
    filteredTransactions.forEach((t, index) => {
      let wallet = wallets.find(w => w.id === t.walletId)?.name || 'Dompet Utama';
      let catOrSrc = '';
      let badgeClass = 'badge-expense';
      let badgeText = 'PENGELUARAN';
      let amountColor = '#dc2626';
      let amountPrefix = '-';

      if (t.type === 'pemasukan') {
        catOrSrc = sources.find(s => s.id === t.sourceId)?.name || 'Pemasukan';
        badgeClass = 'badge-income';
        badgeText = 'PEMASUKAN';
        amountColor = '#059669';
        amountPrefix = '+';
      } else if (t.type === 'pengeluaran') {
        catOrSrc = categories.find(c => c.id === t.categoryId)?.name || 'Pengeluaran';
        badgeClass = 'badge-expense';
        badgeText = 'PENGELUARAN';
        amountColor = '#dc2626';
        amountPrefix = '-';
      } else if (t.type === 'transfer') {
        const toWallet = wallets.find(w => w.id === t.toWalletId)?.name || 'Dompet Tujuan';
        wallet = `${wallet} → ${toWallet}`;
        catOrSrc = t.adminFee ? `Transfer Saldo (Admin: ${formatIDR(t.adminFee)})` : 'Transfer Saldo';
        badgeClass = 'badge-transfer';
        badgeText = 'TRANSFER';
        amountColor = '#2563eb';
        amountPrefix = '⇄ ';
      }

      rowsHtml += `
        <tr class="${index % 2 === 1 ? 'stripe-row' : ''}">
          <td style="text-align: center; font-weight: bold; color: #64748b;">${index + 1}</td>
          <td style="font-weight: 700; color: #0f172a;">${t.description}</td>
          <td style="text-align: center;">
            <span class="badge ${badgeClass}">
              ${badgeText}
            </span>
          </td>
          <td>${wallet}</td>
          <td>${catOrSrc}</td>
          <td style="font-family: monospace; color: #64748b; font-size: 10px;">${new Date(t.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
          <td class="amount font-mono" style="color: ${amountColor};">
            ${amountPrefix}${formatIDR(t.amount)}
          </td>
        </tr>
      `;
    });

    // 2. Savings List Table rows
    let savingsTableRows = '';
    savings.forEach((s, index) => {
      const pct = Math.min((s.currentAmount / s.targetAmount) * 100, 100);
      const sisa = Math.max(s.targetAmount - s.currentAmount, 0);
      const isDone = s.currentAmount >= s.targetAmount;
      savingsTableRows += `
        <tr class="${index % 2 === 1 ? 'stripe-row' : ''}">
          <td style="text-align: center; font-weight: bold; color: #64748b;">${index + 1}</td>
          <td style="font-weight: 700; color: #0f172a;">${s.name}</td>
          <td style="font-family: monospace; font-size: 10px;">${new Date(s.deadline).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
          <td class="amount font-mono" style="color: #059669;">${formatIDR(s.currentAmount)}</td>
          <td class="amount font-mono" style="color: #4f46e5;">${formatIDR(s.targetAmount)}</td>
          <td class="amount font-mono" style="color: ${sisa > 0 ? '#ea580c' : '#059669'};">${sisa > 0 ? formatIDR(sisa) : 'Selesai ✓'}</td>
          <td style="text-align: right; font-weight: bold; font-family: monospace; color: ${isDone ? '#059669' : '#4f46e5'};">${pct.toFixed(0)}%</td>
        </tr>
      `;
    });

    // 3. Budgets List Table rows
    let budgetsTableRows = '';
    budgets.forEach((b, index) => {
      const isAllCat = !b.categoryId || b.categoryId === 'all';
      const isAllWal = !b.walletId || b.walletId === 'all';
      const cat = isAllCat ? 'Semua Kategori' : (categories.find(c => c.id === b.categoryId)?.name || 'Kategori Umum');
      const wal = isAllWal ? 'Semua Dompet' : (wallets.find(w => w.id === b.walletId)?.name || 'Dompet');
      const spent = transactions
        .filter(t => {
          const isExpense = t.type === 'pengeluaran';
          const matchCat = isAllCat || t.categoryId === b.categoryId;
          const matchWal = isAllWal || t.walletId === b.walletId;
          const matchMonth = t.date.startsWith(b.month);
          return isExpense && matchCat && matchWal && matchMonth;
        })
        .reduce((sum, t) => sum + t.amount, 0);
      const pct = Math.min((spent / b.limitAmount) * 100, 100);
      const isOver = spent > b.limitAmount;
      const sisa = Math.max(b.limitAmount - spent, 0);
      budgetsTableRows += `
        <tr class="${index % 2 === 1 ? 'stripe-row' : ''}">
          <td style="text-align: center; font-weight: bold; color: #64748b;">${index + 1}</td>
          <td style="font-weight: 700; color: #0f172a;">${cat} <small style="color: #64748b; font-weight: normal;">(${wal})</small></td>
          <td style="text-align: center; font-weight: bold; color: #64748b;">${b.month}</td>
          <td class="amount font-mono" style="color: ${isOver ? '#dc2626' : '#0f172a'}">${formatIDR(spent)}</td>
          <td class="amount font-mono" style="color: #4f46e5;">${formatIDR(b.limitAmount)}</td>
          <td class="amount font-mono" style="color: ${isOver ? '#dc2626' : '#059669'}">${sisa > 0 ? formatIDR(sisa) : 'Rp 0'}</td>
          <td style="text-align: right; font-weight: bold; color: ${isOver ? '#dc2626' : '#059669'}">${isOver ? 'Overlimit' : 'Aman'} (${pct.toFixed(0)}%)</td>
        </tr>
      `;
    });

    // 4. Wishlists Table rows
    let wishlistTableRows = '';
    wishlists.forEach((w, index) => {
      wishlistTableRows += `
        <tr class="${index % 2 === 1 ? 'stripe-row' : ''}">
          <td style="text-align: center; font-weight: bold; color: #64748b;">${index + 1}</td>
          <td style="font-weight: 700; color: #0f172a;">${w.title}</td>
          <td style="text-align: center; color: #4f46e5; font-weight: bold;">${w.month}</td>
          <td style="text-align: right;">
            <span class="badge ${w.isPurchased ? 'badge-income' : 'badge-neutral'}">
              ${w.isPurchased ? 'SUDAH DIBELI' : 'DAFTAR KEINGINAN'}
            </span>
          </td>
        </tr>
      `;
    });

    // 5. Activities Table rows
    let activitiesTableRows = '';
    activities.forEach((a, index) => {
      const isDone = a.status === 'selesai' || a.status === 'done';
      activitiesTableRows += `
        <tr class="${index % 2 === 1 ? 'stripe-row' : ''}">
          <td style="text-align: center; font-weight: bold; color: #64748b;">${index + 1}</td>
          <td style="font-weight: 700; color: #0f172a; ${isDone ? 'text-decoration: line-through; color: #94a3b8;' : ''}">${a.title}</td>
          <td style="font-weight: 500; color: #475569;">${a.category || 'Rencana'}</td>
          <td style="text-align: center;">
            <span class="badge ${a.priority === 'tinggi' ? 'badge-expense' : a.priority === 'sedang' ? 'badge-warning' : 'badge-neutral'}" style="font-size: 8px;">
              ${(a.priority || 'sedang').toUpperCase()}
            </span>
          </td>
          <td style="text-align: right;">
            <span class="badge ${isDone ? 'badge-income' : 'badge-info'}">
              ${isDone ? 'SELESAI' : 'BERJALAN'}
            </span>
          </td>
        </tr>
      `;
    });

    const reportHtml = `
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>Laporan Keuangan & Kegiatan Lifeboard - ${dateStr}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;700;800&display=swap');
    
    body {
      font-family: 'Plus Jakarta Sans', sans-serif;
      background-color: #ffffff;
      color: #1e293b;
      margin: 0;
      padding: 40px;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    .report-container {
      max-width: 1000px;
      margin: 0 auto;
      background-color: #ffffff;
    }

    /* Print settings & controls topbar */
    .no-print {
      background: #0f172a;
      color: #ffffff;
      padding: 20px;
      border-radius: 16px;
      margin-bottom: 35px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      box-shadow: 0 10px 30px rgba(15, 23, 42, 0.15);
    }
    .no-print-title {
      font-size: 13px;
      font-weight: 800;
      color: #38bdf8;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin: 0 0 4px 0;
    }
    .no-print-desc {
      font-size: 11px;
      color: #cbd5e1;
      margin: 0;
    }
    .print-btn {
      background: linear-gradient(135deg, #0ea5e9, #6366f1);
      color: #ffffff;
      border: none;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      padding: 12px 24px;
      border-radius: 10px;
      cursor: pointer;
      transition: opacity 0.2s;
    }
    .print-btn:hover {
      opacity: 0.9;
    }

    /* Executive Branding Header */
    .header-branding {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 3px solid #0f172a;
      padding-bottom: 25px;
      margin-bottom: 30px;
    }
    .brand-title-group {
      display: flex;
      align-items: center;
      gap: 15px;
    }
    .brand-logo-badge {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      background-color: #4f46e5;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .brand-logo-text {
      color: #ffffff;
      font-size: 20px;
      font-weight: 900;
    }
    .brand-name {
      font-size: 26px;
      font-weight: 900;
      color: #0f172a;
      letter-spacing: -0.02em;
      margin: 0;
    }
    .brand-subtitle {
      font-size: 10px;
      font-weight: 800;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      margin-top: 4px;
      display: block;
    }
    .header-meta {
      text-align: right;
    }
    .meta-tag {
      font-size: 10px;
      font-weight: 900;
      color: #4f46e5;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      display: block;
    }
    .meta-date {
      font-size: 12px;
      font-weight: 700;
      color: #475569;
      margin: 4px 0 0 0;
    }

    /* Executive KPI Bento Grid */
    .bento-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 15px;
      margin-bottom: 35px;
    }
    .bento-card {
      border: 2px solid #0f172a;
      border-radius: 14px;
      padding: 15px;
      background-color: #ffffff;
      box-shadow: 4px 4px 0px #0f172a;
    }
    .bento-card.dark-card {
      background-color: #0f172a;
      color: #ffffff;
    }
    .bento-card h4 {
      font-size: 9px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #64748b;
      margin: 0 0 10px 0;
    }
    .bento-card.dark-card h4 {
      color: #94a3b8;
    }
    .bento-card p {
      font-size: 17px;
      font-weight: 900;
      font-family: 'JetBrains Mono', monospace;
      margin: 0;
    }
    .bento-card.dark-card p {
      color: #38bdf8;
    }

    /* Section Styles */
    .section-title {
      font-size: 13px;
      font-weight: 900;
      color: #0f172a;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      border-bottom: 2.5px solid #0f172a;
      padding-bottom: 6px;
      margin-top: 35px;
      margin-bottom: 18px;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    /* Robust Table Styles with Clear Borders */
    .report-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 30px;
    }
    .report-table th {
      background-color: #0f172a !important;
      color: #ffffff !important;
      font-weight: 800;
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      padding: 10px 12px;
      border: 1.5px solid #0f172a;
      text-align: left;
    }
    .report-table td {
      padding: 10px 12px;
      font-size: 11px;
      font-weight: 500;
      border: 1.5px solid #0f172a;
      color: #1e293b;
    }
    .report-table tr.stripe-row {
      background-color: #f8fafc !important;
    }
    .report-table .font-mono {
      font-family: 'JetBrains Mono', monospace;
    }
    .report-table .amount {
      font-weight: 800;
      font-size: 11px;
    }
    .report-table td.amount {
      text-align: right;
    }
    .report-table th.amount {
      text-align: right;
    }

    /* Badges */
    .badge {
      display: inline-block;
      font-size: 8px;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      padding: 3px 8px;
      border-radius: 4px;
      border: 1px solid #0f172a;
    }
    .badge-income {
      background-color: #d1fae5;
      color: #065f46;
    }
    .badge-expense {
      background-color: #fee2e2;
      color: #991b1b;
    }
    .badge-transfer {
      background-color: #dbeafe;
      color: #1d4ed8;
    }
    .badge-warning {
      background-color: #fef3c7;
      color: #92400e;
    }
    .badge-info {
      background-color: #dbeafe;
      color: #1e40af;
    }
    .badge-neutral {
      background-color: #f1f5f9;
      color: #334155;
    }

    .empty-state {
      text-align: center;
      padding: 30px;
      font-style: italic;
      color: #64748b;
      font-weight: 500;
    }

    .page-break {
      page-break-before: always;
    }

    .footer-stamp {
      border-top: 1.5px solid #cbd5e1;
      margin-top: 50px;
      padding-top: 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 9px;
      font-weight: 800;
      text-transform: uppercase;
      color: #64748b;
      letter-spacing: 0.05em;
    }

    @media print {
      .no-print {
        display: none !important;
      }
      body {
        padding: 0;
        background-color: #ffffff;
      }
      .bento-card {
        box-shadow: none !important;
      }
    }
  </style>
</head>
<body>

  <div class="report-container">
    
    <!-- Action Bar (Invisible in print PDF) -->
    <div class="no-print">
      <div>
        <h4 class="no-print-title">PRATINJAU LAPORAN EXECUTIVE - LIFEBOARD</h4>
        <p class="no-print-desc">Dokumen ini diformat khusus dengan batas sel tabel tebal &amp; warna kontras agar hasil cetak/PDF terlihat sempurna.</p>
      </div>
      <button onclick="window.print()" class="print-btn">
        🖨️ CETAK / SIMPAN KE PDF
      </button>
    </div>

    <!-- Header Branding -->
    <div class="header-branding">
      <div class="brand-title-group">
        <div class="brand-logo-badge">
          <span class="brand-logo-text">L</span>
        </div>
        <div>
          <h1 class="brand-name">Lifeboard</h1>
          <span class="brand-subtitle">Financial Organizer &amp; Life Dashboard</span>
        </div>
      </div>
      <div class="header-meta">
        <span class="meta-tag">LAPORAN BULANAN EKSEKUTIF</span>
        <p class="meta-date">Cetak: ${dateStr}</p>
      </div>
    </div>

    <!-- Bento Grid Summary -->
    <div class="bento-grid">
      <div class="bento-card dark-card">
        <h4>Sisa Saldo Kumulatif</h4>
        <p>${formatIDR(totalSaldoUtama)}</p>
      </div>
      <div class="bento-card">
        <h4>Total Arus Pemasukan</h4>
        <p style="color: #059669;">${formatIDR(totalIncome)}</p>
      </div>
      <div class="bento-card">
        <h4>Total Arus Pengeluaran</h4>
        <p style="color: #dc2626;">${formatIDR(totalExpense)}</p>
      </div>
      <div class="bento-card">
        <h4>Tingkat Tabungan</h4>
        <p style="color: #4f46e5;">${netSavingsRate}%</p>
      </div>
    </div>

    <!-- 1. RIWAYAT MUTASI & ARUS KAS -->
    <div class="section-title">1. Riwayat Arus Kas &amp; Mutasi Transaksi</div>
    <table class="report-table">
      <thead>
        <tr>
          <th style="width: 5%; text-align: center;">No</th>
          <th style="width: 32%">Deskripsi Transaksi</th>
          <th style="width: 18%; text-align: center;">Tipe</th>
          <th style="width: 15%">Dompet</th>
          <th style="width: 15%">Kategori / Aliran</th>
          <th style="width: 15%">Tanggal</th>
          <th class="amount" style="width: 10%">Jumlah</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml || '<tr><td colspan="7" class="empty-state">Belum ada riwayat transaksi terdaftar.</td></tr>'}
      </tbody>
    </table>

    <!-- 2. TARGET TABUNGAN DAN INVESTASI -->
    <div class="section-title">🎯 2. Target Tabungan &amp; Investasi</div>
    <table class="report-table">
      <thead>
        <tr>
          <th style="width: 5%; text-align: center;">No</th>
          <th style="width: 30%">Nama Target Tabungan</th>
          <th style="width: 15%">Tenggat Waktu</th>
          <th class="amount" style="width: 15%">Terakumulasi</th>
          <th class="amount" style="width: 15%">Target Dana</th>
          <th class="amount" style="width: 15%">Kekurangan</th>
          <th style="width: 10%; text-align: right;">Progres</th>
        </tr>
      </thead>
      <tbody>
        ${savingsTableRows || '<tr><td colspan="7" class="empty-state">Belum ada target tabungan diatur.</td></tr>'}
      </tbody>
    </table>

    <!-- PAGE BREAK FOR PAGE 2 -->
    <div class="page-break"></div>

    <!-- Header Branding Page 2 -->
    <div class="header-branding" style="margin-top: 30px;">
      <div class="brand-title-group">
        <div class="brand-logo-badge" style="background-color: #0ea5e9;">
          <span class="brand-logo-text">L</span>
        </div>
        <div>
          <h1 class="brand-name">Lifeboard</h1>
          <span class="brand-subtitle">Rencana Kerja &amp; Anggaran Pembelanjaan</span>
        </div>
      </div>
      <div class="header-meta">
        <span class="meta-tag" style="color: #0ea5e9;">HALAMAN 2 - LAPORAN DETAIL</span>
        <p class="meta-date">Cetak: ${dateStr}</p>
      </div>
    </div>

    <!-- 3. ANGGARAN BULANAN -->
    <div class="section-title">🛡️ 3. Pengawasan Anggaran &amp; Batas Belanja Bulanan</div>
    <table class="report-table">
      <thead>
        <tr>
          <th style="width: 5%; text-align: center;">No</th>
          <th style="width: 30%">Kategori Pengeluaran</th>
          <th style="width: 15%; text-align: center;">Bulan/Periode</th>
          <th class="amount" style="width: 15%">Realisasi Belanja</th>
          <th class="amount" style="width: 15%">Batas Maksimal</th>
          <th class="amount" style="width: 15%">Sisa Anggaran</th>
          <th style="width: 10%; text-align: right;">Status</th>
        </tr>
      </thead>
      <tbody>
        ${budgetsTableRows || '<tr><td colspan="7" class="empty-state">Belum ada batas anggaran dikonfigurasi.</td></tr>'}
      </tbody>
    </table>

    <!-- 4. WISHLIST & RENCANA BELANJA -->
    <div class="section-title">4. Daftar Keinginan &amp; Wishlist Realisasi</div>
    <table class="report-table">
      <thead>
        <tr>
          <th style="width: 5%; text-align: center;">No</th>
          <th style="width: 60%">Nama Barang / Keinginan</th>
          <th style="width: 20%; text-align: center;">Target Bulan</th>
          <th style="width: 15%; text-align: right;">Status Pembelian</th>
        </tr>
      </thead>
      <tbody>
        ${wishlistTableRows || '<tr><td colspan="4" class="empty-state">Daftar keinginan masih kosong.</td></tr>'}
      </tbody>
    </table>

    <!-- 5. RENCANA AKTIVITAS HARIAN -->
    <div class="section-title">5. Agenda &amp; Rencana Aktivitas</div>
    <table class="report-table">
      <thead>
        <tr>
          <th style="width: 5%; text-align: center;">No</th>
          <th style="width: 50%">Uraian Aktivitas/Agenda Kerja</th>
          <th style="width: 20%">Kategori Agenda</th>
          <th style="width: 12%; text-align: center;">Prioritas</th>
          <th style="width: 13%; text-align: right;">Status Kerja</th>
        </tr>
      </thead>
      <tbody>
        ${activitiesTableRows || '<tr><td colspan="5" class="empty-state">Belum ada agenda aktivitas terjadwal.</td></tr>'}
      </tbody>
    </table>

    <!-- Footer Copyright Stamp -->
    <div class="footer-stamp">
      <div>Lifeboard Organizer &copy; 2026 - Laporan Cetak Otomatis</div>
      <div>✓ Dokumen Resmi Terverifikasi Sistem</div>
    </div>

  </div>

  <script>
    // Prompt print dialog automatically
    window.onload = function() {
      setTimeout(function() {
        window.print();
      }, 500);
    };
  </script>
</body>
</html>
    `;

    const blob = new Blob([reportHtml], { type: 'text/html;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `Lifeboard_Laporan_Cetak_${new Date().toISOString().split('T')[0]}.html`;
    link.click();
    
    // Show instruction popup inside app for perfect clarity!
    showAlert(
      '📂 Unduhan Laporan Sukses!',
      'File HTML Laporan yang siap dicetak telah berhasil diunduh.\n\nLangkah mudah:\n1. Buka file hasil unduhan tersebut di browser Anda.\n2. Dialog print/PDF otomatis akan langsung muncul!\n3. Simpan sebagai PDF berkualitas tinggi tanpa terpotong menu editor.'
    );
  };

  // --- Dynamic Styling Helpers ---
  const getThemeFontClass = React.useCallback(() => {
    return 'font-sans ';
  }, []);

  const getThemeBackground = React.useCallback(() => {
    if (settings.isDarkMode) {
      return 'bg-[#121212] text-slate-100 ';
    }
    return 'bg-white text-slate-900 ';
  }, [settings.isDarkMode]);

  const getCardClasses = React.useCallback(() => {
    let cls = "overflow-hidden ";
    
    // 1. Apply UI Style baseline background & structural styles
    if (settings.uiStyle === 'clay') {
      cls += "clay-panel ";
    } else if (settings.uiStyle === 'glass') {
      cls += "glass-panel ";
    } else if (settings.uiStyle === 'minimal') {
      cls += "bg-white dark:bg-slate-900 border-0 border-b border-slate-200 dark:border-slate-800 shadow-none ";
    } else {
      // Modern Slate style
      cls += "bg-white dark:bg-slate-900 ";
    }

    // 2. Apply Border Radius consistently across all styles
    cls += getRadiusClass('card', settings.cardRadius) + " ";

    // 3. Apply Card Borders & Shadows for non-glass and non-clay styles
    if (settings.uiStyle !== 'minimal' && settings.uiStyle !== 'glass' && settings.uiStyle !== 'clay') {
      if (settings.cardStyle === 'flat') {
        cls += "border border-slate-200/90 dark:border-slate-800/80 shadow-none ";
      } else if (settings.cardStyle === 'bordered') {
        cls += "border-2 border-slate-300 dark:border-slate-700 shadow-none ";
      } else if (settings.cardStyle === 'shadowed') {
        cls += "border border-slate-200/80 dark:border-slate-800/80 shadow-xs ";
      }
    }
    
    return cls;
  }, [settings.uiStyle, settings.cardRadius, settings.cardStyle]);

  const getTableClasses = React.useCallback(() => {
    return "w-full text-left text-xs border-collapse ";
  }, []);

  const getTableRowClasses = React.useCallback((index: number) => {
    let cls = "hover:bg-slate-50/40 dark:hover:bg-slate-800/10 ";
    
    if (settings.tableStyle === 'striped') {
      if (index % 2 === 1) {
        cls += "bg-slate-50/50 dark:bg-slate-900/40 ";
      } else {
        cls += "bg-white dark:bg-slate-900/10 ";
      }
    } else {
      cls += "border-b border-slate-100 dark:border-slate-800/40 ";
    }
    return cls;
  }, [settings.tableStyle]);

  const getTableRowPadding = React.useCallback(() => {
    if (settings.tableStyle === 'compact') return 'py-1.5 px-3 ';
    return 'py-3.5 px-4 ';
  }, [settings.tableStyle]);

  const getAccentColorHex = React.useCallback(() => {
    return getEffectiveThemeColor(settings);
  }, [settings]);

  const getAccentGradient = React.useCallback(() => {
    switch (settings.themeColor) {
      case 'emerald': return 'from-emerald-500 to-teal-500 shadow-emerald-500/20';
      case 'amber': return 'from-amber-500 to-orange-500 shadow-amber-500/20';
      case 'rose': return 'from-rose-500 to-pink-500 shadow-rose-500/20';
      case 'custom': return '';
      default: return 'from-indigo-600 to-blue-500 shadow-indigo-600/20';
    }
  }, [settings.themeColor]);

  const getAccentBg = React.useCallback(() => {
    switch (settings.themeColor) {
      case 'emerald': return 'bg-emerald-600 hover:bg-emerald-700 text-white';
      case 'amber': return 'bg-amber-600 hover:bg-amber-700 text-white';
      case 'rose': return 'bg-rose-600 hover:bg-rose-700 text-white';
      case 'classic': return 'bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-100 dark:hover:bg-slate-200 dark:text-slate-900';
      case 'custom': return 'bg-indigo-600 hover:bg-indigo-700 text-white';
      default: return 'bg-indigo-600 hover:bg-indigo-700 text-white';
    }
  }, [settings.themeColor]);

  const getAccentText = () => {
    switch (settings.themeColor) {
      case 'emerald': return 'text-emerald-500 dark:text-emerald-400';
      case 'amber': return 'text-amber-500 dark:text-amber-400';
      case 'rose': return 'text-rose-500 dark:text-rose-400';
      case 'custom': return '';
      default: return 'text-indigo-600 dark:text-indigo-400';
    }
  };

  const getGestureBarClass = () => {
    const isDark = settings.isDarkMode;

    if (settings.uiStyle === 'clay') {
      return isDark
        ? 'bg-[#121212] border-t border-slate-800/40'
        : 'bg-white border-t border-slate-200/80';
    }

    if (settings.uiStyle === 'glass') {
      return isDark
        ? 'bg-[#121212] border-t border-slate-800/30'
        : 'bg-white border-t border-slate-200/80';
    }

    if (settings.uiStyle === 'minimal') {
      return isDark ? 'bg-[#121212]' : 'bg-white';
    }

    // Modern Slate (default)
    if (isDark) {
      return 'bg-[#121212]';
    } else {
      return 'bg-white';
    }
  };

  const getScrollTopClasses = () => {
    let radiusClass = 'rounded-l-full'; // default sticking to the right edge is a semi-capsule
    if (settings.cardRadius === 'sharp') radiusClass = 'rounded-none';
    else if (settings.cardRadius === 'rounded') radiusClass = 'rounded-l-2xl';
    else if (settings.cardRadius === 'extra') radiusClass = 'rounded-l-full';

    let colorClass = '';
    let glowClass = '';
    let borderClass = '';
    let textClass = 'text-white';
    
    if (settings.themeColor === 'custom') {
      const customHex = getEffectiveThemeColor(settings);
      const customIsLight = getThemeContrastColor(customHex) === '#0f172a';
      const customBorder = customIsLight ? 'border-slate-900/15' : 'border-white/20';
      return `fixed right-0 top-1/2 -translate-y-1/2 z-30 w-11 h-14 flex flex-col items-center justify-center pl-2 pr-1 ${radiusClass} border border-r-0 ${customBorder} shadow-[-5px_8px_24px_rgba(0,0,0,0.18)] hover:-translate-x-1 active:scale-95 transition-all duration-300 focus:outline-none group cursor-pointer`;
    }

    switch (settings.themeColor) {
      case 'emerald':
        colorClass = 'bg-gradient-to-l from-emerald-600 via-emerald-500 to-teal-500 dark:from-emerald-700 dark:via-emerald-600 dark:to-teal-600';
        glowClass = 'shadow-[-5px_8px_30px_rgba(16,185,129,0.35)] hover:shadow-[-5px_15px_35px_rgba(16,185,129,0.5)] hover:-translate-x-1';
        borderClass = 'border-emerald-400/30 dark:border-emerald-500/20';
        break;
      case 'amber':
        colorClass = 'bg-gradient-to-l from-amber-600 via-amber-500 to-orange-500 dark:from-amber-700 dark:via-amber-600 dark:to-orange-600';
        glowClass = 'shadow-[-5px_8px_30px_rgba(245,158,11,0.35)] hover:shadow-[-5px_15px_35px_rgba(245,158,11,0.5)] hover:-translate-x-1';
        borderClass = 'border-amber-400/30 dark:border-amber-500/20';
        break;
      case 'rose':
        colorClass = 'bg-gradient-to-l from-rose-600 via-rose-500 to-pink-500 dark:from-rose-700 dark:via-rose-600 dark:to-pink-600';
        glowClass = 'shadow-[-5px_8px_30px_rgba(244,63,94,0.35)] hover:shadow-[-5px_15px_35px_rgba(244,63,94,0.5)] hover:-translate-x-1';
        borderClass = 'border-rose-400/30 dark:border-rose-500/20';
        break;
      default: // indigo
        colorClass = 'bg-gradient-to-l from-indigo-700 via-indigo-600 to-blue-600 dark:from-indigo-800 dark:via-indigo-700 dark:to-blue-700';
        glowClass = 'shadow-[-5px_8px_30px_rgba(99,102,241,0.35)] hover:shadow-[-5px_15px_35px_rgba(99,102,241,0.5)] hover:-translate-x-1';
        borderClass = 'border-indigo-400/30 dark:border-indigo-500/20';
        break;
    }

    return `fixed right-0 top-1/2 -translate-y-1/2 z-30 w-11 h-14 flex flex-col items-center justify-center pl-2 pr-1 ${radiusClass} ${colorClass} ${textClass} border border-r-0 ${borderClass} ${glowClass} active:scale-95 transition-all duration-300 focus:outline-none group cursor-pointer`;
  };

  // --- Filtered Transactions list ---
  const filteredTransactions = React.useMemo(() => {
    const trimmedSearch = txSearch.trim().toLowerCase();
    const list = transactions.filter((t) => {
      if (txTypeFilter !== 'semua' && t.type !== txTypeFilter) return false;
      if (txWalletFilter !== 'semua' && t.walletId !== txWalletFilter && (t.type !== 'transfer' || t.toWalletId !== txWalletFilter)) return false;
      
      if (txCategoryFilter !== 'semua') {
        if (t.type === 'pengeluaran') {
          if (t.categoryId !== txCategoryFilter) return false;
        } else if (t.type === 'pemasukan') {
          if (t.sourceId !== txCategoryFilter) return false;
        } else {
          return false;
        }
      }

      if (trimmedSearch && !t.description.toLowerCase().includes(trimmedSearch) && !t.amount.toString().includes(trimmedSearch)) {
        return false;
      }

      // Jika user sedang mencari (search), pencarian bersifat GLOBAL ke seluruh bulan & tahun
      if (!trimmedSearch) {
        if (txDateFilter && t.date !== txDateFilter) return false;
        
        if (txMonthFilter) {
          if (t.date.slice(5, 7) !== txMonthFilter) return false;
        }

        if (txYearFilter) {
          if (t.date.slice(0, 4) !== txYearFilter) return false;
        }
      }

      return true;
    });

    return [...list].sort((a, b) => {
      if (b.date !== a.date) {
        return b.date.localeCompare(a.date);
      }
      return 0;
    });
  }, [transactions, txTypeFilter, txWalletFilter, txCategoryFilter, txSearch, txDateFilter, txMonthFilter, txYearFilter]);

  if (appState === 'splash') {
    return <SplashView onFinish={() => setAppState('auth')} settings={settings} />;
  }

  if (appState === 'auth') {
    return <AuthView onLogin={() => setAppState('main')} settings={settings} />;
  }

  const rawThemeColor = getEffectiveThemeColor(settings);
  const effectiveThemeColor = rawThemeColor;
  const effectiveContrastColor = getThemeContrastColor(rawThemeColor);
  const effectiveReadableAccent = getReadableAccentColor(rawThemeColor, !!settings.isDarkMode);
  const effectiveSoftBg = getThemeSoftBg(rawThemeColor, !!settings.isDarkMode, '18');
  const effectiveSoftBorder = getThemeSoftBorder(rawThemeColor, !!settings.isDarkMode, '40');
  const effectiveSurfaceBorder = getThemeSurfaceBorder(rawThemeColor, !!settings.isDarkMode);

  const headerBackAction = (() => {
    if (activeTab === 'kelola') {
      if (kelolaSubPage === 'kustomisasi_ui') return () => setKelolaSubPage('tampilan');
      if (kelolaSubPage !== 'menu') return () => setKelolaSubPage('menu');
      return null;
    }
    if (activeTab === 'lifeboard_ai') {
      if (isLifeboardDetailActive) return () => setLifeboardBackTrigger((prev) => prev + 1);
      return () => setActiveTab('dashboard');
    }
    if (activeTab === 'notifikasi') {
      return () => setActiveTab('dashboard');
    }
    if (activeTab === 'tambah_data') {
      return () => {
        setActiveTab(prevTabBeforeAdd || 'dashboard');
        setModalEditData(null);
      };
    }
    return null;
  })();

  return (
    <div className={`min-h-[100dvh] pb-0 overflow-x-hidden w-full max-w-full ${getThemeFontClass()} ${getThemeBackground()} selection:bg-indigo-100 relative`}>
      {/* 1. FIXED TOP BAR - Menyatu dengan status bar HP & tema warna */}
      <header 
        className={`fixed -top-1 inset-x-0 w-full z-30 no-print border-none select-none ${
          isScrolled ? 'shadow-md shadow-black/15' : 'shadow-none'
        }`}
        style={{ 
          backgroundColor: effectiveThemeColor,
          color: effectiveContrastColor,
          paddingTop: 'calc(max(env(safe-area-inset-top), 8px) + 4px)',
          transform: 'translateZ(0)',
          willChange: 'transform'
        }}
      >
        <div className="max-w-2xl mx-auto h-14 px-4 sm:px-6 flex items-center justify-center relative z-10">
          {headerBackAction && (
            <button
              type="button"
              onClick={headerBackAction}
              aria-label="Kembali"
              title="Kembali"
              className={`absolute left-4 sm:left-6 z-20 w-9 h-9 rounded-full flex items-center justify-center cursor-pointer border shadow-xs ${
                effectiveContrastColor === '#0f172a'
                  ? 'bg-slate-900/10 hover:bg-slate-900/15 border-slate-900/20'
                  : 'bg-white/20 hover:bg-white/30 border-white/35'
              }`}
              style={{ color: effectiveContrastColor }}
            >
              <ArrowLeft className="w-5 h-5 stroke-[2.5]" />
            </button>
          )}
          <h1 
            className={`text-xl sm:text-2xl font-black tracking-tight leading-normal py-1 text-center truncate px-12 pointer-events-none ${
              effectiveContrastColor === '#0f172a' ? '' : 'drop-shadow-xs'
            }`}
            style={{ color: effectiveContrastColor }}
          >
            {activeTab === 'dashboard' && t('nav_dashboard', settings.language || 'id')}
            {activeTab === 'transaksi' && t('nav_transactions', settings.language || 'id')}
            {activeTab === 'tabungan' && t('nav_savings', settings.language || 'id')}
            {activeTab === 'anggaran' && t('nav_budgeting', settings.language || 'id')}
            {activeTab === 'aktivitas' && t('nav_activities', settings.language || 'id')}
            {activeTab === 'kelola' && (
              kelolaSubPage === 'dompet' ? t('menu_wallets', settings.language || 'id') :
              kelolaSubPage === 'kategori' ? t('menu_categories', settings.language || 'id') :
              kelolaSubPage === 'sumber' ? t('menu_sources', settings.language || 'id') :
              kelolaSubPage === 'tampilan' ? t('menu_general_customization', settings.language || 'id') :
              kelolaSubPage === 'kustomisasi_ui' ? t('title_ui_customization', settings.language || 'id') :
              kelolaSubPage === 'cadangan' ? t('menu_backup', settings.language || 'id') :
              kelolaSubPage === 'ekspor' ? t('menu_export', settings.language || 'id') :
              kelolaSubPage === 'bahaya' ? t('menu_danger', settings.language || 'id') :
              t('title_manage', settings.language || 'id')
            )}
            {activeTab === 'laporan' && t('rep_title', settings.language || 'id')}
            {activeTab === 'notifikasi' && t('notif_title', settings.language || 'id')}
            {activeTab === 'tambah_data' && 'Tambah Data'}
            {activeTab === 'lifeboard_ai' && 'Lifeboard AI'}
          </h1>
        </div>
      </header>

      {/* Spacer penahan tata letak agar posisi konten seluruh menu tetap presisi di bawah fixed top bar */}
      <div 
        className="w-full invisible pointer-events-none select-none no-print"
        aria-hidden="true"
        style={{ paddingTop: 'max(env(safe-area-inset-top), 8px)' }}
      >
        <div className="h-14" />
      </div>

      {/* 2. MAIN CONTAINER CONTENT */}
      <main 
        className="max-w-2xl mx-auto px-4 sm:px-6 pt-0 no-print relative z-10"
        style={{
          paddingBottom: (activeTab === 'lifeboard_ai' || activeTab === 'tambah_data') ? 'calc(env(safe-area-inset-bottom, 0px) + 24px)' : 'calc(env(safe-area-inset-bottom, 0px) + 120px)'
        }}
      >
        
        {activeTab === 'dashboard' && (
          <DashboardView 
            profileName={profile.name}
            transactions={transactions}
            wallets={walletsWithCurrentBalance}
            categories={categories}
            sources={sources}
            savings={savings}
            budgets={budgets}
            activities={activities}
            wishlists={wishlists}
            totalSaldoUtama={totalSaldoUtama}
            totalWalletBalance={totalWalletBalance}
            totalIncome={totalIncome}
            totalExpense={totalExpense}
            totalTransferAdminFees={totalTransferAdminFees}
            getCardClasses={getCardClasses}
            getAccentBg={getAccentBg}
            isInstallable={isInstallable}
            triggerPWAInstall={triggerPWAInstall}
            setActiveTab={setActiveTab}
            onOpenWalletManage={() => {
              setKelolaSubPage('dompet');
              setActiveTab('kelola');
            }}
            onOpenNotifications={() => setActiveTab('notifikasi')}
            unreadNotificationsCount={notifications.filter(n => !n.isRead).length}
            settings={settings}
          />
        )}


        {activeTab === 'transaksi' && (
          <TransactionsView 
            transactions={transactions}
            wallets={wallets}
            categories={categories}
            sources={sources}
            uiStyle={settings.uiStyle}
            txTypeFilter={txTypeFilter}
            setTxTypeFilter={setTxTypeFilter}
            txCategoryFilter={txCategoryFilter}
            setTxCategoryFilter={setTxCategoryFilter}
            txWalletFilter={txWalletFilter}
            setTxWalletFilter={setTxWalletFilter}
            txSearch={txSearch}
            setTxSearch={setTxSearch}
            txDateFilter={txDateFilter}
            setTxDateFilter={setTxDateFilter}
            txMonthFilter={txMonthFilter}
            setTxMonthFilter={setTxMonthFilter}
            txYearFilter={txYearFilter}
            setTxYearFilter={setTxYearFilter}
            showAllTransactions={showAllTransactions}
            setShowAllTransactions={setShowAllTransactions}
            filteredTransactions={filteredTransactions}
            getCardClasses={getCardClasses}
            getAccentBg={getAccentBg}
            getTableClasses={getTableClasses}
            getTableRowPadding={getTableRowPadding}
            getTableRowClasses={getTableRowClasses}
            handleDeleteTransaction={handleDeleteTransaction}
            onAdd={(type) => openAddModal(type)}
            onEdit={(tx) => openAddModal(tx.type, tx)}
            settings={settings}
          />
        )}

        {activeTab === 'tabungan' && (
          <SavingsView 
            savings={savings}
            savingLogs={savingLogs}
            wallets={walletsWithCurrentBalance}
            savingFilter={savingFilter}
            setSavingFilter={setSavingFilter}
            getCardClasses={getCardClasses}
            handleDeleteSaving={handleDeleteSaving}
            onDepositSaving={handleDepositSaving}
            onWithdrawSaving={handleWithdrawSaving}
            onUpdateSavingLog={handleUpdateSavingLog}
            onDeleteSavingLog={handleDeleteSavingLog}
            onEdit={(saving) => openAddModal('tabungan', saving)}
            settings={settings}
          />
        )}

        {activeTab === 'anggaran' && (
          <BudgetsView 
            budgets={budgets}
            categories={categories}
            transactions={transactions}
            wallets={wallets}
            uiStyle={settings.uiStyle}
            getCardClasses={getCardClasses}
            handleDeleteBudget={(id) => {
              showConfirm(
                settings.language === 'en' ? 'Delete Budget' : 'Hapus Anggaran',
                settings.language === 'en' ? 'Delete this budget limit?' : 'Hapus batas anggaran ini?',
                () => {
                  setBudgets(prev => prev.filter(b => b.id !== id));
                  triggerNotification(
                    settings.language === 'en' ? 'Budget Deleted' : 'Anggaran Dihapus',
                    settings.language === 'en' ? 'Budget limit cleared.' : 'Batas anggaran dibersihkan.',
                    'info'
                  );
                },
                'danger'
              );
            }}
            onEdit={(budget) => openAddModal('budgeting', budget)}
            onAdd={() => openAddModal('budgeting')}
            settings={settings}
            handleDeleteTransaction={handleDeleteTransaction}
            onEditTransaction={(tx) => openAddModal(tx.type, tx)}
          />
        )}


        {activeTab === 'aktivitas' && (
          <ActivitiesView 
            activities={activities}
            wishlists={wishlists}
            activeSubTab={activeActivitiesSubTab}
            setActiveSubTab={setActiveActivitiesSubTab}
            getCardClasses={getCardClasses}
            handleDeleteActivity={handleDeleteActivity}
            handleToggleActivity={handleToggleActivity}
            handleDeleteWishlist={(id) => {
              showConfirm(
                settings.language === 'en' ? 'Delete Wishlist' : 'Hapus Wishlist',
                settings.language === 'en' ? 'Remove this item from wishlist?' : 'Hapus item ini dari daftar keinginan?',
                () => {
                  setWishlists(prev => prev.filter(w => w.id !== id));
                  triggerNotification(
                    settings.language === 'en' ? 'Wishlist Deleted' : 'Wishlist Dihapus',
                    settings.language === 'en' ? 'Item removed from wishlist.' : 'Item dihapus dari daftar.',
                    'info'
                  );
                },
                'danger'
              );
            }}
            handleToggleWishlist={(id) => {
              setWishlists(prev => prev.map(w => w.id === id ? { ...w, isPurchased: !w.isPurchased } : w));
            }}
            onEditActivity={(activity) => openAddModal('aktivitas', activity)}
            onEditWishlist={(wishlist) => openAddModal('wishlist', wishlist)}
            settings={settings}
          />
        )}

        {activeTab === 'kelola' && (
          <KelolaView 
            walletsWithCurrentBalance={walletsWithCurrentBalance}
            categories={categories}
            sources={sources}
            getCardClasses={getCardClasses}
            getAccentBg={getAccentBg}
            startEditWallet={startEditWallet}
            handleDeleteWallet={handleDeleteWallet}
            onMoveWallet={handleMoveWallet}
            onUpdateWalletCategory={handleUpdateWalletCategory}
            startEditCategory={startEditCategory}
            handleDeleteCategory={handleDeleteCategory}
            startEditSource={startEditSource}
            handleDeleteSource={handleDeleteSource}
            walletEditId={walletEditId}
            walletFormName={walletFormName}
            setWalletFormName={setWalletFormName}
            walletFormBalance={walletFormBalance}
            setWalletFormBalance={setWalletFormBalance}
            walletFormIcon={walletFormIcon}
            setWalletFormIcon={setWalletFormIcon}
            walletFormColor={walletFormColor}
            setWalletFormColor={setWalletFormColor}
            walletFormCategory={walletFormCategory}
            setWalletFormCategory={setWalletFormCategory}
            handleSaveWallet={handleSaveWallet}
            resetWalletForm={resetWalletForm}
            categoryEditId={categoryEditId}
            categoryFormName={categoryFormName}
            setCategoryFormName={setCategoryFormName}
            categoryFormIcon={categoryFormIcon}
            setCategoryFormIcon={setCategoryFormIcon}
            categoryFormColor={categoryFormColor}
            setCategoryFormColor={setCategoryFormColor}
            handleSaveCategory={handleSaveCategory}
            resetCategoryForm={resetCategoryForm}
            sourceEditId={sourceEditId}
            sourceFormName={sourceFormName}
            setSourceFormName={setSourceFormName}
            sourceFormIcon={sourceFormIcon}
            setSourceFormIcon={setSourceFormIcon}
            sourceFormColor={sourceFormColor}
            setSourceFormColor={setSourceFormColor}
            handleSaveSource={handleSaveSource}
            resetSourceForm={resetSourceForm}
            settings={settings}
            setSettings={setSettings}
            profile={profile}
            setProfile={setProfile}
            onExportExcel={handleExportCSV}
            onExportPDF={handleExportPDF}
            onExportBackup={handleExportBackupJSON}
            onRestoreBackup={handleRestoreBackupJSON}
            onDeleteAllData={handleDeleteAllData}
            onOpenSettings={() => setShowSettingsModal(true)}
            onOpenNotifications={() => setActiveTab('notifikasi')}
            triggerNotification={triggerNotification}
            activeSubPage={kelolaSubPage}
            setActiveSubPage={setKelolaSubPage}
            onLockScreen={() => setAppState('auth')}
            onViewSplash={() => setAppState('splash')}
          />
        )}

        {activeTab === 'laporan' && (
          <LaporanView
            transactions={transactions}
            categories={categories}
            sources={sources}
            wallets={walletsWithCurrentBalance}
            settings={settings}
            setActiveTab={setActiveTab}
            onAddTransaction={(type) => {
              setModalFormTab(type);
              setModalEditData(null);
              setIsAddModalOpen(true);
            }}
            getCardClasses={getCardClasses}
            getAccentBg={getAccentBg}
          />
        )}

        {activeTab === 'notifikasi' && (
          <NotificationsView
            notifications={notifications}
            onMarkAllRead={() => {
              setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
            }}
            onClearAll={() => {
              showConfirm('Hapus Semua Notifikasi', 'Yakin ingin menghapus seluruh riwayat notifikasi?', () => {
                setNotifications([]);
              }, 'danger');
            }}
            onToggleRead={(id) => {
              setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: !n.isRead } : n));
            }}
            onDeleteOne={(id) => {
              setNotifications(prev => prev.filter(n => n.id !== id));
            }}
            onBack={() => setActiveTab('dashboard')}
            getCardClasses={getCardClasses}
            getAccentBg={getAccentBg}
            settings={settings}
          />
        )}

        {activeTab === 'tambah_data' && (
          <TambahDataView
            wallets={walletsWithCurrentBalance}
            categories={categories}
            sources={sources}
            recentTransactions={transactions}
            budgets={budgets}
            savings={savings}
            activities={activities}
            wishlists={wishlists}
            settings={settings}
            initialTab={modalFormTab}
            editData={modalEditData}
            onBack={() => {
              setActiveTab(prevTabBeforeAdd || 'dashboard');
              setModalEditData(null);
            }}
            onAddTransaction={handleAddTransaction}
            onAddBudget={handleAddBudget}
            onAddSaving={handleAddSaving}
            onAddActivity={handleAddActivity}
            onAddWishlist={handleAddWishlist}
            onUpdateTransaction={handleUpdateTransaction}
            onUpdateBudget={handleUpdateBudget}
            onUpdateSaving={handleUpdateSaving}
            onUpdateActivity={handleUpdateActivity}
            onUpdateWishlist={handleUpdateWishlist}
            onOpenManageWallets={() => {
              setKelolaSubPage('dompet');
              setActiveTab('kelola');
            }}
            getCardClasses={getCardClasses}
            getAccentBg={getAccentBg}
            triggerNotification={triggerNotification}
          />
        )}

        {activeTab === 'lifeboard_ai' && (
          <LifeboardAIView
            transactions={transactions}
            budgets={budgets}
            savings={savings}
            savingLogs={savingLogs}
            activities={activities}
            wishlists={wishlists}
            categories={categories}
            sources={sources}
            settings={settings}
            getCardClasses={getCardClasses}
            onBackToDashboard={() => setActiveTab('dashboard')}
            backTrigger={lifeboardBackTrigger}
            onDetailActiveChange={setIsLifeboardDetailActive}
          />
        )}

      </main>

      {/* =======================================================
          3. EDIT WALLET DIALOG MODAL (POPUP ON EDIT METRICS)
         ======================================================= */}
      {editingWallet && (
        <div className="fixed inset-0 bg-slate-900/60 dark:bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto no-print">
          <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-3xl overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 my-8">
            <div className={`p-4 text-white flex items-center justify-between ${getAccentBg()}`}>
              <h3 className="font-bold text-sm tracking-tight">Edit Dompet Utama</h3>
              <button onClick={() => setEditingWallet(null)} className="text-white hover:opacity-80"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleUpdateWallet} className="p-5 flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Nama Dompet</label>
                <input
                  type="text"
                  value={editingWallet.name}
                  onChange={(e) => setEditingWallet({ ...editingWallet, name: e.target.value })}
                  className="px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-800 dark:text-white"
                  required
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Saldo Awal (Directly Impacts Total)</label>
                <div className="relative">
                  <input
                    type="number"
                    value={editingWallet.initialBalance || ''}
                    onChange={(e) => setEditingWallet({ ...editingWallet, initialBalance: parseFloat(e.target.value) || 0 })}
                    className="w-full pl-3.5 pr-16 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-800 dark:text-white font-mono"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setEditingWallet(prev => {
                      if (!prev) return prev;
                      const nextBal = prev.initialBalance ? prev.initialBalance.toString() + '000' : '1000';
                      return { ...prev, initialBalance: parseFloat(nextBal) || 0 };
                    })}
                    className="absolute right-2 top-1/2 -translate-y-1/2 px-2 py-1 text-[10px] font-black bg-indigo-50 dark:bg-slate-800 text-indigo-600 dark:text-slate-300 rounded-lg hover:bg-indigo-100 dark:hover:bg-slate-700 transition focus:outline-none select-none z-10"
                  >
                    +000
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingWallet(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className={`px-5 py-2 text-xs font-bold text-white rounded-xl ${getAccentBg()}`}
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =======================================================
          5. WIZARD CREATION FORM OVERLAY
         ======================================================= */}
      <FormsModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        wallets={wallets}
        categories={categories}
        sources={sources}
        uiStyle={settings.uiStyle}
        accentColor={effectiveThemeColor}
        initialTab={modalFormTab}
        editData={modalEditData}
        onAddTransaction={handleAddTransaction}
        onUpdateTransaction={handleUpdateTransaction}
        onAddBudget={handleAddBudget}
        onUpdateBudget={handleUpdateBudget}
        onAddSaving={handleAddSaving}
        onUpdateSaving={handleUpdateSaving}
        onAddActivity={handleAddActivity}
        onUpdateActivity={handleUpdateActivity}
        onAddWishlist={handleAddWishlist}
        onUpdateWishlist={handleUpdateWishlist}
        language={settings.language || 'id'}
      />

      {/* =======================================================
          6. STICKY BOTTOM TAB NAVIGATION (SEAMLESS FLUID INTEGRATION)
         ======================================================= */}
      {activeTab !== 'lifeboard_ai' && activeTab !== 'tambah_data' && (
        <BottomNav
            activeTab={activeTab}
            setActiveTab={(tab) => {
              setActiveTab(tab);
              if (tab === 'kelola') {
                setKelolaSubPage('menu');
              }
            }}
            accentColor={effectiveThemeColor}
            uiStyle={settings.uiStyle}
            cardRadius={settings.cardRadius}
            cardStyle={settings.cardStyle}
            isDarkMode={settings.isDarkMode}
            language={settings.language || 'id'}
            onAddClick={() => {
              if (activeTab === 'aktivitas') {
                if (activeActivitiesSubTab === 'agenda') openAddModal('aktivitas');
                else openAddModal('wishlist');
              }
              else if (activeTab === 'tabungan') openAddModal('tabungan');
              else if (activeTab === 'anggaran' || activeTab === 'budgeting') openAddModal('budgeting');
              else if (activeTab === 'transaksi') openAddModal('pengeluaran');
              else openAddModal('pengeluaran');
            }}
          />
      )}

      {/* =======================================================
          7. HIGH-QUALITY FULL PRINTABLE PDF STATEMENT LAYOUT
         ======================================================= */}
      <div className="hidden print:block print-container p-8 font-sans bg-white text-slate-900" id="print-report-layout">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold tracking-tight">LAPORAN MUTASI KEUANGAN &amp; AKTIVITAS HARIAN</h1>
          <p className="text-xs text-slate-500 mt-1">Dicetak oleh FinActivity PWA pada {new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
          <div className="w-full border-b border-slate-200 my-4" />
        </div>

        {/* Financial metrics block */}
        <div className="grid grid-cols-3 gap-4 border border-slate-200 rounded-xl p-4 mb-6">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Saldo Utama</span>
            <div className="text-lg font-bold font-mono text-slate-800 mt-1">{formatIDR(totalSaldoUtama)}</div>
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Pemasukan</span>
            <div className="text-lg font-bold font-mono text-emerald-600 mt-1">+{formatIDR(totalIncome)}</div>
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Pengeluaran</span>
            <div className="text-lg font-bold font-mono text-rose-600 mt-1">-{formatIDR(totalExpense)}</div>
          </div>
        </div>

        {/* Wallets list */}
        <h3 className="text-xs font-bold uppercase tracking-wider mb-2 text-slate-500">DAFTAR KEPEMILIKAN DOMPET</h3>
        <table className="w-full text-xs text-left border border-slate-100 rounded-lg mb-6">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="p-2">Nama Dompet</th>
              <th className="p-2">Saldo Awal Set</th>
            </tr>
          </thead>
          <tbody>
            {walletsWithCurrentBalance.map(w => (
              <tr key={w.id} className="border-b border-slate-100">
                <td className="p-2 font-medium flex items-center gap-1">
                  {w.icon && <IconRenderer name={w.icon} className="w-3.5 h-3.5 text-slate-500" />} {w.name}
                </td>
                <td className="p-2 font-mono font-bold">{formatIDR(w.currentBalance ?? w.initialBalance)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Transactions list */}
        <h3 className="text-xs font-bold uppercase tracking-wider mb-2 text-slate-500">RIWAYAT MUTASI ALIRAN KAS</h3>
        <table className="w-full text-xs text-left border border-slate-100 rounded-lg mb-6">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="p-2">Deskripsi</th>
              <th className="p-2">Tipe</th>
              <th className="p-2">Metode Dompet</th>
              <th className="p-2">Kategori/Aliran</th>
              <th className="p-2">Tanggal</th>
              <th className="p-2">Jumlah</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map(t => {
              const walletName = wallets.find(w => w.id === t.walletId)?.name || '';
              const catName = t.type === 'pengeluaran'
                ? categories.find(c => c.id === t.categoryId)?.name || ''
                : sources.find(s => s.id === t.sourceId)?.name || '';
              return (
                <tr key={t.id} className="border-b border-slate-100">
                  <td className="p-2 font-semibold">{t.description}</td>
                  <td className="p-2 font-bold uppercase">{t.type}</td>
                  <td className="p-2">{walletName}</td>
                  <td className="p-2">{catName}</td>
                  <td className="p-2 font-mono">{t.date}</td>
                  <td className="p-2 font-mono font-bold">{t.type === 'pemasukan' ? '+' : '-'}{formatIDR(t.amount)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* Savings, Activities, and Wishlist print rows */}
        <div className="grid grid-cols-2 gap-6 mb-6">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider mb-2 text-slate-500">PROGRES TARGET TABUNGAN</h3>
            <table className="w-full text-[10px] text-left border border-slate-100">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="p-2">Nama Target</th>
                  <th className="p-2">Terkumpul</th>
                  <th className="p-2">Target</th>
                </tr>
              </thead>
              <tbody>
                {savings.map(s => (
                  <tr key={s.id} className="border-b border-slate-100">
                    <td className="p-2">{s.name}</td>
                    <td className="p-2 font-mono">{formatIDR(s.currentAmount)}</td>
                    <td className="p-2 font-mono font-bold">{formatIDR(s.targetAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider mb-2 text-slate-500">DAFTAR KEGIATAN HARIAN</h3>
            <table className="w-full text-[10px] text-left border border-slate-100">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="p-2">Judul Agenda</th>
                  <th className="p-2">Batas Waktu</th>
                  <th className="p-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {activities.map(a => (
                  <tr key={a.id} className="border-b border-slate-100">
                    <td className="p-2">{a.title}</td>
                    <td className="p-2 font-mono">{a.deadline}</td>
                    <td className="p-2 font-bold uppercase">{a.status === 'completed' ? 'Selesai' : 'Antrean'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Print Sign-off block */}
        <div className="mt-12 flex justify-between text-xs pt-12 border-t border-dashed border-slate-200">
          <div>
            <p>Penyusun Laporan,</p>
            <div className="h-16" />
            <p className="font-bold underline">{profile.name}</p>
          </div>
          <div className="text-right">
            <p>Diverifikasi Sistem,</p>
            <div className="h-16" />
            <p className="font-bold text-slate-400">FINACTIVITY AUTO-CERTIFIED</p>
          </div>
        </div>
      </div>



      {/* =======================================================
          UI & STYLE CONFIGURATOR MODAL (100% Viewport Safe)
         ======================================================= */}
      {showSettingsModal && (
        <div className="fixed inset-0 bg-slate-900/50 dark:bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-[9999] animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-950 w-full max-w-md rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.15)] border border-slate-100 dark:border-slate-800/80 flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-900 bg-white dark:bg-slate-950 flex items-center justify-between shrink-0">
              <div>
                <h3 className="font-extrabold text-sm text-slate-900 dark:text-white tracking-tight uppercase flex items-center gap-1.5">
                  <Palette className="w-4 h-4 text-indigo-500" /> Tampilan &amp; Tema
                </h3>
                <p className="text-[10px] text-slate-400 dark:text-slate-400 font-bold uppercase tracking-wider mt-0.5">Kustomisasi Estetika Aplikasi</p>
              </div>
              <button 
                onClick={() => setShowSettingsModal(false)}
                className="p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-400 dark:text-slate-300 transition focus:outline-none"
              >
                <X className="w-4.5 h-4.5 stroke-[2.5]" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 flex flex-col gap-5 overflow-y-auto flex-1">
              
              {/* Theme palettes 10% accent selection */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[9.5px] font-extrabold text-slate-400 dark:text-slate-400 uppercase tracking-wider truncate flex-1 min-w-0">
                    1. Warna Aksen & Tema Banner Terpadu
                  </span>
                  <span 
                    className="text-[9px] font-mono font-bold px-2 py-0.5 rounded-md border"
                    style={{ 
                      backgroundColor: effectiveSoftBg,
                      color: effectiveReadableAccent,
                      borderColor: effectiveSoftBorder
                    }}
                  >
                    {effectiveThemeColor.toUpperCase()}
                  </span>
                </div>

                {/* Preset Palettes */}
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 mb-3">
                  {THEME_PRESETS.map((p) => {
                    const isSelected = effectiveThemeColor.toLowerCase() === p.hex.toLowerCase();
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSettings({ ...settings, themeColor: 'custom', customAccentColor: p.hex })}
                        className={`p-2 rounded-xl border text-center transition flex flex-col items-center gap-1 select-none focus:outline-none cursor-pointer ${
                          isSelected 
                            ? 'border-slate-900 bg-white dark:border-slate-100 dark:bg-slate-900/60 font-bold shadow-xs scale-102' 
                            : 'border-slate-100 dark:border-slate-900 hover:border-slate-200 dark:hover:border-slate-800 bg-white dark:bg-slate-900'
                        }`}
                        title={p.label}
                      >
                        <span 
                          className="w-5 h-5 rounded-full shadow-xs block relative border border-black/10 shrink-0"
                          style={{ backgroundColor: p.hex }}
                        >
                          {isSelected && (
                            <span 
                              className="absolute inset-0 flex items-center justify-center font-black text-[10px]"
                              style={{ color: getThemeContrastColor(p.hex) }}
                            >
                              ✓
                            </span>
                          )}
                        </span>
                        <span className="text-[9.5px] text-slate-800 dark:text-slate-200 font-medium truncate w-full">
                          {p.label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Color Picker & Hex Input */}
                <div className="p-3 bg-white dark:bg-slate-900/80 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div 
                      className="relative w-9 h-9 rounded-xl overflow-hidden border-2 border-slate-200 dark:border-slate-700 shadow-xs shrink-0 cursor-pointer group"
                      style={{ backgroundColor: effectiveThemeColor }}
                      title="Klik untuk memilih warna via Color Picker"
                    >
                      <input 
                        type="color" 
                        value={effectiveThemeColor}
                        onChange={(e) => setSettings({ ...settings, themeColor: 'custom', customAccentColor: e.target.value })}
                        className="absolute -top-3 -left-3 w-16 h-16 cursor-pointer opacity-0"
                      />
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none group-hover:scale-110 transition-transform">
                        <Palette className="w-4 h-4" style={{ color: effectiveContrastColor }} />
                      </div>
                    </div>
                    <div>
                      <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200 block">Pilih Sendiri / Kode Warna</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 self-end sm:self-center">
                    <span className="text-xs font-mono font-black text-slate-400">#</span>
                    <input 
                      type="text" 
                      value={effectiveThemeColor.replace('#', '')}
                      onChange={(e) => {
                        const raw = e.target.value.trim().replace(/[^0-9a-fA-F]/g, '');
                        const hex = raw ? `#${raw}` : '#FF7777';
                        setSettings({ ...settings, themeColor: 'custom', customAccentColor: hex });
                      }}
                      className="w-24 px-2.5 py-1.5 text-xs font-mono font-bold uppercase rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-center"
                      placeholder="FF7777"
                      maxLength={6}
                    />
                  </div>
                </div>
              </div>

              {/* Font Style Scheme */}
              <div>
                <span className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 block mb-2 uppercase tracking-widest">2. Tipografi Utama</span>
                <div className="relative">
                  <select 
                    value={(settings.fontStyle === 'instagram' || settings.fontStyle === 'sans' || settings.fontStyle === 'jakarta' || settings.fontStyle === 'sfpro') ? 'instagram' : settings.fontStyle === 'ios' ? 'spotify' : (settings.fontStyle === 'iceberg' || settings.fontStyle === 'pixel' || settings.fontStyle === 'slabo' || settings.fontStyle === 'rye' || settings.fontStyle === 'pompiere' || settings.fontStyle === 'flamenco' || settings.fontStyle === 'playwrite' || settings.fontStyle === 'manrope') ? 'manrope' : (settings.fontStyle === 'badscript' || settings.fontStyle === 'neobrutalism' || settings.fontStyle === 'architect') ? 'petit' : settings.fontStyle}
                    onChange={(e) => setSettings({ ...settings, fontStyle: e.target.value as FontStyle })}
                    className="w-full p-3 pr-10 appearance-none rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-slate-400 dark:focus:border-slate-600 transition cursor-pointer"
                  >
                    <option value="instagram">Font A</option>
                    <option value="spotify">Font B</option>
                    <option value="grotesk">Font C</option>
                    <option value="petit">Font D</option>
                    <option value="manrope">Font E</option>
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-slate-500">
                    <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                  </div>
                </div>
              </div>

              {/* UI Style Scheme */}
              <div>
                <span className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 block mb-2 uppercase tracking-widest">3. Gaya Visual UI</span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'modern', label: 'Modern Slate', desc: 'Sederhana & Elegan' },
                    { id: 'minimal', label: 'Minimalist', desc: 'Tanpa Pembatas' },
                    { id: 'glass', label: 'Glassmorphic', desc: 'Liquid Frosted Glass' },
                    { id: 'clay', label: 'Claymorphism', desc: 'Clay 3D Timbul' }
                  ].map((s) => {
                    const isActive = settings.uiStyle === s.id;
                    return (
                      <button
                        key={s.id}
                        onClick={() => setSettings({ ...settings, uiStyle: s.id as UIStyle })}
                        className={`p-3 rounded-xl border text-left transition select-none focus:outline-none relative overflow-hidden ${
                          isActive 
                            ? (s.id === 'clay'
                                ? 'clay-panel border-indigo-500 font-bold shadow-md'
                                : s.id === 'glass' 
                                  ? 'glass-panel border-indigo-500/80 font-bold shadow-md' 
                                  : 'border-slate-900 bg-white dark:border-slate-100 dark:bg-slate-900/60 font-bold shadow-sm')
                            : (s.id === 'clay'
                                ? 'clay-button border-slate-200 dark:border-slate-800'
                                : 'border-slate-100 dark:border-slate-900 hover:border-slate-200 dark:hover:border-slate-800 bg-white dark:bg-slate-900')
                        }`}
                      >
                        {s.id === 'glass' && (
                          <div className="absolute -right-2 -bottom-2 w-10 h-10 bg-gradient-to-br from-indigo-500/40 via-pink-400/30 to-cyan-400/40 rounded-full blur-md pointer-events-none" />
                        )}
                        {s.id === 'clay' && (
                          <div className="absolute -right-2 -bottom-2 w-8 h-8 rounded-full bg-indigo-500/15 pointer-events-none blur-xs" />
                        )}
                        <span className="font-bold text-xs text-slate-900 dark:text-white block relative z-10">{s.label}</span>
                        <span className="text-[9px] text-slate-400 dark:text-slate-500 font-medium mt-0.5 block relative z-10">{s.desc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Card border style */}
              <div>
                <span className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 block mb-2 uppercase tracking-widest">4. Gaya Kartu &amp; Border</span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    { id: 'flat', label: 'Rata (Flat)', desc: 'Sederhana' },
                    { id: 'bordered', label: 'Garis Tipis', desc: 'Batas Halus' },
                    { id: 'shadowed', label: 'Bayangan', desc: 'Efek Kedalaman' }
                  ].map((c) => {
                    const isActive = settings.cardStyle === c.id;
                    return (
                      <button
                        key={c.id}
                        onClick={() => setSettings({ ...settings, cardStyle: c.id as CardStyle })}
                        className={`p-3 rounded-xl border text-left transition select-none focus:outline-none ${
                          isActive 
                            ? 'border-slate-900 bg-white dark:border-slate-100 dark:bg-slate-900/60 font-bold shadow-sm' 
                            : 'border-slate-100 dark:border-slate-900 hover:border-slate-200 dark:hover:border-slate-800 bg-white dark:bg-slate-900'
                        }`}
                      >
                        <span className="font-bold text-xs text-slate-900 dark:text-white block">{c.label}</span>
                        <span className="text-[9px] text-slate-400 dark:text-slate-500 font-medium mt-0.5 block">{c.desc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Card radius style */}
              <div>
                <span className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 block mb-2 uppercase tracking-widest">5. Sudut Kartu (Radius)</span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    { id: 'sharp', label: 'Tajam', desc: 'Kotak' },
                    { id: 'rounded', label: 'Bulat', desc: 'Standar' },
                    { id: 'extra', label: 'Ekstra', desc: 'Sangat Bulat' }
                  ].map((c) => {
                    const isActive = settings.cardRadius === c.id;
                    return (
                      <button
                        key={c.id}
                        onClick={() => setSettings({ ...settings, cardRadius: c.id as CardRadius })}
                        className={`p-3 rounded-xl border text-left transition select-none focus:outline-none ${
                          isActive 
                            ? 'border-slate-900 bg-white dark:border-slate-100 dark:bg-slate-900/60 font-bold shadow-sm' 
                            : 'border-slate-100 dark:border-slate-900 hover:border-slate-200 dark:hover:border-slate-800 bg-white dark:bg-slate-900'
                        }`}
                      >
                        <span className="font-bold text-xs text-slate-900 dark:text-white block">{c.label}</span>
                        <span className="text-[9px] text-slate-400 dark:text-slate-500 font-medium mt-0.5 block">{c.desc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Table Row Spacing density */}
              <div>
                <span className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 block mb-2 uppercase tracking-widest">6. Kerapatan Tabel / List</span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    { id: 'compact', label: 'Kompak', desc: 'Lebih Padat' },
                    { id: 'spacious', label: 'Longgar', desc: 'Lebih Rapi' },
                    { id: 'striped', label: 'Zebra', desc: 'Garis Selang-Seling' }
                  ].map((t) => {
                    const isActive = settings.tableStyle === t.id;
                    return (
                      <button
                        key={t.id}
                        onClick={() => setSettings({ ...settings, tableStyle: t.id as TableStyle })}
                        className={`p-3 rounded-xl border text-left transition select-none focus:outline-none ${
                          isActive 
                            ? 'border-slate-900 bg-white dark:border-slate-100 dark:bg-slate-900/60 font-bold shadow-sm' 
                            : 'border-slate-100 dark:border-slate-900 hover:border-slate-200 dark:hover:border-slate-800 bg-white dark:bg-slate-900'
                        }`}
                      >
                        <span className="font-bold text-xs text-slate-900 dark:text-white block">{t.label}</span>
                        <span className="text-[9px] text-slate-400 dark:text-slate-500 font-medium mt-0.5 block">{t.desc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-100 dark:border-slate-900 flex justify-end bg-white dark:bg-slate-950">
              <button
                onClick={() => setShowSettingsModal(false)}
                className={`w-full py-2.5 text-xs font-bold rounded-xl transition ${settings.themeColor === 'custom' ? '' : getAccentBg()}`}
                style={settings.themeColor === 'custom' ? { backgroundColor: getAccentColorHex(), color: effectiveContrastColor, border: effectiveSurfaceBorder } : undefined}
              >
                Terapkan Perubahan Tampilan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cool Scroll to Top Button */}
      {showScrollTop && (
        <button
          type="button"
          onClick={handleScrollToTop}
          className={getScrollTopClasses()}
          style={settings.themeColor === 'custom' ? { backgroundColor: getAccentColorHex(), color: effectiveContrastColor } : undefined}
          title="Scroll Ke Atas"
        >
          <ArrowUp className="w-4 h-4 stroke-[2.5] transition-transform duration-300 group-hover:-translate-y-0.5" />
          <span className="text-[8px] font-black tracking-widest uppercase mt-0.5 transition-transform duration-300 group-hover:scale-110 leading-none">
            TOP
          </span>
        </button>
      )}

    </div>
  );
}
