const AppError = require("../utils/AppError");

const notFound = (req, res, next) => next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));

// Central error handler: every error in the app ends up here.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let status = err.statusCode || 500;
  let message = err.message || "Server error";
  let details = err.details;

  if (err.name === "ValidationError" && err.errors) {            // Mongoose schema validation
    status = 400;
    details = Object.values(err.errors).map((e) => e.message);
    message = details[0];
  } else if (err.name === "CastError") {                          // malformed ObjectId
    status = 400; message = "Invalid id.";
  } else if (err.code === 11000) {                                // unique index violated
    status = 409;
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || "value";
    message = field === "email" ? "This email is already registered." : "This username is already taken.";
  } else if (err.name === "MulterError") {                        // upload limits
    status = 400;
    message = err.code === "LIMIT_FILE_SIZE" ? "Image is too large (max 2 MB)." : `Upload error: ${err.message}`;
  } else if (err.type === "entity.parse.failed") {
    status = 400; message = "Malformed JSON body.";
  } else if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    status = 401; message = "Invalid or expired token.";
  }

  if (status >= 500) {
    console.error(err);
    if (process.env.NODE_ENV === "production") message = "Something went wrong on the server.";
  }
  res.status(status).json({ success: false, message, ...(details ? { errors: details } : {}) });
};

module.exports = { notFound, errorHandler };
