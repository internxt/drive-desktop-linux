import type { VpnError } from '@internxt/drive-desktop-core/build/backend';
import { broadcastToWindows } from '../../../../apps/main/windows';
import type { VpnIssue } from '../vpn.types';

export const VPN_ISSUES_CHANGED = 'vpn-issues-changed';
const MAX_VPN_ISSUES = 50;

let issues: VpnIssue[] = [];

export function getVpnIssues() {
  return issues;
}

export function addVpnIssue(error: VpnError) {
  const issue: VpnIssue = { code: error.code, message: error.message, occurredAt: Date.now() };
  issues = [issue, ...issues].slice(0, MAX_VPN_ISSUES);
  broadcastToWindows(VPN_ISSUES_CHANGED, issues);
}

export function clearVpnIssues() {
  issues = [];
  broadcastToWindows(VPN_ISSUES_CHANGED, issues);
}
