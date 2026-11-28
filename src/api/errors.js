/**
 * Structured error class matching HTTP REST semantics so the UI handles
 * client-side storage errors identically to real network API errors.
 */
export class ApiError extends Error {
  constructor(status, message, code = 'API_ERROR', details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}
