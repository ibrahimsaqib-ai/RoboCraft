import { NextResponse } from "next/server";
import { getComponentsCatalog } from "@/lib/catalog-service";

export async function GET() {
  const payload = await getComponentsCatalog();
  return NextResponse.json(payload);
}
