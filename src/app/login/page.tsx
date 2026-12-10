import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthCard } from "@/components/AuthCard";
import { AuthForm } from "@/components/AuthForm";
import { getEnabledOAuthProviders } from "@/lib/oauth-providers";

export const metadata: Metadata = {
  title: "Sign in",
};

export default async function LoginPage() {
  const providers = await getEnabledOAuthProviders();

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Sign in to publish projects, bookmark builds, and verify what you've built."
    >
      <Suspense fallback={<div className="h-80 animate-pulse rounded-xl bg-slate-50" />}>
        <AuthForm mode="login" providers={providers} />
      </Suspense>
    </AuthCard>
  );
}
