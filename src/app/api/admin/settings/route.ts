import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { getThemeOverrides, saveThemeOverrides } from "@/lib/theme-overrides";

async function requireSuperAdmin() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const profile = await prisma.userProfile.findUnique({
    where: { supabaseId: user.id },
  });

  if (!profile || profile.role !== "SUPER_ADMIN") return null;
  return profile;
}

export async function GET() {
  const admin = await requireSuperAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const overrides = await getThemeOverrides();
  return NextResponse.json({ overrides });
}

export async function PUT(request: Request) {
  const admin = await requireSuperAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { overrides } = await request.json();

    if (!overrides || typeof overrides !== "object") {
      return NextResponse.json(
        { error: "Invalid overrides" },
        { status: 400 }
      );
    }

    // Validate that keys are CSS variable names
    for (const key of Object.keys(overrides)) {
      if (!key.startsWith("--")) {
        return NextResponse.json(
          { error: `Invalid CSS variable: ${key}` },
          { status: 400 }
        );
      }
    }

    await saveThemeOverrides(overrides);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to save settings" },
      { status: 500 }
    );
  }
}
