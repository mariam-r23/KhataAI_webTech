export class AppError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}
export const badRequest = (m, d) => new AppError(400, m, d);
export const unauthorized = (m = 'Authentication required') => new AppError(401, m);
export const notFound = (m = 'Not found') => new AppError(404, m);
export const unprocessable = (m, d) => new AppError(422, m, d);
