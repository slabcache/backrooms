export const guard = async <T = void, E = Error>(
  callback: () => T | Promise<T>,
  handler?: (error: Error) => E | Promise<E>,
): Promise<T | E | null> => {
  try {
    return await callback();
  } catch (error) {
    return handler?.(error as Error) || null;
  }
};
