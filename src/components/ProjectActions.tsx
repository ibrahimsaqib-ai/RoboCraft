import type { ReactNode } from "react";
import { BookmarkButton } from "@/components/BookmarkButton";
import { BuildVerifyButton } from "@/components/BuildVerifyButton";
import { ProjectMentorChat } from "@/components/ProjectMentorChat";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * Bookmark and "I Built This" controls, initialised with the signed-in
 * user's real state, plus the Project Mentor launcher. Reads the session,
 * so render it inside <Suspense>.
 */
export async function ProjectActions({
  slug,
  projectTitle,
  showVerify,
  authorId,
  verificationsCount,
}: {
  slug: string;
  projectTitle: string;
  showVerify: boolean;
  authorId: string | null;
  verificationsCount: number;
}) {
  const user = await getCurrentUser();

  // Only the user who built (authored) this project may verify it.
  const canVerify =
    showVerify && Boolean(user && authorId && user.id === authorId);

  let bookmarked = false;
  let verified = false;
  if (user) {
    try {
      const [bookmark, verification] = await Promise.all([
        prisma.bookmark.findFirst({
          where: { userId: user.id, project: { slug } },
          select: { id: true },
        }),
        canVerify
          ? prisma.buildVerification.findFirst({
              where: { userId: user.id, project: { slug } },
              select: { id: true },
            })
          : null,
      ]);
      bookmarked = Boolean(bookmark);
      verified = Boolean(verification);
    } catch (err) {
      console.warn("Could not load bookmark/verification state:", err);
    }
  }

  return (
    <ActionsLayout>
      <BookmarkButton slug={slug} initialBookmarked={bookmarked} />
      {canVerify && (
        <BuildVerifyButton
          slug={slug}
          initialCount={verificationsCount}
          initialVerified={verified}
        />
      )}
      <ProjectMentorChat slug={slug} projectTitle={projectTitle} isSignedIn={Boolean(user)} />
    </ActionsLayout>
  );
}

export function ProjectActionsPlaceholder({ showVerify }: { showVerify: boolean }) {
  return (
    <ActionsLayout>
      <span aria-hidden className="h-9 w-32 animate-pulse rounded-xl bg-slate-100" />
      {showVerify && <span aria-hidden className="h-9 w-40 animate-pulse rounded-xl bg-slate-100" />}
    </ActionsLayout>
  );
}

function ActionsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex shrink-0 flex-row flex-wrap items-center gap-2 sm:flex-col sm:items-end">{children}</div>
  );
}
