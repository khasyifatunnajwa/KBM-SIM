import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// Preferensi personal (per-akun, tersimpan lokal di perangkat) — terpisah dari
// `Pengaturan`/`PengaturanTampilan` di types/index.ts yang merupakan
// pengaturan tingkat lembaga/organisasi.

export type AccentColor = 'emerald' | 'sky' | 'violet' | 'amber' | 'rose' | 'teal';
export type FontSize = 'kecil' | 'sedang' | 'besar' | 'sangat-besar';
export type FontWeightPref = 'normal' | 'sedang' | 'tebal';
export type LineHeightPref = 'rapat' | 'normal' | 'renggang';
export type AnimSpeed = 'tanpa' | 'cepat' | 'normal' | 'lambat';

export interface DashboardWidgetPref {
  id: string;
  label: string;
  visible: boolean;
}

export const DEFAULT_DASHBOARD_WIDGETS: DashboardWidgetPref[] = [
  { id: 'quick-stats', label: 'Statistik Cepat', visible: true },
  { id: 'quick-actions', label: 'Aksi Cepat', visible: true },
  { id: 'absensi-stats', label: 'Statistik Kehadiran Hari Ini', visible: true },
  { id: 'jadwal-hari-ini', label: 'Jadwal Hari Ini', visible: true },
  { id: 'jurnal-agenda', label: 'Jurnal Terakhir & Agenda', visible: true },
  { id: 'catatan-guru', label: 'Catatan Guru', visible: true },
  { id: 'pengumuman', label: 'Pengumuman', visible: true },
];

export const ACCENT_OPTIONS: { id: AccentColor; label: string; hex: string }[] = [
  { id: 'emerald', label: 'Emerald', hex: '#059669' },
  { id: 'sky', label: 'Biru Langit', hex: '#0284c7' },
  { id: 'violet', label: 'Ungu', hex: '#7c3aed' },
  { id: 'amber', label: 'Oranye', hex: '#d97706' },
  { id: 'rose', label: 'Merah Muda', hex: '#e11d48' },
  { id: 'teal', label: 'Teal', hex: '#0d9488' },
];

interface NotifKategori {
  pengumuman: boolean;
  jadwal: boolean;
  izin: boolean;
  nilai: boolean;
}

interface SettingsState {
  // Tampilan
  accentColor: AccentColor;
  compactMode: boolean;

  // Font & Teks
  fontSize: FontSize;
  fontWeight: FontWeightPref;
  lineHeight: LineHeightPref;

  // Dashboard
  dashboardWidgets: DashboardWidgetPref[];

  // Tampilan Daftar/Tabel
  tableDensity: 'nyaman' | 'kompak';

  // Notifikasi
  notifEnabled: boolean;
  notifSound: boolean;
  notifVibrate: boolean;
  notifKategori: NotifKategori;

  // Tampilan Mobile
  bottomNavLabels: boolean;
  hapticFeedback: boolean;

  // Performa
  dataSaverMode: boolean;

  // Aksesibilitas
  highContrast: boolean;
  largerTouchTargets: boolean;
  reduceMotion: boolean;

  // Animasi
  animSpeed: AnimSpeed;

  // Meta
  lastCacheClearedAt: string | null;

  // Actions
  setAccentColor: (v: AccentColor) => void;
  setCompactMode: (v: boolean) => void;
  setFontSize: (v: FontSize) => void;
  setFontWeight: (v: FontWeightPref) => void;
  setLineHeight: (v: LineHeightPref) => void;
  setDashboardWidgetVisible: (id: string, visible: boolean) => void;
  moveDashboardWidget: (id: string, direction: 'up' | 'down') => void;
  setTableDensity: (v: 'nyaman' | 'kompak') => void;
  setNotifEnabled: (v: boolean) => void;
  setNotifSound: (v: boolean) => void;
  setNotifVibrate: (v: boolean) => void;
  setNotifKategori: (key: keyof NotifKategori, v: boolean) => void;
  setBottomNavLabels: (v: boolean) => void;
  setHapticFeedback: (v: boolean) => void;
  setDataSaverMode: (v: boolean) => void;
  setHighContrast: (v: boolean) => void;
  setLargerTouchTargets: (v: boolean) => void;
  setReduceMotion: (v: boolean) => void;
  setAnimSpeed: (v: AnimSpeed) => void;
  setLastCacheClearedAt: (v: string) => void;
  resetSettings: () => void;
}

