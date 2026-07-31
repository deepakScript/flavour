import {
    Request,
    Response,
    NextFunction,
    RequestHandler,
} from "express";

// Widened type to allow sub-types of Request (e.g. AuthenticatedRequest)
// while still returning a standard Express RequestHandler.
type AsyncHandler<TReq extends Request = Request> = (
    req: TReq,
    res: Response,
    next: NextFunction,
) => Promise<unknown>;

export const asyncHandler =
    <TReq extends Request = Request>(handler: AsyncHandler<TReq>): RequestHandler =>
    (req, res, next) => {
        Promise.resolve(handler(req as TReq, res, next))
            .catch(next);
    };