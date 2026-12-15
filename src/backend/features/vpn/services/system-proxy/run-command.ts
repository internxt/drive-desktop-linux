import { execFile } from 'node:child_process';
import { Result } from '@internxt/drive-desktop-core/build/common/result';
import { VpnError } from '@internxt/drive-desktop-core/build/backend';

export function runCommand(command: string, args: string[]): Promise<Result<string, VpnError>> {
  return new Promise((resolve) => {
    execFile(command, args, { timeout: 10_000 }, (error, stdout) => {
      if (error) {
        resolve(
          Result.err(new VpnError('system-proxy-failed', `${command} ${args.join(' ')} failed: ${error.message}`)),
        );
        return;
      }
      resolve(Result.ok(stdout.trim()));
    });
  });
}
