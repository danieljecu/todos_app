import React, { useContext, useEffect, useMemo, useState } from "react";
import { AuthService, TokenService } from "../../services";
import { AxiosResponse } from "axios";
import { IUserDetails } from "interfaces";
import { IUserSession } from "interfaces/users";

interface UserCredentialsFormDataType {
  email: string;
  password: string;
}

interface IAuthContext {
  user: IUserDetails | null;
  initializing: boolean;
  logout: () => Promise<void>;
  login: (
    formData: UserCredentialsFormDataType
  ) => Promise<AxiosResponse<IUserSession>>;
  register: (
    formData: UserCredentialsFormDataType
  ) => Promise<AxiosResponse<IUserSession>>;
}

const AuthContext = React.createContext<IAuthContext | null>(null);

function persistSession(response: AxiosResponse<IUserSession>) {
  if (response.data.accessToken) {
    TokenService.setAccessToken(response.data.accessToken);
  }
  if (response.data.refreshToken) {
    TokenService.setRefreshToken(response.data.refreshToken);
  }
  if (response.data.user) {
    TokenService.setUser(response.data.user);
  }
  return response;
}

const useCurrentUser = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useCurrentUser must be used inside AuthProvider");
  }
  return context;
};

const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<IUserDetails | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    const token = TokenService.getLocalAccessToken();
    const storedUser = TokenService.getUser();
    if (token && storedUser) {
      setUser(storedUser);
    } else {
      TokenService.handleLogout();
    }
    setInitializing(false);
  }, []);

  useEffect(() => {
    const handleExpiredSession = () => setUser(null);
    window.addEventListener("auth:session-expired", handleExpiredSession);
    return () => window.removeEventListener("auth:session-expired", handleExpiredSession);
  }, []);

  const handleLogin = async (formData: UserCredentialsFormDataType) => {
    const response = persistSession(await AuthService.login(formData));
    setUser(response.data.user);
    return response;
  };

  const handleRegister = async (formData: UserCredentialsFormDataType) => {
    const response = persistSession(await AuthService.register(formData));
    setUser(response.data.user);
    return response;
  };

  const logout = async () => {
    await AuthService.logout();
    setUser(null);
  };

  const value = useMemo(
    () => ({
      user,
      initializing,
      logout,
      login: handleLogin,
      register: handleRegister,
    }),
    [user, initializing]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export { AuthContext, AuthProvider, useCurrentUser };
