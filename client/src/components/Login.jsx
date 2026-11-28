import React from "react";
import { useState } from "react";
import { useAppContext } from "../context/AppContext";
import toast from "react-hot-toast";
import { assets } from "../assets/assets";

const Login = () => {
  const { setShowLogin, axios, setToken, navigate } = useAppContext();
  // "login" | "register" | "forgot" | "reset"
  const [state, setState] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [devOtp, setDevOtp] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const onSubmitHandler = async (event) => {
    event.preventDefault();
    setSubmitting(true);

    try {
      if (state === "forgot") {
        const { data } = await axios.post("/api/user/forgot-password", {
          email,
        });
        if (data.success) {
          toast.success(data.message);
          setDevOtp(data.devOtp || "");
          setOtp("");
          setPassword("");
          setState("reset");
        } else {
          toast.error(data.message);
        }
        return;
      }

      if (state === "reset") {
        const { data } = await axios.post("/api/user/reset-password", {
          email,
          otp,
          newPassword: password,
        });
        if (data.success) {
          toast.success(data.message);
          setOtp("");
          setDevOtp("");
          setPassword("");
          setState("login");
        } else {
          toast.error(data.message);
        }
        return;
      }

      const { data } = await axios.post(`/api/user/${state}`, {
        name,
        email,
        password,
      });

      if (data.success) {
        setToken(data.token);
        localStorage.setItem("token", data.token);
        setShowLogin(false);
        navigate("/");
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const headingSuffix =
    state === "login"
      ? "Login"
      : state === "register"
        ? "Sign Up"
        : state === "forgot"
          ? "Forgot Password"
          : "Reset Password";

  return (
    <div
      onClick={() => setShowLogin(false)}
      className="fixed top-0 bottom-0 left-0 right-0 z-[100] flex items-center text-sm text-gray-600 bg-black/50"
    >
      <form
        onSubmit={onSubmitHandler}
        onClick={(e) => e.stopPropagation()}
        className="flex flex-col gap-4 m-auto items-start p-8 py-12 w-80 sm:w-[352px] text-gray-500 rounded-lg shadow-xl border border-gray-200 bg-white"
      >
        <p className="text-2xl font-medium m-auto text-center">
          <span className="text-primary">User</span> {headingSuffix}
        </p>

        {state === "register" && (
          <div className="w-full">
            <p>Name</p>
            <input
              onChange={(e) => setName(e.target.value)}
              value={name}
              placeholder="type here"
              className="border border-gray-200 rounded w-full p-2 mt-1 outline-primary"
              type="text"
              required
            />
          </div>
        )}

        <div className="w-full">
          <p>Email</p>
          <input
            onChange={(e) => setEmail(e.target.value)}
            value={email}
            placeholder="type here"
            disabled={state === "reset"}
            className="border border-gray-200 rounded w-full p-2 mt-1 outline-primary disabled:bg-gray-100 disabled:text-gray-500"
            type="email"
            required
          />
        </div>

        {state === "reset" && devOtp && (
          <div className="w-full rounded-md bg-blue-50 border border-blue-200 p-3 text-xs text-blue-800">
            <p className="font-medium">Demo Reset Code (valid 10 min):</p>
            <p className="text-base font-bold tracking-widest text-primary mt-1">
              {devOtp}
            </p>
          </div>
        )}

        {state === "reset" && (
          <div className="w-full">
            <p>6-Digit Code</p>
            <input
              onChange={(e) => setOtp(e.target.value)}
              value={otp}
              placeholder="Enter 6-digit code"
              maxLength={6}
              inputMode="numeric"
              className="border border-gray-200 rounded w-full p-2 mt-1 outline-primary tracking-widest"
              type="text"
              required
            />
          </div>
        )}

        {state !== "forgot" && (
          <div className="w-full">
            <div className="flex items-center justify-between">
              <p>{state === "reset" ? "New Password" : "Password"}</p>
              {state === "login" && (
                <button
                  type="button"
                  onClick={() => {
                    setState("forgot");
                    setDevOtp("");
                    setOtp("");
                  }}
                  className="text-xs text-primary hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div className="relative mt-1">
              <input
                onChange={(e) => setPassword(e.target.value)}
                value={password}
                placeholder={
                  state === "reset" ? "At least 6 characters" : "type here"
                }
                className="border border-gray-200 rounded w-full p-2 pr-10 outline-primary"
                type={showPassword ? "text" : "password"}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer p-1 opacity-70 hover:opacity-100"
              >
                <img
                  src={showPassword ? assets.eye_close_icon : assets.eye_icon}
                  alt=""
                  className="w-4 h-4"
                />
              </button>
            </div>
          </div>
        )}

        {state === "forgot" || state === "reset" ? (
          <p>
            Remembered your password?{" "}
            <span
              onClick={() => {
                setState("login");
                setOtp("");
                setDevOtp("");
                setPassword("");
              }}
              className="text-primary cursor-pointer"
            >
              Back to login
            </span>
          </p>
        ) : state === "register" ? (
          <p>
            Already have account?{" "}
            <span
              onClick={() => setState("login")}
              className="text-primary cursor-pointer"
            >
              click here
            </span>
          </p>
        ) : (
          <p>
            Create an account?{" "}
            <span
              onClick={() => setState("register")}
              className="text-primary cursor-pointer"
            >
              click here
            </span>
          </p>
        )}

        <button
          disabled={submitting}
          className="bg-primary hover:bg-blue-800 transition-all text-white w-full py-2 rounded-md cursor-pointer disabled:opacity-50"
        >
          {submitting
            ? "Please wait..."
            : state === "register"
              ? "Create Account"
              : state === "forgot"
                ? "Send Reset Code"
                : state === "reset"
                  ? "Reset Password"
                  : "Login"}
        </button>
      </form>
    </div>
  );
};

export default Login;