const DEFAULTS = {
  accentColor: 'emerald' as AccentColor,
  compactMode: false,
  fontSize: 'sedang' as FontSize,
  fontWeight: 'normal' as FontWeightPref,
  lineHeight: 'normal' as LineHeightPref,
  dashboardWidgets: DEFAULT_DASHBOARD_WIDGETS,
  tableDensity: 'nyaman' as const,
  notifEnabled: false,
  notifSound: true,
  notifVibrate: true,
  notifKategori: { pengumuman: true, jadwal: true, izin: true, nilai: true },
  bottomNavLabels: true,
  hapticFeedback: true,
  dataSaverMode: false,
  highContrast: false,
  largerTouchTargets: false,
  reduceMotion: false,
  animSpeed: 'normal' as AnimSpeed,
  lastCacheClearedAt: null as string | null,
};

// Pastikan widget baru yang ditambahkan pada versi aplikasi berikutnya tetap
// muncul untuk pengguna yang sudah punya preferensi tersimpan sebelumnya.
function mergeWidgets(stored: DashboardWidgetPref[] | undefined): DashboardWidgetPref[] {
  if (!stored || stored.length === 0) return DEFAULT_DASHBOARD_WIDGETS;
  const storedIds = new Set(stored.map(w => w.id));
  const missing = DEFAULT_DASHBOARD_WIDGETS.filter(w => !storedIds.has(w.id));
  return [...stored, ...missing];
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      ...DEFAULTS,

      setAccentColor: (v) => set({ accentColor: v }),
      setCompactMode: (v) => set({ compactMode: v }),
      setFontSize: (v) => set({ fontSize: v }),
      setFontWeight: (v) => set({ fontWeight: v }),
      setLineHeight: (v) => set({ lineHeight: v }),

      setDashboardWidgetVisible: (id, visible) => set({
        dashboardWidgets: get().dashboardWidgets.map(w => w.id === id ? { ...w, visible } : w),
      }),
      moveDashboardWidget: (id, direction) => {
        const list = [...get().dashboardWidgets];
        const idx = list.findIndex(w => w.id === id);
        if (idx === -1) return;
        const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (targetIdx < 0 || targetIdx >= list.length) return;
        [list[idx], list[targetIdx]] = [list[targetIdx], list[idx]];
        set({ dashboardWidgets: list });
      },

      setTableDensity: (v) => set({ tableDensity: v }),

      setNotifEnabled: (v) => set({ notifEnabled: v }),
      setNotifSound: (v) => set({ notifSound: v }),
      setNotifVibrate: (v) => set({ notifVibrate: v }),
      setNotifKategori: (key, v) => set({ notifKategori: { ...get().notifKategori, [key]: v } }),

      setBottomNavLabels: (v) => set({ bottomNavLabels: v }),
      setHapticFeedback: (v) => set({ hapticFeedback: v }),

      setDataSaverMode: (v) => set({ dataSaverMode: v }),

      setHighContrast: (v) => set({ highContrast: v }),
      setLargerTouchTargets: (v) => set({ largerTouchTargets: v }),
      setReduceMotion: (v) => set({ reduceMotion: v }),

      setAnimSpeed: (v) => set({ animSpeed: v }),

      setLastCacheClearedAt: (v) => set({ lastCacheClearedAt: v }),

      resetSettings: () => set({ ...DEFAULTS }),
    }),
    {
      name: 'simkbm-pengaturan-pribadi',
      version: 1,
      merge: (persisted, current) => {
        const p = (persisted as Partial<SettingsState>) || {};
        return {
          ...current,
          ...p,
          dashboardWidgets: mergeWidgets(p.dashboardWidgets),
          notifKategori: { ...current.notifKategori, ...(p.notifKategori || {}) },
        };
      },
    }
  )
);
