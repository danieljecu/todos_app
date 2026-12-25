import "@reach/dialog/styles.css";
import React from "react";
import { Dialog } from "@reach/dialog";
import { Logo } from "../../components/logo";
import { Spinner, FormGroup } from "../../components/lib";
import { TextField } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import CloseIcon from "@mui/icons-material/Close";
import { AxiosResponse } from "axios";
import { IUserSession } from "interfaces/users";
import { toast } from "react-toastify";

interface UserCredentialsFormDataType {
  email: string;
  password: string;
}
interface LoginFormProps {
  onSubmit: (formData: {
    firstName?: string;
    lastName?: string;
    email: string;
    password: string;
  }) => void | Promise<unknown>;
  buttonText: string;
  passwordAutoComplete: "current-password" | "new-password";
}
const LoginForm = ({
  onSubmit,
  buttonText,
  passwordAutoComplete,
}: LoginFormProps) => {
  const [isLoading, setIsLoading] = React.useState(false);
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ): Promise<void> {
    event.preventDefault();
    setIsLoading(true);
    try {
      await onSubmit({ email, password });
    } finally {
      setIsLoading(false);
    }
  }
  return (
    <form onSubmit={handleSubmit}>
      <FormGroup>
        <TextField
          variant="outlined"
          margin="normal"
          fullWidth
          required
          label={"Email"}
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />

        <TextField
          variant="outlined"
          margin="normal"
          fullWidth
          required
          label={"Password"}
          id="password"
          name="password"
          type="password"
          autoComplete={passwordAutoComplete}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </FormGroup>
      <Button
        variant="contained"
        type="submit"
        disabled={isLoading}
        sx={{ mt: 2 }}
      >
        {buttonText}
      </Button>

      {isLoading ? <Spinner style={{ marginLeft: 5 }} /> : null}
    </form>
  );
};

interface LoginPropsInterface {
  login: (
    formData: UserCredentialsFormDataType
  ) => Promise<AxiosResponse<IUserSession>>;
  register: (
    formData: UserCredentialsFormDataType
  ) => Promise<AxiosResponse<IUserSession>>;
}

type ToastId = ReturnType<typeof toast.loading>;

const DEFAULT_ERROR_MESSAGE = "Something went wrong";

// Handles the API's `{ error }` and express-validator `{ errors: [{ msg }] }`
// payloads, and errors without a response (network, CORS).
const getErrorMessage = (err: unknown): string => {
  const { message, response } = (err ?? {}) as {
    message?: unknown;
    response?: { data?: { error?: unknown; errors?: unknown } };
  };
  const { error, errors } = response?.data ?? {};

  if (typeof error === "string" && error) {
    return error;
  }
  if (Array.isArray(errors)) {
    const messages = errors
      .map((item) => item?.msg)
      .filter((msg): msg is string => typeof msg === "string" && msg !== "");
    if (messages.length > 0) {
      return messages.join(", ");
    }
  }
  if (typeof message === "string" && message) {
    return message;
  }
  return DEFAULT_ERROR_MESSAGE;
};

const showErrorToast = (toastId: ToastId, err: unknown) => {
  toast.update(toastId, {
    render: getErrorMessage(err),
    type: "error",
    isLoading: false,
    autoClose: 5000,
    closeButton: true,
  });
};

export const Login = ({ login, register }: LoginPropsInterface) => {
  const theme = useTheme();
  const [openModal, setOpenModal] = React.useState("none");

  // @reach/dialog ships a fixed white background — inline style wins the
  // cascade, so theme the dialog surface here for dark mode support.
  const dialogStyle: React.CSSProperties = {
    position: "relative",
    borderRadius: "4px",
    background: theme.palette.background.paper,
    color: theme.palette.text.primary,
  };

  const handleLogin = async (formData: UserCredentialsFormDataType) => {
    const loginToastId = toast.loading("Please wait...", {
      closeButton: true,
    });

    try {
      const response = await login(formData);
      toast.update(loginToastId, {
        render: `Hello ${response.data.user.email}`,
        type: "success",
        isLoading: false,
        closeButton: true,
        autoClose: 3000,
        icon: "🟢",
      });
    } catch (err) {
      showErrorToast(loginToastId, err);
    }
  };

  const handleRegister = async (formData: UserCredentialsFormDataType) => {
    const registerToastId = toast.loading("Please wait...", {
      closeButton: true,
    });

    try {
      const response = await register(formData);
      toast.update(registerToastId, {
        render: `Hello ${response.data.user.email}`,
        type: "success",
        autoClose: 3000,
        isLoading: false,
        closeButton: true,
        icon: "🟢",
      });
      await login(formData);
    } catch (err) {
      showErrorToast(registerToastId, err);
    }
  };

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        flexDirection: "column",
        gap: "0.75rem",
      }}
    >
      <Logo width="80" height="80" />
      <h1>Todos app</h1>
      <div style={{ display: "flex", flexDirection: "row", gap: "12px" }}>
        <Button
          variant="contained"
          onClick={() => {
            setOpenModal("login");
          }}
        >
          Login
        </Button>
        <Button
          variant="outlined"
          onClick={() => {
            setOpenModal("register");
          }}
        >
          Register
        </Button>
      </div>
      {openModal === "login" && (
        <Dialog
          style={dialogStyle}
          aria-label="login form"
          isOpen={openModal === "login"}
          onDismiss={() => setOpenModal("none")}
        >
          <IconButton
            aria-label="close"
            onClick={() => {
              setOpenModal("none");
            }}
            sx={{ position: "absolute", top: 8, right: 8, color: "text.secondary" }}
          >
            <CloseIcon />
          </IconButton>
          <LoginForm
            onSubmit={handleLogin}
            buttonText="Login"
            passwordAutoComplete="current-password"
          />
        </Dialog>
      )}
      {openModal === "register" && (
        <Dialog
          style={dialogStyle}
          aria-label="register form"
          isOpen={openModal === "register"}
          onDismiss={() => setOpenModal("none")}
        >
          <div>
            <IconButton
              aria-label="close"
              onClick={() => {
                setOpenModal("none");
              }}
              sx={{ position: "absolute", top: 8, right: 8, color: "text.secondary" }}
            >
              <CloseIcon />
            </IconButton>
            <LoginForm
              onSubmit={handleRegister}
              buttonText="register"
              passwordAutoComplete="new-password"
            />
          </div>
        </Dialog>
      )}
    </div>
  );
};
