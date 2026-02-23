import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { logAudit } from "@/lib/audit";
import { z } from "zod";

const nameSchema = z.string().min(2).max(100);

export async function POST(request: Request) {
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

  if (
    !adminProfile ||
    (adminProfile.role !== "ADMIN" && adminProfile.role !== "SUPER_ADMIN")
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { action } = body;

    // ── CREATE_GROUP ─────────────────────────────────────────────────────────
    if (action === "CREATE_GROUP") {
      const parsed = nameSchema.safeParse(body.name);
      if (!parsed.success) {
        return NextResponse.json(
          { error: "Name must be between 2 and 100 characters" },
          { status: 400 }
        );
      }

      const existing = await prisma.categoryGroup.findUnique({
        where: { name: parsed.data },
      });
      if (existing) {
        return NextResponse.json(
          { error: "A category group with this name already exists" },
          { status: 409 }
        );
      }

      const maxOrder = await prisma.categoryGroup.aggregate({
        _max: { sortOrder: true },
      });
      const group = await prisma.categoryGroup.create({
        data: {
          name: parsed.data,
          sortOrder: (maxOrder._max.sortOrder ?? -1) + 1,
        },
      });

      await logAudit({
        action: "CREATE_CATEGORY_GROUP",
        actorId: user.id,
        actorEmail: adminProfile.email,
        resource: "category_group",
        resourceId: group.id,
        metadata: { name: group.name },
        request,
      });

      return NextResponse.json({ success: true, group });
    }

    // ── UPDATE_GROUP ─────────────────────────────────────────────────────────
    if (action === "UPDATE_GROUP") {
      const { groupId, name, isActive } = body;
      if (!groupId) {
        return NextResponse.json(
          { error: "groupId is required" },
          { status: 400 }
        );
      }

      const updateData: { name?: string; isActive?: boolean } = {};

      if (name !== undefined) {
        const parsed = nameSchema.safeParse(name);
        if (!parsed.success) {
          return NextResponse.json(
            { error: "Name must be between 2 and 100 characters" },
            { status: 400 }
          );
        }
        const duplicate = await prisma.categoryGroup.findFirst({
          where: { name: parsed.data, NOT: { id: groupId } },
        });
        if (duplicate) {
          return NextResponse.json(
            { error: "A category group with this name already exists" },
            { status: 409 }
          );
        }
        updateData.name = parsed.data;
      }

      if (isActive !== undefined) {
        updateData.isActive = isActive;
      }

      const group = await prisma.categoryGroup.update({
        where: { id: groupId },
        data: updateData,
      });

      const auditAction =
        isActive === false ? "DISABLE_CATEGORY_GROUP" : "UPDATE_CATEGORY_GROUP";

      await logAudit({
        action: auditAction,
        actorId: user.id,
        actorEmail: adminProfile.email,
        resource: "category_group",
        resourceId: group.id,
        metadata: updateData,
        request,
      });

      return NextResponse.json({ success: true, group });
    }

    // ── REORDER_GROUP ─────────────────────────────────────────────────────────
    if (action === "REORDER_GROUP") {
      const { groupId, direction } = body;
      if (!groupId || !["up", "down"].includes(direction)) {
        return NextResponse.json(
          { error: "groupId and direction (up/down) are required" },
          { status: 400 }
        );
      }

      const current = await prisma.categoryGroup.findUnique({
        where: { id: groupId },
      });
      if (!current) {
        return NextResponse.json({ error: "Group not found" }, { status: 404 });
      }

      const neighbor = await prisma.categoryGroup.findFirst({
        where:
          direction === "up"
            ? { sortOrder: { lt: current.sortOrder } }
            : { sortOrder: { gt: current.sortOrder } },
        orderBy: {
          sortOrder: direction === "up" ? "desc" : "asc",
        },
      });

      if (!neighbor) {
        return NextResponse.json(
          { error: "Cannot move in that direction" },
          { status: 400 }
        );
      }

      await prisma.$transaction([
        prisma.categoryGroup.update({
          where: { id: current.id },
          data: { sortOrder: neighbor.sortOrder },
        }),
        prisma.categoryGroup.update({
          where: { id: neighbor.id },
          data: { sortOrder: current.sortOrder },
        }),
      ]);

      return NextResponse.json({ success: true });
    }

    // ── CREATE_CATEGORY ───────────────────────────────────────────────────────
    if (action === "CREATE_CATEGORY") {
      const { groupId, name } = body;
      if (!groupId) {
        return NextResponse.json(
          { error: "groupId is required" },
          { status: 400 }
        );
      }

      const parsed = nameSchema.safeParse(name);
      if (!parsed.success) {
        return NextResponse.json(
          { error: "Name must be between 2 and 100 characters" },
          { status: 400 }
        );
      }

      const existing = await prisma.category.findFirst({
        where: { groupId, name: parsed.data },
      });
      if (existing) {
        return NextResponse.json(
          { error: "A category with this name already exists in this group" },
          { status: 409 }
        );
      }

      const maxOrder = await prisma.category.aggregate({
        where: { groupId },
        _max: { sortOrder: true },
      });

      const category = await prisma.category.create({
        data: {
          name: parsed.data,
          groupId,
          sortOrder: (maxOrder._max.sortOrder ?? -1) + 1,
        },
      });

      await logAudit({
        action: "CREATE_CATEGORY",
        actorId: user.id,
        actorEmail: adminProfile.email,
        resource: "category",
        resourceId: category.id,
        metadata: { name: category.name, groupId },
        request,
      });

      return NextResponse.json({ success: true, category });
    }

    // ── UPDATE_CATEGORY ───────────────────────────────────────────────────────
    if (action === "UPDATE_CATEGORY") {
      const { categoryId, name, isActive } = body;
      if (!categoryId) {
        return NextResponse.json(
          { error: "categoryId is required" },
          { status: 400 }
        );
      }

      const updateData: { name?: string; isActive?: boolean } = {};

      if (name !== undefined) {
        const parsed = nameSchema.safeParse(name);
        if (!parsed.success) {
          return NextResponse.json(
            { error: "Name must be between 2 and 100 characters" },
            { status: 400 }
          );
        }

        const existing = await prisma.category.findUnique({
          where: { id: categoryId },
        });
        if (!existing) {
          return NextResponse.json(
            { error: "Category not found" },
            { status: 404 }
          );
        }

        const duplicate = await prisma.category.findFirst({
          where: {
            groupId: existing.groupId,
            name: parsed.data,
            NOT: { id: categoryId },
          },
        });
        if (duplicate) {
          return NextResponse.json(
            {
              error:
                "A category with this name already exists in this group",
            },
            { status: 409 }
          );
        }
        updateData.name = parsed.data;
      }

      if (isActive !== undefined) {
        updateData.isActive = isActive;
      }

      const category = await prisma.category.update({
        where: { id: categoryId },
        data: updateData,
      });

      const auditAction =
        isActive === false ? "DISABLE_CATEGORY" : "UPDATE_CATEGORY";

      await logAudit({
        action: auditAction,
        actorId: user.id,
        actorEmail: adminProfile.email,
        resource: "category",
        resourceId: category.id,
        metadata: updateData,
        request,
      });

      return NextResponse.json({ success: true, category });
    }

    // ── REORDER_CATEGORY ──────────────────────────────────────────────────────
    if (action === "REORDER_CATEGORY") {
      const { categoryId, direction } = body;
      if (!categoryId || !["up", "down"].includes(direction)) {
        return NextResponse.json(
          { error: "categoryId and direction (up/down) are required" },
          { status: 400 }
        );
      }

      const current = await prisma.category.findUnique({
        where: { id: categoryId },
      });
      if (!current) {
        return NextResponse.json(
          { error: "Category not found" },
          { status: 404 }
        );
      }

      const neighbor = await prisma.category.findFirst({
        where:
          direction === "up"
            ? { groupId: current.groupId, sortOrder: { lt: current.sortOrder } }
            : {
                groupId: current.groupId,
                sortOrder: { gt: current.sortOrder },
              },
        orderBy: {
          sortOrder: direction === "up" ? "desc" : "asc",
        },
      });

      if (!neighbor) {
        return NextResponse.json(
          { error: "Cannot move in that direction" },
          { status: 400 }
        );
      }

      await prisma.$transaction([
        prisma.category.update({
          where: { id: current.id },
          data: { sortOrder: neighbor.sortOrder },
        }),
        prisma.category.update({
          where: { id: neighbor.id },
          data: { sortOrder: current.sortOrder },
        }),
      ]);

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Admin categories action error:", error);
    return NextResponse.json(
      { error: "Failed to process action" },
      { status: 500 }
    );
  }
}
