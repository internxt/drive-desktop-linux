import type { VpnIssue } from '../../../../../backend/features/vpn/vpn.types';
import { useTranslationContext } from '../../../context/LocalContext';
import WarnIcon from '../../../assets/warn.svg';

export function VpnIssuesList({ issues }: Readonly<{ issues: VpnIssue[] }>) {
  const { translate, language } = useTranslationContext();

  return (
    <>
      {issues.map((issue) => (
        <li
          key={`${issue.occurredAt}-${issue.code}-${issue.message}`}
          className="flex space-x-2.5 p-3"
          data-test="vpn-issue">
          <WarnIcon className="h-5 w-5 shrink-0" />
          <div className="flex min-w-0 flex-1 flex-col">
            <h1 className="text-base leading-5 font-medium text-gray-100">{translate(`issues.vpn.${issue.code}`)}</h1>
            <p className="text-sm text-gray-50">{new Date(issue.occurredAt).toLocaleString(language)}</p>
          </div>
        </li>
      ))}
    </>
  );
}
