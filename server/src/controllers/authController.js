import {
  getAuthenticatedUser,
  loginUser,
  registerUser,
} from "../services/authService.js";

export async function register(req, res, next) {
  try {
    const result = await registerUser(req.body);
    return res.status(201).json({ data: result });
  } catch (error) {
    return next(error);
  }
}

export async function login(req, res, next) {
  try {
    const result = await loginUser(req.body);
    return res.status(200).json({ data: result });
  } catch (error) {
    return next(error);
  }
}

export async function currentUser(req, res, next) {
  try {
    const user = await getAuthenticatedUser(req.auth.userId);
    return res.status(200).json({ data: user });
  } catch (error) {
    return next(error);
  }
}
