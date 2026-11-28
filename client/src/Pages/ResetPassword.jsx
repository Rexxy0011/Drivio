import React, { useState } from "react";
import { useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { useAppContext } from "../context/AppContext";
import { assets } from "../assets/assets";

const ResetPassword = () => {
  const { userId, token } = useParams();
  const { axios, navigate, setShowLogin } = useAppContext();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();

    if (password.length < 6) {
      return toast.error("Password must be at least 6 characters");
    }
    if (password !== confirmPassword) {
      return toast.error("Passwords do not match");
    }

    setSubmitting(true);
    try {
      const { data } = await axios.post("/api/user/reset-password", {
        userId,
        token,
        password,
      });

      if (data.success) {
        toast.success(data.message);
        navigate("/");
        setShowLogin(true);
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
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-sm bg-white p-8 rounded-xl shadow-lg border border-gray-200 flex flex-col gap-4 text-sm text-gray-600"
      >
        <div className="text-center">
          <p className="text-2xl font-medium text-gray-800">
            <span className="text-primary">New</span> Password
          </p>
          <p className="text-xs text-gray-500 mt-1">
            Enter a new password for your Drivio account.
          </p>
        </div>

        <div className="w-full">
          <p>New Password</p>
          <div className="relative mt-1">
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="border border-gray-200 rounded w-full p-2 pr-10 outline-primary"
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

        <div className="w-full">
          <p>Confirm Password</p>
          <div className="relative mt-1">
            <input
              type={showConfirm ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="border border-gray-200 rounded w-full p-2 pr-10 outline-primary"
              required
            />
            <button
              type="button"
              onClick={() => setShowConfirm((prev) => !prev)}
              aria-label={showConfirm ? "Hide password" : "Show password"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer p-1 opacity-70 hover:opacity-100"
            >
              <img
                src={showConfirm ? assets.eye_close_icon : assets.eye_icon}
                alt=""
                className="w-4 h-4"
              />
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="bg-primary hover:bg-blue-800 transition-all text-white w-full py-2 rounded-md cursor-pointer disabled:opacity-50 mt-2"
        >
          {submitting ? "Updating..." : "Update Password"}
        </button>
      </form>
    </div>
  );
};

export default ResetPassword;
