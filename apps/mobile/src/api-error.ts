export class ApiError extends Error {
  constructor(
    /** 0 when the server could not be reached. */
    readonly status: number,
    readonly code: string,
  ) {
    super(code);
  }
}

export const isOffline = (error: unknown) => error instanceof ApiError && error.status === 0;
export const isSignedOut = (error: unknown) => error instanceof ApiError && error.status === 401;
/** The server will never accept it, however often it is sent: too old, for example. */
export const isRefused = (error: unknown) =>
  error instanceof ApiError && [400, 409].includes(error.status);
