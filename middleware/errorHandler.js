/**
 * Global error-handling middleware to prevent server crashes
 * and avoid leaking sensitive stack traces.
 */
function errorHandler(err, req, res, next) {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({
      status: "invalid_json",
      message: "Malformed JSON in request body.",
    });
  }

  return res.status(500).json({
    status: "error",
    message: "Internal server error.",
  });
}

module.exports = errorHandler;

