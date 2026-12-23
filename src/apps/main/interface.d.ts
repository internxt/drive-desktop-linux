import { BackupInfo } from './../backups/BackupInfo';
import { Usage } from '../../backend/features/usage/usage.types';
import { Result } from './../../context/shared/domain/Result';
import { UserAvailableProducts } from '@internxt/drive-desktop-core/build/backend';
import { Device } from '../../backend/features/backup/types/Device';
import {
  AuthAccessResponseViewModel,
  AuthLoginResponseViewModel,
  LoginAccessRequest,
} from '../../infra/drive-server/services/auth/auth.types';
import { TLoggerBody } from '@internxt/drive-desktop-core/build/backend';
import { CleanerReport, CleanerViewModel, CleanupProgress } from '../../backend/features/cleaner/cleaner.types';
import { BackupErrorRecord } from '../../backend/features/backup/backup.types';
import { AbsolutePath } from '../../context/local/localFile/infrastructure/AbsolutePath';
import { StoredValues } from './config/service.types';
import { AppStore } from './config';
import { ConfigTheme } from '../shared/types/Theme';
import { UserNotification } from '../../infra/drive-server/out/dto';
import { ChooseSyncRootResult } from './virtual-root-folder/service';

/** This interface and declare global will replace the preload.d.ts.
 * The thing is that instead of that, we will gradually will be declaring the interface here as we generate tests
 * And we need to mock the electron API.
 * Once we have all the interface declared here, we can replace the preload.d.ts with this file.
 **/

export interface IElectronAPI {
  getConfigKey<T extends StoredValues>(key: T): Promise<AppStore[T]>;
  setConfigKey<T extends StoredValues>(key: T, value: AppStore[T]): void;
  setPreferedLanguage(language: AppStore['preferedLanguage']): void;
  listenToConfigKeyChange<T>(key: StoredValues, fn: (value: T) => void): () => void;
  toggleDarkMode(mode: ConfigTheme): Promise<void>;
  getPreferredAppLanguage(): Promise<Array<string>>;

  finishOnboarding: () => void;
  getBackupsInterval(): Promise<number>;

  setBackupsInterval(value: number): Promise<void>;

  getOrCreateDevice: () => Promise<Result<Device, Error>>;

  getBackupsFromDevice: (device: Device, isCurrent?: boolean) => Promise<Array<BackupInfo>>;

  addBackup: () => Promise<Result<BackupInfo, Error>>;

  changeBackupPath: ({
    currentPath,
    newPath,
  }: {
    currentPath: AbsolutePath;
    newPath: AbsolutePath;
  }) => Promise<Result<boolean, Error>>;

  startBackupsProcess: () => void;

  getFolderPath: () => Promise<{ path: AbsolutePath; itemName: string } | null>;

  addBackupsFromLocalPaths: (folderPaths: string[]) => Promise<Result<boolean, Error>>;

  deleteBackupsFromDevice: (device: Device, isCurrent?: boolean) => Promise<void>;

  disableBackup: (backup: BackupInfo) => Promise<void>;

  downloadBackup: (device: Device, pathname: AbsolutePath) => Promise<void>;

  abortDownloadBackups: (deviceId: string) => void;

  renameDevice: (deviceName: string) => Promise<Device>;
  devices: {
    getDevices: () => Promise<Array<Device>>;
  };

  onDeviceCreated: (callback: (device: Device) => void) => () => void;

  openUrl: (url: string) => Promise<void>;
  watchFileSizeLimitAfterUpgrade: () => Promise<void>;

  checkInternetConnection(): Promise<boolean>;

  pathChanged(path: string): void;

  isUserLoggedIn(): Promise<boolean>;

  onUserLoggedInChanged(func: (value: boolean) => void): void;

  closeWindow(): void;

  minimizeWindow(): void;

  onRemoteChanges(func: (value: import('../main/realtime').EventPayload) => void): () => void;

  openVirtualDriveFolder(): Promise<void>;

  openProcessIssuesWindow(section?: 'virtualDrive' | 'app' | 'backups' | 'vpn'): void;

  openLogs(): void;

  openSettingsWindow(
    section?: 'BACKUPS' | 'GENERAL' | 'ACCOUNT' | 'ANTIVIRUS' | 'CLEANER' | 'MAIL_BRIDGE' | 'VPN',
  ): void;

  logout(): void;

  quit(): void;

  userAvailableProducts: {
    get: () => Promise<UserAvailableProducts | undefined>;
    subscribe: () => void;
    onUpdate: (callback: (products: UserAvailableProducts) => void) => () => void;
  };
  login(email: string): Promise<AuthLoginResponseViewModel>;
  access(credentials: LoginAccessRequest): Promise<AuthAccessResponseViewModel>;
  getUser(): Promise<ReturnType<typeof import('../../backend/features/auth/user-session').getUser>>;
  logger: {
    debug: (rawBody: TLoggerBody) => void;
    warn: (rawBody: TLoggerBody) => void;
    error: (rawBody: TLoggerBody) => void;
  };
  getUsage(): Promise<Result<Usage, Error>>;
  cleaner: {
    generateReport: (force?: boolean) => Promise<CleanerReport>;
    startCleanup: (viewModel: CleanerViewModel) => Promise<void>;
    stopCleanup: () => Promise<void>;
    onCleanupProgress: (callback: (progressData: CleanupProgress) => void) => () => void;
    getDiskSpace: () => Promise<number>;
  };
  mailBridge: import('@internxt/drive-desktop-core/build/frontend/features/mail-bridge/mail-bridge-api.types').MailBridgeApi;
  vpn: import('@internxt/drive-desktop-core/build/backend').VpnRendererApi;
  getVpnIssues: () => Promise<import('../../backend/features/vpn/vpn.types').VpnIssue[]>;
  onVpnIssuesChanged: (
    callback: (issues: import('../../backend/features/vpn/vpn.types').VpnIssue[]) => void,
  ) => () => void;

