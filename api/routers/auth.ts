import {
  getHealth,
  createUser,
  login,
  refreshToken,
  logout,
} from "../controllers/auth.controller";
import { Router } from "express";
import { check } from "express-validator";
import generalValidate from "./generalValidate";

const AuthRouter = Router();

AuthRouter.get("/health", generalValidate, getHealth);

AuthRouter.post("/refresh", generalValidate, refreshToken);

AuthRouter.post("/logout", generalValidate, logout);

AuthRouter.post(
  "/register",
  [
    check("email").isEmail().withMessage("Enter a valid email address"),
    check("password")
      .trim()
      .isLength({ min: 8 })
      .withMessage("Password must be at least 8 characters long"),
  ],
  generalValidate,
  createUser
);

AuthRouter.post(
  "/login",
  [
    check("email").isEmail().withMessage("Enter a valid email address"),
    check("password")
      .trim()
      .isLength({ min: 3 })
      .withMessage("Password must be at least 3 characters long"),
  ],
  generalValidate,
  login
);

export default AuthRouter;
