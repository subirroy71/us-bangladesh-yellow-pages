/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    categoryGroup: {
      findMany: vi.fn(),
    },
  },
}));

import { prisma } from "@/lib/prisma";
import { getGroupedCategories } from "@/lib/categories";

const mockFindMany = vi.mocked(prisma.categoryGroup.findMany);

describe("getGroupedCategories", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("queries only active groups", async () => {
    mockFindMany.mockResolvedValue([]);

    await getGroupedCategories();

    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { isActive: true } })
    );
  });

  it("queries only active categories within each group", async () => {
    mockFindMany.mockResolvedValue([]);

    await getGroupedCategories();

    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        include: expect.objectContaining({
          categories: expect.objectContaining({
            where: { isActive: true },
          }),
        }),
      })
    );
  });

  it("maps groups and categories to the correct shape", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (mockFindMany as any).mockResolvedValue([
      {
        id: "g1",
        name: "Food & Restaurants",
        sortOrder: 0,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        categories: [
          {
            id: "c1",
            name: "Restaurants",
            groupId: "g1",
            sortOrder: 0,
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
          {
            id: "c2",
            name: "Catering",
            groupId: "g1",
            sortOrder: 1,
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ],
      },
    ]);

    const result = await getGroupedCategories();

    expect(result).toHaveLength(1);
    expect(result[0].name).toBe("Food & Restaurants");
    expect(result[0].categories).toHaveLength(2);
    expect(result[0].categories[0]).toEqual({
      id: "c1",
      name: "Restaurants",
      groupName: "Food & Restaurants",
    });
    expect(result[0].categories[1]).toEqual({
      id: "c2",
      name: "Catering",
      groupName: "Food & Restaurants",
    });
  });

  it("returns empty array when no active groups exist", async () => {
    mockFindMany.mockResolvedValue([]);
    const result = await getGroupedCategories();
    expect(result).toEqual([]);
  });

  it("returns groups ordered by sortOrder", async () => {
    mockFindMany.mockResolvedValue([]);

    await getGroupedCategories();

    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: { sortOrder: "asc" },
      })
    );
  });
});
