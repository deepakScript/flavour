// common/middleware/notFound.ts

import {
    Request,
    Response,
    NextFunction,
} from "express";

import {
    ApiError,
} from "../common/ApiError";

export const notFound = (
    req: Request,
    res: Response,
    next: NextFunction,
) => {

    next(
        ApiError.notFound(
            `${req.method} ${req.originalUrl}`,
        ),
    );
};