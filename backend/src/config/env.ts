import dotenv from "dotenv";

// Load .env
dotenv.config();

function getEnv(key: string, defaultValue?: string, required = true): string {
    const value = process.env[key] || defaultValue;
    if (required && !value) {
        throw new Error(`❌ MISSING_REQUIRED_ENV_VAR: ${key}`);
    }
    return value || "";
}

export const config = {
    env: getEnv("NODE_ENV", "development"),
    port: parseInt(getEnv("PORT", "3001")),
    frontendUrl: getEnv("FRONTEND_URL", "http://localhost:3000"),
    logLevel: getEnv("LOG_LEVEL", "info"),

    db: {
        mongodbUri: getEnv("MONGODB_URI"),
        redisUrl: getEnv("REDIS_URL"),
    },

    jwt: {
        secret: getEnv("JWT_SECRET"),
        expiry: getEnv("JWT_EXPIRY", "7d"),
        refreshSecret: getEnv("REFRESH_TOKEN_SECRET"),
        refreshExpiry: getEnv("REFRESH_TOKEN_EXPIRY", "30d"),
    },

    session: {
        secret: getEnv("SESSION_SECRET"),
    },

    oauth: {
        google: {
            clientId: getEnv("GOOGLE_CLIENT_ID"),
            clientSecret: getEnv("GOOGLE_CLIENT_SECRET"),
            callbackUrl: getEnv("GOOGLE_CALLBACK_URL"),
        },
        github: {
            clientId: getEnv("GITHUB_CLIENT_ID", "", false),
            clientSecret: getEnv("GITHUB_CLIENT_SECRET", "", false),
            callbackUrl: getEnv("GITHUB_CALLBACK_URL", "", false),
        },
    },

    email: {
        host: getEnv("SMTP_HOST", "smtp.gmail.com"),
        port: parseInt(getEnv("SMTP_PORT", "587")),
        user: getEnv("SMTP_USER", "", false),
        pass: getEnv("SMTP_PASS", "", false),
    },

    adminEmails: getEnv("ADMIN_EMAILS", "").split(",").map(e => e.trim()),
};

export default config;
