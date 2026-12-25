import React from "react";
import { Login } from "../pages";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Header from "../components/layout/navigation/header-bar";
import { NAVIGATION_ROUTES } from "../constants/navigation";
import { AxiosResponse } from "axios";
import { IUserSession } from "interfaces/users";
import { getRouterBasename } from "./basename";

//Unlike the <Switch> API in v5, all <Route path> and <Link to> values under v6's <Routes>
//element are automatically relative to the parent route that rendered them

interface UserCredentialsFormDataType {
  email: string;
  password: string;
}
interface PublicRouterProps {
  login: (
    formData: UserCredentialsFormDataType
  ) => Promise<AxiosResponse<IUserSession>>;
  register: (
    formData: UserCredentialsFormDataType
  ) => Promise<AxiosResponse<IUserSession>>;
}

const PublicRouter = ({ login, register }: PublicRouterProps) => (
  <BrowserRouter basename={getRouterBasename()}>
    <Header />
    <p style={{ display: "flex", justifyContent: "center" }}>
      Not Loged In Yet ? - homepage is in construction :), but you can login or
      register
    </p>
    <Routes>
      <Route
        path={NAVIGATION_ROUTES.HOME}
        element={<Login login={login} register={register} />}
      />
      <Route
        path={NAVIGATION_ROUTES.LOGIN}
        element={<Login login={login} register={register} />}
      />
      <Route
        path="*"
        element={<Navigate to={NAVIGATION_ROUTES.HOME} replace />}
      />
    </Routes>
  </BrowserRouter>
);

export default PublicRouter;
