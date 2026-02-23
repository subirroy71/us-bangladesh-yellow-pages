import { describe, it, expect } from "vitest";
import {
  businessInfoSchema,
  contactInfoSchema,
  addressSchema,
  fullListingSchema,
} from "@/lib/validations";

// ── businessInfoSchema ────────────────────────────────────────────────────────

describe("businessInfoSchema", () => {
  const valid = {
    businessName: "Acme Corp",
    categoryId: "cat_123",
    description: "A great business",
    website: "https://acme.com",
    yearEstablished: 2010,
  };

  it("accepts valid data", () => {
    expect(businessInfoSchema.safeParse(valid).success).toBe(true);
  });

  it("requires businessName (empty string fails)", () => {
    const result = businessInfoSchema.safeParse({ ...valid, businessName: "" });
    expect(result.success).toBe(false);
  });

  it("rejects businessName shorter than 2 characters", () => {
    const result = businessInfoSchema.safeParse({ ...valid, businessName: "A" });
    expect(result.success).toBe(false);
  });

  it("rejects businessName longer than 200 characters", () => {
    const result = businessInfoSchema.safeParse({
      ...valid,
      businessName: "A".repeat(201),
    });
    expect(result.success).toBe(false);
  });

  it("requires categoryId", () => {
    const result = businessInfoSchema.safeParse({ ...valid, categoryId: "" });
    expect(result.success).toBe(false);
  });

  it("rejects description over 1000 characters", () => {
    const result = businessInfoSchema.safeParse({
      ...valid,
      description: "x".repeat(1001),
    });
    expect(result.success).toBe(false);
  });

  it("accepts empty description", () => {
    const result = businessInfoSchema.safeParse({ ...valid, description: "" });
    expect(result.success).toBe(true);
  });

  it("rejects an invalid website URL", () => {
    const result = businessInfoSchema.safeParse({
      ...valid,
      website: "not-a-url",
    });
    expect(result.success).toBe(false);
  });

  it("accepts an empty website", () => {
    const result = businessInfoSchema.safeParse({ ...valid, website: "" });
    expect(result.success).toBe(true);
  });

  it("rejects a year established in the future", () => {
    const result = businessInfoSchema.safeParse({
      ...valid,
      yearEstablished: new Date().getFullYear() + 1,
    });
    expect(result.success).toBe(false);
  });

  it("rejects a year before 1900", () => {
    const result = businessInfoSchema.safeParse({
      ...valid,
      yearEstablished: 1899,
    });
    expect(result.success).toBe(false);
  });

  it("accepts a null yearEstablished", () => {
    const result = businessInfoSchema.safeParse({
      ...valid,
      yearEstablished: null,
    });
    expect(result.success).toBe(true);
  });
});

// ── contactInfoSchema ─────────────────────────────────────────────────────────

