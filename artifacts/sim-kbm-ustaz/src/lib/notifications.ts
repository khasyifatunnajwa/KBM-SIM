// Utilitas notifikasi nyata (bukan simulasi): memakai Notification API browser,
// Web Audio API untuk nada, dan Vibration API untuk getar.

export function notificationsSupported() {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!notificationsSupported()) return 'denied';
  if (Notification.permission === 'granted' || Notification.permission === 'denied') {
    return Notification.permission;
  }
  return Notification.requestPermission();
}

/** Bunyikan nada notifikasi singkat memakai Web Audio API (tanpa file audio). */
export function playNotificationSound() {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
    osc.onended = () => ctx.close();
  } catch {
    // Web Audio tidak tersedia — abaikan secara diam-diam
  }
}

export function vibrateDevice(pattern: number | number[] = 180) {
  try {
    if ('vibrate' in navigator) navigator.vibrate(pattern);
  } catch {
    // tidak didukung — abaikan
  }
}

export function fireAppNotification(opts: { title: string; body?: string; sound?: boolean; vibrate?: boolean }) {
  if (opts.sound) playNotificationSound();
  if (opts.vibrate) vibrateDevice();
  if (notificationsSupported() && Notification.permission === 'granted') {
    try {
      new Notification(opts.title, {
        body: opts.body,
        icon: '/icon/192x192.png',
        badge: '/icon/192x192.png',
      });
    } catch {
      // beberapa browser mobile tidak mengizinkan `new Notification` langsung
      // di luar service worker — nada & getar di atas tetap memberi umpan balik.
    }
  }
}
