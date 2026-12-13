import jwt from "jsonwebtoken";
import { config } from "../config/env.js";

export function signUserToken(user) {
  return jwt.sign({ role: user.role }, config.jwtSecret, {
    subject: user.id,
    expiresIn: config.jwtExpiresIn,
  });
}

export function verifyUserToken(token) {
  return jwt.verify(token, config.jwtSecret);
}
