import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthCard } from "@/components/AuthCard";
import { AuthForm } from "@/components/AuthForm";

export const metadata: Metadata = {
  title: "Sign in",
};

export default function LoginPage() {
  return (
    <AuthCard
      title="Welcome back"
      subtitle="Sign in to publish projects, bookmark builds, and verify what you've built."
    >
      <Suspense fallback={<div className="h-80 animate-pulse rounded-xl bg-slate-50" />}>
        <AuthForm mode="login" />
      </Suspense>
    </AuthCard>
  );
}
