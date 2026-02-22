import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { logAudit } from "@/lib/audit";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/";

  if (code) {
    const supabase = createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data.user) {
      // Upsert user profile
      await prisma.userProfile.upsert({
        where: { supabaseId: data.user.id },
        update: {
          email: data.user.email!,
          name:
            data.user.user_metadata?.full_name ||
            data.user.user_metadata?.name ||
            null,
          avatarUrl: data.user.user_metadata?.avatar_url || null,
        },
        create: {
          supabaseId: data.user.id,
          email: data.user.email!,
          name:
            data.user.user_metadata?.full_name ||
            data.user.user_metadata?.name ||
            null,
          avatarUrl: data.user.user_metadata?.avatar_url || null,
        },
      });

      await logAudit({
        action: "LOGIN",
        actorId: data.user.id,
        actorEmail: data.user.email,
        resource: "auth",
        metadata: { provider: "google" },
        request,
      });

      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/auth/login?error=auth_failed`);
}
