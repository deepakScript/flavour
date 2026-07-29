// apps/api/src/utils/response.ts

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data: T | null;
}

/**
 * Standard Success Response Formatter
 */
export const sendSuccess = <T>(message: string, data: T = null as T): ApiResponse<T> => {
  return {
    success: true,
    message,
    data,
  };
};

/**
 * Standard Error Response Formatter
 */
export const sendError = (message: string): ApiResponse<null> => {
  return {
    success: false,
    message,
    data: null,
  };
};
