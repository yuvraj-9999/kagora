
import { logSafeError } from "../shared/logging/safeError.js";

const errorHandler = (err, req, res, next) => {
    logSafeError("Request error:", err, {
        method: req.method,
        path: req.originalUrl || req.url,
    });

    if (res.headersSent) {
        return next(err);
    }

    const statusCode = err.statusCode || 500;

    const message = err.isOperational
        ? err.message
        : "Internal Server Error";

    return res.status(statusCode).json({
        success: false,
        message,
    });
};

export default errorHandler;
