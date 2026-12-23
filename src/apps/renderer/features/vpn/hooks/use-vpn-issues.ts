import { useEffect, useState } from 'react';
import type { VpnIssue } from '../../../../../backend/features/vpn/vpn.types';

export function useVpnIssues() {
  const [vpnIssues, setVpnIssues] = useState<VpnIssue[]>([]);

  useEffect(() => {
    void globalThis.window.electron.getVpnIssues().then(setVpnIssues);
    return globalThis.window.electron.onVpnIssuesChanged(setVpnIssues);
  }, []);

  return vpnIssues;
}
