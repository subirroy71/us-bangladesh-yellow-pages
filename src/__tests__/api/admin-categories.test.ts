/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock next/server before importing the route
vi.mock("next/server", () => ({
  NextResponse: {
    json: (data: unknown, init?: { status?: number }) =>
      new Response(JSON.stringify(data), {
        status: init?.status ?? 200,
        headers: { "Content-Type": "application/json" },
      }),
  },
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    userProfile: { findUnique: vi.fn() },
    categoryGroup: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      aggregate: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    category: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      aggregate: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

vi.mock("@/lib/audit", () => ({
  logAudit: vi.fn(),
}));

import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { POST } from "@/app/api/admin/categories/route";

// ── Helpers ───────────────────────────────────────────────────────────────────

const makeRequest = (body: unknown) =>
  new Request("http://localhost/api/admin/categories", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

const mockAdmin = (role: "ADMIN" | "SUPER_ADMIN" = "ADMIN") => {
  vi.mocked(createClient).mockReturnValue({
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user: { id: "user_supabase_123" } },
      }),
    },
  } as any);
  vi.mocked(prisma.userProfile.findUnique).mockResolvedValue({
    id: "profile_123",
    email: "admin@test.com",
    role,
    supabaseId: "user_supabase_123",
    name: "Admin",
    avatarUrl: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
};

const mockNoUser = () => {
  vi.mocked(createClient).mockReturnValue({
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: null } }),
    },
  } as any);
};

const mockNonAdmin = () => {
  vi.mocked(createClient).mockReturnValue({
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user: { id: "user_viewer_123" } },
      }),
    },
  } as any);
  vi.mocked(prisma.userProfile.findUnique).mockResolvedValue({
    id: "profile_viewer",
    email: "viewer@test.com",
    role: "VIEWER",
    supabaseId: "user_viewer_123",
    name: "Viewer",
    avatarUrl: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
};

// ── Auth checks ───────────────────────────────────────────────────────────────

describe("POST /api/admin/categories — auth", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns 401 when not logged in", async () => {
    mockNoUser();
    const res = await POST(makeRequest({ action: "CREATE_GROUP", name: "Test" }));
    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({ error: "Unauthorized" });
  });

  it("returns 403 when user is a VIEWER", async () => {
    mockNonAdmin();
    const res = await POST(makeRequest({ action: "CREATE_GROUP", name: "Test" }));
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ error: "Forbidden" });
  });

  it("returns 400 for an unknown action", async () => {
    mockAdmin();
    const res = await POST(makeRequest({ action: "UNKNOWN_ACTION" }));
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ error: "Invalid action" });
  });
});

// ── CREATE_GROUP ──────────────────────────────────────────────────────────────

