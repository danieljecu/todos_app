import { AxiosResponse } from "axios";
import client from "../utils/api-client";
import { IUserSession } from "interfaces/users";
import { TokenService } from "services";

interface UserCredentials {
  email: string;
  password: string;
}

const login = ({
  email,
  password,
}: UserCredentials): Promise<AxiosResponse<IUserSession>> => {
  return client.post<IUserSession>("/login", { email, password });
};

const register = ({
  email,
  password,
}: UserCredentials): Promise<AxiosResponse<IUserSession>> => {
  return client.post<IUserSession>("/register", { email, password });
};

const logout = async (): Promise<void> => {
  try {
    await client.post("/logout");
  } catch {
    // Client session is cleared even if the API logout call fails.
  } finally {
    TokenService.handleLogout();
  }
};

const AuthService = {
  login,
  register,
  logout,
};

export default AuthService;
