"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { isAbortError } from "@/lib/is-abort-error";

export function useAuthSession() {
  const [user, setUser] = useState<any>(null);
  const [role, setRole] = useState<string | null>(null);
  const [fullName, setFullName] = useState<string | null>(null);
  const [classe, setClasse] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    const loadRole = async (userId: string) => {
      const { data } = await supabase.from("profiles").select("role, full_name, classe").eq("id", userId).single();
      setRole(data?.role ?? null);
      setFullName(typeof data?.full_name === "string" && data.full_name.trim() ? data.full_name.trim() : null);
      setClasse(typeof data?.classe === "string" && data.classe.trim() ? data.classe.trim() : null);
      return data?.role ?? null;
    };

    const initAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        setUser(session?.user ?? null);
        if (session?.user) await loadRole(session.user.id);
      } catch (error) {
        if (!isAbortError(error)) console.error(error);
      }
    };
    initAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      setUser(session?.user ?? null);
      if (event === "SIGNED_IN" && session) {
        const nextRole = await loadRole(session.user.id);
        if (window.location.pathname === "/connexion") {
          const next = new URLSearchParams(window.location.search).get("next");
          const safe = next && next.startsWith("/") && !/^\/[\\/\s]/.test(next) ? next : null;
          const elevated = nextRole === "admin" || nextRole === "enseignant";
          const dest = safe || (elevated ? "/admin" : "/espace");
          router.push(elevated && dest.startsWith("/espace") ? "/admin" : dest);
        } else {
          router.refresh();
        }
      }
      if (event === "SIGNED_OUT") {
        setRole(null);
        setFullName(null);
        setClasse(null);
        router.push("/");
      }
    });

    return () => subscription.unsubscribe();
  }, [router]);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return error;
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return { user, role, fullName, classe, signIn, signOut };
}
