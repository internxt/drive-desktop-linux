import { execFile } from 'node:child_process';
import type { SavedProxySetting } from '../../../vpn.types';
import { createGnomeSystemProxy } from './create-gnome-system-proxy';

vi.mock('node:child_process', () => ({ execFile: vi.fn() }));

const q = (value: string) => `'${value}'`;

type ExecFileCallback = (error: Error | null, stdout: string) => void;

describe('create-gnome-system-proxy', () => {
  const execFileMock = vi.mocked(execFile);
  let saved: SavedProxySetting[] | undefined;
  const savedSettings = { get: () => saved, set: vi.fn((settings?: SavedProxySetting[]) => (saved = settings)) };

  function commands() {
    return execFileMock.mock.calls.map(([command, args]) => [command, ...(args as string[])].join(' '));
  }

  beforeEach(() => {
    saved = undefined;
    execFileMock.mockImplementation(((
      _command: string,
      args: string[],
      _options: unknown,
      callback: ExecFileCallback,
    ) => {
      callback(null, args[0] === 'get' ? `'${args[2]}-before'\n` : '');
    }) as unknown as typeof execFile);
  });

  it('saves the user settings and then points every proxy key at the forwarder', async () => {
    // Given
    const proxy = createGnomeSystemProxy({ savedSettings });
    // When
    const result = await proxy.apply({ host: '127.0.0.1', port: 4321 });
    // Then
    expect(result.error).toBeUndefined();
    expect(saved).toContainEqual({ group: 'org.gnome.system.proxy', key: 'mode', value: q('mode-before') });
    expect(commands().filter((command) => command.startsWith('gsettings set'))).toStrictEqual([
      `gsettings set org.gnome.system.proxy.http host ${q('127.0.0.1')}`,
      'gsettings set org.gnome.system.proxy.http port 4321',
      `gsettings set org.gnome.system.proxy.https host ${q('127.0.0.1')}`,
      'gsettings set org.gnome.system.proxy.https port 4321',
      `gsettings set org.gnome.system.proxy ignore-hosts [${q('localhost')}, ${q('127.0.0.0/8')}, ${q('::1')}]`,
      `gsettings set org.gnome.system.proxy mode ${q('manual')}`,
    ]);
  });

  it('keeps the settings saved by a previous session', async () => {
    // Given
    saved = [{ group: 'org.gnome.system.proxy', key: 'mode', value: q('auto') }];
    const proxy = createGnomeSystemProxy({ savedSettings });
    // When
    await proxy.apply({ host: '127.0.0.1', port: 4321 });
    // Then
    expect(commands().some((command) => command.startsWith('gsettings get'))).toBe(false);
    expect(savedSettings.set).not.toHaveBeenCalled();
  });

  it('restores the saved settings on clear and forgets them', async () => {
    // Given
    saved = [{ group: 'org.gnome.system.proxy', key: 'mode', value: q('auto') }];
    const proxy = createGnomeSystemProxy({ savedSettings });
    // When
    const result = await proxy.clear();
    // Then
    expect(result.error).toBeUndefined();
    expect(commands()).toStrictEqual([`gsettings set org.gnome.system.proxy mode ${q('auto')}`]);
    expect(saved).toBeUndefined();
  });

  it('turns the proxy off on clear when nothing was saved', async () => {
    // Given
    const proxy = createGnomeSystemProxy({ savedSettings });
    // When
    await proxy.clear();
    // Then
    expect(commands()).toStrictEqual([`gsettings set org.gnome.system.proxy mode ${q('none')}`]);
  });

  it('returns a system proxy error and keeps the saved settings when gsettings fails', async () => {
    // Given
    saved = [{ group: 'org.gnome.system.proxy', key: 'mode', value: q('auto') }];
    execFileMock.mockImplementation(((
      _command: string,
      _args: string[],
      _options: unknown,
      callback: ExecFileCallback,
    ) => {
      callback(new Error('gsettings: not found'), '');
    }) as unknown as typeof execFile);
    const proxy = createGnomeSystemProxy({ savedSettings });
    // When
    const result = await proxy.clear();
    // Then
    expect(result.error).toMatchObject({ code: 'system-proxy-failed' });
    expect(saved).toHaveLength(1);
  });
});
