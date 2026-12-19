"use client";

import { useState } from "react";
import { ShieldCheck, X } from "lucide-react";

interface BuildVerifyButtonProps {
  slug: string;
  initialVerified: boolean;
}

// Shown to the author before they verify. Agreeing records the declaration
// (one dated BuildVerification row per author + project) so there is proof of
// who claimed the project as their own original work.
const DECLARATION =
  "I confirm that this project is my own original work and was not copied from any other source. I understand I am solely responsible for this claim.";

export function BuildVerifyButton({
  slug,
  initialVerified,
}: BuildVerifyButtonProps) {
  const [verified, setVerified] = useState(initialVerified);
  const [loading, setLoading] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const submit = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/projects/${slug}/verify`, {
        method: "POST",
      });
      if (res.ok) {
        const data = (await res.json()) as { verified: boolean };
        setVerified(data.verified);
      }
    } finally {
      setLoading(false);
      setShowConfirm(false);
    }
  };

  const handleClick = () => {
    if (verified) {
      // Toggling off removes the declaration, so no confirmation gate.
      submit();
    } else {
      setShowConfirm(true);
    }
  };

  return (
    <div className="flex flex-col items-end gap-1.5">
      <button
        type="button"
        disabled={loading}
        onClick={handleClick}
        title={
          verified
            ? "You declared this as your own original work. Click to remove."
            : "Confirm you built this project yourself."
        }
        className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors ${
          verified
            ? "border-emerald-600 bg-emerald-600 text-white"
            : "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
        }`}
      >
        <ShieldCheck
          className={`h-4 w-4 ${verified ? "text-white" : "text-emerald-600"}`}
        />
        <span>{verified ? "Verified Original Build" : "Verify My Build"}</span>
      </button>

      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 text-left shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-emerald-600" />
                <h2 className="text-base font-bold text-slate-900">
                  Verify your build
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowConfirm(false)}
                aria-label="Close"
                className="text-slate-400 transition-colors hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              {DECLARATION}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowConfirm(false)}
                disabled={loading}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={submit}
                disabled={loading}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
              >
                {loading ? "Saving..." : "I Agree & Verify"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
