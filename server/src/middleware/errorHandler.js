import { HttpError } from "../utils/httpError.js";

export function notFoundHandler(req, res, next) {
  next(new HttpError(404, "NOT_FOUND", "The requested resource was not found."));
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error instanceof HttpError) {
    return res.status(error.status).json({
      error: { code: error.code, message: error.message },
    });
  }

  if (error?.code === 11000) {
    return res.status(409).json({
      error: { code: "EMAIL_IN_USE", message: "An account with this email already exists." },
    });
  }

  if (error?.name === "ValidationError" || error?.name === "CastError") {
    return res.status(400).json({
      error: { code: "VALIDATION_ERROR", message: "The supplied data is invalid." },
    });
  }

  console.error(error);
  return res.status(500).json({
    error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred." },
  });
}
