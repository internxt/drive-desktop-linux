import { app } from 'electron';
import { isAntivirusEnabled } from './is-antivirus-enabled';

vi.mock('electron', () => ({
  app: { isPackaged: false },
}));

const mutableApp = app as { isPackaged: boolean };

describe('is-antivirus-enabled', () => {
  beforeEach(() => {
    mutableApp.isPackaged = false;
    delete process.env.ENABLE_ANTIVIRUS;
  });

  it('should be enabled when the app is packaged', () => {
    // Given
    mutableApp.isPackaged = true;
    // When
    const result = isAntivirusEnabled();
    // Then
    expect(result).toBe(true);
  });

  it('should stay enabled when the app is packaged even if ENABLE_ANTIVIRUS=false', () => {
    // Given
    mutableApp.isPackaged = true;
    process.env.ENABLE_ANTIVIRUS = 'false';
    // When
    const result = isAntivirusEnabled();
    // Then
    expect(result).toBe(true);
  });

  it('should be disabled when running from source', () => {
    // When
    const result = isAntivirusEnabled();
    // Then
    expect(result).toBe(false);
  });

  it('should be enabled when running from source with ENABLE_ANTIVIRUS=true', () => {
    // Given
    process.env.ENABLE_ANTIVIRUS = 'true';
    // When
    const result = isAntivirusEnabled();
    // Then
    expect(result).toBe(true);
  });
});
