import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { logAudit } from "@/lib/audit";

export async function POST(request: Request) {
  // Re-verify admin auth
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const adminProfile = await prisma.userProfile.findUnique({
    where: { supabaseId: user.id },
  });

  if (!adminProfile || (adminProfile.role !== "ADMIN" && adminProfile.role !== "SUPER_ADMIN")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();

    if (body.action === "GRANT") {
      const { email, expiresAt, reason } = body;

      if (!email) {
        return NextResponse.json(
          { error: "Email is required" },
          { status: 400 }
        );
      }

      // Find the user profile
      const targetUser = await prisma.userProfile.findUnique({
        where: { email },
      });

      if (!targetUser) {
        return NextResponse.json(
          {
            error:
              "User not found. They must sign in with Google at least once first.",
          },
          { status: 404 }
        );
      }

      // Check for existing active grant
      const existingGrant = await prisma.accessGrant.findFirst({
        where: {
          userId: targetUser.id,
          revokedAt: null,
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
      });

      if (existingGrant) {
        return NextResponse.json(
          { error: "User already has an active access grant" },
          { status: 400 }
        );
      }

      const grant = await prisma.accessGrant.create({
        data: {
          userId: targetUser.id,
          grantedById: adminProfile.id,
          expiresAt: expiresAt ? new Date(expiresAt) : null,
          reason: reason || null,
        },
      });

      await logAudit({
        action: "GRANT_ACCESS",
        actorId: user.id,
        actorEmail: adminProfile.email,
        resource: "access_grant",
        resourceId: grant.id,
        metadata: {
          targetEmail: email,
          targetUserId: targetUser.id,
          expiresAt,
          reason,
        },
        request,
      });

      return NextResponse.json({ success: true, grantId: grant.id });
    }

    if (body.action === "REVOKE") {
      const { grantId } = body;

      if (!grantId) {
        return NextResponse.json(
          { error: "Grant ID is required" },
          { status: 400 }
        );
      }

      const grant = await prisma.accessGrant.findUnique({
        where: { id: grantId },
        include: { grantedTo: true },
      });

      if (!grant) {
        return NextResponse.json(
          { error: "Grant not found" },
          { status: 404 }
        );
      }

      await prisma.accessGrant.update({
        where: { id: grantId },
        data: { revokedAt: new Date() },
      });

      await logAudit({
        action: "REVOKE_ACCESS",
        actorId: user.id,
        actorEmail: adminProfile.email,
        resource: "access_grant",
        resourceId: grantId,
        metadata: {
          targetEmail: grant.grantedTo.email,
          targetUserId: grant.userId,
        },
        request,
      });

      return NextResponse.json({ success: true });
    }

    if (body.action === "SET_ROLE") {
      if (adminProfile.role !== "SUPER_ADMIN") {
        return NextResponse.json({ error: "Only Super Admins can change roles" }, { status: 403 });
      }

      const { email, role } = body;
      if (!["ADMIN", "VIEWER"].includes(role)) {
        return NextResponse.json({ error: "Invalid role" }, { status: 400 });
      }

      const targetUser = await prisma.userProfile.findUnique({ where: { email } });
      if (!targetUser) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }

      await prisma.userProfile.update({ where: { email }, data: { role } });

      await logAudit({
        action: "GRANT_ACCESS",
        actorId: user.id,
        actorEmail: adminProfile.email,
        resource: "user_profile",
        metadata: { targetEmail: email, newRole: role },
        request,
      });

      return NextResponse.json({ success: true });
    }

    if (body.action === "REVOKE_BY_EMAIL") {
      const { email } = body;

      const targetUser = await prisma.userProfile.findUnique({ where: { email } });
      if (!targetUser) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }

      await prisma.accessGrant.updateMany({
        where: { userId: targetUser.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });

      await logAudit({
        action: "REVOKE_ACCESS",
        actorId: user.id,
        actorEmail: adminProfile.email,
        resource: "access_grant",
        metadata: { targetEmail: email, targetUserId: targetUser.id },
        request,
      });

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Admin users action error:", error);
    return NextResponse.json(
      { error: "Failed to process action" },
      { status: 500 }
    );
  }
}
