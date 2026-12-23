import { execFile } from 'node:child_process';
import type { SavedProxySetting } from '../../../vpn.types';
import { createKdeSystemProxy } from './create-kde-system-proxy';

vi.mock('node:child_process', () => ({ execFile: vi.fn() }));

type ExecFileCallback = (error: Error | null, stdout: string) => void;

describe('create-kde-system-proxy', () => {
  const execFileMock = vi.mocked(execFile);
  let saved: SavedProxySetting[] | undefined;
  const savedSettings = { get: () => saved, set: vi.fn((settings?: SavedProxySetting[]) => (saved = settings)) };

  function commands() {
    return execFileMock.mock.calls.map(([command, args]) => [command, ...(args as string[])].join(' '));
  }

  function mockExecFile({ fail }: { fail: boolean }) {
    execFileMock.mockImplementation(((
      command: string,
      _args: string[],
      _options: unknown,
      callback: ExecFileCallback,
    ) => {
      callback(fail ? new Error(`${command}: not found`) : null, '');
    }) as unknown as typeof execFile);
  }

  beforeEach(() => {
    saved = undefined;
    mockExecFile({ fail: false });
  });

  it('saves the user settings, writes the forwarder address and notifies KIO', async () => {
    // Given
    const proxy = createKdeSystemProxy({ savedSettings, kdeSessionVersion: '6' });
    // When
    const result = await proxy.apply({ host: '127.0.0.1', port: 4321 });
    // Then
    expect(result.error).toBeUndefined();
    expect(saved).toHaveLength(4);
    expect(commands().filter((command) => command.startsWith('kwriteconfig6'))).toStrictEqual([
      'kwriteconfig6 --file kioslaverc --group Proxy Settings --key httpProxy http://127.0.0.1 4321',
      'kwriteconfig6 --file kioslaverc --group Proxy Settings --key httpsProxy http://127.0.0.1 4321',
      'kwriteconfig6 --file kioslaverc --group Proxy Settings --key NoProxyFor localhost,127.0.0.1,::1',
      'kwriteconfig6 --file kioslaverc --group Proxy Settings --key ProxyType 1',
    ]);
    expect(commands().at(-1)).toContain('dbus-send');
  });

  it('uses the Plasma 5 tools in a Plasma 5 session', async () => {
    // Given
    const proxy = createKdeSystemProxy({ savedSettings, kdeSessionVersion: '5' });
    // When
    await proxy.apply({ host: '127.0.0.1', port: 4321 });
    // Then
    expect(commands()[0]).toMatch(/^kreadconfig5 /);
    expect(commands().some((command) => command.startsWith('kwriteconfig5'))).toBe(true);
  });

  it('restores saved values and deletes keys that did not exist', async () => {
    // Given
    saved = [
      { group: 'Proxy Settings', key: 'httpProxy', value: '' },
      { group: 'Proxy Settings', key: 'ProxyType', value: '0' },
    ];
    const proxy = createKdeSystemProxy({ savedSettings, kdeSessionVersion: '6' });
    // When
    const result = await proxy.clear();
    // Then
    expect(result.error).toBeUndefined();
    expect(commands().slice(0, 2)).toStrictEqual([
      'kwriteconfig6 --file kioslaverc --group Proxy Settings --key httpProxy --delete',
      'kwriteconfig6 --file kioslaverc --group Proxy Settings --key ProxyType 0',
    ]);
    expect(saved).toBeUndefined();
  });

  it('keeps the saved settings when writing fails', async () => {
    // Given
    saved = [{ group: 'Proxy Settings', key: 'ProxyType', value: '0' }];
    mockExecFile({ fail: true });
    const proxy = createKdeSystemProxy({ savedSettings, kdeSessionVersion: '6' });
    // When
    const result = await proxy.clear();
    // Then
    expect(result.error).toMatchObject({ code: 'system-proxy-failed' });
    expect(saved).toHaveLength(1);
  });
});
