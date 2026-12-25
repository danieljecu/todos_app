import React from "react";
import { createRoot } from "react-dom/client";
import "./index.css";

import App from "./App";
import { AppProvider } from "providers/app-provider";

const container = document.getElementById("root");
if (!container) {
  throw new Error("Root element #root was not found");
}

createRoot(container).render(
  <React.StrictMode>
    <AppProvider>
      <App />
    </AppProvider>
  </React.StrictMode>
);
