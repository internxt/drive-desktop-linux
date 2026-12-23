import type { VpnErrorCode } from '@internxt/drive-desktop-core/build/backend';

/** One setting saved before the VPN changed it, in the text format the settings tool reads and writes. */
export type SavedProxySetting = {
  group: string;
  key: string;
  value: string;
};

/** Keeps the user's own proxy settings across restarts, so they come back even after a crash. */
export type SavedProxySettingsStore = {
  get: () => SavedProxySetting[] | undefined;
  set: (settings: SavedProxySetting[] | undefined) => void;
};

export type VpnIssue = {
  code: VpnErrorCode;
  message: string;
  occurredAt: number;
};
