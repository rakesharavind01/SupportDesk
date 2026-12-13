import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { currentUser, login, register } from "../controllers/authController.js";
import { authenticate } from "../middleware/authenticate.js";

export const authRoutes = Router();

authRoutes.post("/register", register);
authRoutes.post(
  "/login",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: { code: "RATE_LIMITED", message: "Too many login attempts. Try again later." } },
  }),
  login,
);
authRoutes.get("/me", authenticate, currentUser);
