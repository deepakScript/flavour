// common/middleware/validate.ts

import {
    ZodObject,
    ZodError,
} from "zod";

import {
    Request,
    Response,
    NextFunction,
} from "express";

import {
    ApiError,
} from "../common/ApiError";

export const validate =
    (schema: ZodObject) =>
    async (
        req: Request,
        res: Response,
        next: NextFunction,
    ) => {

        try {

            await schema.parseAsync({

                body: req.body,

                params: req.params,

                query: req.query,

            });

            next();

        } catch (error: unknown) {

            if (error instanceof ZodError) {

                return next(
                    ApiError.validation(
                        error.flatten(),
                    ),
                );
            }

            next(error);
        }
    };