import type { SavedProxySetting } from '../../../vpn.types';

const PROXY = 'org.gnome.system.proxy';

/** gsettings reads values as GVariant text, where strings are single-quoted. */
export const toGVariantString = (value: string) => `'${value}'`;

/** Every setting the VPN changes; `mode` goes last so apps switch only once the address is complete. */
export const GNOME_PROXY_KEYS = [
  { group: `${PROXY}.http`, key: 'host' },
  { group: `${PROXY}.http`, key: 'port' },
  { group: `${PROXY}.https`, key: 'host' },
  { group: `${PROXY}.https`, key: 'port' },
  { group: PROXY, key: 'ignore-hosts' },
  { group: PROXY, key: 'mode' },
] as const;

export function buildGnomeProxySettings({ host, port }: { host: string; port: number }): SavedProxySetting[] {
  const values: Record<string, string> = {
    host: toGVariantString(host),
    port: String(port),
    'ignore-hosts': `[${['localhost', '127.0.0.0/8', '::1'].map(toGVariantString).join(', ')}]`,
    mode: toGVariantString('manual'),
  };
  return GNOME_PROXY_KEYS.map(({ group, key }) => ({ group, key, value: values[key] }));
}

export function toGsettingsSet({ group, key, value }: SavedProxySetting) {
  return { command: 'gsettings', args: ['set', group, key, value] };
}
