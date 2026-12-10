import { Suspense } from "react";
import { Navbar } from "@/components/Navbar";
import { BackButton } from "@/components/BackButton";
import { SubmitProjectForm } from "@/components/SubmitProjectForm";
import { getComponentsCatalog } from "@/lib/catalog-service";
import { getCurrentUser } from "@/lib/auth";

export default function SubmitPage() {
  return (
    <div className="app-shell min-h-screen text-slate-900">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <BackButton fallbackHref="/" className="mb-5" />
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Publish a Community Project
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Share your original robotics or embedded build with a standardized BOM,
            pinout table, and Markdown guide.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          }
        >
          <SubmitContent />
        </Suspense>
      </main>
    </div>
  );
}

async function SubmitContent() {
  const [catalog, user] = await Promise.all([
    getComponentsCatalog(),
    getCurrentUser(),
  ]);

  return (
    <SubmitProjectForm
      allComponents={catalog.components}
      isAuthenticated={Boolean(user)}
    />
  );
}