describe("contactInfoSchema", () => {
  const valid = {
    contactName: "John Doe",
    contactEmail: "john@example.com",
    contactPhone: "1234567890",
    contactWhatsApp: "+1234567890",
  };

  it("accepts valid data", () => {
    expect(contactInfoSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects an invalid email address", () => {
    const result = contactInfoSchema.safeParse({
      ...valid,
      contactEmail: "not-an-email",
    });
    expect(result.success).toBe(false);
  });

  it("rejects a phone number shorter than 10 characters", () => {
    const result = contactInfoSchema.safeParse({
      ...valid,
      contactPhone: "12345",
    });
    expect(result.success).toBe(false);
  });

  it("rejects a phone number longer than 20 characters", () => {
    const result = contactInfoSchema.safeParse({
      ...valid,
      contactPhone: "1".repeat(21),
    });
    expect(result.success).toBe(false);
  });

  it("accepts an empty WhatsApp number", () => {
    const result = contactInfoSchema.safeParse({
      ...valid,
      contactWhatsApp: "",
    });
    expect(result.success).toBe(true);
  });

  it("requires contactName of at least 2 characters", () => {
    const result = contactInfoSchema.safeParse({ ...valid, contactName: "J" });
    expect(result.success).toBe(false);
  });
});

// ── addressSchema ─────────────────────────────────────────────────────────────

describe("addressSchema", () => {
  const valid = {
    streetAddress: "123 Main St",
    city: "New York",
    state: "NY",
    zipCode: "10001",
    country: "United States",
  };

  it("accepts valid data", () => {
    expect(addressSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects a zip code shorter than 5 characters", () => {
    const result = addressSchema.safeParse({ ...valid, zipCode: "100" });
    expect(result.success).toBe(false);
  });

  it("rejects a street address shorter than 5 characters", () => {
    const result = addressSchema.safeParse({ ...valid, streetAddress: "123" });
    expect(result.success).toBe(false);
  });

  it("defaults country to United States when omitted", () => {
    const result = addressSchema.safeParse({
      streetAddress: valid.streetAddress,
      city: valid.city,
      state: valid.state,
      zipCode: valid.zipCode,
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.country).toBe("United States");
  });

  it("rejects a city shorter than 2 characters", () => {
    const result = addressSchema.safeParse({ ...valid, city: "N" });
    expect(result.success).toBe(false);
  });
});

// ── fullListingSchema — new fields ────────────────────────────────────────────

describe("fullListingSchema — new fields", () => {
  const base = {
    businessName: "Acme Corp",
    categoryId: "cat_123",
    contactName: "John Doe",
    contactEmail: "john@example.com",
    contactPhone: "1234567890",
    streetAddress: "123 Main St",
    city: "New York",
    state: "NY",
    zipCode: "10001",
    country: "United States",
  };

  it("accepts all new optional fields omitted", () => {
    expect(fullListingSchema.safeParse(base).success).toBe(true);
  });

  it("accepts valid social media URLs", () => {
    const result = fullListingSchema.safeParse({
      ...base,
      facebookUrl: "https://facebook.com/mybiz",
      instagramUrl: "https://instagram.com/mybiz",
      linkedInUrl: "https://linkedin.com/company/mybiz",
      youtubeUrl: "https://youtube.com/@mybiz",
    });
    expect(result.success).toBe(true);
  });

  it("rejects an invalid Facebook URL", () => {
    const result = fullListingSchema.safeParse({
      ...base,
      facebookUrl: "facebook.com/nobiz",
    });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid Instagram URL", () => {
    const result = fullListingSchema.safeParse({
      ...base,
      instagramUrl: "not-a-url",
    });
    expect(result.success).toBe(false);
  });

  it("accepts empty strings for all social media URLs", () => {
    const result = fullListingSchema.safeParse({
      ...base,
      facebookUrl: "",
      instagramUrl: "",
      linkedInUrl: "",
      youtubeUrl: "",
    });
    expect(result.success).toBe(true);
  });

  it("accepts languages, services, and businessHours", () => {
    const result = fullListingSchema.safeParse({
      ...base,
      languages: "English, Bengali",
      services: "Tax filing, Accounting, Business registration",
      businessHours: "Mon–Fri: 9am–6pm, Sat: 10am–4pm, Sun: Closed",
    });
    expect(result.success).toBe(true);
  });

  it("rejects services over 2000 characters", () => {
    const result = fullListingSchema.safeParse({
      ...base,
      services: "x".repeat(2001),
    });
    expect(result.success).toBe(false);
  });

  it("rejects businessHours over 500 characters", () => {
    const result = fullListingSchema.safeParse({
      ...base,
      businessHours: "x".repeat(501),
    });
    expect(result.success).toBe(false);
  });

  it("rejects languages over 200 characters", () => {
    const result = fullListingSchema.safeParse({
      ...base,
      languages: "x".repeat(201),
    });
    expect(result.success).toBe(false);
  });
});
