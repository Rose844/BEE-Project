// Express 4 does not catch errors thrown inside async functions.
// This wrapper forwards any rejected promise to next(), i.e. to the error handler.
module.exports = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
