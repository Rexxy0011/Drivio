import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { assets } from "../assets/assets";

const AdminLogin = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await axios.post(
        `${import.meta.env.VITE_BASE_URL}/api/admin/login`,
        { email, password }
      );
      if (data.success) {
        localStorage.setItem("adminToken", data.token);
        toast.success("Signed in");
        navigate("/admin");
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Login failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setDemoLoading(true);
    try {
      const { data } = await axios.post(
        `${import.meta.env.VITE_BASE_URL}/api/admin/demo-login`
      );
      if (data.success) {
        localStorage.setItem("adminToken", data.token);
        toast("Signed in to Demo Admin (Read-Only)", { icon: "👀" });
        navigate("/admin");
      } else {
        toast.error(data.message || "Demo Admin sign-in failed");
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Demo Admin mode is unavailable"
      );
    } finally {
      setDemoLoading(false);
    }
  };

  const busy = submitting || demoLoading;

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-light">
      <div className="w-full max-w-sm bg-white p-8 rounded-2xl shadow-lg border border-borderColor/60 space-y-5">
        <form onSubmit={onSubmit} className="space-y-5">
          <div>
            <p className="text-xs uppercase tracking-wider text-gray-400">
              Drivio
            </p>
            <h1 className="text-2xl font-semibold text-gray-800 mt-1">
              Admin sign-in
            </h1>
            <p className="text-sm text-gray-500 mt-2">
              Restricted area. Owner and user accounts cannot access this.
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm text-gray-600">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="border border-borderColor rounded-lg px-3 py-2.5 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm text-gray-600">Password</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-borderColor rounded-lg px-3 py-2.5 pr-10 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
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

          <button
            type="submit"
            disabled={busy}
            className="w-full bg-primary hover:bg-primary-dull py-2.5 rounded-xl text-white font-medium disabled:opacity-50 cursor-pointer transition"
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-borderColor/70" />
          <span className="px-3 text-xs uppercase tracking-wider text-gray-400">
            or
          </span>
          <div className="flex-grow border-t border-borderColor/70" />
        </div>

        <div className="space-y-2">
          <button
            type="button"
            disabled={busy}
            onClick={handleDemoLogin}
            className="w-full border border-borderColor hover:border-primary hover:text-primary bg-light/60 hover:bg-primary/5 py-2.5 px-4 rounded-xl text-gray-700 text-sm font-medium disabled:opacity-50 cursor-pointer transition"
          >
            {demoLoading
              ? "Entering Demo Admin..."
              : "Try Demo Admin (Read-Only)"}
          </button>
          <p className="text-xs text-center text-gray-400">
            Recruiter &amp; portfolio preview — browse all dashboards safely
            with edits disabled.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
