import { Result } from '@internxt/drive-desktop-core/build/common/result';

type Page = { nextCursor: string | null };

type Props<P extends Page, T> = {
  fetchPage: (cursor?: string) => Promise<Result<P, Error>>;
  getItems: (page: P) => T[];
};

export async function fetchAllPages<P extends Page, T>({
  fetchPage,
  getItems,
}: Props<P, T>): Promise<Result<T[], Error>> {
  const items: T[] = [];
  let cursor: string | undefined;

  do {
    const { data, error } = await fetchPage(cursor);
    if (error) return Result.err(error);

    items.push(...getItems(data));
    cursor = data.nextCursor ?? undefined;
  } while (cursor);

  return Result.ok(items);
}
