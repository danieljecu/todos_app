import { NextFunction, Response, Request } from "express";
import * as jwt from "jsonwebtoken";
import dotenv from "dotenv";

// These secrets are resolved at module load, which happens before index.ts runs
// its own dotenv.config(); load env here too so a local .env is honored. Idempotent.
dotenv.config();

const isProd = process.env.NODE_ENV === "production";

function requireSecret(name: string): string {
  const value = process.env[name];
  if (!value) {
    if (isProd) {
      throw new Error(`Missing required environment variable: ${name}`);
    }
    return "not-a-secret"; // dev/test only fallback
  }
  return value;
}

const ACCESS_TOKEN_SECRET = requireSecret("ACCESS_TOKEN_SECRET");
const REFRESH_TOKEN_SECRET = requireSecret("REFRESH_TOKEN_SECRET");
const expiresIn = "1m";

export interface AuthUser {
  id: number;
  email: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

async function verifyToken(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }

  try {
    const tokenVerified =
      req.path === "/refresh"
        ? <jwt.JwtPayload>jwt.verify(token, REFRESH_TOKEN_SECRET, { algorithms: ["HS256"] })
        : <jwt.JwtPayload>jwt.verify(token, ACCESS_TOKEN_SECRET, { algorithms: ["HS256"] });

    if (!tokenVerified?.id) {
      res.status(401).json({ error: "Access not permitted" });
      return;
    }

    req.user = {
      id: Number(tokenVerified.id),
      email: String(tokenVerified.email ?? ""),
    };
    next();
  } catch (error) {
    res.status(401).json({
      error: "Access not permitted",
    });
  }
}

export { verifyToken, ACCESS_TOKEN_SECRET, REFRESH_TOKEN_SECRET, expiresIn };
