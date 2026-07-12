import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useSettingsStore, AccentColor } from '../store/useSettingsStore';

const ACCENT_PALETTES: Record<AccentColor, Record<'50' | '100' | '300' | '500' | '600' | '700' | '900', string>> = {
  emerald: { '50': '#ecfdf5', '100': '#d1fae5', '300': '#6ee7b7', '500': '#10b981', '600': '#059669', '700': '#047857', '900': '#064e3b' },
  sky: { '50': '#f0f9ff', '100': '#e0f2fe', '300': '#7dd3fc', '500': '#0ea5e9', '600': '#0284c7', '700': '#0369a1', '900': '#0c4a6e' },
  violet: { '50': '#f5f3ff', '100': '#ede9fe', '300': '#c4b5fd', '500': '#8b5cf6', '600': '#7c3aed', '700': '#6d28d9', '900': '#4c1d95' },
  amber: { '50': '#fffbeb', '100': '#fef3c7', '300': '#fcd34d', '500': '#f59e0b', '600': '#d97706', '700': '#b45309', '900': '#78350f' },
  rose: { '50': '#fff1f2', '100': '#ffe4e6', '300': '#fda4af', '500': '#f43f5e', '600': '#e11d48', '700': '#be123c', '900': '#881337' },
  teal: { '50': '#f0fdfa', '100': '#ccfbf1', '300': '#5eead4', '500': '#14b8a6', '600': '#0d9488', '700': '#0f766e', '900': '#134e4a' },
};

const FONT_SCALE: Record<string, number> = { kecil: 0.9, sedang: 1, besar: 1.1, 'sangat-besar': 1.25 };
const FONT_WEIGHT: Record<string, string> = { normal: '400', sedang: '500', tebal: '600' };
const LINE_HEIGHT: Record<string, string> = { rapat: '1.35', normal: '1.5', renggang: '1.75' };

/**
 * Menerapkan preferensi tampilan personal (Pengaturan Aplikasi) secara nyata
 * ke seluruh aplikasi melalui CSS variables & data-attributes pada elemen
 * <html>. Dipasang sekali di root App agar berlaku di semua halaman, bukan
 * hanya di halaman Pengaturan itu sendiri.
 */
export function useApplySettings() {
  const accentColor = useSettingsStore(s => s.accentColor);
  const compactMode = useSettingsStore(s => s.compactMode);
  const fontSize = useSettingsStore(s => s.fontSize);
  const fontWeight = useSettingsStore(s => s.fontWeight);
  const lineHeight = useSettingsStore(s => s.lineHeight);
  const highContrast = useSettingsStore(s => s.highContrast);
  const largerTouchTargets = useSettingsStore(s => s.largerTouchTargets);
  const reduceMotion = useSettingsStore(s => s.reduceMotion);
  const animSpeed = useSettingsStore(s => s.animSpeed);
  const tableDensity = useSettingsStore(s => s.tableDensity);
  const dataSaverMode = useSettingsStore(s => s.dataSaverMode);
  const queryClient = useQueryClient();

  useEffect(() => {
    const root = document.documentElement;
    const palette = ACCENT_PALETTES[accentColor] || ACCENT_PALETTES.emerald;
    Object.entries(palette).forEach(([shade, hex]) => {
      root.style.setProperty(`--accent-${shade}`, hex);
    });
  }, [accentColor]);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--app-font-scale', String(FONT_SCALE[fontSize] ?? 1));
    root.style.setProperty('--app-font-weight', FONT_WEIGHT[fontWeight] ?? '400');
    root.style.setProperty('--app-line-height', LINE_HEIGHT[lineHeight] ?? '1.5');
  }, [fontSize, fontWeight, lineHeight]);

  useEffect(() => {
    document.documentElement.setAttribute('data-compact', compactMode ? 'true' : 'false');
  }, [compactMode]);

  useEffect(() => {
    document.documentElement.setAttribute('data-contrast', highContrast ? 'true' : 'false');
  }, [highContrast]);

  useEffect(() => {
    document.documentElement.setAttribute('data-large-touch', largerTouchTargets ? 'true' : 'false');
  }, [largerTouchTargets]);

  useEffect(() => {
    // "Tanpa animasi" pada preferensi animasi ATAU toggle aksesibilitas
    // "kurangi gerakan" — keduanya menonaktifkan animasi secara nyata.
    const effective = reduceMotion ? 'tanpa' : animSpeed;
    document.documentElement.setAttribute('data-anim', effective);
  }, [animSpeed, reduceMotion]);

  useEffect(() => {
    document.documentElement.setAttribute('data-table-density', tableDensity);
  }, [tableDensity]);

  useEffect(() => {
    // Mode Hemat Data: perbesar staleTime & matikan refetch otomatis saat
    // fokus jendela, sehingga aplikasi lebih jarang mengambil ulang data.
    const current = queryClient.getDefaultOptions();
    queryClient.setDefaultOptions({
      ...current,
      queries: {
        ...current.queries,
        staleTime: dataSaverMode ? 30 * 60 * 1000 : 5 * 60 * 1000,
        refetchOnWindowFocus: !dataSaverMode,
      },
    });
  }, [dataSaverMode, queryClient]);
}
