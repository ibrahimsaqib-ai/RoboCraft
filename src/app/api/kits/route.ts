import { NextResponse } from "next/server";
import { getStarterKits } from "@/lib/catalog-service";

export async function GET() {
  const payload = await getStarterKits();
  return NextResponse.json(payload);
}
