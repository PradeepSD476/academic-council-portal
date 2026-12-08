import React, { useContext, useState } from "react";
import AuthContext from "../../context/auth/authContext";
import { Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import AuthLayout from "../../components/auth/AuthLayout";
import { inputClass, labelClass, outlineButton, primaryButton } from "../admin/careers/components/ui";

function SignUp() {
  const { register, loading } = useContext(AuthContext);

  const [displayName, setDisplayName] = useState("");
  const [accountType, setAccountType] = useState("student"); // "student" | "faculty"
  const isFaculty = accountType === "faculty";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);

  const handleSendOTP = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail.endsWith("@iitp.ac.in")) {
      toast.error("Only @iitp.ac.in email addresses are allowed.");
      return;
    }
    setOtpLoading(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/v1/auth/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          type: "EMAIL_VERIFICATION",
          accountType,
        }),
      });

      const data = await res.json();

      if (!data.success) {
        toast.error(data.message || data.error || "Failed to send OTP. Please try again.");
      } else {
        setOtpSent(true);
        setEmail(cleanEmail);
        toast.success("OTP sent to your email.");
      }
    } catch {
      toast.error("Network error — please check your connection and try again.");
    } finally {
      setOtpLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!otpSent || !otp) {
      toast.error("Please verify your email using OTP");
      return;
    }

    register(displayName, email.trim().toLowerCase(), password, confirmPassword, otp, accountType);
  };

  return (
    <AuthLayout
      image={isFaculty ? "/auth/faculty.webp" : "/auth/student.webp"}
      imageAlt={isFaculty ? "A teacher helping two students at a desk" : "Students writing at their desks in a classroom"}
      caption={
        isFaculty
          ? { title: "Share course material with your students", text: "Faculty accounts can manage courses and upload course files once a council admin approves them." }
          : { title: "Courses, resources and your campus community", text: "Notes, past papers, roadmaps, research and careers, all in one place." }
      }
    >
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Create account</h1>
      <p className="mt-1 text-[13px] text-slate-500">Join the IIT Patna Academic Council portal.</p>

      <div role="radiogroup" aria-label="I am a" className="mt-6 grid grid-cols-2 gap-1 rounded-md bg-slate-100 p-1">
        {[
          { value: "student", label: "Student" },
          { value: "faculty", label: "Faculty" },
        ].map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={accountType === option.value}
            onClick={() => {
              setAccountType(option.value);
              setOtp("");
              setOtpSent(false);
            }}
            className={`rounded py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
              accountType === option.value ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="signup-name" className={labelClass}>Full name</label>
          <input
            id="signup-name"
            type="text"
            autoComplete="name"
            placeholder={isFaculty ? "Dr. Jane Doe" : "John Doe"}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            required
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="signup-email" className={labelClass}>Institute email</label>
          <div className="flex gap-2">
            <input
              id="signup-email"
              type="email"
              autoComplete="email"
              placeholder={isFaculty ? "name@iitp.ac.in" : "name_2401ai36@iitp.ac.in"}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setOtp("");
                setOtpSent(false);
              }}
              required
              className={`${inputClass} min-w-0`}
            />
            <button
              type="button"
              onClick={handleSendOTP}
              disabled={!email || otpSent || otpLoading}
              className={outlineButton}
            >
              {otpLoading ? "Sending..." : otpSent ? "Sent" : "Send OTP"}
            </button>
          </div>
          <p className="mt-1.5 text-[12px] text-slate-500">
            {isFaculty
              ? "Use your institute email. A council admin approves faculty accounts before you can sign in."
              : "Use your roll-number email, e.g. name_2401ai36@iitp.ac.in."}
          </p>
        </div>

        {otpSent && (
          <div>
            <label htmlFor="signup-otp" className={labelClass}>6-digit OTP</label>
            <input
              id="signup-otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="Enter the code from your email"
              required
              className={`${inputClass} tracking-widest`}
            />
          </div>
        )}

        <div>
          <label htmlFor="signup-password" className={labelClass}>Password</label>
          <input
            id="signup-password"
            type="password"
            autoComplete="new-password"
            placeholder="Create a password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="signup-confirm" className={labelClass}>Confirm password</label>
          <input
            id="signup-confirm"
            type="password"
            autoComplete="new-password"
            placeholder="Repeat your password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            className={inputClass}
          />
        </div>

        <button type="submit" disabled={loading} className={`${primaryButton} mt-2 w-full py-2.5`}>
          {loading ? (
            <>
              <Loader2 size={15} className="animate-spin" aria-hidden="true" />
              Creating account...
            </>
          ) : (
            "Create account"
          )}
        </button>
      </form>

      <p className="mt-6 text-[13px] text-slate-600">
        Already have an account?{" "}
        <Link to="/login" className="font-medium text-[var(--color-secondary)] hover:underline">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}

export default SignUp;
