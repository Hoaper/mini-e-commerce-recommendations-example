"use client";
import { useEffect, useState } from "react";
import { login, register, setToken } from "@/lib/api";

export default function AuthCard({ onAuthed, initialMode = "register" }: { onAuthed: () => void; initialMode?: "login" | "register" }) {
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === "register") {
        await register({ email, password, name });
      }
      const res = await login({ email, password });
      setToken(res.access_token);
      onAuthed();
    } catch (err: any) {
      setError(err?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 outline-none">
      <form onSubmit={onSubmit} className="space-y-3">
        {mode === "register" && (
          <div>
            <label className="mb-1 block text-sm text-zinc-600 dark:text-zinc-300">Name</label>
            <input className="w-full rounded-md border border-zinc-300 bg-white p-2 text-zinc-900 focus:outline-none focus-visible:outline-none focus:ring-0 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
        )}
        <div>
          <label className="mb-1 block text-sm text-zinc-600 dark:text-zinc-300">Email</label>
          <input type="email" className="w-full rounded-md border border-zinc-300 bg-white p-2 text-zinc-900 focus:outline-none focus-visible:outline-none focus:ring-0 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div>
          <label className="mb-1 block text-sm text-zinc-600 dark:text-zinc-300">Password</label>
          <input type="password" className="w-full rounded-md border border-zinc-300 bg-white p-2 text-zinc-900 focus:outline-none focus-visible:outline-none focus:ring-0 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button disabled={loading} className="w-full rounded-md bg-blue-600 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-60 focus:outline-none focus-visible:outline-none focus:ring-0">
          {loading ? "Please wait..." : mode === "register" ? "Register" : "Login"}
        </button>
      </form>
    </div>
  );
}


