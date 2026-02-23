import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";

export async function getSession() {
  const supabase = createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session;
}

export async function getUser() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

export async function getUserProfile() {
  const user = await getUser();
  if (!user) return null;

  const profile = await prisma.userProfile.findUnique({
    where: { supabaseId: user.id },
  });
  return profile;
}

export async function requireAuth() {
  const user = await getUser();
  if (!user) {
    redirect("/auth/login");
  }

  let profile = await prisma.userProfile.findUnique({
    where: { supabaseId: user.id },
  });

  if (!profile) {
    profile = await prisma.userProfile.create({
      data: {
        supabaseId: user.id,
        email: user.email!,
        name: user.user_metadata?.full_name || user.user_metadata?.name || null,
        avatarUrl: user.user_metadata?.avatar_url || null,
      },
    });
  }

  return { user, profile };
}

export async function requireAdmin() {
  const { user, profile } = await requireAuth();

  if (profile.role !== "ADMIN" && profile.role !== "SUPER_ADMIN") {
    redirect("/access-denied");
  }

  return { user, profile };
}

export async function requireDirectoryAccess() {
  const { user, profile } = await requireAuth();

  // Admins and Super Admins always have access
  if (profile.role === "ADMIN" || profile.role === "SUPER_ADMIN") {
    return { user, profile };
  }

  // Check for an active access grant
  const grant = await prisma.accessGrant.findFirst({
    where: {
      userId: profile.id,
      revokedAt: null,
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    },
  });

  if (!grant) {
    redirect("/access-denied");
  }

  return { user, profile };
}
