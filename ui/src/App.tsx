import React from "react";
import { BrowserRouter } from "react-router-dom";
import { Box, CircularProgress } from "@mui/material";
import { useCurrentUser } from "./contexts/auth";
import PublicRouter from "./routers/public.router";
import ProtectedRouter from "./routers/protected.router";

function getRouterBasename() {
  const publicUrl = process.env.PUBLIC_URL || "";
  if (!publicUrl || publicUrl === "." || publicUrl === "/") {
    return undefined;
  }
  return publicUrl.endsWith("/") ? publicUrl.slice(0, -1) : publicUrl;
}

function App() {
  const auth = useCurrentUser();

  if (auth.initializing) {
    return (
      <Box
        sx={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
        }}
      >
        <CircularProgress aria-label="Loading session" />
      </Box>
    );
  }

  return (
    <BrowserRouter
      basename={getRouterBasename()}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      {auth.user ? <ProtectedRouter /> : <PublicRouter />}
    </BrowserRouter>
  );
}

export default App;
