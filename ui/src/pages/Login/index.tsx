import React from "react";
import {
  Alert,
  Box,
  Button,
  IconButton,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import Brightness4Icon from "@mui/icons-material/Brightness4";
import Brightness7Icon from "@mui/icons-material/Brightness7";
import { useCurrentUser } from "contexts/auth";
import { useColorMode } from "providers/app-provider";
import { getApiErrorMessage } from "utils/api-client";

type Mode = "login" | "register";

export const Login = () => {
  const { login, register } = useCurrentUser();
  const { mode: colorMode, toggleColorMode } = useColorMode();
  const [mode, setMode] = React.useState<Mode>("login");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [error, setError] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<{
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});
  const [submitting, setSubmitting] = React.useState(false);

  const validate = () => {
    const nextErrors: typeof fieldErrors = {};
    if (!email.trim()) nextErrors.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = "Enter a valid email address";
    }
    const trimmedPassword = password.trim();
    if (!trimmedPassword) nextErrors.password = "Password is required";
    else if (mode === "register" && trimmedPassword.length < 8) {
      nextErrors.password = "Password must be at least 8 characters";
    } else if (mode === "login" && trimmedPassword.length < 3) {
      nextErrors.password = "Password must be at least 3 characters";
    }
    if (mode === "register" && confirmPassword.trim() !== trimmedPassword) {
      nextErrors.confirmPassword = "Passwords do not match";
    }
    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (!validate()) return;

    setSubmitting(true);
    try {
      if (mode === "login") {
        await login({ email: email.trim(), password: password.trim() });
      } else {
        await register({ email: email.trim(), password: password.trim() });
      }
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          mode === "login" ? "Unable to sign in" : "Unable to create account"
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        px: 2,
        py: 4,
      }}
    >
      <Paper
        elevation={0}
        sx={{
          width: "100%",
          maxWidth: 440,
          p: { xs: 3, sm: 4 },
          border: "1px solid",
          borderColor: "divider",
        }}
      >
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
          <Typography variant="h3" component="h1">
            Todos
          </Typography>
          <IconButton aria-label="toggle dark mode" onClick={toggleColorMode}>
            {colorMode === "dark" ? <Brightness7Icon /> : <Brightness4Icon />}
          </IconButton>
        </Stack>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          Plan projects, keep lists tidy, and finish the work that matters.
        </Typography>

        <Tabs
          value={mode}
          onChange={(_event, value: Mode) => {
            setMode(value);
            setError("");
            setFieldErrors({});
          }}
          aria-label="Authentication mode"
          sx={{ mb: 2 }}
        >
          <Tab value="login" label="Sign in" />
          <Tab value="register" label="Create account" />
        </Tabs>

        {error ? (
          <Alert severity="error" sx={{ mb: 2 }} role="alert">
            {error}
          </Alert>
        ) : null}

        <Box component="form" onSubmit={handleSubmit} noValidate>
          <Stack spacing={2}>
            <TextField
              label="Email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              error={Boolean(fieldErrors.email)}
              helperText={fieldErrors.email}
              fullWidth
              required
            />
            <TextField
              label="Password"
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              error={Boolean(fieldErrors.password)}
              helperText={
                fieldErrors.password ||
                (mode === "register" ? "Use at least 8 characters" : " ")
              }
              fullWidth
              required
            />
            {mode === "register" ? (
              <TextField
                label="Confirm password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                error={Boolean(fieldErrors.confirmPassword)}
                helperText={fieldErrors.confirmPassword}
                fullWidth
                required
              />
            ) : null}
            <Button type="submit" variant="contained" disabled={submitting} fullWidth>
              {submitting
                ? mode === "login"
                  ? "Signing in…"
                  : "Creating account…"
                : mode === "login"
                ? "Sign in"
                : "Create account"}
            </Button>
          </Stack>
        </Box>
      </Paper>
    </Box>
  );
};
