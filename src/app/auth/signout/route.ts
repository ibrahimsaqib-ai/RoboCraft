import { NextRequest, NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }

  // 303 so the browser follows the redirect with GET.
  return NextResponse.redirect(new URL("/", request.url), { status: 303 });
}
