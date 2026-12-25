import React, { Suspense } from "react";

import { AuthProvider } from "../contexts/auth";
// import "react-toastify/dist/ReactToastify.css";
// minified version is also included
import "react-toastify/dist/ReactToastify.min.css";
import { ToastContainer } from "react-toastify";

import { ThemeProvider } from "@mui/material/styles";
import { PaletteMode } from "@mui/material";
import CssBaseline from "@mui/material/CssBaseline";
import useMediaQuery from "@mui/material/useMediaQuery";
import { getTheme } from "styles/theme";

const COLOR_MODE_STORAGE_KEY = "todos-color-mode";
const DARK_SCHEME_QUERY = "(prefers-color-scheme: dark)";

export const ColorModeContext = React.createContext<{
  mode: PaletteMode;
  toggleColorMode: () => void;
}>({ mode: "light", toggleColorMode: () => {} });

export const useColorMode = () => React.useContext(ColorModeContext);

type AppProviderProps = {
  children: React.ReactNode;
};

const isPaletteMode = (value: string | null): value is PaletteMode =>
  value === "light" || value === "dark";

// The user's explicit choice, or null when they have never toggled the theme.
// Storage can be unavailable (SSR, blocked cookies), so never let it throw.
const readStoredMode = (): PaletteMode | null => {
  try {
    const stored = window.localStorage.getItem(COLOR_MODE_STORAGE_KEY);
    return isPaletteMode(stored) ? stored : null;
  } catch {
    return null;
  }
};

const saveStoredMode = (mode: PaletteMode) => {
  try {
    window.localStorage.setItem(COLOR_MODE_STORAGE_KEY, mode);
  } catch {
    // Ignore: the choice still applies for this session.
  }
};

export const AppProvider = ({ children }: AppProviderProps) => {
  // noSsr: read matchMedia during the first render (React 17 otherwise
  // reports false until after mount). MUI skips matchMedia when it is missing.
  const prefersDark = useMediaQuery(DARK_SCHEME_QUERY, { noSsr: true });
  const [storedMode, setStoredMode] = React.useState<PaletteMode | null>(
    readStoredMode
  );

  // Until the user picks a mode, follow the OS preference, including later changes.
  const mode: PaletteMode = storedMode ?? (prefersDark ? "dark" : "light");

  const colorMode = React.useMemo(
    () => ({
      mode,
      toggleColorMode: () => {
        const next: PaletteMode = mode === "light" ? "dark" : "light";
        saveStoredMode(next);
        setStoredMode(next);
      },
    }),
    [mode]
  );

  const theme = React.useMemo(() => getTheme(mode), [mode]);

  return (
    <React.StrictMode>
      <Suspense fallback={<div>Loading... </div>}>
        <ColorModeContext.Provider value={colorMode}>
          <ThemeProvider theme={theme}>
            <CssBaseline enableColorScheme />
            <AuthProvider>{children}</AuthProvider>
          </ThemeProvider>
        </ColorModeContext.Provider>
        <ToastContainer theme={mode} />
      </Suspense>
    </React.StrictMode>
  );
};
