import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  Bot,
  BookmarkPlus,
  Check,
  Eye,
  Gauge,
  GraduationCap,
  House,
  ListChecks,
  Lock,
  Package,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
  Watch,
  Wifi,
} from "lucide-react";
import { BrandLogo, BrandMark } from "@/components/BrandLogo";
import { Navbar } from "@/components/Navbar";

const STEPS: Array<{
  number: string;
  title: string;
  body: string;
  icon: LucideIcon;
  soon?: boolean;
}> = [
  {
    number: "01",
    title: "Select your kit",
    body: "Search parts by name or nickname (\"HC-SR04\", \"Uno\", \"servo\"), browse six component trays, or load a whole starter kit in one click.",
    icon: Package,
  },
  {
    number: "02",
    title: "Match projects",
    body: "See what you can build right now, what you're one part away from, and where a compatible substitute you already own will do.",
    icon: ListChecks,
  },
  {
    number: "03",
    title: "Build with an AI teacher",
    body: "A project mentor that walks you through wiring, voltage safety, code, and debugging, grounded in the exact project you're building.",
    icon: GraduationCap,
    soon: true,
  },
];

const DOMAINS: Array<{ key: string; label: string; blurb: string; icon: LucideIcon }> = [
  { key: "ROBOTICS", label: "Robotics", blurb: "Rovers, arms, balancers and line followers", icon: Bot },
  { key: "IOT", label: "IoT & Sensor Networks", blurb: "Wi-Fi dashboards, MQTT nodes, remote monitors", icon: Wifi },
  { key: "HOME_AUTOMATION", label: "Home Automation", blurb: "Smart locks, relays, lighting and security", icon: House },
  { key: "COMPUTER_VISION", label: "Computer Vision", blurb: "Camera rovers, detection and tracking", icon: Eye },
  { key: "SENSOR_SYSTEMS", label: "Sensor Systems", blurb: "Weather stations, radar scanners, data loggers", icon: Gauge },
  { key: "WEARABLES", label: "Wearables", blurb: "Fitness bands, smart badges, haptic gear", icon: Watch },
];

const GUEST_FEATURES = [
  "Browse every curated and community project",
  "Load starter kits and match your parts",
  "Read full BOMs, wiring tables and build guides",
];

