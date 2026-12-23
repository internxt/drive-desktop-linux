import { execFile } from 'node:child_process';
import { createLinuxSystemProxy } from './create-linux-system-proxy';

vi.mock('node:child_process', () => ({ execFile: vi.fn() }));

describe('create-linux-system-proxy', () => {
  const execFileMock = vi.mocked(execFile);
  const savedSettings = { get: () => [{ group: 'g', key: 'k', value: '' }], set: vi.fn() };

  beforeEach(() => {
    execFileMock.mockImplementation(((
      _command: string,
      _args: string[],
      _options: unknown,
      callback: (e: null, out: string) => void,
    ) => callback(null, '')) as unknown as typeof execFile);
  });

  it.each([
    ['KDE', 'kwriteconfig6'],
    ['ubuntu:GNOME', 'gsettings'],
    ['X-Cinnamon', 'gsettings'],
    [undefined, 'gsettings'],
  ])('uses the right settings tool for desktop %s', async (desktop, tool) => {
    // Given
    const proxy = createLinuxSystemProxy({ savedSettings, env: { XDG_CURRENT_DESKTOP: desktop } });
    // When
    await proxy.clear();
    // Then
    expect(execFileMock.mock.calls[0]?.[0]).toBe(tool);
  });
});
