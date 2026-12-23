import {
  createVpnService,
  logger,
  recoverVpnSystemProxy,
  VPN_IPC_CHANNELS,
  type VpnError,
  type VpnService,
  type VpnStatus,
} from '@internxt/drive-desktop-core/build/backend';
import { Result } from '@internxt/drive-desktop-core/build/common/result';
import configStore from '../../../../apps/main/config';
import { getCredentials } from '../../../../apps/main/auth/get-credentials';
import { broadcastToWindows } from '../../../../apps/main/windows';
import { setVpnTrayError } from '../../../../apps/main/tray/tray-setup';
import { addVpnIssue, clearVpnIssues } from '../issues/vpn-issues';
import { showVpnInterruptedNotification } from '../notifications/show-vpn-interrupted-notification';
import { getVpnConfig } from '../config/get-vpn-config';
import { vpnProxyState, vpnSavedProxySettings } from '../config/vpn-stores';
import { createLinuxSystemProxy } from './system-proxy/create-linux-system-proxy';
import { fetchVpnUserZones } from './api/fetch-vpn-user-zones';

let service: VpnService | undefined;

export function startVpnService() {
  const config = getVpnConfig();
  if (!config) {
    logger.warn({ tag: 'VPN', msg: 'Not configured in this build' });
    return;
  }
  const { vpnApiUrl, proxyUrl, ipCheckUrl } = config;
  service = createVpnService({
    proxyUrl,
    ipCheckUrl,
    fetchUserZones: () => fetchVpnUserZones({ vpnApiUrl, token: getCredentials().newToken }),
    getToken: () => getCredentials().newToken,
    systemProxy: getSystemProxy(),
    proxyState: vpnProxyState,
    onStatusChanged: onVpnStatusChanged,
    onError: reportVpnError,
  });
}

/** Only users whose plan includes the VPN reach the service. */
export function getVpnService() {
  return configStore.get('availableUserProducts')?.vpn ? service : undefined;
}

export async function stopVpnService() {
  const current = service;
  service = undefined;
  await current?.disconnect();
  setVpnTrayError(false);
  clearVpnIssues();
}

export async function recoverVpnSystemProxyOnStartup() {
  const recovered = await recoverVpnSystemProxy({ systemProxy: getSystemProxy(), proxyState: vpnProxyState });
  if (Result.isError(recovered)) {
    reportVpnError(recovered.error);
  }
}

function getSystemProxy() {
  const { XDG_CURRENT_DESKTOP, KDE_SESSION_VERSION } = process.env as Record<string, string | undefined>;
  return createLinuxSystemProxy({
    savedSettings: vpnSavedProxySettings,
    env: { XDG_CURRENT_DESKTOP, KDE_SESSION_VERSION },
  });
}

function onVpnStatusChanged(status: VpnStatus) {
  if (status.status === 'connecting' || status.status === 'connected') {
    setVpnTrayError(false);
  }
  if (status.status === 'interrupted') {
    showVpnInterruptedNotification();
  }
  broadcastToWindows(VPN_IPC_CHANNELS.statusChanged, status);
}

/** Core logs every error with the VPN tag before reporting it, so it is not logged again here. */
function reportVpnError(error: VpnError) {
  addVpnIssue(error);
  setVpnTrayError(true);
}
