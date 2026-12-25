import { createTheme } from "@mui/material/styles";

const Theme = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: "#0f5c4c",
      contrastText: "#fffaf3",
    },
    secondary: {
      main: "#8a5a12",
      contrastText: "#fffaf3",
    },
    error: {
      main: "#9b2c2c",
    },
    background: {
      default: "#f4efe6",
      paper: "#fffaf3",
    },
    text: {
      primary: "#1c1915",
      secondary: "#5c564c",
    },
    divider: "#d9d0c1",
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
        deleteIcon: { width: 22, height: 22 },
      },
    },
  },
});

export default Theme;
