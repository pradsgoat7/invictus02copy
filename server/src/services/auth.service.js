import bcrypt from "bcryptjs";
import env from "../config/env.js";
import * as userRepo from "../repositories/user.repo.js";
import { generateToken } from "../utils/jwt.js";
import { AppError } from "../utils/validator.js";
import { validateLoginInput, validateRegisterInput } from "../models/user.model.js";

export const register = async (payload) => {
  const { email, password } = validateRegisterInput(payload);

  const existing = await userRepo.findByEmail(email);
  if (existing) {
    throw new AppError("Email already registered", 409);
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptSaltRounds);
  const user = await userRepo.createUser({ email, passwordHash });
  const token = generateToken({ sub: user.id, email: user.email });

  return { user, token };
};

export const login = async (payload) => {
  const { email, password } = validateLoginInput(payload);
  const user = await userRepo.findByEmail(email);

  if (!user) {
    throw new AppError("Invalid credentials", 401);
  }

  const isValid = await bcrypt.compare(password, user.password_hash);
  if (!isValid) {
    throw new AppError("Invalid credentials", 401);
  }

  const token = generateToken({ sub: user.id, email: user.email });

  return {
    user: { id: user.id, email: user.email, created_at: user.created_at },
    token
  };
};

export const getMe = async (userId) => {
  const user = await userRepo.findById(userId);
  if (!user) {
    throw new AppError("User not found", 404);
  }
  return user;
};
