import { ShieldCheck } from "lucide-react";

/**
 * Read-only badge shown to everyone once a project's author has declared the
 * project as their own original work. The author toggles this through
 * BuildVerifyButton; visitors only ever see this static badge.
 */
export function VerifiedBuildBadge({ className = "" }: { className?: string }) {
  return (
    <span
      title="The author confirmed this is their own original work."
      className={`inline-flex items-center gap-2 rounded-xl border border-emerald-600 bg-emerald-600 px-4 py-2 text-sm font-semibold text-white ${className}`}
    >
      <ShieldCheck className="h-4 w-4 text-white" />
      Verified Original Build
    </span>
  );
}
