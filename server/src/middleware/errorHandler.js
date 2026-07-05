const ApiError = require("../utils/ApiError");

/**
 * Central error-handling middleware — every error (thrown ApiError or an
 * unexpected one) passes through here and is returned as JSON in a single
 * consistent format, so the frontend always knows which fields to expect.
 */
// eslint-disable-next-line no-unused-vars -- Express only recognizes this as error-handling middleware when it has all 4 parameters (err, req, res, next).
function errorHandler(err, req, res, _next) {
  if (err && err.isApiError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      errors: err.errors && err.errors.length ? err.errors : undefined,
    });
  }

  // JSON body that failed to parse (express.json() throws a SyntaxError)
  if (err instanceof SyntaxError && "body" in err) {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON payload.",
    });
  }

  console.error("[unhandled error]", err);
  return res.status(500).json({
    success: false,
    message: "Something went wrong on the server. Please try again later.",
  });
}

function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

module.exports = { errorHandler, notFoundHandler, ApiError };
