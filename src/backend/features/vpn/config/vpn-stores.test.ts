import configStore from '../../../../apps/main/config';
import { partialSpyOn } from '../../../../../tests/vitest/utils.helper';
import { vpnSavedProxySettings } from './vpn-stores';

describe('vpn-stores', () => {
  const setMock = partialSpyOn(configStore, 'set');
  const deleteMock = partialSpyOn(configStore, 'delete');
  const settings = [{ group: 'org.gnome.system.proxy.http', key: 'port', value: '8080' }];

  beforeEach(() => {
    setMock.mockReturnValue(undefined);
    deleteMock.mockReturnValue(undefined);
  });

  it('saves the proxy settings', () => {
    // When
    vpnSavedProxySettings.set(settings);
    // Then
    expect(setMock).toHaveBeenCalledWith('vpnSavedProxySettings', settings);
  });

  it('deletes the saved settings instead of storing undefined', () => {
    // When
    vpnSavedProxySettings.set(undefined);
    // Then
    expect(deleteMock).toHaveBeenCalledWith('vpnSavedProxySettings');
    expect(setMock).not.toHaveBeenCalled();
  });
});
