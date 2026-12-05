import { describe, it, expect } from "vitest";
import { escapeHtml } from "@/lib/email";

describe("escapeHtml", () => {
  it("escapes HTML special characters", () => {
    expect(escapeHtml(`<a href="x">Tom & Jerry's</a>`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;"
    );
  });

  it("leaves plain text unchanged", () => {
    expect(escapeHtml("Dhaka Sweets NYC")).toBe("Dhaka Sweets NYC");
  });
});
