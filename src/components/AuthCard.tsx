import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { BackButton } from "@/components/BackButton";

export function AuthCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="app-shell flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="mb-4 w-full max-w-md">
        <BackButton fallbackHref="/" />
      </div>
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <Link href="/" aria-label="RoboCraft home" className="mb-6 inline-flex">
          <BrandLogo size={36} wordmarkClassName="text-lg" />
        </Link>

        <h1 className="text-xl font-bold text-ink">{title}</h1>
        <p className="mt-1.5 text-sm text-slate-600">{subtitle}</p>

        <div className="mt-6">{children}</div>
      </div>

      <Link
        href="/discover"
        className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-ink"
      >
        Just browsing? Explore projects without an account
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
