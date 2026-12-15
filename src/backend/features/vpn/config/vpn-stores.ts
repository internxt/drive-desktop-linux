import type { VpnProxyStateStore } from '@internxt/drive-desktop-core/build/backend';
import configStore from '../../../../apps/main/config';
import type { SavedProxySettingsStore } from '../vpn.types';

export const vpnProxyState: VpnProxyStateStore = {
  isApplied: () => configStore.get('vpnProxyApplied'),
  setApplied: (applied) => configStore.set('vpnProxyApplied', applied),
};

export const vpnSavedProxySettings: SavedProxySettingsStore = {
  get: () => configStore.get('vpnSavedProxySettings'),
  set: (settings) => {
    // The store throws on undefined, which would break disconnecting and the startup recovery.
    if (settings === undefined) {
      configStore.delete('vpnSavedProxySettings');
      return;
    }
    configStore.set('vpnSavedProxySettings', settings);
  },
};