const ACCOUNT_FEATURES: Array<{ label: string; icon: LucideIcon; soon?: boolean }> = [
  { label: "Publish your own projects to a public portfolio", icon: Upload },
  { label: "Bookmark builds to come back to", icon: BookmarkPlus },
  { label: "Record \"I built this\" verifications", icon: ShieldCheck },
  { label: "AI project mentor and custom project generator", icon: Sparkles, soon: true },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />

      <main>
        {/* Hero */}
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-24">
            <div className="lg:col-span-6">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
                Component-first project discovery
              </span>
              <h1 className="mt-5 text-4xl font-bold tracking-tight text-ink sm:text-5xl">
                Build real hardware with the parts already on your desk.
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600">
                Tell RoboCraft which components you own. It matches you with complete
                robotics, IoT and embedded projects you can build today, and shows
                exactly what&apos;s missing for the rest.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/signup"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-ink-hover"
                >
                  Create free account
                </Link>
                <Link
                  href="/discover"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
                >
                  Explore without an account
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              <p className="mt-4 text-sm text-slate-500">
                Already have an account?{" "}
                <Link href="/login" className="font-semibold text-brand-700 hover:underline">
                  Sign in
                </Link>
              </p>
            </div>

            <div className="lg:col-span-6">
              <WorkflowPreview />
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-2xl">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-brand-700">
              How it works
            </h2>
            <p className="mt-2 text-3xl font-bold tracking-tight text-ink">
              From a drawer of parts to a finished build
            </p>
          </div>

          <ol className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            {STEPS.map((step) => (
              <li
                key={step.number}
                className="relative flex flex-col rounded-2xl border border-slate-200 bg-white p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink text-white">
                    <step.icon className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-xs font-semibold text-slate-400">
                    {step.number}
                  </span>
                </div>
                <h3 className="mt-5 flex items-center gap-2 text-lg font-semibold text-ink">
                  {step.title}
                  {step.soon && <SoonBadge />}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Featured domains */}
        <section className="border-y border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-brand-700">
                  Featured domains
                </h2>
                <p className="mt-2 text-3xl font-bold tracking-tight text-ink">
                  Pick a direction, or let your parts decide
                </p>
              </div>
              <Link
                href="/discover"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:text-brand-700"
              >
                Browse all projects
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {DOMAINS.map((domain) => (
                <Link
                  key={domain.key}
                  href={`/discover?domain=${domain.key}`}
                  className="group flex items-start gap-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-5 transition-all hover:border-brand-200 hover:bg-white hover:shadow-sm"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors group-hover:border-brand-200 group-hover:text-brand-700">
                    <domain.icon className="h-5 w-5" />
                  </span>
                  <span>
                    <span className="flex items-center gap-1.5 font-semibold text-ink">
                      {domain.label}
                      <ArrowRight className="h-3.5 w-3.5 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
                    </span>
                    <span className="mt-1 block text-sm text-slate-600">{domain.blurb}</span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Guest vs account */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-2xl">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-brand-700">
              Free for everyone
            </h2>
            <p className="mt-2 text-3xl font-bold tracking-tight text-ink">
              Explore freely. Sign up when you&apos;re ready to build in public.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
              <h3 className="text-lg font-semibold text-ink">No account needed</h3>
              <p className="mt-1 text-sm text-slate-500">Everything you need to find a project.</p>
              <ul className="mt-6 flex flex-col gap-3">
                {GUEST_FEATURES.map((feature) => (
                  <li key={feature} className="flex items-start gap-3 text-sm text-slate-700">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                    {feature}
                  </li>
                ))}
              </ul>
              <Link
                href="/discover"
                className="mt-8 inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:text-brand-700"
              >
                Start exploring
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="rounded-2xl border border-ink bg-ink p-6 text-white sm:p-8">
              <h3 className="text-lg font-semibold">With a free account</h3>
              <p className="mt-1 text-sm text-slate-400">Everything above, plus:</p>
              <ul className="mt-6 flex flex-col gap-3">
                {ACCOUNT_FEATURES.map((feature) => (
                  <li key={feature.label} className="flex items-start gap-3 text-sm text-slate-200">
                    <feature.icon className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                    <span>
                      {feature.label}
                      {feature.soon && (
                        <span className="ml-2 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-300">
                          Coming soon
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
              <Link
                href="/signup"
                className="mt-8 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
              >
                Create free account
              </Link>
            </div>
          </div>
        </section>

        {/* Closing CTA */}
        <section className="px-4 pb-16 sm:px-6 lg:px-8 lg:pb-20">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 rounded-2xl border border-brand-200 bg-brand-50 p-8 sm:flex-row sm:items-center sm:p-10">
            <div>
              <p className="text-2xl font-bold tracking-tight text-ink">
                Your next build is already on your desk.
              </p>
              <p className="mt-1.5 text-sm text-slate-600">
                Add a few parts and see what you can make in under a minute.
              </p>
            </div>
            <Link
              href="/discover"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-ink-hover"
            >
              <Search className="h-4 w-4" />
              Find my projects
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <BrandLogo size={24} wordmarkClassName="text-sm" />
          <nav className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/discover" className="hover:text-ink">Discover</Link>
            <Link href="/submit" className="hover:text-ink">Publish</Link>
            <Link href="/login" className="hover:text-ink">Sign in</Link>
            <Link href="/signup" className="hover:text-ink">Sign up</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

function SoonBadge() {
  return (
    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
      Coming soon
    </span>
  );
}

/**
 * Static illustration of the workbench. The parts and results mirror the
 * real seed catalog: with these six parts the rover is a 100% match and the
 * line follower is only missing its IR sensors.
 */
function WorkflowPreview() {
  const parts = [
    "Arduino Uno R3",
    "HC-SR04 Ultrasonic",
    "SG90 Micro Servo",
    "L298N Motor Driver",
    "TT Gear Motor ×2",
    "18650 Battery Pack",
  ];

  return (
    <div aria-hidden className="relative">
      <div className="absolute -inset-4 -z-10 rounded-[2rem] bg-[radial-gradient(circle_at_30%_20%,var(--color-brand-100),transparent_60%)]" />
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/5">
        <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-4 py-2.5">
          <BrandMark size={18} />
          <span className="text-xs font-semibold text-slate-600">Discovery workbench</span>
          <span className="ml-auto flex gap-1">
            <span className="h-2 w-2 rounded-full bg-slate-200" />
            <span className="h-2 w-2 rounded-full bg-slate-200" />
            <span className="h-2 w-2 rounded-full bg-slate-200" />
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-5 sm:p-5">
          {/* Parts */}
          <div className="sm:col-span-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Your parts
            </p>
            <div className="mt-2 flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-400">
              <Search className="h-3 w-3" />
              Search parts…
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {parts.map((part) => (
                <span
                  key={part}
                  className="rounded-md bg-ink px-2 py-1 text-[11px] font-medium text-white"
                >
                  {part}
                </span>
              ))}
            </div>
          </div>

          {/* Results */}
          <div className="flex flex-col gap-3 sm:col-span-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-700">
              Ready to build (1)
            </p>
            <div className="rounded-xl border border-slate-200 p-3.5">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-brand-700">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
                Ready to build · 6/6 parts
              </p>
              <p className="mt-1 text-sm font-semibold text-ink">
                Obstacle-Avoiding Ultrasonic Rover
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">Beginner · Weekend · Robotics</p>
            </div>

            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Almost there
            </p>
            <div className="rounded-xl border border-slate-200 p-3.5">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-700">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                4/5 parts owned
              </p>
              <p className="mt-1 text-sm font-semibold text-ink">
                2WD Line-Following Robot with PID Control
              </p>
              <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-100">
                <div className="h-full w-4/5 rounded-full bg-amber-500" />
              </div>
              <p className="mt-1.5 text-[11px] text-slate-600">
                <span className="font-medium text-rose-600">Missing:</span> IR Obstacle / Line Tracking Sensor (×2)
              </p>
            </div>

            <p className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
              <Lock className="h-3 w-3" />
              No account needed to match
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
