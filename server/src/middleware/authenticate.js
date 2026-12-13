import { verifyUserToken } from "../utils/jwt.js";

export function authenticate(req, res, next) {
  const authorization = req.get("authorization");
  const [scheme, token] = authorization?.split(" ") ?? [];

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({
      error: { code: "UNAUTHENTICATED", message: "A bearer token is required." },
    });
  }

  try {
    const payload = verifyUserToken(token);
    if (typeof payload !== "object" || typeof payload.sub !== "string") {
      return res.status(401).json({
        error: { code: "INVALID_TOKEN", message: "The authentication token is invalid." },
      });
    }

    req.auth = { userId: payload.sub, role: payload.role };
    return next();
  } catch {
    return res.status(401).json({
      error: { code: "INVALID_TOKEN", message: "The authentication token is invalid or expired." },
    });
  }
}
