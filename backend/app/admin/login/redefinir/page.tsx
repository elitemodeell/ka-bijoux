"use client";
import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import AdminPasswordForm from "@/components/admin/AdminPasswordForm";

export default function ResetAdminPassword() {
  const [token, setToken] = useState<string | null>(null);
  const initialized = useRef(false);
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    const value = new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "";
    setToken(/^[A-Za-z0-9_-]{43}$/.test(value) ? value : "");
    if (window.location.hash) window.history.replaceState(null, "", window.location.pathname);
  }, []);
  return <main className="flex min-h-dvh items-center justify-center bg-pink-50/50 p-4"><div className="w-full max-w-md space-y-5 rounded-2xl bg-white p-6 shadow-sm">
    <h1 className="text-2xl font-bold">Definir nova senha</h1>
    {token === null ? <p>Carregando…</p> : token ? <AdminPasswordForm token={token} /> : <p role="alert">Link inválido ou ausente. Abra novamente o link recebido por e-mail ou solicite outro.</p>}
    <Link href="/admin/login/recuperar" className="inline-flex min-h-11 items-center text-sm text-pink-600">Solicitar novo link</Link>
  </div></main>;
}
