import { Suspense } from "react";
import { ShieldAlert } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { BackButton } from "@/components/BackButton";
import { SubmitProjectForm } from "@/components/SubmitProjectForm";
import { getComponentsCatalog } from "@/lib/catalog-service";
import { getCurrentUser, isAdmin } from "@/lib/auth";

export default function NewAdminProjectPage() {
  return (
    <div className="app-shell min-h-screen text-slate-900">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <BackButton fallbackHref="/admin?tab=projects" className="mb-5" />
        <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white" />}>
          <NewContent />
        </Suspense>
      </main>
    </div>
  );
}

async function NewContent() {
  const user = await getCurrentUser();
  if (!isAdmin(user)) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <ShieldAlert className="mx-auto h-10 w-10 text-amber-500" />
        <h1 className="mt-3 text-lg font-bold text-slate-900">Admin access required</h1>
        <p className="mt-1 text-sm text-slate-600">Only the admin can add projects here.</p>
      </div>
    );
  }

  const catalog = await getComponentsCatalog();

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Add a project</h1>
        <p className="mt-1 text-sm text-slate-600">
          Publish a curated link or a full native build. It goes live in the catalog immediately.
        </p>
      </div>
      <SubmitProjectForm allComponents={catalog.components} isAuthenticated admin={{ mode: "create" }} />
    </>
  );
}
