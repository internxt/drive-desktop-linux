import { useEffect, useState } from 'react';
import WindowTopBar from '../../components/WindowTopBar';
import { useTranslationContext } from '../../context/LocalContext';
import useBackupErrors from '../../hooks/backups/useBackupErrors';
import useGeneralIssues from '../../hooks/GeneralIssues';
import useVirtualDriveIssues from '../../hooks/ProcessIssues';
import IssuesAccordions from './IssuesAccordions';
import { IssuesTabs } from './IssuesTabs';
import { isIssuesSection, Section } from './Section';
import { useVpnIssues } from '../../features/vpn/hooks/use-vpn-issues';

/** A window opened for one feature, like the VPN view's View issues, names the tab to show. */
function getRequestedSection() {
  const section = new URL(globalThis.window.location.href).searchParams.get('section');
  return isIssuesSection(section) ? section : undefined;
}

export default function IssuesPage() {
  const { translate } = useTranslationContext();
  const virtualDriveIssues = useVirtualDriveIssues();
  const { generalIssues } = useGeneralIssues();
  const { backupErrors } = useBackupErrors();
  const vpnIssues = useVpnIssues();
  const [requestedSection] = useState(getRequestedSection);

  const [activeSection, setActiveSection] = useState<Section>(requestedSection ?? 'virtualDrive');

  useEffect(() => {
    if (requestedSection) return;
    if (generalIssues.length) {
      setActiveSection('app');
      return;
    }
    if (virtualDriveIssues.length) {
      setActiveSection('virtualDrive');
      return;
    }

    if (backupErrors.length) {
      setActiveSection('virtualDrive');
      return;
    }

    setActiveSection('app');
  }, [virtualDriveIssues, generalIssues, backupErrors, requestedSection]);

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <WindowTopBar title={translate('issues.title')} />

      <div className="draggable flex items-center justify-center py-2">
        <IssuesTabs active={activeSection} onChangeTab={setActiveSection} />
      </div>

      <IssuesAccordions
        selectedTab={activeSection}
        issues={{
          app: generalIssues,
          virtualDrive: virtualDriveIssues,
          backups: backupErrors,
          vpn: vpnIssues,
        }}
      />
    </div>
  );
}
