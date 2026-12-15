declare global {
  namespace NodeJS {
    interface ProcessEnv {
      // Encryption keys for backups and data protection
      CRYPTO_KEY: string;
      MAGIC_IV: string;
      MAGIC_SALT: string;
      NEW_CRYPTO_KEY: string;

      // Core API endpoints
      MAIL_API_URL?: string;
      MAIL_SERVER_PUBLIC_KEY?: string;
      VPN_API_URL?: string;
      VPN_PROXY_URL?: string;
      VPN_IP_CHECK_URL?: string;
      NEW_DRIVE_URL: string;
      BRIDGE_URL: string;
      PAYMENTS_URL: string;
      NOTIFICATIONS_URL: string;
      INTERNXT_DESKTOP_HEADER_KEY: string;
      ENABLE_ANTIVIRUS?: string;
      NODE_ENV?: string;
      PORT?: string;
    }
  }
}

export {};
