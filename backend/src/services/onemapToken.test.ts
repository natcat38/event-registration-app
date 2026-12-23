import axios from 'axios';

jest.mock('axios');

import { lookupAddress } from './onemap';
import { REQUEST_TIMEOUT_MS, getToken, resetTokenCache } from './onemapToken';

const mockedAxios = axios as jest.Mocked<typeof axios>;
const NOW = new Date('2026-04-20T00:00:00.000Z');

const tokenLasting = (seconds: number) => ({
  status: 200,
  data: { access_token: 'token-abc', expiry_timestamp: NOW.getTime() / 1000 + seconds },
});

beforeEach(() => {
  jest.resetAllMocks();
  jest.useFakeTimers({ now: NOW });
  resetTokenCache();
});
afterEach(() => jest.useRealTimers());

it('replaces a token five minutes before it expires, and not sooner', async () => {
  mockedAxios.post.mockResolvedValue(tokenLasting(3600));
  await getToken();

  jest.setSystemTime(NOW.getTime() + 54 * 60_000);
  await getToken();
  expect(mockedAxios.post).toHaveBeenCalledTimes(1);

  jest.setSystemTime(NOW.getTime() + 55 * 60_000);
  await getToken();
  expect(mockedAxios.post).toHaveBeenCalledTimes(2);
});

it('gives the token request and the search a time limit each', async () => {
  mockedAxios.post.mockResolvedValue(tokenLasting(3600));
  mockedAxios.get.mockResolvedValue({ status: 200, data: { results: [] } });
  await lookupAddress('018956');

  const limited = expect.objectContaining({ timeout: REQUEST_TIMEOUT_MS });
  expect(mockedAxios.post).toHaveBeenCalledWith(expect.any(String), expect.anything(), limited);
  expect(mockedAxios.get).toHaveBeenCalledWith(expect.any(String), limited);
});
