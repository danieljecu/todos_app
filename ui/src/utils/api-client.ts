import axios from "axios";
import { TokenService } from "../services";

const client = axios.create({
  baseURL: process.env.REACT_APP_API_HOST || "http://localhost:3000",
  headers: {
    "Content-Type": "application/json",
  },
});

client.interceptors.request.use((config) => {
  const accessToken = TokenService.getLocalAccessToken();
  if (accessToken) {
    config.headers.authorization = `Bearer ${accessToken}`;
  }
  return config;
});

client.interceptors.response.use(
  (response) => response,
  async (err) => {
    const originalConfig = err.config;
    if (err.response?.status === 401 && originalConfig && !originalConfig._retry) {
      const refreshToken = TokenService.getLocalRefreshToken();
      if (refreshToken && originalConfig.url !== "/refresh") {
        originalConfig._retry = true;
        try {
          const rs = await client.post("/refresh", { refreshToken });
          TokenService.setAccessToken(rs.data.accessToken);
          originalConfig.headers.authorization = `Bearer ${rs.data.accessToken}`;
          return client(originalConfig);
        } catch (refreshError) {
          TokenService.handleLogout();
          window.dispatchEvent(new Event("auth:session-expired"));
          return Promise.reject(refreshError);
        }
      }
    }
    return Promise.reject(err);
  }
);

export default client;

export function getApiErrorMessage(error: unknown, fallback: string) {
  if (typeof error === "object" && error && "response" in error) {
    const response = (error as { response?: { data?: { error?: string; errors?: { msg: string }[] } } }).response;
    if (response?.data?.error) return response.data.error;
    if (response?.data?.errors?.[0]?.msg) return response.data.errors[0].msg;
  }
  return fallback;
}
