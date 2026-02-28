"use client";

import { useFormStore } from "@/stores/form-store";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import type { CategoryGroup } from "@/lib/categories";

interface Props {
  categories: CategoryGroup[];
}

export function StepReview({ categories }: Props) {
  const { data, setStep } = useFormStore();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const getCategoryName = () => {
    for (const group of categories) {
      const cat = group.categories.find((c) => c.id === data.categoryId);
      if (cat) return `${cat.name} (${group.name})`;
    }
    return "Unknown";
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const result = await res.json();
        throw new Error(result.error || "Submission failed");
      }

      router.push("/submit/success");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  const Section = ({
    title,
    children,
  }: {
    title: string;
    children: React.ReactNode;
  }) => (
    <div className="border rounded-lg p-4">
      <h3 className="font-medium text-primary mb-2">{title}</h3>
      {children}
    </div>
  );

  const Field = ({ label, value }: { label: string; value?: string | number | null }) => {
    if (!value) return null;
    return (
      <div className="flex justify-between py-1 text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="text-foreground font-medium text-right max-w-[60%]">
          {value}
        </span>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Please review your listing details before submitting. You can go back to
        any step to make changes.
      </p>

      <Section title="Business Information">
        <Field label="Business Name" value={data.businessName} />
        <Field label="Category" value={getCategoryName()} />
        <Field label="Description" value={data.description} />
        <Field label="Website" value={data.website} />
        <Field label="Year Established" value={data.yearEstablished} />
      </Section>

      <Section title="Contact Information">
        <Field label="Contact Name" value={data.contactName} />
        <Field label="Email" value={data.contactEmail} />
        <Field label="Phone" value={data.contactPhone} />
        <Field label="WhatsApp" value={data.contactWhatsApp} />
      </Section>

      <Section title="Address">
        <Field label="Street" value={data.streetAddress} />
        <Field label="City" value={data.city} />
        <Field label="State" value={data.state} />
        <Field label="ZIP Code" value={data.zipCode} />
        <Field label="Country" value={data.country} />
      </Section>

      {(data.logoUrl || data.facebookUrl || data.instagramUrl || data.linkedInUrl || data.youtubeUrl || data.languages || data.services || data.businessHours) && (
        <Section title="Details">
          {data.logoUrl && (
            <div className="mb-3">
              <Image
                src={data.logoUrl}
                alt="Business logo"
                width={96}
                height={96}
                className="w-24 h-24 object-contain border rounded"
              />
            </div>
          )}
          <Field label="Facebook" value={data.facebookUrl} />
          <Field label="Instagram" value={data.instagramUrl} />
          <Field label="LinkedIn" value={data.linkedInUrl} />
          <Field label="YouTube" value={data.youtubeUrl} />
          <Field label="Languages" value={data.languages} />
          <Field label="Services" value={data.services} />
          <Field label="Business Hours" value={data.businessHours} />
        </Section>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm">
          {error}
        </div>
      )}

      <div className="flex justify-between pt-4">
        <Button variant="outline" onClick={() => setStep(4)}>
          Back
        </Button>
        <Button
          onClick={handleSubmit}
          disabled={submitting}
          className="bg-green-600 hover:bg-green-700"
        >
          {submitting ? "Submitting..." : "Submit Listing"}
        </Button>
      </div>
    </div>
  );
}
