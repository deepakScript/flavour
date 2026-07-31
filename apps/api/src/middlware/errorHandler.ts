// common/middleware/errorHandler.ts

import {
    ErrorRequestHandler,
} from "express";

import {
    ApiError,
} from "../common/ApiError";

export const errorHandler: ErrorRequestHandler = (
    error,
    req,
    res,
    next,
) => {

    if (res.headersSent) {
        return next(error);
    }

    if (error instanceof ApiError) {

        return res.status(error.statusCode).json({
            success: false,
            error: {
                code: error.code,
                message: error.message,
                details: error.details,
            },
            path: req.originalUrl,
            timestamp: new Date().toISOString(),
        });
    }

    console.error(error);

    return res.status(500).json({
        success: false,
        error: {
            code: "INTERNAL_SERVER_ERROR",
            message:
                process.env.NODE_ENV === "production"
                    ? "Something went wrong."
                    : error.message,
        },
        path: req.originalUrl,
        timestamp: new Date().toISOString(),
    });
};