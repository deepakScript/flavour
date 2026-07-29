// common/errors/ApiError.ts

export enum ErrorCode {
    // Authentication
    UNAUTHORIZED = "UNAUTHORIZED",
    FORBIDDEN = "FORBIDDEN",
    INVALID_TOKEN = "INVALID_TOKEN",
    TOKEN_EXPIRED = "TOKEN_EXPIRED",
    INVALID_CREDENTIALS = "INVALID_CREDENTIALS",

    // Validation
    VALIDATION_ERROR = "VALIDATION_ERROR",
    BAD_REQUEST = "BAD_REQUEST",

    // User
    USER_NOT_FOUND = "USER_NOT_FOUND",
    EMAIL_ALREADY_EXISTS = "EMAIL_ALREADY_EXISTS",

    // Resources
    NOT_FOUND = "NOT_FOUND",
    CONFLICT = "CONFLICT",

    // Database
    DATABASE_ERROR = "DATABASE_ERROR",

    // Server
    INTERNAL_SERVER_ERROR = "INTERNAL_SERVER_ERROR",
}

export interface ApiErrorOptions {
    statusCode: number;
    code: ErrorCode;
    message: string;
    details?: unknown;
    cause?: Error;
    isOperational?: boolean;
}

export class ApiError extends Error {
    public readonly statusCode: number;
    public readonly code: ErrorCode;
    public readonly details?: unknown;
    public readonly isOperational: boolean;

    constructor({
        statusCode,
        code,
        message,
        details,
        cause,
        isOperational = true,
    }: ApiErrorOptions) {
        super(message);

        this.name = "ApiError";
        this.statusCode = statusCode;
        this.code = code;
        this.details = details;
        this.isOperational = isOperational;

        if (cause) {
            this.cause = cause;
        }

        Error.captureStackTrace(this, this.constructor);
    }

    // -----------------------------
    // 400
    // -----------------------------

    static badRequest(
        message = "Bad Request",
        details?: unknown,
    ) {
        return new ApiError({
            statusCode: 400,
            code: ErrorCode.BAD_REQUEST,
            message,
            details,
        });
    }

    static validation(details: unknown) {
        return new ApiError({
            statusCode: 422,
            code: ErrorCode.VALIDATION_ERROR,
            message: "Validation failed",
            details,
        });
    }

    // -----------------------------
    // 401
    // -----------------------------

    static unauthorized(
        message = "Unauthorized",
    ) {
        return new ApiError({
            statusCode: 401,
            code: ErrorCode.UNAUTHORIZED,
            message,
        });
    }

    static invalidCredentials() {
        return new ApiError({
            statusCode: 401,
            code: ErrorCode.INVALID_CREDENTIALS,
            message: "Invalid email or password.",
        });
    }

    static invalidToken() {
        return new ApiError({
            statusCode: 401,
            code: ErrorCode.INVALID_TOKEN,
            message: "Invalid access token.",
        });
    }

    static tokenExpired() {
        return new ApiError({
            statusCode: 401,
            code: ErrorCode.TOKEN_EXPIRED,
            message: "Token has expired.",
        });
    }

    // -----------------------------
    // 403
    // -----------------------------

    static forbidden(
        message = "Forbidden",
    ) {
        return new ApiError({
            statusCode: 403,
            code: ErrorCode.FORBIDDEN,
            message,
        });
    }

    // -----------------------------
    // 404
    // -----------------------------

    static notFound(
        resource = "Resource",
    ) {
        return new ApiError({
            statusCode: 404,
            code: ErrorCode.NOT_FOUND,
            message: `${resource} not found.`,
        });
    }

    static userNotFound() {
        return new ApiError({
            statusCode: 404,
            code: ErrorCode.USER_NOT_FOUND,
            message: "User not found.",
        });
    }

    // -----------------------------
    // 409
    // -----------------------------

    static conflict(
        message = "Conflict",
    ) {
        return new ApiError({
            statusCode: 409,
            code: ErrorCode.CONFLICT,
            message,
        });
    }

    static emailAlreadyExists() {
        return new ApiError({
            statusCode: 409,
            code: ErrorCode.EMAIL_ALREADY_EXISTS,
            message: "Email already exists.",
        });
    }

    // -----------------------------
    // 500
    // -----------------------------

    static database(
        cause?: Error,
    ) {
        return new ApiError({
            statusCode: 500,
            code: ErrorCode.DATABASE_ERROR,
            message: "Database operation failed.",
            cause,
        });
    }

    static internal(
        message = "Internal Server Error",
        cause?: Error,
    ) {
        return new ApiError({
            statusCode: 500,
            code: ErrorCode.INTERNAL_SERVER_ERROR,
            message,
            cause,
            isOperational: false,
        });
    }

    toJSON() {
        return {
            success: false,
            error: {
                code: this.code,
                message: this.message,
                details: this.details,
            },
        };
    }
}