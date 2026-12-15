import { app } from 'electron';
import path from 'node:path';
import { TrayMenu } from './tray-menu';
import { getOrCreateWidged, setBoundsOfWidgetByPath, toggleWidgetVisibility } from '../windows/widget';
import { getIsLoggedIn } from '../auth/handlers';
import { getAuthWindow } from '../windows/auth';
import { TrayMenuState } from './types';
import { PATHS } from '../../../core/electron/paths';
import { onMainI18nLanguageChange } from '../localize/i18n.service';
import { isClientUnsupported } from '../../../backend/features/client-compatibility';

let tray: TrayMenu | null = null;
let removeMainI18nListener: (() => void) | null = null;

// v.2.6.0
// Esteban Galvis Triana
// Tracks the number of concurrent sync operations in progress.
// The tray only transitions to IDLE when this counter reaches zero, preventing
// rapid icon flickering when many files are synced concurrently.
let activeSyncCount = 0;
let lastStatus: TrayMenuState = 'LOADING';
let hasVpnError = false;

export function getTray() {
  return tray;
}

/**
 * v2.7.1 Alexis Mora
 * While the version is unsupported the tray must keep showing the alert: the compatibility check runs before the
 * tray exists, and later sync status or login updates would otherwise replace it with IDLE or SYNCING.
 */
function setState(status: TrayMenuState) {
  lastStatus = status;
  tray?.setState(getVisibleState(status));
}

/** A VPN error stays visible over sync activity until the VPN connects again; sync issues keep their own alert. */
function getVisibleState(status: TrayMenuState): TrayMenuState {
  if (isClientUnsupported()) return 'ALERT';
  if (hasVpnError && (status === 'IDLE' || status === 'SYNCING')) return 'VPN_ALERT';
  return status;
}

export function setVpnTrayError(hasError: boolean) {
  hasVpnError = hasError;
  setState(lastStatus);
}

export function setTrayStatus(status: Exclude<TrayMenuState, 'LOADING' | 'VPN_ALERT'>) {
  if (status === 'SYNCING') {
    activeSyncCount++;
    setState('SYNCING');
  } else if (status === 'IDLE') {
    activeSyncCount = Math.max(0, activeSyncCount - 1);
    if (activeSyncCount === 0) setState('IDLE');
  } else if (status === 'ALERT') {
    activeSyncCount = Math.max(0, activeSyncCount - 1);
    setState('ALERT');
  }
}

export function resetTrayStatus(status: TrayMenuState) {
  activeSyncCount = 0;
  setState(status);
}

async function onTrayClick() {
  const isLoggedIn = getIsLoggedIn();
  if (!isLoggedIn) {
    getAuthWindow()?.show();
    return;
  }

  const widgetWindow = await getOrCreateWidged();
  if (tray && widgetWindow) {
    setBoundsOfWidgetByPath(widgetWindow, tray);
  }

  if (widgetWindow) toggleWidgetVisibility();
}

async function onQuitClick() {
  app.quit();
}

export function setupTrayIcon() {
  if (tray) return tray;

  const iconsPath = path.join(PATHS.RESOURCES_PATH, 'tray');

  tray = new TrayMenu(iconsPath, onTrayClick, onQuitClick);
  if (isClientUnsupported()) tray.setState('ALERT');

  if (!removeMainI18nListener) {
    removeMainI18nListener = onMainI18nLanguageChange(() => {
      tray?.refreshTranslations();
    });
  }

  return tray;
}
