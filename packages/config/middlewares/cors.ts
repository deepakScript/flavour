import cors, { type CorsOptions } from "cors";

const isProduction = process.env.NODE_ENV === "production";
// Split allowed origins string (e.g. "https://myapp.com,https://myapp.com")
const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(",") || [];

const corsOptions: CorsOptions = {
  origin: (origin, callback) => {
    // Allow local development tools / same-origin requests (origin is undefined)
    if (!origin || !isProduction) {
      return callback(null, true);
    }
    
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    
    return callback(new Error("Blocked by Cross-Origin Resource Sharing security policy"));
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  exposedHeaders: ["Content-Range", "X-Content-Range"],
  credentials: true,
  maxAge: 86400, // Cache preflight options requests for 24 hours
};

export const corsMiddleware = cors(corsOptions);
