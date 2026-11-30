const env = process.env;

export const IS_DEV = env.NODE_ENV === "development";

export const PORT = Number(env.PORT) || 7542;

export const MONGO_DB_URI = env.MONGO_DB_URI || "mongodb://localhost:27017/study-cards";

export const API_PREFIX = "/2.0";

// Comma-separated list of origins allowed to make credentialed requests.
// When empty, only http://localhost and http://127.0.0.1 origins (any port) are allowed.
export const CORS_ORIGINS = (env.CORS_ORIGINS || "")
    .split(",")
    .map(origin => origin.trim())
    .filter(Boolean);

// Base URL of the frontend, used to build the password reset link.
export const FRONTEND_URL = (env.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, "");

export const MAIL_USER = env.MAIL_USER || "";
export const MAIL_PASS = env.MAIL_PASS || "";
export const MAIL_FROM = env.MAIL_FROM || MAIL_USER;
