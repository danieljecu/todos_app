/**
 * @jest-environment jsdom
 */
import React from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import { toast } from "react-toastify";

import { Login } from "./index";

jest.mock("react-toastify", () => ({
  toast: { loading: jest.fn(), update: jest.fn() },
}));

jest.mock("../../components/lib", () => {
  const { createElement } = require("react");
  return {
    Spinner: () => createElement("span", { role: "progressbar" }),
    FormGroup: ({ children }: { children: React.ReactNode }) =>
      createElement("div", null, children),
  };
});

jest.mock("../../components/logo", () => ({ Logo: () => null }));

const TOAST_ID = "toast-id";
const credentials = { email: "dev@example.com", password: "s3cret-pass" };

const login = jest.fn();
const register = jest.fn();

const userSession = { data: { user: { email: credentials.email } } };

const openForm = async (kind: "login" | "register") => {
  const user = userEvent.setup();
  render(<Login login={login} register={register} />);
  await user.click(
    screen.getByRole("button", { name: new RegExp(`^${kind}$`, "i") })
  );
  const form = within(screen.getByRole("dialog", { name: `${kind} form` }));
  return { user, form };
};

const submitCredentials = async (kind: "login" | "register") => {
  const { user, form } = await openForm(kind);
  await user.type(form.getByLabelText(/email/i), credentials.email);
  await user.type(form.getByLabelText(/password/i), credentials.password);
  const submit = form.getByRole("button", {
    name: kind === "login" ? "Login" : "register",
  });
  await user.click(submit);
  return { submit };
};

beforeEach(() => {
  jest.resetAllMocks();
  (toast.loading as jest.Mock).mockReturnValue(TOAST_ID);
});

describe("Login form", () => {
  it("passes both the email and the password to login", async () => {
    login.mockResolvedValue(userSession);

    await submitCredentials("login");

    await waitFor(() => expect(login).toHaveBeenCalledTimes(1));
    expect(login).toHaveBeenCalledWith(credentials);
    await waitFor(() =>
      expect(toast.update).toHaveBeenCalledWith(
        TOAST_ID,
        expect.objectContaining({
          render: `Hello ${credentials.email}`,
          type: "success",
          isLoading: false,
        })
      )
    );
  });

  it.each([
    [
      "a 401 payload",
      {
        response: {
          status: 401,
          data: { errors: [{ msg: "Unauthorised, Password is incorrect" }] },
        },
      },
      "Unauthorised, Password is incorrect",
    ],
    ["a network error", new Error("Network Error"), "Network Error"],
  ])("shows an error toast for %s", async (_name, rejection, message) => {
    login.mockRejectedValue(rejection);

    await submitCredentials("login");

    await waitFor(() =>
      expect(toast.update).toHaveBeenCalledWith(TOAST_ID, {
        render: message,
        type: "error",
        isLoading: false,
        autoClose: 5000,
        closeButton: true,
      })
    );
  });

  it("disables the submit button while the request is in flight", async () => {
    let resolveLogin: (value: unknown) => void = () => {};
    login.mockReturnValue(
      new Promise((resolve) => {
        resolveLogin = resolve;
      })
    );

    const { submit } = await submitCredentials("login");

    await waitFor(() => expect(submit).toBeDisabled());
    expect(screen.getByRole("progressbar")).toBeInTheDocument();

    resolveLogin(userSession);

    await waitFor(() => expect(submit).toBeEnabled());
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  });
});

describe("Register form", () => {
  it("passes both the email and the password to register, then logs in", async () => {
    register.mockResolvedValue(userSession);
    login.mockResolvedValue(userSession);

    await submitCredentials("register");

    await waitFor(() => expect(register).toHaveBeenCalledTimes(1));
    expect(register).toHaveBeenCalledWith(credentials);
    await waitFor(() => expect(login).toHaveBeenCalledWith(credentials));
    expect(toast.update).toHaveBeenCalledWith(
      TOAST_ID,
      expect.objectContaining({
        render: `Hello ${credentials.email}`,
        type: "success",
        isLoading: false,
      })
    );
  });

  it.each([
    [
      "a 400 express-validator payload",
      {
        response: {
          status: 400,
          data: {
            errors: [
              { msg: "Invalid value" },
              { msg: "password must be at least 3 characters long" },
            ],
          },
        },
      },
      "Invalid value, password must be at least 3 characters long",
    ],
    [
      "a 409 payload",
      { response: { status: 409, data: { error: "User already exists" } } },
      "User already exists",
    ],
    ["a network error", new Error("Network Error"), "Network Error"],
    ["a rejection without any details", undefined, "Something went wrong"],
  ])(
    "turns the loading toast into an error toast for %s",
    async (_name, rejection, message) => {
      register.mockRejectedValue(rejection);

      await submitCredentials("register");

      await waitFor(() =>
        expect(toast.update).toHaveBeenCalledWith(TOAST_ID, {
          render: message,
          type: "error",
          isLoading: false,
          autoClose: 5000,
          closeButton: true,
        })
      );
      expect(login).not.toHaveBeenCalled();
    }
  );

  it("re-enables the submit button after a failed request", async () => {
    register.mockRejectedValue(new Error("Network Error"));

    const { submit } = await submitCredentials("register");

    await waitFor(() => expect(toast.update).toHaveBeenCalled());
    await waitFor(() => expect(submit).toBeEnabled());
  });
});
