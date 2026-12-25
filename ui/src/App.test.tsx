import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";
import { AppProvider } from "./providers/app-provider";

beforeEach(() => {
  localStorage.clear();
});

test("renders the sign-in screen for logged-out users", async () => {
  render(
    <AppProvider>
      <App />
    </AppProvider>
  );

  expect(await screen.findByRole("heading", { name: /todos/i })).toBeInTheDocument();
  expect(screen.getByRole("tab", { name: /sign in/i })).toBeInTheDocument();
  expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
});

test("shows validation errors when sign-in is submitted empty", async () => {
  const user = userEvent.setup();
  render(
    <AppProvider>
      <App />
    </AppProvider>
  );

  await user.click(await screen.findByRole("button", { name: /sign in/i }));
  expect(await screen.findByText(/email is required/i)).toBeInTheDocument();
  expect(screen.getByText(/password is required/i)).toBeInTheDocument();
});
