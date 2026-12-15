export const sectionValues = ['virtualDrive', 'app', 'backups', 'vpn'] as const;
export type Section = (typeof sectionValues)[number];

export function isIssuesSection(value: string | null): value is Section {
  return (sectionValues as readonly (string | null)[]).includes(value);
}
