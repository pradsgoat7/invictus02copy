import { verifyToken } from "../utils/jwt.js";
import { AppError } from "../utils/validator.js";

export const authMiddleware = (req, _res, next) => {
  const authorization = req.headers.authorization || "";
  const [scheme, token] = authorization.split(" ");

  if (scheme !== "Bearer" || !token) {
    return next(new AppError("Unauthorized", 401));
  }

  try {
    const payload = verifyToken(token);
    req.user = { id: Number(payload.sub), email: payload.email };
    return next();
  } catch {
    return next(new AppError("Invalid or expired token", 401));
  }
};
