import axios, { AxiosError, AxiosHeaders } from 'axios';
import { fetchVpnUserZones } from './fetch-vpn-user-zones';

vi.mock('axios', async (importOriginal) => {
  const actual = await importOriginal<typeof import('axios')>();
  return { ...actual, default: { ...actual.default, get: vi.fn(), isAxiosError: actual.isAxiosError } };
});

function httpError(status: number) {
  const config = { headers: new AxiosHeaders() };
  return new AxiosError(`Request failed with status code ${status}`, 'ERR_BAD_RESPONSE', config, undefined, {
    status,
    statusText: '',
    headers: {},
    config,
    data: undefined,
  });
}

describe('fetch-vpn-user-zones', () => {
  const getMock = vi.mocked(axios.get);
  const props = { vpnApiUrl: 'https://vpn.test', token: 'drive-token' };

  beforeEach(() => {
    getMock.mockResolvedValue({ data: { zones: ['FR'] } });
  });

  it('requests the user zones with the session token', async () => {
    // When
    const result = await fetchVpnUserZones(props);
    // Then
    expect(result.data).toStrictEqual({ zones: ['FR'] });
    expect(getMock).toHaveBeenCalledWith('https://vpn.test/users', {
      headers: { Authorization: 'Bearer drive-token' },
      timeout: 10_000,
    });
  });

  it('returns an unauthorized error when the token is rejected', async () => {
    // Given
    getMock.mockRejectedValue(httpError(401));
    // When
    const result = await fetchVpnUserZones(props);
    // Then
    expect(result.error).toMatchObject({ code: 'unauthorized' });
  });

  it('returns a fetch error for any other failure', async () => {
    // Given
    getMock.mockRejectedValue(httpError(503));
    // When
    const result = await fetchVpnUserZones(props);
    // Then
    expect(result.error).toMatchObject({
      code: 'connection-failed',
      message: 'Request failed with status code 503',
    });
  });
});
