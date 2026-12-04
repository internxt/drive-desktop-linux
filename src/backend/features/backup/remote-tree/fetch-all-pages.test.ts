import type { Result } from '@internxt/drive-desktop-core/build/common/result';
import { calls } from '../../../../../tests/vitest/utils.helper';
import { fetchAllPages } from './fetch-all-pages';

describe('fetch-all-pages', () => {
  type TestPage = { items: string[]; nextCursor: string | null };

  const fetchPage = vi.fn<(cursor?: string) => Promise<Result<TestPage, Error>>>();
  const getItems = (page: TestPage) => page.items;

  it('should follow the cursor and join the items of every page', async () => {
    fetchPage
      .mockResolvedValueOnce({ data: { items: ['a'], nextCursor: 'next' } })
      .mockResolvedValueOnce({ data: { items: ['b', 'c'], nextCursor: null } });

    const result = await fetchAllPages({ fetchPage, getItems });

    expect(result.data).toStrictEqual(['a', 'b', 'c']);
    calls(fetchPage).toStrictEqual([undefined, 'next']);
  });

  it('should return the error and stop when a page fails', async () => {
    const error = new Error('page failed');
    fetchPage.mockResolvedValueOnce({ data: { items: ['a'], nextCursor: 'next' } }).mockResolvedValueOnce({ error });

    const result = await fetchAllPages({ fetchPage, getItems });

    expect(result.error).toBe(error);
    expect(fetchPage).toHaveBeenCalledTimes(2);
  });
});
