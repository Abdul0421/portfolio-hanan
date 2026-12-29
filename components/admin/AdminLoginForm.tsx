"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, ArrowLeft } from "lucide-react";
import { Mark } from "@/components/Mark";
import s from "./Admin.module.css";

export function AdminLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Invalid credentials. Check your email and password.");
        setLoading(false);
        return;
      }
      router.push("/admin/dashboard");
      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
      setLoading(false);
    }
  };

  return (
    <main className={s.loginPage}>
      <div className={s.loginCard}>
        <Link href="/" className={s.brandMark}>
          <Mark />
          <span className={s.brandTitle}>Portfolio Studio</span>
        </Link>

        <h1 className={s.loginHeading}>Sign in</h1>
        <p className={s.loginSub}>Manage projects, certificates, CV PDF, and incoming inquiries.</p>

        {error && (
          <div className={`${s.banner} ${s.bannerError}`} role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className={s.field}>
            <label htmlFor="admin-email" className={s.label}>
              Admin email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="username"
              placeholder="admin@afhanan.dev"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={s.input}
            />
          </div>

          <div className={s.field}>
            <label htmlFor="admin-password" className={s.label}>
              Password
            </label>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={s.input}
              />
              <button
                type="button"
                className={s.iconBtn}
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button type="submit" className={s.btnPrimary} disabled={loading} style={{ width: "100%", marginTop: 4 }}>
            {loading ? "Signing in..." : "Sign in to Studio"}
          </button>
        </form>

        <div style={{ marginTop: 22, paddingTop: 18, borderTop: "1px solid #282240" }}>
          <Link href="/" className={s.sideLink} style={{ paddingInline: 0 }}>
            <ArrowLeft size={16} />
            Back to live portfolio
          </Link>
        </div>
      </div>
    </main>
  );
}
