/**
 * Custom error class so controllers can "throw" an error with an HTTP status
 * code and a detailed list of validation errors (if any); the central error
 * handler middleware then catches it and returns a consistent JSON response.
 */
class ApiError extends Error {
  constructor(statusCode, message, errors = []) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.isApiError = true;
  }

  static badRequest(message, errors = []) {
    return new ApiError(400, message, errors);
  }

  static notFound(message = "Data not found") {
    return new ApiError(404, message);
  }
}

module.exports = ApiError;
