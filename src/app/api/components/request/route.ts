import { NextRequest, NextResponse } from "next/server";
import { ComponentCategory, RequestStatus } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required to request a component." },
      { status: 401 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const category = body.category as ComponentCategory;
  const notes = typeof body.notes === "string" ? body.notes.trim() : null;

  if (name.length < 2) {
    return NextResponse.json(
      { error: "Component name must be at least 2 characters." },
      { status: 400 }
    );
  }
  if (!Object.values(ComponentCategory).includes(category)) {
    return NextResponse.json({ error: "Invalid category." }, { status: 400 });
  }

  const created = await prisma.componentRequest.create({
    data: {
      userId: user.id,
      name,
      category,
      notes,
      status: RequestStatus.PENDING,
    },
  });

  return NextResponse.json({ request: created }, { status: 201 });
}
