/**
 * Normalise an Axios error or a plain Error into { message, status }.
 */
export function toApiError(err) {
  return {
    message: err?.userMessage ?? err?.message ?? 'An unexpected error occurred.',
    status:  err?.response?.status ?? null,
  }
}
