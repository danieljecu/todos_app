import React, { Suspense } from "react";
import { AuthProvider } from "../contexts/auth";
import "react-toastify/dist/ReactToastify.css";
import { ToastContainer } from "react-toastify";
import { CssBaseline, ThemeProvider } from "@mui/material";
import Theme from "styles/theme";

type AppProviderProps = {
  children: React.ReactNode;
};

export const AppProvider = ({ children }: AppProviderProps) => {
  return (
    <ThemeProvider theme={Theme}>
      <CssBaseline />
      <Suspense fallback={<div role="status">Loading…</div>}>
        <AuthProvider>{children}</AuthProvider>
      </Suspense>
      <ToastContainer position="top-center" autoClose={2800} newestOnTop />
    </ThemeProvider>
  );
};
