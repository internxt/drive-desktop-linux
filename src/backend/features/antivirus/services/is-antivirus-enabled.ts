export function isAntivirusEnabled(): boolean {
  return process.env.ENABLE_ANTIVIRUS !== 'false';
}
