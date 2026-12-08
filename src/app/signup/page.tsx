import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthCard } from "@/components/AuthCard";
import { AuthForm } from "@/components/AuthForm";

export const metadata: Metadata = {
  title: "Create your account",
};

export default function SignupPage() {
  return (
    <AuthCard
      title="Create your free account"
      subtitle="Claim a username for your build portfolio, then publish projects, save bookmarks, and record the builds you finish."
    >
      <Suspense fallback={<div className="h-[28rem] animate-pulse rounded-xl bg-slate-50" />}>
        <AuthForm mode="signup" />
      </Suspense>
    </AuthCard>
  );
}
