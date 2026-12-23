import type { UserAvailableProducts } from '@internxt/drive-desktop-core/build/backend/features/payments/payments.types';
import { VpnModule } from '@internxt/drive-desktop-core/build/frontend';
import { useCoreTranslation } from '../../../hooks/core-translation/use-core-translation';

export function VpnSection({ availableProducts }: Readonly<{ availableProducts?: UserAvailableProducts }>) {
  const vpn = VpnModule.useVpn(globalThis.window.electron.vpn);

  return (
    <div className="h-full min-h-0 w-full min-w-0 [&>section]:px-5 [&>section]:py-6">
      <VpnModule.VpnView
        vpn={vpn}
        availableProducts={availableProducts}
        useTranslationContext={useCoreTranslation}
        onUpgradePlan={openPlans}
        onComparePlans={openPlans}
        onViewIssues={() => globalThis.window.electron.openProcessIssuesWindow('vpn')}
        onContactSupport={() => void globalThis.window.electron.openUrl('https://help.internxt.com')}
      />
    </div>
  );
}

function openPlans() {
  void globalThis.window.electron.openUrl('https://drive.internxt.com/preferences?tab=plans');
}
