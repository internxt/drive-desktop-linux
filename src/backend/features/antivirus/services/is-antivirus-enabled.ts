import { app } from 'electron';

export function isAntivirusEnabled(): boolean {
  // Packaged builds ignore the env flag so a release can never ship with the antivirus turned off;
  // from source it stays off unless a developer opts in, to avoid running ClamAV on every dev session.
  return app.isPackaged || process.env.ENABLE_ANTIVIRUS === 'true';
}
