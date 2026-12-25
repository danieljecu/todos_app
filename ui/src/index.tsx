import React from "react";
import { createRoot } from "react-dom/client";
import "./index.css";

import App from "./App";
import { AppProvider } from "providers/app-provider";

createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <AppProvider>
      <App />
    </AppProvider>
  </React.StrictMode>
);
