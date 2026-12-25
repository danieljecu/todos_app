import * as AuthController from "../auth.controller";
import * as UserService from "../../services/user.service";
import { when } from "jest-when";
import * as jwt from "jsonwebtoken";
import * as bcrypt from "bcryptjs";
import {
  ACCESS_TOKEN_SECRET,
  REFRESH_TOKEN_SECRET,
} from "../../middlewares/checkJwt";

jest.mock("bcryptjs");
jest.mock("jsonwebtoken");
jest.mock("../../services/user.service");

describe("auth Controller", () => {
  describe("login", () => {
    it("should return 401 when the password is wrong", async () => {
      const req = { body: { email: "email", password: "password" } };
      const res: any = {};
      res.status = jest.fn().mockReturnValue(res);
      res.json = jest.fn().mockReturnValue(res);

      when(UserService.getUserByEmail)
        .calledWith("email")
        .mockReturnValueOnce({
          id: 6,
          email: "test22@test.com",
          password: "hashed",
        } as any);
      when(bcrypt.compare).calledWith("password", "hashed").mockReturnValueOnce(false as any);

      await AuthController.login(req as any, res as any);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({ error: "Invalid email or password" });
    });

    it("should return 200 Response when member authenticated", async () => {
      const email = "email";
      const passwordInput = "password";
      const accessToken = "access";
      const refreshToken = "refresh";
      const userByEmail = {
        id: 6,
        email: "test22@test.com",
        username: null,
        password:
          "$2a$10$TDjOVKZ0qd3YlnkwBBGESuSyhz9UOjPxiRrn/9x8aLhzuIiJ39paS",
        first_name: null,
        last_name: null,
      };

      const req = {
        body: {
          email: email,
          password: passwordInput,
        },
      };

      const res: any = {};
      res.status = jest.fn().mockReturnValue(res);
      res.json = jest.fn().mockReturnValue(res);

      when(UserService.getUserByEmail)
        .calledWith(email)
        .mockReturnValueOnce(<any>userByEmail);

      when(bcrypt.compare)
        .calledWith(passwordInput, userByEmail.password)
        .mockReturnValueOnce(true as any);

      (jwt.sign as jest.Mock)
        .mockReturnValueOnce(accessToken)
        .mockReturnValueOnce(refreshToken);

      await AuthController.login(req as any, res as any);

      expect(UserService.getUserByEmail).toHaveBeenCalledWith(email);
      expect(res.status).toHaveBeenCalledWith(200);
      expect(bcrypt.compare).toHaveBeenCalledWith(
        passwordInput,
        userByEmail.password
      );
      expect(jwt.sign).toHaveBeenCalledWith(
        expect.objectContaining({ id: userByEmail.id, email: userByEmail.email }),
        ACCESS_TOKEN_SECRET,
        expect.objectContaining({ expiresIn: "15m" })
      );
      expect(jwt.sign).toHaveBeenCalledWith(
        expect.objectContaining({ id: userByEmail.id, email: userByEmail.email }),
        REFRESH_TOKEN_SECRET,
        expect.objectContaining({ expiresIn: "7d" })
      );
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          accessToken,
          refreshToken,
          user: expect.not.objectContaining({ password: expect.anything() }),
        })
      );
    });
  });
});
