import { useState, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import * as idbKeyval from 'idb-keyval';
import {
  Palette, Type, LayoutGrid, Table2, Bell, Smartphone, Gauge, HardDrive,
  ShieldCheck, Accessibility, Wand2, Info, RotateCcw, ChevronDown,
  Sun, Moon, MonitorSmartphone, ChevronUp, ArrowUp, ArrowDown, Loader2,
  Trash2, RefreshCw, Download, LogOut, KeyRound, Fingerprint, Volume2,
  Vibrate, CheckCircle2, AlertTriangle,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useThemeContext } from '../contexts/ThemeContext';
import {
  useSettingsStore, ACCENT_OPTIONS, AccentColor, FontSize, FontWeightPref, LineHeightPref, AnimSpeed,
} from '../store/useSettingsStore';
import { requestNotificationPermission, fireAppNotification, notificationsSupported } from '../lib/notifications';
import { syncQueue, getQueue } from '../lib/offlineQueue';
import ConfirmDialog from '../components/ConfirmDialog';
import type { Profile, ShowToast } from '../types';

interface PengaturanPageProps {
  profile: Profile | null;
  showToast: ShowToast;
  onLogoutAllDevices: () => void;
}

function Toggle({ checked, onChange, disabled }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors ${
        disabled ? 'opacity-40 cursor-not-allowed bg-slate-200' : checked ? 'bg-emerald-600' : 'bg-slate-200 dark:bg-slate-600'
      }`}
    >
      <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-6' : 'translate-x-1'}`} />
    </button>
  );
}

