import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AppProvider } from "providers/app-provider";
import { Login } from "./index";
import { BrowserRouter } from "react-router-dom";

test("register mode requires matching passwords", async () => {
  const user = userEvent.setup();
  render(
    <AppProvider>
      <BrowserRouter>
        <Login />
      </BrowserRouter>
    </AppProvider>
  );

  await user.click(screen.getByRole("tab", { name: /create account/i }));
  await user.type(screen.getByLabelText(/^email/i), "new@example.com");
  await user.type(screen.getByLabelText(/^password/i), "password123");
  await user.type(screen.getByLabelText(/confirm password/i), "different");
  await user.click(screen.getByRole("button", { name: /create account/i }));

  expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();
});
