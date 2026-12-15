import { isAntivirusEnabled } from './is-antivirus-enabled';

describe('is-antivirus-enabled', () => {
  beforeEach(() => {
    delete process.env.ENABLE_ANTIVIRUS;
  });

  it('should be enabled when ENABLE_ANTIVIRUS is not set', () => {
    // When
    const result = isAntivirusEnabled();
    // Then
    expect(result).toBe(true);
  });

  it('should be disabled when ENABLE_ANTIVIRUS=false', () => {
    // Given
    process.env.ENABLE_ANTIVIRUS = 'false';
    // When
    const result = isAntivirusEnabled();
    // Then
    expect(result).toBe(false);
  });
});
