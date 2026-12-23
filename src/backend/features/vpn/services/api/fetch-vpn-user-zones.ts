import axios from 'axios';
import { VpnError } from '@internxt/drive-desktop-core/build/backend';
import { Result } from '@internxt/drive-desktop-core/build/common/result';

/** Core maps the body; each client requests it with its own HTTP client. */
export async function fetchVpnUserZones({
  vpnApiUrl,
  token,
}: {
  vpnApiUrl: string;
  token: string;
}): Promise<Result<unknown, VpnError>> {
  try {
    const { data } = await axios.get<unknown>(new URL('/users', vpnApiUrl).href, {
      headers: { Authorization: `Bearer ${token}` },
      timeout: 10_000,
    });
    return Result.ok(data);
  } catch (error) {
    return Result.err(toVpnError(error));
  }
}

function toVpnError(error: unknown) {
  if (axios.isAxiosError(error) && error.response?.status === 401) {
    return new VpnError('unauthorized', 'The VPN API rejected the session token');
  }
  return new VpnError('connection-failed', error instanceof Error ? error.message : 'Unknown VPN API error');
}
