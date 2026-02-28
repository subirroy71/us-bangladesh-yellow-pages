export interface ThemeConfig {
  name: string;
  cssClass: string;
  communityName: string;
  communityTagline: string;
}

export const themes: Record<string, ThemeConfig> = {
  bangladesh: {
    name: "Bangladesh",
    cssClass: "theme-bangladesh",
    communityName: "US-Bangladesh Yellow Pages 2026",
    communityTagline:
      "The official business directory for the US-Bangladeshi community.",
  },
  india: {
    name: "India",
    cssClass: "theme-india",
    communityName: "US-India Yellow Pages 2026",
    communityTagline:
      "The official business directory for the US-Indian community.",
  },
  default: {
    name: "Default",
    cssClass: "theme-default",
    communityName: "Community Yellow Pages 2026",
    communityTagline: "The official community business directory.",
  },
};

const themeKey = process.env.NEXT_PUBLIC_THEME || "bangladesh";
export const activeTheme: ThemeConfig =
  themes[themeKey] || themes.bangladesh;
