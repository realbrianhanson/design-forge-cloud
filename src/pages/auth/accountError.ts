// Auth errors can be Error instances or plain responses from the database.
export function accountError(reason: unknown, fallback: string): string {
  if (reason && typeof reason === 'object' && 'message' in reason && typeof reason.message === 'string') {
    return reason.message || fallback;
  }
  return fallback;
}
