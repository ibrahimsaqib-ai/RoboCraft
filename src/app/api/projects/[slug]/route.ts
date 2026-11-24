import { NextRequest, NextResponse } from "next/server";
import { getProjectBySlug } from "@/lib/catalog-service";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const result = await getProjectBySlug(slug);

  if (!result.project) {
    return NextResponse.json(
      { error: `Project "${slug}" not found.` },
      { status: 404 }
    );
  }

  return NextResponse.json(result);
}
