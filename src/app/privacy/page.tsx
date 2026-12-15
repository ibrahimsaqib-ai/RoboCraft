import type { Metadata } from "next";
import { Database, Lock, Server, Trash2 } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { BackButton } from "@/components/BackButton";

export const metadata: Metadata = {
  title: "Privacy and data use - RoboCraft",
  description:
    "What account, hardware inventory and project data RoboCraft stores, and what is sent to the AI model.",
};

export default function PrivacyPage() {
  return (
    <div className="app-shell min-h-screen text-slate-900">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
        <BackButton fallbackHref="/" className="mb-5" />
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Privacy and data use</h1>
        <p className="mt-2 text-sm text-slate-600">
          RoboCraft is a student project. This page explains what we store, where it lives, and
          what we send to the AI model so you can decide what to share.
        </p>

        <div className="mt-8 flex flex-col gap-6">
          <Card icon={<Database className="h-5 w-5 text-brand-600" />} title="What we store">
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong>Account:</strong> your email, username, display name, avatar URL and GitHub
                link from the provider you sign in with (GitHub or Google), and your role.
              </li>
              <li>
                <strong>Hardware inventory:</strong> the components you select in the Discover
                workbench are kept in your browser (local storage) and in the page URL when you
                share a search. They are not tied to your account on the server.
              </li>
              <li>
                <strong>Projects you publish:</strong> the title, summary, parts list, pinout,
                wiring, code, schematic image and any links you add.
              </li>
              <li>
                <strong>Activity:</strong> bookmarks, build verifications, component requests, AI
                blueprints you generate, and the feedback you leave on AI output.
              </li>
            </ul>
          </Card>

          <Card icon={<Server className="h-5 w-5 text-brand-600" />} title="Where it lives">
            <p>
              Account, project and activity data is stored in a PostgreSQL database and object
              storage hosted on Supabase. Schematic images you upload are kept in Supabase Storage.
              The app runs on Vercel. We do not sell your data or share it for advertising.
            </p>
          </Card>

          <Card icon={<Lock className="h-5 w-5 text-brand-600" />} title="What is sent to the AI model">
            <p>
              Custom project generation and the Project Mentor chatbot are powered by the NVIDIA NIM
              API. When you use them, we send only what the feature needs:
            </p>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>
                <strong>Generating a blueprint:</strong> the canonical names of the parts you
                selected and the filters you chose (difficulty, build time, domain).
              </li>
              <li>
                <strong>Chatting with the Mentor:</strong> the current project or blueprint context
                (its parts, pinout, power, code and guide) and the messages you type in that chat.
              </li>
            </ul>
            <p className="mt-2">
              We do not send your email, name or account details to the AI model. API keys stay on
              the server and are never exposed to your browser. AI output can be wrong, so always
              check wiring and voltages before powering on.
            </p>
          </Card>

          <Card icon={<Trash2 className="h-5 w-5 text-brand-600" />} title="Your control">
            <p>
              You can edit your profile and preferences in Settings, delete your own unpublished
              submissions and AI blueprints from the My projects page, and clear your saved
              inventory by clearing it in the Discover workbench or your browser storage.
            </p>
          </Card>
        </div>

        <p className="mt-8 text-xs text-slate-400">Last updated 15 December 2026.</p>
      </main>
    </div>
  );
}

function Card({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="flex items-center gap-2.5">
        {icon}
        <h2 className="text-base font-bold text-slate-900">{title}</h2>
      </div>
      <div className="mt-3 text-sm leading-relaxed text-slate-700">{children}</div>
    </section>
  );
}
