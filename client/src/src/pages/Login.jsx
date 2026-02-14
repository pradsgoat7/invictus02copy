import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Login = () => {
  const { login, register, loading, isAuthenticated } = useAuth();
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    try {
      if (isRegisterMode) {
        await register(form);
      } else {
        await login(form);
      }
    } catch (err) {
      setError(err?.response?.data?.message || "Authentication failed");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_20%_10%,#fef3c7_0,#fff_40%),radial-gradient(circle_at_80%_90%,#e0f2fe_0,#fff_45%)] p-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/70">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-600">Invictus PCB Inventory</p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">{isRegisterMode ? "Create account" : "Welcome back"}</h1>
        <p className="mt-1 text-sm text-slate-500">Secure manufacturing operations dashboard access</p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-800 focus:border-slate-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Password</label>
            <input
              type="password"
              required
              value={form.password}
              onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-800 focus:border-slate-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-slate-900 px-4 py-2.5 font-semibold text-white transition hover:bg-slate-700 disabled:opacity-60"
          >
            {loading ? "Please wait..." : isRegisterMode ? "Register" : "Login"}
          </button>
        </form>

        {error ? <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p> : null}

        <button
          type="button"
          onClick={() => setIsRegisterMode((prev) => !prev)}
          className="mt-4 text-sm font-medium text-slate-600 underline decoration-dotted underline-offset-4 hover:text-slate-900"
        >
          {isRegisterMode ? "Already have an account? Login" : "New user? Register"}
        </button>
      </div>
    </div>
  );
};

export default Login;
