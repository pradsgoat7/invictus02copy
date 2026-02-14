import dotenv from "dotenv";
import path from "path";

const rootEnvPath = path.resolve(process.cwd(), ".env");
//const srcEnvPath = path.resolve(process.cwd(), "src", ".env");

// Prefer src/.env for this project setup, fallback to root .env.
const result = dotenv.config({ path: rootEnvPath });
if (result.error) {
  dotenv.config({ path: rootEnvPath });
}

const required = ["DATABASE_URL", "JWT_SECRET"];
for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT || 5000),
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "1d",
  bcryptSaltRounds: Number(process.env.BCRYPT_SALT_ROUNDS || 12),
  uploadMaxMb: Number(process.env.UPLOAD_MAX_MB || 10)
};

export default env;