describe("CREATE_GROUP", () => {
  beforeEach(() => vi.clearAllMocks());

  it("creates a group and returns 200", async () => {
    mockAdmin();
    vi.mocked(prisma.categoryGroup.findUnique).mockResolvedValue(null);
    vi.mocked(prisma.categoryGroup.aggregate).mockResolvedValue({
      _max: { sortOrder: 2 },
    } as any);
    vi.mocked(prisma.categoryGroup.create).mockResolvedValue({
      id: "group_new",
      name: "Technology",
      sortOrder: 3,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const res = await POST(makeRequest({ action: "CREATE_GROUP", name: "Technology" }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.group.name).toBe("Technology");
  });

  it("returns 409 when a group with the same name already exists", async () => {
    mockAdmin();
    vi.mocked(prisma.categoryGroup.findUnique).mockResolvedValue({
      id: "existing",
      name: "Technology",
      sortOrder: 0,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const res = await POST(makeRequest({ action: "CREATE_GROUP", name: "Technology" }));
    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ error: expect.stringContaining("already exists") });
  });

  it("returns 400 when name is too short (< 2 chars)", async () => {
    mockAdmin();
    const res = await POST(makeRequest({ action: "CREATE_GROUP", name: "A" }));
    expect(res.status).toBe(400);
  });

  it("returns 400 when name is too long (> 100 chars)", async () => {
    mockAdmin();
    const res = await POST(makeRequest({ action: "CREATE_GROUP", name: "A".repeat(101) }));
    expect(res.status).toBe(400);
  });
});

// ── UPDATE_GROUP ──────────────────────────────────────────────────────────────

describe("UPDATE_GROUP", () => {
  beforeEach(() => vi.clearAllMocks());

  it("renames a group successfully", async () => {
    mockAdmin();
    vi.mocked(prisma.categoryGroup.findFirst).mockResolvedValue(null); // no duplicate
    vi.mocked(prisma.categoryGroup.update).mockResolvedValue({
      id: "group_1",
      name: "New Name",
      sortOrder: 0,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const res = await POST(
      makeRequest({ action: "UPDATE_GROUP", groupId: "group_1", name: "New Name" })
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.group.name).toBe("New Name");
  });

  it("returns 409 when renaming to a name that already exists", async () => {
    mockAdmin();
    vi.mocked(prisma.categoryGroup.findFirst).mockResolvedValue({
      id: "group_other",
      name: "Duplicate Name",
      sortOrder: 1,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const res = await POST(
      makeRequest({ action: "UPDATE_GROUP", groupId: "group_1", name: "Duplicate Name" })
    );
    expect(res.status).toBe(409);
  });

  it("disables a group (isActive: false)", async () => {
    mockAdmin();
    vi.mocked(prisma.categoryGroup.update).mockResolvedValue({
      id: "group_1",
      name: "Tech",
      sortOrder: 0,
      isActive: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const res = await POST(
      makeRequest({ action: "UPDATE_GROUP", groupId: "group_1", isActive: false })
    );
    expect(res.status).toBe(200);
    expect(prisma.categoryGroup.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ isActive: false }) })
    );
  });

  it("re-enables a group (isActive: true)", async () => {
    mockAdmin();
    vi.mocked(prisma.categoryGroup.update).mockResolvedValue({
      id: "group_1",
      name: "Tech",
      sortOrder: 0,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const res = await POST(
      makeRequest({ action: "UPDATE_GROUP", groupId: "group_1", isActive: true })
    );
    expect(res.status).toBe(200);
    expect(prisma.categoryGroup.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ isActive: true }) })
    );
  });

  it("returns 400 when groupId is missing", async () => {
    mockAdmin();
    const res = await POST(makeRequest({ action: "UPDATE_GROUP", name: "No ID" }));
    expect(res.status).toBe(400);
  });
});

// ── REORDER_GROUP ─────────────────────────────────────────────────────────────

describe("REORDER_GROUP", () => {
  beforeEach(() => vi.clearAllMocks());

  it("swaps sort orders with the group above when moving up", async () => {
    mockAdmin();
    vi.mocked(prisma.categoryGroup.findUnique).mockResolvedValue({
      id: "group_1",
      name: "Tech",
      sortOrder: 2,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    vi.mocked(prisma.categoryGroup.findFirst).mockResolvedValue({
      id: "group_0",
      name: "Health",
      sortOrder: 1,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    vi.mocked(prisma.$transaction).mockResolvedValue([]);

    const res = await POST(
      makeRequest({ action: "REORDER_GROUP", groupId: "group_1", direction: "up" })
    );
    expect(res.status).toBe(200);
    expect(prisma.$transaction).toHaveBeenCalled();
  });

  it("returns 400 when already at the top and trying to move up", async () => {
    mockAdmin();
    vi.mocked(prisma.categoryGroup.findUnique).mockResolvedValue({
      id: "group_1",
      name: "Tech",
      sortOrder: 0,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    vi.mocked(prisma.categoryGroup.findFirst).mockResolvedValue(null); // no neighbor

    const res = await POST(
      makeRequest({ action: "REORDER_GROUP", groupId: "group_1", direction: "up" })
    );
    expect(res.status).toBe(400);
  });

  it("returns 400 for an invalid direction", async () => {
    mockAdmin();
    const res = await POST(
      makeRequest({ action: "REORDER_GROUP", groupId: "group_1", direction: "sideways" })
    );
    expect(res.status).toBe(400);
  });
});

// ── CREATE_CATEGORY ───────────────────────────────────────────────────────────

describe("CREATE_CATEGORY", () => {
  beforeEach(() => vi.clearAllMocks());

  it("creates a category and returns 200", async () => {
    mockAdmin();
    vi.mocked(prisma.category.findFirst).mockResolvedValue(null);
    vi.mocked(prisma.category.aggregate).mockResolvedValue({
      _max: { sortOrder: 4 },
    } as any);
    vi.mocked(prisma.category.create).mockResolvedValue({
      id: "cat_new",
      name: "Software",
      groupId: "group_1",
      sortOrder: 5,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const res = await POST(
      makeRequest({ action: "CREATE_CATEGORY", groupId: "group_1", name: "Software" })
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.category.name).toBe("Software");
  });

  it("returns 409 when a category with the same name exists in the group", async () => {
    mockAdmin();
    vi.mocked(prisma.category.findFirst).mockResolvedValue({
      id: "cat_existing",
      name: "Software",
      groupId: "group_1",
      sortOrder: 0,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const res = await POST(
      makeRequest({ action: "CREATE_CATEGORY", groupId: "group_1", name: "Software" })
    );
    expect(res.status).toBe(409);
  });

  it("returns 400 when groupId is missing", async () => {
    mockAdmin();
    const res = await POST(makeRequest({ action: "CREATE_CATEGORY", name: "Software" }));
    expect(res.status).toBe(400);
  });

  it("returns 400 when name is too short", async () => {
    mockAdmin();
    const res = await POST(
      makeRequest({ action: "CREATE_CATEGORY", groupId: "group_1", name: "X" })
    );
    expect(res.status).toBe(400);
  });
});

// ── UPDATE_CATEGORY ───────────────────────────────────────────────────────────

describe("UPDATE_CATEGORY", () => {
  beforeEach(() => vi.clearAllMocks());

  it("renames a category successfully", async () => {
    mockAdmin();
    vi.mocked(prisma.category.findUnique).mockResolvedValue({
      id: "cat_1",
      name: "Old Name",
      groupId: "group_1",
      sortOrder: 0,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    vi.mocked(prisma.category.findFirst).mockResolvedValue(null); // no duplicate
    vi.mocked(prisma.category.update).mockResolvedValue({
      id: "cat_1",
      name: "New Name",
      groupId: "group_1",
      sortOrder: 0,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const res = await POST(
      makeRequest({ action: "UPDATE_CATEGORY", categoryId: "cat_1", name: "New Name" })
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.category.name).toBe("New Name");
  });

  it("disables a category", async () => {
    mockAdmin();
    vi.mocked(prisma.category.update).mockResolvedValue({
      id: "cat_1",
      name: "Software",
      groupId: "group_1",
      sortOrder: 0,
      isActive: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const res = await POST(
      makeRequest({ action: "UPDATE_CATEGORY", categoryId: "cat_1", isActive: false })
    );
    expect(res.status).toBe(200);
    expect(prisma.category.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ isActive: false }) })
    );
  });

  it("returns 400 when categoryId is missing", async () => {
    mockAdmin();
    const res = await POST(makeRequest({ action: "UPDATE_CATEGORY", name: "New Name" }));
    expect(res.status).toBe(400);
  });
});

// ── REORDER_CATEGORY ──────────────────────────────────────────────────────────

describe("REORDER_CATEGORY", () => {
  beforeEach(() => vi.clearAllMocks());

  it("swaps sort orders with the category above when moving up", async () => {
    mockAdmin();
    vi.mocked(prisma.category.findUnique).mockResolvedValue({
      id: "cat_1",
      name: "Software",
      groupId: "group_1",
      sortOrder: 2,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    vi.mocked(prisma.category.findFirst).mockResolvedValue({
      id: "cat_0",
      name: "Hardware",
      groupId: "group_1",
      sortOrder: 1,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    vi.mocked(prisma.$transaction).mockResolvedValue([]);

    const res = await POST(
      makeRequest({ action: "REORDER_CATEGORY", categoryId: "cat_1", direction: "up" })
    );
    expect(res.status).toBe(200);
    expect(prisma.$transaction).toHaveBeenCalled();
  });

  it("returns 400 when already at top and moving up", async () => {
    mockAdmin();
    vi.mocked(prisma.category.findUnique).mockResolvedValue({
      id: "cat_1",
      name: "Software",
      groupId: "group_1",
      sortOrder: 0,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    vi.mocked(prisma.category.findFirst).mockResolvedValue(null);

    const res = await POST(
      makeRequest({ action: "REORDER_CATEGORY", categoryId: "cat_1", direction: "up" })
    );
    expect(res.status).toBe(400);
  });

  it("returns 404 when category does not exist", async () => {
    mockAdmin();
    vi.mocked(prisma.category.findUnique).mockResolvedValue(null);

    const res = await POST(
      makeRequest({ action: "REORDER_CATEGORY", categoryId: "ghost", direction: "down" })
    );
    expect(res.status).toBe(404);
  });
});
