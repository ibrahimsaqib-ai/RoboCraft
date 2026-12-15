import { Suspense } from "react";
import { Settings as SettingsIcon } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { BackButton } from "@/components/BackButton";
import { SettingsForm } from "@/components/SettingsForm";
import { SignInGate } from "@/components/SignInGate";
import { getCurrentUser } from "@/lib/auth";

export default function SettingsPage() {
  return (
    <div className="app-shell min-h-screen text-slate-900">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 lg:px-8">
        <BackButton fallbackHref="/discover" className="mb-5" />
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Settings</h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage your profile and preferences.
        </p>
        <div className="mt-6">
          <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white" />}>
            <SettingsContent />
          </Suspense>
        </div>
      </main>
    </div>
  );
}

async function SettingsContent() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <SignInGate
        icon={<SettingsIcon className="h-10 w-10" />}
        title="Sign in to manage your settings"
        body="Edit your profile and preferences once you're signed in."
        next="/settings"
      />
    );
  }

  return (
    <SettingsForm
      initial={{
        name: user.name ?? "",
        username: user.username,
        githubUrl: user.githubUrl ?? "",
        defaultCodeLanguage: user.defaultCodeLanguage ?? "",
      }}
    />
  );
}
