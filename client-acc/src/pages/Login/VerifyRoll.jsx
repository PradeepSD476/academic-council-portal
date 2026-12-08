import React, { useState, useContext, useEffect } from "react";
import AuthContext from "../../context/auth/authContext";
import { getRoleDefaultPath } from "../../config/roles";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import AuthLayout from "../../components/auth/AuthLayout";
import { inputClass, labelClass, primaryButton } from "../admin/careers/components/ui";

function VerifyRoll() {
  const [roll, setRoll] = useState("");
  const authContext = useContext(AuthContext);
  const navigate = useNavigate();
  const { user, loading } = authContext;

  useEffect(() => {
    if (!loading && !user) {
      toast.error("Please login first!");
      navigate("/login");
      return;
    }

    if (!loading && user && (user?.rollNo || user?.role !== "STUDENT")) {
      navigate(getRoleDefaultPath(user?.role));
    }
  }, [user, loading, navigate]);

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!authContext.user) {
      toast.error("Please login first!");
      navigate("/login");
      return;
    }

    if (!roll.trim()) {
      toast.error("Roll number is required!");
      return;
    }

    try {
      const res = await fetch(
        `${import.meta.env.VITE_API_URL}/v1/profile`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ rollNumber: roll.trim().toUpperCase() }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.message || "Verification failed!");
        return;
      }

      toast.success("Roll Verified Successfully!");
      navigate(getRoleDefaultPath(user?.role));
    } catch (error) {
      console.error(error);
      toast.error("Something went wrong!");
    }
  };

  return (
    <AuthLayout
      image="/auth/login.webp"
      imageAlt="Students studying in a library reading room"
      caption={{
        title: "One last step",
        text: "Your roll number sets up your branch, batch and courses on the student dashboard.",
      }}
    >
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Verify your roll number</h1>
      <p className="mt-1 text-[13px] text-slate-500">Enter your IIT Patna roll number to set up your courses and resources.</p>

      <form onSubmit={handleVerify} className="mt-8 space-y-4">
        <div>
          <label htmlFor="roll-number" className={labelClass}>Roll number</label>
          <input
            id="roll-number"
            type="text"
            value={roll}
            onChange={(e) => setRoll(e.target.value)}
            placeholder="e.g. 2101CS01"
            required
            className={`${inputClass} uppercase tracking-wider`}
          />
          <p className="mt-1.5 text-[12px] text-slate-500">
            It maps your department, branch and batch to personalise your dashboard.
          </p>
        </div>

        <button type="submit" className={`${primaryButton} mt-2 w-full py-2.5`}>
          Verify and continue
        </button>
      </form>
    </AuthLayout>
  );
}

export default VerifyRoll;
