"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  const [password, setPassword] = useState("");
  const [errore, setErrore] = useState<string | null>(null);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrore(null);
    const response = await fetch("/api/admin-login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (!response.ok) {
      setErrore("Password errata.");
      return;
    }
    router.push("/admin");
  }

  return (
    <main className="mx-auto max-w-sm px-4 py-20">
      <h1 className="mb-4 text-xl font-bold text-cva-ink">Accesso area riservata</h1>
      <form onSubmit={handleSubmit} className="space-y-3">
        <input
          type="password"
          placeholder="Password"
          className="w-full rounded-md border border-gray-300 p-2"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {errore && <p className="text-sm text-cva-red">{errore}</p>}
        <button type="submit" className="rounded-md bg-cva-red px-4 py-2 text-white">
          Entra
        </button>
      </form>
    </main>
  );
}
