/**
 * @jest-environment jsdom
 */
import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import { AuthContext } from "../contexts/auth";
import PublicRouter from "./public.router";
import ProtectedRouter from "./protected.router";
import { getRouterBasename } from "./basename";

jest.mock("services", () => ({
  AuthService: { login: jest.fn(), register: jest.fn(), logout: jest.fn() },
  TokenService: {
    getLocalAccessToken: jest.fn(() => null),
    getUser: jest.fn(() => null),
    setAccessToken: jest.fn(),
    setRefreshToken: jest.fn(),
    setUser: jest.fn(),
  },
}));

jest.mock("../components/lib", () => {
  const { createElement } = require("react");
  return {
    Spinner: () => createElement("span", { role: "progressbar" }),
    FormGroup: ({ children }: { children: React.ReactNode }) =>
      createElement("div", null, children),
  };
});

jest.mock("../components/logo", () => ({ Logo: () => null }));

jest.mock("../pages/Home", () => {
  const { createElement } = require("react");
  return { Home: () => createElement("div", null, "home page") };
});

jest.mock("../pages/Home/TasklistsView", () => {
  const { createElement } = require("react");
  return { TasklistsView: () => createElement("div", null, "tasklists view") };
});

jest.mock("../pages/Home/TasksView", () => {
  const { createElement } = require("react");
  return { TasksView: () => createElement("div", null, "tasks view") };
});

const ORIGINAL_PUBLIC_URL = process.env.PUBLIC_URL;

// A home link or redirect under the basename renders as /todos_app, with or without a trailing slash
const HOME_PATH = /^\/todos_app\/?$/;

const user = { id: 1, username: "dev", email: "dev@example.com" };
const login = jest.fn();
const register = jest.fn();
const logout = jest.fn();

const authValue = (currentUser: typeof user | null) => ({
  user: currentUser,
  setAccessToken: jest.fn(),
  logout,
  login,
  register,
});

const renderPublicAt = (path: string) => {
  window.history.pushState({}, "", path);
  return render(
    <AuthContext.Provider value={authValue(null)}>
      <PublicRouter login={login} register={register} />
    </AuthContext.Provider>
  );
};

const renderProtectedAt = (path: string) => {
  window.history.pushState({}, "", path);
  return render(
    <AuthContext.Provider value={authValue(user)}>
      <ProtectedRouter user={user} logout={logout} />
    </AuthContext.Provider>
  );
};

beforeEach(() => {
  process.env.PUBLIC_URL = "/todos_app";
  jest.spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
  if (ORIGINAL_PUBLIC_URL === undefined) {
    delete process.env.PUBLIC_URL;
  } else {
    process.env.PUBLIC_URL = ORIGINAL_PUBLIC_URL;
  }
});

describe("getRouterBasename", () => {
  it.each([
    ["", undefined],
    ["/", undefined],
    [".", undefined],
    ["./", undefined],
    ["/todos_app", "/todos_app"],
    ["/todos_app/", "/todos_app"],
    ["/todos_app//", "/todos_app"],
    ["https://danieljecu.github.io/todos_app/", "/todos_app"],
  ])("maps PUBLIC_URL %p to %p", (publicUrl, basename) => {
    expect(getRouterBasename(publicUrl)).toBe(basename);
  });

  it("reads PUBLIC_URL from the environment by default", () => {
    expect(getRouterBasename()).toBe("/todos_app");
    delete process.env.PUBLIC_URL;
    expect(getRouterBasename()).toBeUndefined();
  });
});

describe("PublicRouter with PUBLIC_URL=/todos_app", () => {
  it("renders the Login page at /todos_app/login", () => {
    renderPublicAt("/todos_app/login");

    expect(
      screen.getByRole("heading", { name: "Todos app" })
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Login" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/todos_app/login");
  });

  it("renders the Login page at the site root /todos_app/", () => {
    renderPublicAt("/todos_app/");

    expect(
      screen.getByRole("heading", { name: "Todos app" })
    ).toBeInTheDocument();
  });

  it("redirects unknown paths to the home page", () => {
    renderPublicAt("/todos_app/does-not-exist");

    expect(
      screen.getByRole("heading", { name: "Todos app" })
    ).toBeInTheDocument();
    expect(window.location.pathname).toMatch(HOME_PATH);
  });

  it("keeps header links under /todos_app", () => {
    renderPublicAt("/todos_app/");

    expect(screen.getByText("Todos")).toHaveAttribute(
      "href",
      expect.stringMatching(HOME_PATH)
    );
    expect(screen.getByRole("link", { name: "Login" })).toHaveAttribute(
      "href",
      "/todos_app/login"
    );
  });
});

describe("ProtectedRouter with PUBLIC_URL=/todos_app", () => {
  it("renders the home page at /todos_app/", () => {
    renderProtectedAt("/todos_app/");

    expect(screen.getByText("home page")).toBeInTheDocument();
  });

  it("matches nested routes below /todos_app/", () => {
    renderProtectedAt("/todos_app/project/1");

    expect(screen.getByText("tasklists view")).toBeInTheDocument();
    expect(window.location.pathname).toBe("/todos_app/project/1");
  });

  it.each(["/todos_app/login", "/todos_app/does-not-exist"])(
    "redirects %s to the home page",
    (path) => {
      renderProtectedAt(path);

      expect(screen.getByText("home page")).toBeInTheDocument();
      expect(window.location.pathname).toMatch(HOME_PATH);
    }
  );
});
