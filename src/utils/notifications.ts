import { sound } from './sound';

export type NotificationPermissionState = 'default' | 'granted' | 'denied' | 'unsupported';

export const getNotificationPermission = (): NotificationPermissionState => {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
};

export const requestBrowserNotificationPermission = async (): Promise<boolean> => {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  try {
    const result = await Notification.requestPermission();
    return result === 'granted';
  } catch {
    return false;
  }
};

export const triggerSystemNotification = async (
  title: string,
  body: string,
  options?: {
    icon?: string;
    image?: string;
    tag?: string;
    tab?: string;
    choreId?: string;
  }
): Promise<void> => {
  sound.playNotificationDing();

  if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') {
    return;
  }

  const notifOptions: NotificationOptions & {
    image?: string;
    renotify?: boolean;
    vibrate?: number[];
    data?: Record<string, string | undefined>;
  } = {
    body,
    icon: options?.icon || '/assets/images/cj_official_logo.png',
    badge: '/pwa-192x192.png',
    tag: options?.tag || 'cj-chore-tracker',
    renotify: true,
    vibrate: [200, 100, 200],
    data: {
      tab: options?.tab || 'proofs',
      choreId: options?.choreId,
    },
  };

  if (options?.image) {
    notifOptions.image = options.image;
  }

  // Android Chrome and mobile PWAs require ServiceWorkerRegistration.showNotification()
  // because `new Notification(...)` throws TypeError: Illegal constructor on mobile.
  if ('serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.ready;
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, notifOptions);
        return;
      }
    } catch {
      // Fallback to window Notification below
    }
  }

  try {
    new Notification(title, notifOptions);
  } catch {
    // Graceful fallback when running in restricted iframe contexts
  }
};
