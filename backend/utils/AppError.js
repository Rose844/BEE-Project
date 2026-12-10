// An Error that carries an HTTP status code, so controllers can simply
// "throw new AppError('Not found', 404)" and the central error handler responds.
class AppError extends Error {
  constructor(message, statusCode = 500, details) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
  }
}
module.exports = AppError;
