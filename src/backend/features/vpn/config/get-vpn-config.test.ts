import { getVpnConfig } from './get-vpn-config';

describe('get-vpn-config', () => {
  const env = {
    VPN_API_URL: 'https://vpn.example.test',
    VPN_PROXY_URL: 'http://proxy.example.test:8082',
    VPN_IP_CHECK_URL: 'http://ip.example.test/',
  };

  it('reads the endpoints from the environment', () => {
    // When
    const config = getVpnConfig(env);
    // Then
    expect(config).toStrictEqual({
      vpnApiUrl: 'https://vpn.example.test',
      proxyUrl: 'http://proxy.example.test:8082',
      ipCheckUrl: 'http://ip.example.test/',
    });
  });

  it('returns nothing when an endpoint is missing', () => {
    // When
    const config = getVpnConfig({ ...env, VPN_PROXY_URL: '' });
    // Then
    expect(config).toBeUndefined();
  });
});
