export class AppError extends Error {
  constructor(
    message: string,
    public readonly code = 'unknown',
  ) {
    super(message);
    this.name = 'AppError';
  }
}
export function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}
