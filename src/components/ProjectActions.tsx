import type { ReactNode } from "react";
import { BookmarkButton } from "@/components/BookmarkButton";
import { BuildVerifyButton } from "@/components/BuildVerifyButton";
import { VerifiedBuildBadge } from "@/components/VerifiedBuildBadge";
import { ProjectMentorChat } from "@/components/ProjectMentorChat";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * Bookmark and build-verification controls, plus the Project Mentor launcher.
 * Only the project's author can declare it as their own original build; once
 * they do, every visitor sees a read-only "Verified Original Build" badge.
 * Reads the session, so render it inside <Suspense>.
 */
export async function ProjectActions({
  slug,
  projectTitle,
  showVerify,
  authorId,
}: {
  slug: string;
  projectTitle: string;
  showVerify: boolean;
  authorId: string | null;
}) {
  const user = await getCurrentUser();
  const isAuthor = Boolean(user && authorId && user.id === authorId);
  const canHaveBadge = showVerify && Boolean(authorId);

  let bookmarked = false;
  // Whether the project's author has declared this an original build.
  let authorVerified = false;
  try {
    const [bookmark, authorVerification] = await Promise.all([
      user
        ? prisma.bookmark.findFirst({
            where: { userId: user.id, project: { slug } },
            select: { id: true },
          })
        : null,
      canHaveBadge
        ? prisma.buildVerification.findFirst({
            where: { userId: authorId!, project: { slug } },
            select: { id: true },
          })
        : null,
    ]);
    bookmarked = Boolean(bookmark);
    authorVerified = Boolean(authorVerification);
  } catch (err) {
    console.warn("Could not load bookmark/verification state:", err);
  }

  return (
    <ActionsLayout>
      <BookmarkButton slug={slug} initialBookmarked={bookmarked} />
      {canHaveBadge &&
        (isAuthor ? (
          <BuildVerifyButton slug={slug} initialVerified={authorVerified} />
        ) : (
          authorVerified && <VerifiedBuildBadge />
        ))}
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
