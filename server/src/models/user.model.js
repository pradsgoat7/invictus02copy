import { AppError, requireFields } from "../utils/validator.js";

export const validateRegisterInput = (payload) => {
  requireFields(payload, ["email", "password"]);

  const email = String(payload.email).trim().toLowerCase();
  const password = String(payload.password);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError("Invalid email format", 400);
  }

  if (password.length < 8) {
    throw new AppError("Password must be at least 8 characters", 400);
  }

  return { email, password };
};

export const validateLoginInput = (payload) => {
  requireFields(payload, ["email", "password"]);

  return {
    email: String(payload.email).trim().toLowerCase(),
    password: String(payload.password)
  };
};
