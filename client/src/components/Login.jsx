import React from "react";
import { useState } from "react";
import { useAppContext } from "../context/AppContext";
import toast from "react-hot-toast";
import { assets } from "../assets/assets";

const Login = () => {
  const { setShowLogin, axios, setToken, navigate } = useAppContext();
  const [state, setState] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [resetPath, setResetPath] = useState("");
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
          setResetPath(data.resetPath || "");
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
        <p className="text-2xl font-medium m-auto">
          <span className="text-primary">
            {state === "forgot" ? "Reset" : "User"}
          </span>{" "}
          {state === "login"
            ? "Login"
            : state === "register"
              ? "Sign Up"
              : "Password"}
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

        <div className="w-full ">
          <p>Email</p>
          <input
            onChange={(e) => {
              setEmail(e.target.value);
              if (resetPath) setResetPath("");
            }}
            value={email}
            placeholder="type here"
            className="border border-gray-200 rounded w-full p-2 mt-1 outline-primary"
            type="email"
            required
          />
        </div>

        {state !== "forgot" && (
          <div className="w-full ">
            <div className="flex items-center justify-between">
              <p>Password</p>
              {state === "login" && (
                <button
                  type="button"
                  onClick={() => {
                    setState("forgot");
                    setResetPath("");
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
                placeholder="type here"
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

        {state === "forgot" && resetPath && (
          <div className="w-full rounded-md bg-blue-50 border border-blue-200 p-3 text-xs text-blue-800 space-y-2">
            <p className="font-medium">Demo mode: reset link ready (15 min)</p>
            <button
              type="button"
              onClick={() => {
                setShowLogin(false);
                navigate(resetPath);
              }}
              className="text-primary underline font-medium cursor-pointer"
            >
              Open Reset Password Page →
            </button>
          </div>
        )}

        {state === "forgot" ? (
          <p>
            Remembered your password?{" "}
            <span
              onClick={() => {
                setState("login");
                setResetPath("");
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
                ? "Send Reset Link"
                : "Login"}
        </button>
      </form>
    </div>
  );
};

export default Login;
