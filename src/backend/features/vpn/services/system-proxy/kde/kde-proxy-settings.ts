import type { SavedProxySetting } from '../../../vpn.types';

export const KDE_PROXY_GROUP = 'Proxy Settings';
const PROXY_TYPE_MANUAL = '1';
const PROXY_TYPE_NONE = '0';

/** `ProxyType` goes last so KIO switches only once the address is complete. */
export const KDE_PROXY_KEYS = ['httpProxy', 'httpsProxy', 'NoProxyFor', 'ProxyType'] as const;

export function getKdeConfigTools(kdeSessionVersion: string | undefined) {
  const suffix = kdeSessionVersion === '5' ? '5' : '6';
  return { read: `kreadconfig${suffix}`, write: `kwriteconfig${suffix}` };
}

export function buildKdeProxySettings({ host, port }: { host: string; port: number }): SavedProxySetting[] {
  // KIO stores the address and the port separated by a space.
  const address = `http://${host} ${port}`;
  const values: Record<(typeof KDE_PROXY_KEYS)[number], string> = {
    httpProxy: address,
    httpsProxy: address,
    NoProxyFor: 'localhost,127.0.0.1,::1',
    ProxyType: PROXY_TYPE_MANUAL,
  };
  return KDE_PROXY_KEYS.map((key) => ({ group: KDE_PROXY_GROUP, key, value: values[key] }));
}

export const KDE_PROXY_OFF: SavedProxySetting = { group: KDE_PROXY_GROUP, key: 'ProxyType', value: PROXY_TYPE_NONE };

/** An empty saved value means the key did not exist, so restoring it deletes the key. */
export function toKwriteconfig({ writeTool, setting }: { writeTool: string; setting: SavedProxySetting }) {
  const target = ['--file', 'kioslaverc', '--group', setting.group, '--key', setting.key];
  return { command: writeTool, args: setting.value === '' ? [...target, '--delete'] : [...target, setting.value] };
}
