import type { SavedProxySetting } from '../../../backend/features/vpn/vpn.types';
import { UserAvailableProducts, UserDto } from '@internxt/drive-desktop-core/build/backend';
import { Language } from '../../../apps/shared/Locale/Language';
import { ConfigTheme } from '../../../apps/shared/types/Theme';

type BackupList = Record<string, { enabled: boolean; folderUuid: string }>;
export type SavedConfig = {
  lastOnboardingShown: string;
  backupsEnabled: boolean;
  backgroundScanEnabled: boolean;
  backupInterval: number;
  lastBackup: number;
  virtualDriveRoot: string;
  lastSavedListing: string;
  lastSync: number;
  /** @deprecated use deviceUUID instead */
  deviceId: number;
  deviceUUID: string;
  backupList: BackupList;
  fileManagerExtensionVersion: number;
  discoveredBackup: number;
  maxUploadFileSizeInBytes: number;
  fileSizeLimitRevalidatedAt: number;
  availableUserProducts?: UserAvailableProducts;
  mailBridgeCredentials: string;
  mailBridgeStartOnLogin: boolean;
};

export type AppStore = {
  // Credentials
  newToken: string;
  newTokenEncrypted: boolean;
  mnemonic: string;
  mnemonicEncrypted: boolean;
  userData: UserDto;

  // Sync / backup
  backupsEnabled: boolean;
  backgroundScanEnabled: boolean;
  backupInterval: number;
  lastBackup: number;
  virtualDriveRoot: string;
  lastSavedListing: string;
  lastSync: number;

  // Device
  /** @deprecated use deviceUUID instead */
  deviceId: number;
  deviceUUID: string;
  backupList: BackupList;

  // Persistence
  savedConfigs: Record<string, SavedConfig>;
  lastOnboardingShown: string;

  // UI preferences
  preferedLanguage: Language;
  preferedTheme: ConfigTheme;

  fileManagerExtensionVersion: number;
  discoveredBackup: number;

  // Drive
  availableUserProducts?: UserAvailableProducts;
  maxUploadFileSizeInBytes: number;
  fileSizeLimitRevalidatedAt: number;

  // Mail Bridge
  mailBridgeCredentials: string;
  mailBridgeStartOnLogin: boolean;

  // VPN, kept per machine because they describe this machine's proxy settings
  vpnProxyApplied: boolean;
  vpnSavedProxySettings?: SavedProxySetting[];
};
