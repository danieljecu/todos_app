import { Request, Response } from "express";
import * as jwt from "jsonwebtoken";
import * as bcrypt from "bcryptjs";
import {
  ACCESS_TOKEN_SECRET,
  REFRESH_TOKEN_SECRET,
} from "../middlewares/checkJwt";
import { UserService } from "./../services";
import { toPublicUser } from "../utils/publicUser";
import Logger from "../utils/logger";

async function refreshToken(req: Request, res: Response) {
  const { refreshToken } = req.body;

  try {
    const jwtPayload = <jwt.JwtPayload>jwt.verify(String(refreshToken), REFRESH_TOKEN_SECRET, {
      algorithms: ["HS256"],
    });

    const user = await UserService.getUserById(Number(jwtPayload.id));
    if (!user) {
      res.status(401).json({ error: "Invalid refresh token" });
      return;
    }

    const newToken = createAccessToken({ id: user.id, email: user.email ?? "" });
    res.status(200).json({ accessToken: newToken });
  } catch (error) {
    res.status(401).json({ error: "Invalid refresh token" });
  }
}

async function logout(req: Request, res: Response) {
  Logger.http("logout");
  res.status(200).json({ message: "logout success" });
}

async function login(req: Request, res: Response) {
  try {
    const { email, password } = req.body;
    const userByEmail = await UserService.getUserByEmail(email);

    if (!userByEmail || !userByEmail.password) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const passwordsMatchCheck = await bcrypt.compare(
      password,
      userByEmail.password
    );

    if (!passwordsMatchCheck) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const publicUser = toPublicUser(userByEmail);
    res.status(200).json({
      user: publicUser,
      success: true,
      accessToken: createAccessToken(publicUser),
      refreshToken: createRefreshToken(publicUser),
    });
  } catch (db_error) {
    Logger.error("login failed", db_error);
    res.status(500).json({ error: "Unable to log in" });
  }
}

async function createUser(req: Request, res: Response) {
  try {
    const { username, email, password, first_name, last_name } = req.body;
    const hashPassword = await bcrypt.hash(String(password).trim(), 10);
    const existing = await UserService.getUserByEmail(email);

    if (existing) {
      return res.status(409).json({ error: "An account with that email already exists" });
    }

    const requestedUsername = String(username || email.split("@")[0] || "user").trim() || "user";
    let suffix = 0;
    let newUser;

    while (!newUser && suffix < 50) {
      const uniqueUsername = suffix === 0 ? requestedUsername : `${requestedUsername}${suffix}`;
      suffix += 1;
      if (await UserService.getUserByUsername(uniqueUsername)) {
        continue;
      }
      try {
        newUser = await UserService.createNewUser({
          username: uniqueUsername,
          email,
          hashPassword,
          first_name,
          last_name,
        });
      } catch (createError: any) {
        if (createError?.code === "P2002" && String(createError?.meta?.target || "").includes("username")) {
          continue;
        }
        throw createError;
      }
    }

    if (!newUser) {
      res.status(500).json({ error: "Unable to create account" });
      return;
    }

    const publicUser = toPublicUser(newUser);
    res.status(201).json({
      user: publicUser,
      success: true,
      accessToken: createAccessToken(publicUser),
      refreshToken: createRefreshToken(publicUser),
    });
  } catch (db_error) {
    Logger.error("register failed", db_error);
    res.status(500).json({ error: "Unable to create account" });
  }
}

interface User {
  id: number;
  email?: string | null;
}

export const createAccessToken = (user: User) => {
  return jwt.sign({ id: user.id, email: user.email ?? "" }, ACCESS_TOKEN_SECRET, {
    expiresIn: "15m",
  });
};

export const createRefreshToken = (user: User) => {
  return jwt.sign(
    {
      id: user.id,
      email: user.email ?? "",
    },
    REFRESH_TOKEN_SECRET,
    {
      expiresIn: "7d",
    }
  );
};

async function getHealth(req: Request, res: Response) {
  res.sendStatus(200);
}

export { getHealth, refreshToken, login, logout, createUser };
