type VpnConfig = {
  vpnApiUrl: string;
  proxyUrl: string;
  ipCheckUrl: string;
};

/** The VPN stays off in builds that were not given its endpoints. */
type VpnEnv = { VPN_API_URL?: string; VPN_PROXY_URL?: string; VPN_IP_CHECK_URL?: string };

/** Each variable is read by its full name: dotenv-webpack only inlines `process.env.NAME` into production builds. */
function readVpnEnv(): VpnEnv {
  return {
    VPN_API_URL: process.env.VPN_API_URL,
    VPN_PROXY_URL: process.env.VPN_PROXY_URL,
    VPN_IP_CHECK_URL: process.env.VPN_IP_CHECK_URL,
  };
}

export function getVpnConfig(env: VpnEnv = readVpnEnv()): VpnConfig | undefined {
  const { VPN_API_URL, VPN_PROXY_URL, VPN_IP_CHECK_URL } = env;
  if (!VPN_API_URL || !VPN_PROXY_URL || !VPN_IP_CHECK_URL) return undefined;
  return { vpnApiUrl: VPN_API_URL, proxyUrl: VPN_PROXY_URL, ipCheckUrl: VPN_IP_CHECK_URL };
}
