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
