import React, { useContext, useEffect, useState } from "react";
import AuthContext from "../../context/auth/authContext";
import { PENDING_APPROVAL_PATH, PENDING_FACULTY, canAccessAdminPath, getRoleDefaultPath } from "../../config/roles";
import { Loader2, X } from "lucide-react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { authApi } from "../../api/authApi";
import toast from "react-hot-toast";
import AuthLayout from "../../components/auth/AuthLayout";
import { inputClass, labelClass, primaryButton } from "../admin/careers/components/ui";

const ForgotPasswordModal = ({ isOpen, onClose }) => {
  const [step, setStep] = useState(1); // 1: Email, 2: OTP, 3: New Password
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [loading, setLoading] = useState(false);

  // Reset state and lock body scroll when modal opens/closes
  useEffect(() => {
    if (!isOpen) {
      setTimeout(() => {
        setStep(1);
        setEmail("");
        setOtp("");
        setNewPassword("");
        setConfirmPassword("");
        setResetToken("");
      }, 300);
    } else {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isOpen]);

  const handleSendOtp = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) return toast.error("Please enter your email.");
    setLoading(true);
    try {
      const res = await authApi.forgotPassword(cleanEmail);
      if (res.data.success) {
        setEmail(cleanEmail);
        toast.success("OTP sent to your email!");
        setStep(2);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to send OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (otp.length !== 6) return toast.error("Please enter a 6-digit OTP.");
    setLoading(true);
    try {
      const res = await authApi.verifyResetOtp(cleanEmail, otp);
      if (res.data.success) {
        setEmail(cleanEmail);
        toast.success("OTP verified!");
        setResetToken(res.data.resetToken);
        setStep(3);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Invalid OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) return toast.error("Passwords do not match.");
    if (newPassword.length < 6) return toast.error("Password must be at least 6 characters.");
    setLoading(true);
    try {
      const res = await authApi.resetPassword(resetToken, newPassword, confirmPassword);
      if (res.data.success) {
        toast.success("Password reset successfully! You can now log in.");
        onClose();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to reset password.");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const titles = { 1: "Forgot password", 2: "Enter OTP", 3: "Reset password" };
  const subtitles = {
    1: "Enter your registered institute email to receive an OTP.",
    2: `We've sent a 6-digit code to ${email}.`,
    3: "Choose a new password.",
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/30 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={titles[step]}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-md max-h-[90vh] overflow-y-auto rounded-t-xl sm:rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-[15px] font-semibold text-slate-900">{titles[step]}</h2>
            <p className="mt-0.5 text-[13px] text-slate-500">{subtitles[step]}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer">
            <X size={18} />
          </button>
        </div>

        <div className="px-5 py-5">
          {step === 1 && (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label htmlFor="fp-email" className={labelClass}>Institute email</label>
                <input
                  id="fp-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@iitp.ac.in"
                  required
                  className={inputClass}
                />
              </div>
              <button type="submit" disabled={loading} className={`${primaryButton} w-full py-2.5`}>
                {loading ? "Sending..." : "Send OTP"}
              </button>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label htmlFor="fp-otp" className={labelClass}>6-digit OTP</label>
                <input
                  id="fp-otp"
                  type="text"
                  inputMode="numeric"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="123456"
                  required
                  className={`${inputClass} text-center tracking-[0.5em] font-semibold`}
                />
              </div>
              <button type="submit" disabled={loading} className={`${primaryButton} w-full py-2.5`}>
                {loading ? "Verifying..." : "Verify OTP"}
              </button>
            </form>
          )}

          {step === 3 && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label htmlFor="fp-new" className={labelClass}>New password</label>
                <input
                  id="fp-new"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="fp-confirm" className={labelClass}>Confirm password</label>
                <input
                  id="fp-confirm"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className={inputClass}
                />
              </div>
              <button type="submit" disabled={loading} className={`${primaryButton} w-full py-2.5`}>
                {loading ? "Resetting..." : "Reset password"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

function SignIn() {
  const { user, login, loading } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  useEffect(() => {
    if (user) {
      if (!user.rollNo && user?.role === "STUDENT") navigate("/login-with-roll");
      else if (user.role === PENDING_FACULTY) navigate(PENDING_APPROVAL_PATH, { replace: true });
      else {
        const from = location.state?.from?.pathname || location.state?.from;
        const defaultPath = getRoleDefaultPath(user?.role);

        if (from) {
          if (typeof from === "string" && from.startsWith("/admin") && (!canAccessAdminPath(user?.role, from) || from === "/admin" || from === "/admin/")) {
            navigate(defaultPath, { replace: true });
          } else {
            navigate(from, { replace: true });
          }
        } else {
          navigate(defaultPath);
        }
      }
    }
  }, [user, navigate, location.state]);

  const handleSubmit = (e) => {
    e.preventDefault();
    login(email.trim().toLowerCase(), password);
  };

  return (
    <AuthLayout
      image="/auth/login.webp"
      imageAlt="Students studying in a library reading room"
      caption={{
        title: "Everything academic, in one place",
        text: "Courses, resources, research, careers and the doubt forum for the IIT Patna community.",
      }}
    >
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Sign in</h1>
      <p className="mt-1 text-[13px] text-slate-500">Use your IIT Patna institute email.</p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <div>
          <label htmlFor="login-email" className={labelClass}>Institute email</label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="name@iitp.ac.in"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className={inputClass}
          />
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label htmlFor="login-password" className="text-[13px] font-medium text-slate-700">Password</label>
            <button
              type="button"
              onClick={() => setShowForgotPassword(true)}
              className="text-[13px] font-medium text-[var(--color-secondary)] hover:underline cursor-pointer"
            >
              Forgot password?
            </button>
          </div>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className={inputClass}
          />
        </div>

        <button type="submit" disabled={loading} className={`${primaryButton} mt-2 w-full py-2.5`}>
          {loading ? (
            <>
              <Loader2 size={15} className="animate-spin" aria-hidden="true" />
              Signing in...
            </>
          ) : (
            "Sign in"
          )}
        </button>
      </form>

      <p className="mt-6 text-[13px] text-slate-600">
        Don't have an account?{" "}
        <Link to="/register" className="font-medium text-[var(--color-secondary)] hover:underline">
          Create one
        </Link>
      </p>

      <ForgotPasswordModal isOpen={showForgotPassword} onClose={() => setShowForgotPassword(false)} />
    </AuthLayout>
  );
}

export default SignIn;
