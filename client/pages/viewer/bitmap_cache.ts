import type { BitmapCache, BitmapEntry } from '@shared/types.ts';

export const create_bitmap_cache = (budget_bytes: number): BitmapCache => {
  const cache = new Map<string, BitmapEntry>();
  let cache_bytes = 0;

  const get = (key: string): BitmapEntry | undefined => {
    const entry = cache.get(key);
    if (!entry) return undefined;

    cache.delete(key);
    cache.set(key, entry);
    return entry;
  };

  const put = (key: string, entry: BitmapEntry): void => {
    const existing = cache.get(key);
    if (existing) cache_bytes -= existing.bytes;

    cache.set(key, entry);
    cache_bytes += entry.bytes;

    while (cache_bytes > budget_bytes && cache.size > 1) {
      const oldest_key = cache.keys().next().value as string;
      if (oldest_key === key) break;
      const evicted = cache.get(oldest_key);
      if (!evicted) break;
      cache.delete(oldest_key);
      cache_bytes -= evicted.bytes;
    }
  };

  const clear = (): void => {
    cache.clear();
    cache_bytes = 0;
  };

  return { get, put, clear };
};
