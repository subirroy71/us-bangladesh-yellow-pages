import { describe, it, expect } from "vitest";
import { detectImageType } from "@/lib/image-type";

const bytes = (...b: number[]) => new Uint8Array(b);

describe("detectImageType", () => {
  it("detects JPEG", () => {
    expect(detectImageType(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("image/jpeg");
  });

  it("detects PNG", () => {
    expect(
      detectImageType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0))
    ).toBe("image/png");
  });

  it("detects WebP", () => {
    const header = new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ");
    expect(detectImageType(header)).toBe("image/webp");
  });

  it("rejects HTML disguised as an image", () => {
    expect(detectImageType(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
  });

  it("rejects empty and truncated input", () => {
    expect(detectImageType(bytes())).toBeNull();
    expect(detectImageType(bytes(0x89, 0x50))).toBeNull();
  });
});
