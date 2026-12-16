
"use client";

import { useEffect, useState } from "react";
import { AuthScreen } from "@/components/auth-screen";
import { Dashboard } from "@/components/dashboard";
import { backend, isBackendConfigured } from "@/lib/backend";

export default function Home() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;

    async function check() {
      if (!isBackendConfigured()) {
        if (active) setSignedIn(false);
        return;
      }

      try {
        const { data } = await backend().auth.getSession();
        if (active) setSignedIn(Boolean(data?.session?.user));
      } catch {
        if (active) setSignedIn(false);
      }
    }

    void check();
    return () => {
      active = false;
    };
  }, []);

  if (signedIn === null) {
    return (
        <div className="flex min-h-screen items-center justify-center text-sm text-[#77827c]">
          Loading Team Link…
        </div>
    );
  }

  return signedIn ? <Dashboard /> : <AuthScreen />;
}
