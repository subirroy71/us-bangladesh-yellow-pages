"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Palette, RotateCcw } from "lucide-react";

type ColorVar = {
  key: string;
  label: string;
  description: string;
};

const editableVars: ColorVar[] = [
  { key: "--primary", label: "Primary Color", description: "Buttons, headings, links" },
  { key: "--secondary", label: "Secondary Color", description: "Navigation bar, accents" },
  { key: "--brand-light", label: "Brand Light", description: "Hero gradient, light backgrounds" },
  { key: "--brand-muted", label: "Brand Muted", description: "Subtle card/section backgrounds" },
  { key: "--brand-icon", label: "Brand Icon", description: "Feature icons" },
  { key: "--brand-icon-muted", label: "Brand Icon Muted", description: "Placeholder icons" },
];

function hslToHex(hsl: string): string {
  const parts = hsl.trim().split(/\s+/);
  if (parts.length < 3) return "#000000";
  const h = parseFloat(parts[0]);
  const s = parseFloat(parts[1]) / 100;
  const l = parseFloat(parts[2]) / 100;

  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

function hexToHsl(hex: string): string {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return "0 0% 0%";
  const r = parseInt(result[1], 16) / 255;
  const g = parseInt(result[2], 16) / 255;
  const b = parseInt(result[3], 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
        break;
      case g:
        h = ((b - r) / d + 2) * 60;
        break;
      case b:
        h = ((r - g) / d + 4) * 60;
        break;
    }
  }

  return `${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

export default function SettingsPage() {
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((res) => {
        if (!res.ok) throw new Error("Forbidden");
        return res.json();
      })
      .then((data) => setOverrides(data.overrides || {}))
      .catch(() =>
        toast({ title: "Error", description: "Failed to load settings. Super admin access required.", variant: "destructive" })
      )
      .finally(() => setLoading(false));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const getComputedVar = (key: string): string => {
    if (typeof window === "undefined") return "0 0% 0%";
    const val = getComputedStyle(document.documentElement).getPropertyValue(key).trim();
    return val || "0 0% 0%";
  };

  const getColorValue = (key: string): string => {
    return overrides[key] || getComputedVar(key);
  };

  const handleColorChange = (key: string, hex: string) => {
    const hsl = hexToHsl(hex);
    setOverrides((prev) => ({ ...prev, [key]: hsl }));
    // Live preview
    document.documentElement.style.setProperty(key, hsl);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ overrides }),
      });
      if (!res.ok) throw new Error("Save failed");
      toast({ title: "Saved", description: "Theme overrides saved. Refresh the page to see changes site-wide." });
    } catch {
      toast({ title: "Error", description: "Failed to save settings.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ overrides: {} }),
      });
      if (!res.ok) throw new Error("Reset failed");
      setOverrides({});
      // Remove inline overrides
      editableVars.forEach((v) =>
        document.documentElement.style.removeProperty(v.key)
      );
      toast({ title: "Reset", description: "Theme overrides cleared. Default theme restored." });
    } catch {
      toast({ title: "Error", description: "Failed to reset settings.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div>
        <h1 className="text-2xl font-bold text-foreground mb-6">Settings</h1>
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-foreground mb-6">Settings</h1>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="w-5 h-5" />
            Theme Colors
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-6">
            Customize the site&apos;s brand colors. Changes preview live and are
            saved to the database so they persist across deployments.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {editableVars.map((v) => {
              const hsl = getColorValue(v.key);
              const hex = hslToHex(hsl);
              return (
                <div key={v.key}>
                  <Label className="text-sm font-medium">{v.label}</Label>
                  <p className="text-xs text-muted-foreground mb-2">{v.description}</p>
                  <div className="flex items-center gap-3">
                    <Input
                      type="color"
                      value={hex}
                      onChange={(e) => handleColorChange(v.key, e.target.value)}
                      className="w-12 h-10 p-1 cursor-pointer"
                    />
                    <span className="text-xs text-muted-foreground font-mono">{hex}</span>
                    <div
                      className="w-8 h-8 rounded border"
                      style={{ backgroundColor: `hsl(${hsl})` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex gap-3 mt-8 pt-6 border-t">
            <Button
              onClick={handleSave}
              disabled={saving}
              className="bg-primary hover:bg-primary/90"
            >
              {saving ? "Saving..." : "Save Colors"}
            </Button>
            <Button variant="outline" onClick={handleReset} disabled={saving}>
              <RotateCcw className="w-4 h-4 mr-2" />
              Reset to Default
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Preview */}
      <Card>
        <CardHeader>
          <CardTitle>Preview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex gap-3 flex-wrap">
              <Button className="bg-primary hover:bg-primary/90">Primary Button</Button>
              <Button className="bg-secondary hover:bg-secondary/90">Secondary Button</Button>
              <Button variant="outline">Outline Button</Button>
            </div>
            <div className="flex gap-3 flex-wrap items-center">
              <span className="text-primary font-semibold">Primary Text</span>
              <span className="text-secondary font-semibold">Secondary Text</span>
              <span className="bg-brand-muted px-3 py-1 rounded text-sm">Brand Muted BG</span>
              <span className="bg-brand-light px-3 py-1 rounded text-sm">Brand Light BG</span>
            </div>
            <div className="flex gap-3 items-center">
              <div className="w-8 h-8 rounded bg-primary" />
              <div className="w-8 h-8 rounded bg-secondary" />
              <div className="w-8 h-8 rounded bg-brand-muted border" />
              <div className="w-8 h-8 rounded bg-accent border" />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
