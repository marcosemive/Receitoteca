export interface ValidationIssue {
  path: string;
  message: string;
}

export class HttpError extends Error {
  constructor(
    public message: string,
    public statusCode: number = 500,
    public issues?: ValidationIssue[]
  ) {
    super(message);
    this.name = 'HttpError';
    Object.setPrototypeOf(this, HttpError.prototype);
  }
}

export function toHttpError(error: unknown, defaultStatusCode = 400): HttpError {
  if (error instanceof HttpError) return error;
  return new HttpError((error as Error).message, defaultStatusCode);
}

export default HttpError;