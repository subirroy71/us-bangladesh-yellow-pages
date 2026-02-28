import { prisma } from "@/lib/prisma";

const THEME_OVERRIDES_KEY = "theme_overrides";

export type ThemeOverrides = Record<string, string>;

export async function getThemeOverrides(): Promise<ThemeOverrides> {
  try {
    const row = await prisma.siteSettings.findUnique({
      where: { key: THEME_OVERRIDES_KEY },
    });
    if (!row) return {};
    return JSON.parse(row.value) as ThemeOverrides;
  } catch {
    return {};
  }
}

export async function saveThemeOverrides(
  overrides: ThemeOverrides
): Promise<void> {
  await prisma.siteSettings.upsert({
    where: { key: THEME_OVERRIDES_KEY },
    update: { value: JSON.stringify(overrides) },
    create: { key: THEME_OVERRIDES_KEY, value: JSON.stringify(overrides) },
  });
}
