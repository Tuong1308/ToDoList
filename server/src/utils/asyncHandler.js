/**
 * Wraps async controller functions to automatically catch errors (rejected
 * promises) and forward them to the central error-handling middleware,
 * avoiding repetitive try/catch blocks in every controller.
 */
function asyncHandler(fn) {
  return function wrapped(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;