  antivirus: {
    isAvailable: () => Promise<boolean>;
    isBackgroundScanEnabled: () => Promise<boolean>;
    setBackgroundScanEnabled: (enabled: boolean) => Promise<boolean>;
    isDefenderActive: () => Promise<boolean>;
    scanItems: (folderPaths?: { path: string; itemName: string; isDirectory: boolean }[]) => Promise<void>;
    scanSystem: () => Promise<void>;
    onScanProgress: (
      callback: (progress: {
        scanId: string;
        currentScanPath: string;
        infectedFiles: string[];
        progress: number;
        totalInfectedFiles: number;
        totalScannedFiles: number;
        done?: boolean;
      }) => void,
    ) => Promise<void>;
    removeScanProgressListener: () => void;
    addItemsToScan: (getFiles?: boolean) => Promise<
      | {
          path: string;
          itemName: string;
          isDirectory: boolean;
        }[]
      | undefined
    >;
    removeInfectedFiles: (infectedFiles: string[]) => Promise<void>;
    cancelScan: () => Promise<void>;
  };
  getVirtualDriveRoot(): Promise<string>;
  chooseSyncRootWithDialog(): Promise<ChooseSyncRootResult>;
  getBackupErrorByFolder(folderUuid: string): Promise<BackupErrorRecord | undefined>;
  getLastBackupHadIssues(): Promise<boolean>;
  onBackupFatalErrorsChanged(fn: (backupErrors: Array<BackupErrorRecord>) => void): () => void;
  onMarketingNotifications(fn: (notifications: Array<UserNotification>) => void): () => void;
  getBackupFatalErrors(): Promise<Array<BackupErrorRecord>>;
  onBackupProgress(func: (value: number) => void): () => void;
  onBackupDownloadProgress(func: (value: { id: string; progress: number }) => void): () => void;
  startRemoteSync(): Promise<void>;
  getUpdateStatus(): Promise<{ version: string } | null>;
  getFileManagerAvailability(): Promise<boolean>;
  onUpdateAvailable(callback: (info: { version: string }) => void): () => void;
  getClientCompatibility(): Promise<import('@internxt/drive-desktop-core/build/backend').ClientCompatibilityState>;
  onClientCompatibilityChange(
    callback: (state: import('@internxt/drive-desktop-core/build/backend').ClientCompatibilityState) => void,
  ): () => void;
  updateApp(): Promise<void>;
  getRemoteSyncStatus(): Promise<import('./remote-sync/helpers').RemoteSyncStatus>;
  onRemoteSyncStatusChange(callback: (status: import('./remote-sync/helpers').RemoteSyncStatus) => void): () => void;
  getVirtualDriveStatus(): Promise<import('../../backend/features/virtual-drive').FuseDriveStatus>;
  onVirtualDriveStatusChange(
    callback: (event: { status: import('../../backend/features/virtual-drive').FuseDriveStatus }) => void,
  ): () => void;
  path: typeof import('path');
  getGeneralIssues: () => Promise<import('../../shared/issues/AppIssue').AppIssue[]>;
  onGeneralIssuesChanged: (func: (value: import('../../shared/issues/AppIssue').AppIssue[]) => void) => () => void;
  getVirtualDriveIssues: () => Promise<import('../../shared/issues/VirtualDriveIssue').VirtualDriveIssue[]>;
  onProcessIssuesChanged: (
    func: (value: import('../../shared/issues/VirtualDriveIssue').VirtualDriveIssue[]) => void,
  ) => () => void;
  onSyncStopped: (
    func: (value: import('../../context/desktop/sync/domain/SyncStoppedPayload').SyncStoppedPayload) => void,
  ) => () => void;
  onSyncInfoUpdate: (func: (value: import('../shared/types').DriveOperationInfo) => void) => () => void;
  settingsWindowResized: (payload: { width: number; height: number }) => void;
  isAutoLaunchEnabled: () => Promise<boolean>;
  toggleAutoLaunch: () => Promise<void>;
  stopBackupsProcess: () => void;
  getBackupsStatus: () => Promise<
    import('./background-processes/backups/BackupsProcessStatus/BackupsStatus').BackupsStatus
  >;
  onBackupsStatusChanged: (
    func: (value: import('./background-processes/backups/BackupsProcessStatus/BackupsStatus').BackupsStatus) => void,
  ) => () => void;
  getBackupsEnabled: () => Promise<boolean>;
  toggleBackupsEnabled: () => Promise<void>;
  getLastBackupTimestamp: () => Promise<number>;
  user: {
    hasDiscoveredBackups: () => Promise<boolean>;
    discoveredBackups: () => Promise<void>;
  };
  onBackupFailed: (callback: (error: { message: string; cause: string }) => void) => () => void;
  deleteBackupError: (folderUuid: string) => Promise<void>;
}

declare global {
  interface Window {
    electron: IElectronAPI;
  }
}
