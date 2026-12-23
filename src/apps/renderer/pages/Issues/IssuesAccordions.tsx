import { BackupErrorRecord } from '../../../../backend/features/backup/backup.types';
import { AppIssue } from '../../../../shared/issues/AppIssue';
import { VirtualDriveIssue } from '../../../../shared/issues/VirtualDriveIssue';
import { BackupsIssues } from './BackupErrors';
import { GeneralIssuesByErrorAccordion } from './GeneralIssuesByErrorAccordion';
import { NoIssues } from './NoIssues';
import { Section } from './Section';
import { SyncIssuesByError } from './SyncIssuesByError';
import type { VpnIssue } from '../../../../backend/features/vpn/vpn.types';
import { VpnIssuesList } from '../../features/vpn/components/vpn-issues-list';

type IssuesAccordionsProps = {
  selectedTab: Section;
  issues: {
    app: AppIssue[];
    virtualDrive: VirtualDriveIssue[];
    backups: BackupErrorRecord[];
    vpn: VpnIssue[];
  };
};

export default function IssuesAccordions({ selectedTab, issues }: IssuesAccordionsProps) {
  return (
    <ul className="relative m-5 mt-2 flex flex-1 flex-col divide-y divide-gray-5 overflow-y-auto rounded-lg border border-gray-20 bg-surface shadow-sm">
      {issues[selectedTab].length === 0 ? <NoIssues /> : null}
      {selectedTab === 'virtualDrive' && <SyncIssuesByError issues={issues.virtualDrive} />}
      {selectedTab === 'app' && <GeneralIssuesByErrorAccordion issues={issues.app} />}
      {selectedTab === 'backups' && <BackupsIssues errors={issues.backups} />}
      {selectedTab === 'vpn' && <VpnIssuesList issues={issues.vpn} />}
    </ul>
  );
}
