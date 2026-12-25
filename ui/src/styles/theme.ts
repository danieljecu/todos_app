import { createTheme } from "@mui/material/styles";
import { PaletteMode } from "@mui/material";

export const getTheme = (mode: PaletteMode) => createTheme({
  palette: {
    mode,
    primary: {
      main: mode === "dark" ? "#8acbb4" : "#0f5c4c",
      contrastText: mode === "dark" ? "#10251e" : "#fffaf3",
    },
    secondary: {
      main: mode === "dark" ? "#e3bd78" : "#8a5a12",
      contrastText: mode === "dark" ? "#2a1c0b" : "#fffaf3",
    },
    error: {
      main: mode === "dark" ? "#f29b91" : "#9b2c2c",
    },
    background: {
      default: mode === "dark" ? "#171d1a" : "#f4efe6",
      paper: mode === "dark" ? "#242c27" : "#fffaf3",
    },
    text: {
      primary: mode === "dark" ? "#f1ede4" : "#1c1915",
      secondary: mode === "dark" ? "#c4c4b8" : "#5c564c",
    },
    divider: mode === "dark" ? "#505b51" : "#d9d0c1",
  },
  typography: {
    fontFamily: '"Source Sans 3", "Segoe UI", sans-serif',
    h1: { fontFamily: '"Fraunces", Georgia, serif', fontWeight: 700 },
    h2: { fontFamily: '"Fraunces", Georgia, serif', fontWeight: 700 },
    h3: { fontFamily: '"Fraunces", Georgia, serif', fontWeight: 650 },
    h4: { fontFamily: '"Fraunces", Georgia, serif', fontWeight: 650 },
    h5: { fontFamily: '"Fraunces", Georgia, serif', fontWeight: 650 },
    h6: { fontFamily: '"Fraunces", Georgia, serif', fontWeight: 650 },
    button: { textTransform: "none", fontWeight: 700 },
  },
  shape: { borderRadius: 12 },
  components: {
    MuiButton: {
      styleOverrides: {
        root: { minHeight: 44 },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: { minWidth: 44, minHeight: 44 },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { minHeight: 44 },
      },
    },
    MuiCheckbox: {
      styleOverrides: {
        root: { minWidth: 44, minHeight: 44 },
      },
    },
  },
});

const Theme = getTheme("light");

export default Theme;
