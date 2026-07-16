import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSafeRedirect } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata = {
  title: "Sign in — Interview Accelerator",
};

export default async function LoginPage({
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
        <h1 className="font-display text-2xl text-text-primary">Welcome back</h1>
        <p className="mt-2 text-sm text-text-secondary">
          Sign in to continue your interview prep
        </p>
      </div>

      {error && (
        <div className="mb-6 rounded-md bg-danger-soft p-4 text-sm text-danger">
          {error === "invalid" && "Invalid email or password"}
          {error === "server" && "Something went wrong. Please try again."}
        </div>
      )}

      <LoginForm redirectTo={getSafeRedirect(next ?? null)} />

      <p className="mt-8 text-center text-sm text-text-secondary">
        No account yet?{" "}
        <a
          href={`/signup${next ? `?next=${encodeURIComponent(next)}` : ""}`}
          className="text-primary-text hover:underline"
        >
          Sign up
        </a>
      </p>
    </div>
  );
}
