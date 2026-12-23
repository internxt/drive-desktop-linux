import { Result } from '@internxt/drive-desktop-core/build/common/result';
import type { VpnError } from '@internxt/drive-desktop-core/build/backend';
import { runCommand } from './run-command';

/** Runs the commands in order and stops at the first failure, since later ones depend on earlier ones. */
export async function runCommands(
  commands: Array<{ command: string; args: string[] }>,
): Promise<Result<void, VpnError>> {
  for (const { command, args } of commands) {
    const result = await runCommand(command, args);
    if (Result.isError(result)) return result;
  }
  return Result.ok(undefined);
}
