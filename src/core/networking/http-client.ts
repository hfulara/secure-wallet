import { AppError } from '../errors/app-error';
export async function requestJson<T>(
  url: string,
  options?: RequestInit,
): Promise<T> {
  const response = await fetch(url, options);
  if (!response.ok)
    throw new AppError(
      `Request failed with status ${response.status}`,
      'server',
    );
  return (await response.json()) as T;
}
