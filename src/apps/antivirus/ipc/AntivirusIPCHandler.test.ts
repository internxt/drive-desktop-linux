import { ipcMain } from 'electron';
import configStore from '../../main/config';
import * as antivirusFeature from '../../../backend/features/antivirus';
import { partialSpyOn } from 'tests/vitest/utils.helper';
import { AntivirusIPCHandler } from './AntivirusIPCHandler';

vi.mock('../../main/antivirus/AntivirusScanService', () => ({ AntivirusScanService: {} }));

const configGetMock = partialSpyOn(configStore, 'get');
const isAntivirusEnabledMock = partialSpyOn(antivirusFeature, 'isAntivirusEnabled');
const handleMock = vi.mocked(ipcMain.handle);

function getIsAvailableHandler() {
  const entry = handleMock.mock.calls.find(([channel]) => channel === 'antivirus:is-available');
  return entry?.[1] as () => Promise<boolean>;
}

describe('AntivirusIPCHandler', () => {
  beforeEach(() => {
    isAntivirusEnabledMock.mockReturnValue(true);
    configGetMock.mockReturnValue({ antivirus: true } as never);
    new AntivirusIPCHandler().setupHandlers();
  });

  it('should report antivirus as available when enabled and the user has the product', async () => {
    // When
    const result = await getIsAvailableHandler()();
    // Then
    expect(result).toBe(true);
  });

  it('should report antivirus as unavailable when it is disabled for this build', async () => {
    // Given
    isAntivirusEnabledMock.mockReturnValue(false);
    // When
    const result = await getIsAvailableHandler()();
    // Then
    expect(result).toBe(false);
  });

  it('should report antivirus as unavailable when the user does not have the product', async () => {
    // Given
    configGetMock.mockReturnValue({ antivirus: false } as never);
    // When
    const result = await getIsAvailableHandler()();
    // Then
    expect(result).toBe(false);
  });
});
