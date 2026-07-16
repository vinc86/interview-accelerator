import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSafeRedirect } from "@/lib/auth";
import { SignupForm } from "./signup-form";

export const metadata = {
  title: "Sign up — Interview Accelerator",
};

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect(getSafeRedirect(next ?? null));
  }

  return (
    <div className="w-full max-w-sm">
      <div className="mb-8 text-center">
        <h1 className="font-display text-2xl text-text-primary">
          Create your account
        </h1>
        <p className="mt-2 text-sm text-text-secondary">
          Start your interview prep journey
        </p>
      </div>

      {error && (
        <div className="mb-6 rounded-md bg-danger-soft p-4 text-sm text-danger">
          {error === "exists" && "An account with this email already exists"}
          {error === "weak" && "Password must be at least 8 characters"}
          {error === "server" && "Something went wrong. Please try again."}
        </div>
      )}

      <SignupForm redirectTo={getSafeRedirect(next ?? null)} />

      <p className="mt-8 text-center text-sm text-text-secondary">
        Already have an account?{" "}
        <a
          href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`}
          className="text-primary-text hover:underline"
        >
          Sign in
        </a>
      </p>
    </div>
  );
}
