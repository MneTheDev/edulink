import { supabase } from "@/lib/supabase";
import { invokeEdgeFn } from "./edge";
import type { AuthOnboardingRequest, AuthOnboardingResponse } from "@/types/edge.types";

export async function signUp(
  email: string,
  password: string,
  fullName: string,
  role: AuthOnboardingRequest["role"] = "student",
) {
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) throw error;
  if (!data.user) throw new Error("Sign up failed");

  // Onboard immediately (create profile + student/parent row)
  await invokeEdgeFn<AuthOnboardingRequest, AuthOnboardingResponse>(
    "auth-onboarding",
    { full_name: fullName, role },
  );

  return data.user;
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getProfile() {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", session.user.id)
    .single();
  if (error) throw error;
  return data;
}

export async function updateProfile(
  updates: { full_name?: string; phone?: string; avatar_url?: string },
) {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw new Error("Not authenticated");

  const { data, error } = await supabase
    .from("profiles")
    .update(updates)
    .eq("id", session.user.id)
    .select()
    .single();
  if (error) throw error;
  return data;
}
