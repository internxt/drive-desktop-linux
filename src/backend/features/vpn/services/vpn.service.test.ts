import * as coreBackend from '@internxt/drive-desktop-core/build/backend';
import { Result } from '@internxt/drive-desktop-core/build/common/result';
import configStore from '../../../../apps/main/config';
import * as getCredentialsModule from '../../../../apps/main/auth/get-credentials';
import { partialSpyOn } from '../../../../../tests/vitest/utils.helper';
import * as getVpnConfigModule from '../config/get-vpn-config';
import * as fetchVpnUserZonesModule from './api/fetch-vpn-user-zones';
import * as traySetupModule from '../../../../apps/main/tray/tray-setup';
import * as vpnIssuesModule from '../issues/vpn-issues';
import * as notificationModule from '../notifications/show-vpn-interrupted-notification';
import { getVpnService, recoverVpnSystemProxyOnStartup, startVpnService, stopVpnService } from './vpn.service';

describe('vpn.service', () => {
  const getVpnConfigMock = partialSpyOn(getVpnConfigModule, 'getVpnConfig');
  const createVpnServiceMock = partialSpyOn(coreBackend, 'createVpnService');
  const recoverMock = partialSpyOn(coreBackend, 'recoverVpnSystemProxy');
  const configGetMock = partialSpyOn(configStore, 'get');
  const fetchVpnUserZonesMock = partialSpyOn(fetchVpnUserZonesModule, 'fetchVpnUserZones');
  const setVpnTrayErrorMock = partialSpyOn(traySetupModule, 'setVpnTrayError');
  const addVpnIssueMock = partialSpyOn(vpnIssuesModule, 'addVpnIssue');
  const clearVpnIssuesMock = partialSpyOn(vpnIssuesModule, 'clearVpnIssues');
  const showNotificationMock = partialSpyOn(notificationModule, 'showVpnInterruptedNotification');
  const service = { disconnect: vi.fn(), connect: vi.fn(), getLocations: vi.fn(), getStatus: vi.fn() };

  beforeEach(async () => {
    await stopVpnService();
    getVpnConfigMock.mockReturnValue({
      vpnApiUrl: 'https://vpn.test',
      proxyUrl: 'http://proxy.test:8082',
      ipCheckUrl: 'http://ip.test/',
    });
    createVpnServiceMock.mockReturnValue(service);
    configGetMock.mockReturnValue({ vpn: true });
  });

  it('creates the service with the configured endpoints', () => {
    // When
    startVpnService();
    // Then
    expect(createVpnServiceMock).toHaveBeenCalledWith(expect.objectContaining({ proxyUrl: 'http://proxy.test:8082' }));
    expect(getVpnService()).toBe(service);
  });

  it('fetches the user zones from the configured VPN API', async () => {
    // Given
    fetchVpnUserZonesMock.mockResolvedValue(Result.ok({ zones: ['FR'] }));
    partialSpyOn(getCredentialsModule, 'getCredentials').mockReturnValue({ newToken: 'drive-token' });
    startVpnService();
    const { fetchUserZones } = createVpnServiceMock.mock.calls[0]![0];
    // When
    const result = await fetchUserZones();
    // Then
    expect(result.data).toStrictEqual({ zones: ['FR'] });
    expect(fetchVpnUserZonesMock).toHaveBeenCalledWith({ vpnApiUrl: 'https://vpn.test', token: 'drive-token' });
  });

  it('does not create the service when the build has no VPN endpoints', () => {
    // Given
    getVpnConfigMock.mockReturnValue(undefined);
    // When
    startVpnService();
    // Then
    expect(createVpnServiceMock).not.toHaveBeenCalled();
    expect(getVpnService()).toBeUndefined();
  });

  it('hides the service from users whose plan has no VPN', () => {
    // Given
    configGetMock.mockReturnValue({ vpn: false });
    // When
    startVpnService();
    // Then
    expect(getVpnService()).toBeUndefined();
  });

  it('disconnects and forgets the service on stop', async () => {
    // Given
    startVpnService();
    // When
    await stopVpnService();
    // Then
    expect(service.disconnect).toHaveBeenCalled();
    expect(getVpnService()).toBeUndefined();
    expect(clearVpnIssuesMock).toHaveBeenCalled();
  });

  it('reports a system proxy that cannot be recovered on startup', async () => {
    // Given
    recoverMock.mockResolvedValue(Result.err(new coreBackend.VpnError('system-proxy-failed', 'gsettings failed')));
    // When
    await recoverVpnSystemProxyOnStartup();
    // Then
    expect(setVpnTrayErrorMock).toHaveBeenCalledWith(true);
    expect(addVpnIssueMock).toHaveBeenCalledWith(expect.objectContaining({ code: 'system-proxy-failed' }));
  });

  it('clears the tray error once the VPN connects again', () => {
    // Given
    startVpnService();
    const { onStatusChanged } = createVpnServiceMock.mock.calls[0]![0];
    // When
    onStatusChanged({ status: 'connected', location: { zone: 'FR', countryCode: 'FR' }, connectedAt: 1 });
    // Then
    expect(setVpnTrayErrorMock).toHaveBeenCalledWith(false);
  });

  it('shows the native notification when the connection is interrupted', () => {
    // Given
    startVpnService();
    const { onStatusChanged } = createVpnServiceMock.mock.calls[0]![0];
    // When
    onStatusChanged({ status: 'interrupted', location: { zone: 'FR', countryCode: 'FR' } });
    // Then
    expect(showNotificationMock).toHaveBeenCalledOnce();
  });

  it('does not show the native notification when the connection fails to start', () => {
    // Given
    startVpnService();
    const { onStatusChanged } = createVpnServiceMock.mock.calls[0]![0];
    // When
    onStatusChanged({ status: 'disconnected' });
    // Then
    expect(showNotificationMock).not.toHaveBeenCalled();
  });
});
