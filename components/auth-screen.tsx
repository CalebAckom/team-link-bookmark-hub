"use client";

import { FormEvent, useState } from "react";
import { ArrowUpRight, Bookmark, Link2, ShieldCheck } from "lucide-react";
import { backend, isBackendConfigured } from "@/lib/backend";

export function AuthScreen() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    if (!isBackendConfigured()) { setError("Backend configuration is missing. Start the Amplify Gen 3 local stack."); return; }
    setBusy(true);
    try {
      const result = mode === "signup"
        ? await backend().auth.signUp.email({ email, password, name: name.trim() || undefined })
        : await backend().auth.signIn.email({ email, password });
      if (result.error) throw result.error;
      window.location.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Authentication failed. Please try again.");
    } finally { setBusy(false); }
  }

  return <main className="grid min-h-screen bg-white lg:grid-cols-[1.05fr_.95fr]">
    <section className="relative hidden overflow-hidden bg-[#143c2e] p-12 text-white lg:flex lg:flex-col lg:justify-between">
      <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full border border-white/10" />
      <div className="absolute -bottom-40 -left-20 h-[34rem] w-[34rem] rounded-full border border-white/10" />
      <div className="relative flex items-center gap-3 text-lg font-semibold"><span className="rounded-xl bg-white/10 p-2"><Bookmark size={19}/></span> team link</div>
      <div className="relative max-w-xl pb-10">
        <p className="mb-5 text-xs font-semibold uppercase tracking-[.24em] text-emerald-200">Your second brain, organized</p>
        <h1 className="text-5xl font-semibold leading-[1.08] tracking-tight">Good links deserve a place to land.</h1>
        <p className="mt-6 max-w-md text-lg leading-8 text-emerald-100/75">Keep useful reads, tools and team resources close. Find what matters without digging through old chats.</p>
        <div className="mt-10 flex items-center gap-3 text-sm text-emerald-100/80"><ShieldCheck size={17}/> Private by design. Yours alone.</div>
      </div>
      <p className="relative text-xs text-emerald-100/50">A quieter way to keep the good stuff.</p>
    </section>
    <section className="flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md">
        <div className="mb-12 flex items-center gap-3 text-lg font-semibold lg:hidden"><span className="rounded-xl bg-[#e8f2ec] p-2 text-[#176b4b]"><Bookmark size={19}/></span> team link</div>
        <div className="mb-8"><p className="mb-3 text-sm font-semibold text-[#176b4b]">WELCOME TO TEAM LINK</p><h2 className="text-3xl font-semibold tracking-tight">{mode === "signin" ? "Good to have you back." : "Make space for better finds."}</h2><p className="mt-2 text-sm text-[#77827c]">{mode === "signin" ? "Sign in to open your personal bookmark library." : "Create an account to start collecting your links."}</p></div>
        <form onSubmit={submit} className="space-y-4">
          {mode === "signup" && <label className="block text-sm font-medium">Name<input value={name} onChange={e=>setName(e.target.value)} className="mt-2 w-full rounded-xl border border-[#e2e8e3] px-4 py-3 outline-none focus:border-[#176b4b]" placeholder="Your name" autoComplete="name" /></label>}
          <label className="block text-sm font-medium">Email address<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-[#e2e8e3] px-4 py-3 outline-none focus:border-[#176b4b]" placeholder="you@company.com" autoComplete="email" /></label>
          <label className="block text-sm font-medium">Password<input type="password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-[#e2e8e3] px-4 py-3 outline-none focus:border-[#176b4b]" placeholder="At least 8 characters" autoComplete={mode === "signin" ? "current-password" : "new-password"}/></label>
          {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#176b4b] px-4 py-3.5 font-semibold text-white transition hover:bg-[#10563b] disabled:opacity-60">{busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}<ArrowUpRight size={17}/></button>
        </form>
        <p className="mt-6 text-center text-sm text-[#77827c]">{mode === "signin" ? "New to Team Link?" : "Already have an account?"} <button onClick={()=>{setMode(mode === "signin" ? "signup" : "signin");setError("");}} className="font-semibold text-[#176b4b] hover:underline">{mode === "signin" ? "Create an account" : "Sign in"}</button></p>
        <div className="mt-12 flex items-center justify-center gap-2 text-xs text-[#9aa39e]"><Link2 size={13}/> Your bookmarks stay private to your account.</div>
      </div>
    </section>
  </main>;
}
