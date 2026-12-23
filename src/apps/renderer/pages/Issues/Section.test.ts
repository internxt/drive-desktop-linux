import { isIssuesSection } from './Section';

describe('Section', () => {
  it.each(['virtualDrive', 'app', 'backups', 'vpn'])('accepts %s', (section) => {
    // When
    const result = isIssuesSection(section);
    // Then
    expect(result).toBe(true);
  });

  it.each(['VPN', '', null])('rejects %s', (section) => {
    // When
    const result = isIssuesSection(section);
    // Then
    expect(result).toBe(false);
  });
});
