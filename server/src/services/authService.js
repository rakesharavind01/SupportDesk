import bcrypt from "bcryptjs";
import { User } from "../models/User.js";
import { HttpError } from "../utils/httpError.js";
import { signUserToken } from "../utils/jwt.js";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const minimumPasswordLength = 8;

function validateCredentials({ name, email, password }, registering) {
  if (registering && (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 80)) {
    throw new HttpError(400, "VALIDATION_ERROR", "Name must be between 2 and 80 characters.");
  }
  if (typeof email !== "string" || !emailPattern.test(email.trim()) || email.length > 254) {
    throw new HttpError(400, "VALIDATION_ERROR", "A valid email address is required.");
  }
  if (
    typeof password !== "string" ||
    (registering ? password.length < minimumPasswordLength || password.length > 128 : password.length === 0)
  ) {
    throw new HttpError(
      400,
      "VALIDATION_ERROR",
      registering ? "Password must be between 8 and 128 characters." : "Password is required.",
    );
  }
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

export async function registerUser(input) {
  validateCredentials(input ?? {}, true);
  const email = input.email.trim().toLowerCase();
  const existingUser = await User.exists({ email });
  if (existingUser) {
    throw new HttpError(409, "EMAIL_IN_USE", "An account with this email already exists.");
  }

  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await User.create({
    name: input.name.trim(),
    email,
    passwordHash,
    role: "requester",
  });

  return { user: publicUser(user), token: signUserToken(user) };
}

export async function loginUser(input) {
  validateCredentials(input ?? {}, false);
  const user = await User.findOne({ email: input.email.trim().toLowerCase() }).select("+passwordHash");
  if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
    throw new HttpError(401, "INVALID_CREDENTIALS", "Email or password is incorrect.");
  }

  return { user: publicUser(user), token: signUserToken(user) };
}

export async function getAuthenticatedUser(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new HttpError(401, "UNAUTHENTICATED", "The authenticated account no longer exists.");
  }
  return publicUser(user);
}
