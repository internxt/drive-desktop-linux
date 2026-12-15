import { render, screen } from '@testing-library/react';
import * as LocalContext from '../../../context/LocalContext';
import { VpnIssuesList } from './vpn-issues-list';

vi.mock('../../../assets/warn.svg', () => ({ default: () => null }));

describe('vpn-issues-list', () => {
  beforeEach(() => {
    vi.spyOn(LocalContext, 'useTranslationContext').mockReturnValue({
      translate: (key: string) => key,
      language: 'en',
    } as unknown as ReturnType<typeof LocalContext.useTranslationContext>);
  });

  it('shows the translated message of each issue', () => {
    // When
    render(
      <VpnIssuesList
        issues={[
          { code: 'connection-failed', message: 'dropped', occurredAt: 1000 },
          { code: 'unauthorized', message: 'not in plan', occurredAt: 2000 },
        ]}
      />,
    );
    // Then
    expect(screen.getByText('issues.vpn.connection-failed')).toBeInTheDocument();
    expect(screen.getByText('issues.vpn.unauthorized')).toBeInTheDocument();
  });
});
