import type { VpnSystemProxy } from '@internxt/drive-desktop-core/build/backend';
import type { SavedProxySettingsStore } from '../../vpn.types';
import { createGnomeSystemProxy } from './gnome/create-gnome-system-proxy';
import { createKdeSystemProxy } from './kde/create-kde-system-proxy';

/** Plasma keeps its own proxy settings; GNOME, Cinnamon, Budgie and others share GNOME's. */
export function createLinuxSystemProxy({
  savedSettings,
  env,
}: {
  savedSettings: SavedProxySettingsStore;
  env: { XDG_CURRENT_DESKTOP?: string; KDE_SESSION_VERSION?: string };
}): VpnSystemProxy {
  const isKde = (env.XDG_CURRENT_DESKTOP ?? '').split(':').includes('KDE');
  return isKde
    ? createKdeSystemProxy({ savedSettings, kdeSessionVersion: env.KDE_SESSION_VERSION })
    : createGnomeSystemProxy({ savedSettings });
}
