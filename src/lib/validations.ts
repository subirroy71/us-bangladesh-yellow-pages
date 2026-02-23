import { z } from "zod";

export const businessInfoSchema = z.object({
  businessName: z
    .string()
    .min(2, "Business name must be at least 2 characters")
    .max(200, "Business name must be under 200 characters"),
  categoryId: z.string().min(1, "Please select a category"),
  description: z
    .string()
    .max(1000, "Description must be under 1000 characters")
    .optional()
    .or(z.literal("")),
  website: z
    .string()
    .url("Please enter a valid URL")
    .optional()
    .or(z.literal("")),
  yearEstablished: z
    .number()
    .int()
    .min(1900, "Year must be after 1900")
    .max(new Date().getFullYear(), "Year cannot be in the future")
    .optional()
    .nullable(),
});

export const contactInfoSchema = z.object({
  contactName: z
    .string()
    .min(2, "Contact name must be at least 2 characters")
    .max(100, "Contact name must be under 100 characters"),
  contactEmail: z.string().email("Please enter a valid email address"),
  contactPhone: z
    .string()
    .min(10, "Phone number must be at least 10 digits")
    .max(20, "Phone number must be under 20 characters"),
  contactWhatsApp: z
    .string()
    .max(20, "WhatsApp number must be under 20 characters")
    .optional()
    .or(z.literal("")),
});

export const addressSchema = z.object({
  streetAddress: z
    .string()
    .min(5, "Street address must be at least 5 characters")
    .max(300, "Street address must be under 300 characters"),
  city: z
    .string()
    .min(2, "City must be at least 2 characters")
    .max(100, "City must be under 100 characters"),
  state: z
    .string()
    .min(2, "State must be at least 2 characters")
    .max(50, "State must be under 50 characters"),
  zipCode: z
    .string()
    .min(5, "ZIP code must be at least 5 characters")
    .max(10, "ZIP code must be under 10 characters"),
  country: z.string().default("United States"),
});

const urlOptional = z.string().url("Please enter a valid URL").optional().or(z.literal(""));

export const fullListingSchema = businessInfoSchema
  .merge(contactInfoSchema)
  .merge(addressSchema)
  .extend({
    logoUrl: z.string().optional().or(z.literal("")),
    facebookUrl: urlOptional,
    instagramUrl: urlOptional,
    linkedInUrl: urlOptional,
    youtubeUrl: urlOptional,
    languages: z.string().max(200).optional().or(z.literal("")),
    services: z.string().max(2000).optional().or(z.literal("")),
    businessHours: z.string().max(500).optional().or(z.literal("")),
  });

export type BusinessInfoData = z.infer<typeof businessInfoSchema>;
export type ContactInfoData = z.infer<typeof contactInfoSchema>;
export type AddressData = z.infer<typeof addressSchema>;
export type FullListingData = z.infer<typeof fullListingSchema>;
