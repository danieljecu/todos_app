import { IUserDetails } from "interfaces";

function getLocalAccessToken() {
  return localStorage.getItem("accessToken");
}

function getLocalRefreshToken() {
  return localStorage.getItem("refreshToken");
}

function setAccessToken(token: string) {
  localStorage.setItem("accessToken", token);
}

function setRefreshToken(token: string) {
  localStorage.setItem("refreshToken", token);
}

function handleLogout() {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("user");
}

function getUser(): IUserDetails | null {
  const raw = localStorage.getItem("user");
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as IUserDetails;
    return parsed?.id ? parsed : null;
  } catch {
    return null;
  }
}

function setUser(user: IUserDetails) {
  localStorage.setItem("user", JSON.stringify(user));
}

const TokenService = {
  getLocalAccessToken,
  getLocalRefreshToken,
  setAccessToken,
  setRefreshToken,
  handleLogout,
  setUser,
  getUser,
};

export default TokenService;
