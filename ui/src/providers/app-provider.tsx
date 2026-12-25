import React, { Suspense } from "react";
import { AuthProvider } from "../contexts/auth";
import "react-toastify/dist/ReactToastify.css";
import { ToastContainer } from "react-toastify";
import { CssBaseline, PaletteMode, ThemeProvider, useMediaQuery } from "@mui/material";
import { getTheme } from "styles/theme";

const COLOR_MODE_STORAGE_KEY = "todos-color-mode";
const DARK_SCHEME_QUERY = "(prefers-color-scheme: dark)";

export const ColorModeContext = React.createContext<{
  mode: PaletteMode;
  toggleColorMode: () => void;
}>({ mode: "light", toggleColorMode: () => {} });

export const useColorMode = () => React.useContext(ColorModeContext);

const readStoredMode = (): PaletteMode | null => {
  try {
    const stored = window.localStorage.getItem(COLOR_MODE_STORAGE_KEY);
    return stored === "light" || stored === "dark" ? stored : null;
  } catch {
    return null;
  }
};

const saveStoredMode = (mode: PaletteMode) => {
  try {
    window.localStorage.setItem(COLOR_MODE_STORAGE_KEY, mode);
  } catch {
    // The preference remains active for this session.
  }
};

type AppProviderProps = {
  children: React.ReactNode;
};

export const AppProvider = ({ children }: AppProviderProps) => {
  const prefersDark = useMediaQuery(DARK_SCHEME_QUERY, { noSsr: true });
  const [storedMode, setStoredMode] = React.useState<PaletteMode | null>(readStoredMode);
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

  React.useEffect(() => {
    document.documentElement.dataset.colorMode = mode;
  }, [mode]);

  return (
    <ColorModeContext.Provider value={colorMode}>
      <ThemeProvider theme={theme}>
        <CssBaseline enableColorScheme />
        <Suspense fallback={<div role="status">Loading…</div>}>
          <AuthProvider>{children}</AuthProvider>
        </Suspense>
        <ToastContainer position="top-center" autoClose={2800} newestOnTop theme={mode} />
      </ThemeProvider>
    </ColorModeContext.Provider>
  );
};