function SettingRow({ label, description, children }: { label: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{label}</p>
        {description && <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">{description}</p>}
      </div>
      <div className="flex-shrink-0">{children}</div>
    </div>
  );
}

function SegmentedControl<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="tab-switcher w-full">
      {options.map(opt => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`tab-btn ${value === opt.value ? 'tab-btn-active' : 'tab-btn-inactive'}`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

function ComingSoonBadge() {
  return <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 bg-slate-100 dark:bg-slate-700 dark:text-slate-400 px-2 py-0.5 rounded-full">Segera Hadir</span>;
}

interface SectionDef {
  id: string;
  icon: React.ElementType;
  title: string;
  subtitle: string;
}

const SECTIONS: SectionDef[] = [
  { id: 'tampilan', icon: Palette, title: 'Tampilan', subtitle: 'Tema, warna aksen & mode ringkas' },
  { id: 'font', icon: Type, title: 'Font & Teks', subtitle: 'Ukuran, ketebalan & jarak baris' },
  { id: 'dashboard', icon: LayoutGrid, title: 'Widget Dashboard', subtitle: 'Atur & urutkan tampilan beranda' },
  { id: 'tabel', icon: Table2, title: 'Tampilan Daftar', subtitle: 'Kepadatan tampilan daftar & tabel' },
  { id: 'notifikasi', icon: Bell, title: 'Notifikasi', subtitle: 'Suara, getar & kategori notifikasi' },
  { id: 'mobile', icon: Smartphone, title: 'Tampilan Mobile', subtitle: 'Navigasi bawah & umpan balik getar' },
  { id: 'performa', icon: Gauge, title: 'Performa', subtitle: 'Mode hemat data' },
  { id: 'penyimpanan', icon: HardDrive, title: 'Penyimpanan', subtitle: 'Cache, sinkronisasi & mode offline' },
  { id: 'keamanan', icon: ShieldCheck, title: 'Privasi & Keamanan', subtitle: 'Kata sandi & sesi perangkat' },
  { id: 'aksesibilitas', icon: Accessibility, title: 'Aksesibilitas', subtitle: 'Kontras tinggi & target sentuh besar' },
  { id: 'animasi', icon: Wand2, title: 'Kecepatan Animasi', subtitle: 'Atur kecepatan transisi & efek' },
  { id: 'tentang', icon: Info, title: 'Tentang & Reset', subtitle: 'Versi aplikasi & reset pengaturan' },
];

export default function PengaturanPage({ profile, showToast, onLogoutAllDevices }: PengaturanPageProps) {
  const [openSection, setOpenSection] = useState<string | null>('tampilan');
  const queryClient = useQueryClient();
  const { theme, setTheme } = useThemeContext();

  const settings = useSettingsStore();

  const toggleSection = (id: string) => setOpenSection(prev => (prev === id ? null : id));

  return (
    <div className="max-w-2xl mx-auto space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="card p-5 bg-gradient-to-br from-emerald-600 to-teal-700 text-white border-0">
        <h1 className="text-lg font-bold">Pengaturan Aplikasi</h1>
        <p className="text-sm text-emerald-100 mt-1">
          Preferensi ini bersifat personal — hanya berlaku untuk akun {profile?.nama_panggilan || profile?.nama_lengkap || 'Anda'} di perangkat ini.
        </p>
      </div>

      {SECTIONS.map(section => {
        const Icon = section.icon;
        const isOpen = openSection === section.id;
        return (
          <div key={section.id} className="card">
            <button
              onClick={() => toggleSection(section.id)}
              className="w-full flex items-center gap-3 p-4 text-left"
            >
              <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-900/30 rounded-xl flex items-center justify-center flex-shrink-0">
                <Icon className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-slate-800 dark:text-slate-100 text-sm">{section.title}</p>
                <p className="text-xs text-slate-400 truncate">{section.subtitle}</p>
              </div>
              {isOpen ? <ChevronUp className="w-4 h-4 text-slate-400 flex-shrink-0" /> : <ChevronDown className="w-4 h-4 text-slate-400 flex-shrink-0" />}
            </button>

            {isOpen && (
              <div className="px-4 pb-4 border-t border-slate-100 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-700">
                {section.id === 'tampilan' && (
                  <TampilanSection theme={theme} setTheme={setTheme} settings={settings} />
                )}
                {section.id === 'font' && <FontSection settings={settings} />}
                {section.id === 'dashboard' && <DashboardWidgetSection settings={settings} />}
                {section.id === 'tabel' && <TabelSection settings={settings} />}
                {section.id === 'notifikasi' && <NotifikasiSection settings={settings} showToast={showToast} />}
                {section.id === 'mobile' && <MobileSection settings={settings} showToast={showToast} />}
                {section.id === 'performa' && <PerformaSection settings={settings} />}
                {section.id === 'penyimpanan' && <PenyimpananSection showToast={showToast} queryClient={queryClient} settings={settings} />}
                {section.id === 'keamanan' && <KeamananSection profile={profile} showToast={showToast} onLogoutAllDevices={onLogoutAllDevices} />}
                {section.id === 'aksesibilitas' && <AksesibilitasSection settings={settings} />}
                {section.id === 'animasi' && <AnimasiSection settings={settings} />}
                {section.id === 'tentang' && <TentangSection settings={settings} showToast={showToast} />}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ============ TAMPILAN ============
function TampilanSection({ theme, setTheme, settings }: any) {
  return (
    <>
      <div className="py-3">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">Tema</p>
        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'light', label: 'Terang', icon: Sun },
            { id: 'dark', label: 'Gelap', icon: Moon },
            { id: 'system', label: 'Sistem', icon: MonitorSmartphone },
          ].map(opt => {
            const Icon = opt.icon;
            const active = theme === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => setTheme(opt.id)}
                className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border transition-all ${active ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400' : 'border-slate-200 dark:border-slate-600 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700'}`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-xs font-semibold">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="py-3">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">Warna Aksen</p>
        <div className="flex flex-wrap gap-3">
          {ACCENT_OPTIONS.map(opt => (
            <button
              key={opt.id}
              onClick={() => settings.setAccentColor(opt.id as AccentColor)}
              className="flex flex-col items-center gap-1"
              title={opt.label}
            >
              <span
                className={`w-9 h-9 rounded-full border-2 transition-all flex items-center justify-center ${settings.accentColor === opt.id ? 'border-slate-700 dark:border-white scale-110' : 'border-transparent'}`}
                style={{ backgroundColor: opt.hex }}
              >
                {settings.accentColor === opt.id && <CheckCircle2 className="w-4 h-4 text-white" />}
              </span>
            </button>
          ))}
        </div>
      </div>

      <SettingRow label="Mode Ringkas" description="Kurangi jarak antar elemen agar lebih banyak konten muat di layar">
        <Toggle checked={settings.compactMode} onChange={settings.setCompactMode} />
      </SettingRow>
    </>
  );
}

// ============ FONT & TEKS ============
function FontSection({ settings }: any) {
  const sizeOptions: { value: FontSize; label: string }[] = [
    { value: 'kecil', label: 'Kecil' },
    { value: 'sedang', label: 'Sedang' },
    { value: 'besar', label: 'Besar' },
    { value: 'sangat-besar', label: 'S. Besar' },
  ];
  const weightOptions: { value: FontWeightPref; label: string }[] = [
    { value: 'normal', label: 'Normal' },
    { value: 'sedang', label: 'Sedang' },
    { value: 'tebal', label: 'Tebal' },
  ];
  const lineOptions: { value: LineHeightPref; label: string }[] = [
    { value: 'rapat', label: 'Rapat' },
    { value: 'normal', label: 'Normal' },
    { value: 'renggang', label: 'Renggang' },
  ];

  return (
    <>
      <div className="py-3">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">Ukuran Font</p>
        <SegmentedControl value={settings.fontSize} options={sizeOptions} onChange={settings.setFontSize} />
      </div>
      <div className="py-3">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">Ketebalan Font</p>
        <SegmentedControl value={settings.fontWeight} options={weightOptions} onChange={settings.setFontWeight} />
      </div>
      <div className="py-3">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">Jarak Baris</p>
        <SegmentedControl value={settings.lineHeight} options={lineOptions} onChange={settings.setLineHeight} />
      </div>
      <div className="py-3">
        <p className="text-xs text-slate-400 mb-1.5">Pratinjau</p>
        <div className="bg-slate-50 dark:bg-slate-700 rounded-xl p-3 text-slate-700 dark:text-slate-200 text-sm">
          Ahlan wa sahlan, Ustaz. Ini adalah contoh tampilan teks sesuai pengaturan font Anda saat ini.
        </div>
      </div>
    </>
  );
}

// ============ DASHBOARD WIDGETS ============
function DashboardWidgetSection({ settings }: any) {
  const widgets = settings.dashboardWidgets;
  return (
    <div className="py-3 space-y-2">
      <p className="text-xs text-slate-400 mb-1">Aktifkan/nonaktifkan widget dan atur urutannya di halaman Beranda.</p>
      {widgets.map((w: any, idx: number) => (
        <div key={w.id} className="flex items-center gap-2 bg-slate-50 dark:bg-slate-700 rounded-xl p-2.5">
          <div className="flex flex-col">
            <button
              disabled={idx === 0}
              onClick={() => settings.moveDashboardWidget(w.id, 'up')}
              className="p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-25"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <button
              disabled={idx === widgets.length - 1}
              onClick={() => settings.moveDashboardWidget(w.id, 'down')}
              className="p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-25"
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
          </div>
          <span className="flex-1 text-sm font-medium text-slate-700 dark:text-slate-200">{w.label}</span>
          <Toggle checked={w.visible} onChange={(v) => settings.setDashboardWidgetVisible(w.id, v)} />
        </div>
      ))}
    </div>
  );
}

// ============ TABEL/DAFTAR ============
function TabelSection({ settings }: any) {
  return (
    <>
      <div className="py-3">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">Kepadatan Tampilan</p>
        <SegmentedControl
          value={settings.tableDensity}
          options={[{ value: 'nyaman', label: 'Nyaman' }, { value: 'kompak', label: 'Kompak' }]}
          onChange={settings.setTableDensity}
        />
      </div>
      <SettingRow label="Baris per Halaman" description="Memerlukan pembaruan pada halaman daftar terkait">
        <ComingSoonBadge />
      </SettingRow>
      <SettingRow label="Header Sticky" description="Memerlukan pembaruan pada halaman daftar terkait">
        <ComingSoonBadge />
      </SettingRow>
      <SettingRow label="Nomor Urut Otomatis" description="Memerlukan pembaruan pada halaman daftar terkait">
        <ComingSoonBadge />
      </SettingRow>
    </>
  );
}

// ============ NOTIFIKASI ============
function NotifikasiSection({ settings, showToast }: any) {
  const [requesting, setRequesting] = useState(false);

  const handleToggleEnabled = async (v: boolean) => {
    if (!v) {
      settings.setNotifEnabled(false);
      return;
    }
    if (!notificationsSupported()) {
      showToast('Perangkat/browser ini tidak mendukung notifikasi', 'error');
      return;
    }
    setRequesting(true);
    const perm = await requestNotificationPermission();
    setRequesting(false);
    if (perm === 'granted') {
      settings.setNotifEnabled(true);
      showToast('Notifikasi diaktifkan', 'success');
    } else {
      settings.setNotifEnabled(false);
      showToast('Izin notifikasi ditolak oleh browser/perangkat', 'error');
    }
  };

  const handleTest = () => {
    fireAppNotification({
      title: 'SIM KBM Ustaz',
      body: 'Ini adalah contoh notifikasi percobaan.',
      sound: settings.notifSound,
      vibrate: settings.notifVibrate,
    });
    showToast('Notifikasi percobaan dikirim', 'info');
  };

  const kategoriList: { key: 'pengumuman' | 'jadwal' | 'izin' | 'nilai'; label: string }[] = [
    { key: 'pengumuman', label: 'Pengumuman' },
    { key: 'jadwal', label: 'Perubahan Jadwal' },
    { key: 'izin', label: 'Pengajuan Izin' },
    { key: 'nilai', label: 'Nilai Masuk' },
  ];

  return (
    <>
      <SettingRow label="Aktifkan Notifikasi" description="Meminta izin notifikasi dari browser/perangkat">
        {requesting ? <Loader2 className="w-4 h-4 animate-spin text-emerald-600" /> : <Toggle checked={settings.notifEnabled} onChange={handleToggleEnabled} />}
      </SettingRow>
      <SettingRow label="Suara Notifikasi">
        <Toggle checked={settings.notifSound} onChange={settings.setNotifSound} disabled={!settings.notifEnabled} />
      </SettingRow>
      <SettingRow label="Getar Notifikasi">
        <Toggle checked={settings.notifVibrate} onChange={settings.setNotifVibrate} disabled={!settings.notifEnabled} />
      </SettingRow>
      <div className="py-3">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">Kategori Notifikasi</p>
        <div className="space-y-1">
          {kategoriList.map(k => (
            <SettingRow key={k.key} label={k.label}>
              <Toggle
                checked={settings.notifKategori[k.key]}
                onChange={(v) => settings.setNotifKategori(k.key, v)}
                disabled={!settings.notifEnabled}
              />
            </SettingRow>
          ))}
        </div>
        <p className="text-[11px] text-slate-400 mt-2">Kategori "Pengumuman" aktif secara langsung (real-time) dari lembaga. Kategori lainnya akan menyusul.</p>
      </div>
      <div className="py-3">
        <button onClick={handleTest} disabled={!settings.notifEnabled} className="btn-secondary text-sm w-full flex items-center justify-center gap-2 disabled:opacity-40">
          <Volume2 className="w-4 h-4" /> Kirim Notifikasi Percobaan
        </button>
      </div>
    </>
  );
}

// ============ MOBILE ============
function MobileSection({ settings, showToast }: any) {
  const testHaptic = () => {
    if ('vibrate' in navigator) {
      navigator.vibrate(180);
      showToast('Getar dikirim ke perangkat', 'info');
    } else {
      showToast('Perangkat ini tidak mendukung getaran', 'error');
    }
  };
  return (
    <>
      <SettingRow label="Tampilkan Label Navigasi Bawah" description="Sembunyikan teks label pada bar navigasi mobile">
        <Toggle checked={settings.bottomNavLabels} onChange={settings.setBottomNavLabels} />
      </SettingRow>
      <SettingRow label="Umpan Balik Getar" description="Getar singkat saat menekan tombol navigasi">
        <Toggle checked={settings.hapticFeedback} onChange={settings.setHapticFeedback} />
      </SettingRow>
      <div className="py-3">
        <button onClick={testHaptic} className="btn-secondary text-sm w-full flex items-center justify-center gap-2">
          <Vibrate className="w-4 h-4" /> Uji Getar
        </button>
      </div>
      <SettingRow label="Navigasi Geser (Swipe)" description="Geser antar halaman untuk berpindah tab">
        <ComingSoonBadge />
      </SettingRow>
    </>
  );
}

// ============ PERFORMA ============
function PerformaSection({ settings }: any) {
  return (
    <>
      <SettingRow label="Mode Hemat Data" description="Perbesar jeda pembaruan data otomatis & kurangi sinkronisasi latar belakang">
        <Toggle checked={settings.dataSaverMode} onChange={settings.setDataSaverMode} />
      </SettingRow>
      <p className="text-[11px] text-slate-400 py-2">
        Saat aktif, data yang sudah dimuat dianggap "segar" lebih lama sehingga aplikasi lebih jarang mengambil ulang data dari server — cocok untuk koneksi terbatas.
      </p>
    </>
  );
}

// ============ PENYIMPANAN ============
function PenyimpananSection({ showToast, queryClient, settings }: any) {
  const [estimate, setEstimate] = useState<{ usage: number; quota: number } | null>(null);
  const [loadingEstimate, setLoadingEstimate] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [pendingCount, setPendingCount] = useState<number | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const loadEstimate = async () => {
    setLoadingEstimate(true);
    try {
      if (navigator.storage?.estimate) {
        const est = await navigator.storage.estimate();
        setEstimate({ usage: est.usage || 0, quota: est.quota || 0 });
      } else {
        showToast('Perkiraan penyimpanan tidak didukung browser ini', 'error');
      }
      const queue = await getQueue();
      setPendingCount(queue.filter(m => m.status === 'pending' || m.status === 'failed').length);
    } finally {
      setLoadingEstimate(false);
    }
  };

  useState(() => { loadEstimate(); });

  const formatMB = (bytes: number) => (bytes / (1024 * 1024)).toFixed(1);

  const handleClearCache = async () => {
    setClearing(true);
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map(k => caches.delete(k)));
      }
      const regs = await navigator.serviceWorker?.getRegistrations?.();
      if (regs) await Promise.all(regs.map(r => r.update()));
      queryClient.clear();
      settings.setLastCacheClearedAt(new Date().toISOString());
      showToast('Cache berhasil dibersihkan. Memuat ulang...', 'success');
      setTimeout(() => window.location.reload(), 1200);
    } catch (e: any) {
      showToast(e?.message || 'Gagal membersihkan cache', 'error');
    } finally {
      setClearing(false);
    }
  };

  const handleResync = async () => {
    setSyncing(true);
    try {
      const result = await syncQueue(supabase, showToast);
      await queryClient.invalidateQueries();
      const queue = await getQueue();
      setPendingCount(queue.filter(m => m.status === 'pending' || m.status === 'failed').length);
      showToast(`Sinkronisasi selesai (${result.synced} berhasil, ${result.failed} gagal)`, result.failed > 0 ? 'error' : 'success');
    } catch (e: any) {
      showToast(e?.message || 'Gagal menyinkronkan data', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handleDownloadOffline = async () => {
    setDownloading(true);
    try {
      await queryClient.refetchQueries();
      showToast('Data terbaru telah diunduh untuk penggunaan offline', 'success');
    } catch (e: any) {
      showToast(e?.message || 'Gagal mengunduh data', 'error');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <>
      <div className="py-3">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">Penggunaan Penyimpanan</p>
        {loadingEstimate ? (
          <div className="flex items-center gap-2 text-sm text-slate-400"><Loader2 className="w-4 h-4 animate-spin" /> Menghitung...</div>
        ) : estimate ? (
          <div>
            <div className="w-full bg-slate-100 dark:bg-slate-700 h-2 rounded-full overflow-hidden mb-1.5">
              <div className="h-full bg-emerald-500" style={{ width: `${estimate.quota ? Math.min(100, (estimate.usage / estimate.quota) * 100) : 0}%` }} />
            </div>
            <p className="text-xs text-slate-500">{formatMB(estimate.usage)} MB terpakai dari {formatMB(estimate.quota)} MB tersedia</p>
          </div>
        ) : (
          <p className="text-xs text-slate-400">Tidak tersedia</p>
        )}
        {pendingCount !== null && pendingCount > 0 && (
          <p className="text-xs text-amber-600 mt-2 flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5" /> {pendingCount} data belum tersinkronisasi</p>
        )}
      </div>

      <div className="py-3 grid grid-cols-1 gap-2">
        <button onClick={handleResync} disabled={syncing} className="btn-secondary text-sm flex items-center justify-center gap-2">
          {syncing ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Sinkronkan Ulang
        </button>
        <button onClick={handleDownloadOffline} disabled={downloading} className="btn-secondary text-sm flex items-center justify-center gap-2">
          {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />} Unduh Data untuk Offline
        </button>
        <button onClick={() => setConfirmClear(true)} disabled={clearing} className="btn-danger text-sm flex items-center justify-center gap-2">
          {clearing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />} Bersihkan Cache
        </button>
      </div>
      {settings.lastCacheClearedAt && (
        <p className="text-[11px] text-slate-400">Terakhir dibersihkan: {new Date(settings.lastCacheClearedAt).toLocaleString('id-ID')}</p>
      )}

      <ConfirmDialog
        isOpen={confirmClear}
        onClose={() => setConfirmClear(false)}
        onConfirm={handleClearCache}
        title="Bersihkan Cache?"
        message="Aplikasi akan memuat ulang seluruh data dari server. Data yang belum tersinkronisasi tetap aman, namun proses ini membutuhkan koneksi internet."
        confirmText="Bersihkan"
        variant="warning"
      />
    </>
  );
}

// ============ KEAMANAN ============
function KeamananSection({ profile, showToast, onLogoutAllDevices }: any) {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmLogoutAll, setConfirmLogoutAll] = useState(false);

  const deviceInfo = useMemo(() => {
    const ua = navigator.userAgent;
    const isMobile = /Mobi|Android|iPhone|iPad/.test(ua);
    let os = 'Tidak diketahui';
    if (/Android/.test(ua)) os = 'Android';
    else if (/iPhone|iPad|iPod/.test(ua)) os = 'iOS';
    else if (/Windows/.test(ua)) os = 'Windows';
    else if (/Mac OS/.test(ua)) os = 'macOS';
    else if (/Linux/.test(ua)) os = 'Linux';
    let browser = 'Browser';
    if (/Chrome/.test(ua) && !/Edg/.test(ua)) browser = 'Chrome';
    else if (/Safari/.test(ua) && !/Chrome/.test(ua)) browser = 'Safari';
    else if (/Firefox/.test(ua)) browser = 'Firefox';
    else if (/Edg/.test(ua)) browser = 'Edge';
    return { os, browser, isMobile };
  }, []);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast('Kata sandi minimal 6 karakter', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('Konfirmasi kata sandi tidak cocok', 'error');
      return;
    }
    setSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      showToast('Kata sandi berhasil diperbarui', 'success');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      showToast(err.message || 'Gagal memperbarui kata sandi', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <form onSubmit={handleChangePassword} className="py-3 space-y-3">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">Ganti Kata Sandi</p>
        <input
          type="password"
          value={newPassword}
          onChange={e => setNewPassword(e.target.value)}
          placeholder="Kata sandi baru (min. 6 karakter)"
          className="input-field"
          minLength={6}
          required
        />
        <input
          type="password"
          value={confirmPassword}
          onChange={e => setConfirmPassword(e.target.value)}
          placeholder="Ulangi kata sandi baru"
          className="input-field"
          minLength={6}
          required
        />
        <button type="submit" disabled={saving} className="btn-primary text-sm w-full flex items-center justify-center gap-2 disabled:opacity-60">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />} Perbarui Kata Sandi
        </button>
      </form>

      <SettingRow label="PIN Aplikasi" description="Kunci layar dengan PIN tambahan">
        <ComingSoonBadge />
      </SettingRow>
      <SettingRow label="Login Biometrik" description="Sidik jari / Face ID">
        <div className="flex items-center gap-2">
          <Fingerprint className="w-4 h-4 text-slate-300" />
          <ComingSoonBadge />
        </div>
      </SettingRow>

      <div className="py-3">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">Perangkat Ini</p>
        <div className="bg-slate-50 dark:bg-slate-700 rounded-xl p-3 text-sm text-slate-600 dark:text-slate-300">
          <p>{deviceInfo.browser} • {deviceInfo.os} ({deviceInfo.isMobile ? 'Mobile' : 'Desktop'})</p>
          <p className="text-xs text-slate-400 mt-1">Login terakhir: {profile?.updated_at ? new Date(profile.updated_at).toLocaleString('id-ID') : '-'}</p>
        </div>
        <p className="text-[11px] text-slate-400 mt-2">Daftar seluruh perangkat aktif secara rinci belum tersedia — gunakan "Keluar dari Semua Perangkat" jika mencurigai akun diakses dari perangkat lain.</p>
      </div>

      <div className="py-3">
        <button onClick={() => setConfirmLogoutAll(true)} className="btn-danger text-sm w-full flex items-center justify-center gap-2">
          <LogOut className="w-4 h-4" /> Keluar dari Semua Perangkat
        </button>
      </div>

      <ConfirmDialog
        isOpen={confirmLogoutAll}
        onClose={() => setConfirmLogoutAll(false)}
        onConfirm={onLogoutAllDevices}
        title="Keluar dari Semua Perangkat?"
        message="Anda dan semua sesi login lain untuk akun ini (di perangkat manapun) akan langsung keluar dan perlu login ulang."
        confirmText="Keluar Semua"
        variant="danger"
      />
    </>
  );
}

// ============ AKSESIBILITAS ============
function AksesibilitasSection({ settings }: any) {
  return (
    <>
      <SettingRow label="Kontras Tinggi" description="Perkuat kontras warna teks & border">
        <Toggle checked={settings.highContrast} onChange={settings.setHighContrast} />
      </SettingRow>
      <SettingRow label="Target Sentuh Lebih Besar" description="Perbesar area tombol agar lebih mudah ditekan">
        <Toggle checked={settings.largerTouchTargets} onChange={settings.setLargerTouchTargets} />
      </SettingRow>
      <SettingRow label="Kurangi Gerakan/Animasi" description="Nonaktifkan seluruh animasi & transisi">
        <Toggle checked={settings.reduceMotion} onChange={settings.setReduceMotion} />
      </SettingRow>
    </>
  );
}

// ============ ANIMASI ============
function AnimasiSection({ settings }: any) {
  const options: { value: AnimSpeed; label: string }[] = [
    { value: 'tanpa', label: 'Tanpa' },
    { value: 'cepat', label: 'Cepat' },
    { value: 'normal', label: 'Normal' },
    { value: 'lambat', label: 'Lambat' },
  ];
  return (
    <div className="py-3">
      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">Kecepatan Animasi</p>
      <SegmentedControl value={settings.animSpeed} options={options} onChange={settings.setAnimSpeed} />
      {settings.reduceMotion && (
        <p className="text-[11px] text-amber-600 mt-2">Aksesibilitas "Kurangi Gerakan" aktif — seluruh animasi dinonaktifkan terlepas dari pengaturan ini.</p>
      )}
    </div>
  );
}

// ============ TENTANG & RESET ============
function TentangSection({ settings, showToast }: any) {
  const [confirmReset, setConfirmReset] = useState(false);

  const handleReset = () => {
    settings.resetSettings();
    showToast('Pengaturan aplikasi telah dikembalikan ke default', 'success');
  };

  return (
    <>
      <div className="py-3 text-sm text-slate-600 dark:text-slate-300 space-y-1">
        <p><span className="font-semibold">SIM KBM Ustaz</span> — V2.0 Multi-Tenant</p>
        <p className="text-xs text-slate-400">Preferensi tersimpan di perangkat ini menggunakan penyimpanan lokal browser.</p>
      </div>
      <div className="py-3">
        <button onClick={() => setConfirmReset(true)} className="btn-secondary text-sm w-full flex items-center justify-center gap-2">
          <RotateCcw className="w-4 h-4" /> Reset Pengaturan ke Default
        </button>
      </div>

      <ConfirmDialog
        isOpen={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={handleReset}
        title="Reset Pengaturan?"
        message="Semua preferensi tampilan, notifikasi, dan aksesibilitas Anda akan dikembalikan ke pengaturan bawaan aplikasi. Data akademik Anda (nilai, jurnal, absensi, dll) tidak akan terpengaruh."
        confirmText="Reset"
        variant="warning"
      />
    </>
  );
}
