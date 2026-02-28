"use client";

import { useEffect, useState } from "react";
import { useFormStore } from "@/stores/form-store";
import { StepIndicator } from "./step-indicator";
import { StepBusinessInfo } from "./step-business-info";
import { StepContactInfo } from "./step-contact-info";
import { StepAddress } from "./step-address";
import { StepLogoUpload } from "./step-logo-upload";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import type { CategoryGroup } from "@/lib/categories";

interface Props {
  token: string;
  categories: CategoryGroup[];
}

export function EditFormClient({ token, categories }: Props) {
  const { step, data, updateData, setStep, reset } = useFormStore();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const router = useRouter();

  useEffect(() => {
    async function fetchListing() {
      try {
        const res = await fetch(`/api/listings/edit/${token}`);
        if (!res.ok) {
          if (res.status === 404) {
            setNotFound(true);
          }
          return;
        }
        const listing = await res.json();
        reset();
        updateData({
          businessName: listing.businessName,
          categoryId: listing.categoryId,
          description: listing.description || "",
          website: listing.website || "",
          yearEstablished: listing.yearEstablished,
          contactName: listing.contactName,
          contactEmail: listing.contactEmail,
          contactPhone: listing.contactPhone,
          contactWhatsApp: listing.contactWhatsApp || "",
          streetAddress: listing.streetAddress,
          city: listing.city,
          state: listing.state,
          zipCode: listing.zipCode,
          country: listing.country,
          logoUrl: listing.logoUrl || "",
          facebookUrl: listing.facebookUrl || "",
          instagramUrl: listing.instagramUrl || "",
          linkedInUrl: listing.linkedInUrl || "",
          youtubeUrl: listing.youtubeUrl || "",
          languages: listing.languages || "",
          services: listing.services || "",
          businessHours: listing.businessHours || "",
        });
      } catch {
        setError("Failed to load listing");
      } finally {
        setLoading(false);
      }
    }
    fetchListing();
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubmitEdit = async () => {
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/listings/edit/${token}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const result = await res.json();
        throw new Error(result.error || "Update failed");
      }

      router.push("/submit/success");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="pt-6 text-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
          <p className="text-muted-foreground mt-4">Loading your listing...</p>
        </CardContent>
      </Card>
    );
  }

  if (notFound) {
    return (
      <Card>
        <CardContent className="pt-6 text-center py-12">
          <h2 className="text-xl font-bold text-foreground mb-2">
            Listing Not Found
          </h2>
          <p className="text-muted-foreground">
            This edit link is invalid or has expired.
          </p>
        </CardContent>
      </Card>
    );
  }

  const ReviewStep = () => (
    <div className="space-y-4">
      <p className="text-sm text-primary bg-brand-muted border border-primary/20 rounded-md p-3">
        Editing your listing will reset it to pending review.
      </p>

      <div className="border rounded-lg p-4 space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Business Name</span>
          <span className="font-medium">{data.businessName}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Contact</span>
          <span className="font-medium">{data.contactName}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Email</span>
          <span className="font-medium">{data.contactEmail}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">City, State</span>
          <span className="font-medium">
            {data.city}, {data.state}
          </span>
        </div>
      </div>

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
          onClick={handleSubmitEdit}
          disabled={submitting}
          className="bg-green-600 hover:bg-green-700"
        >
          {submitting ? "Saving..." : "Save Changes"}
        </Button>
      </div>
    </div>
  );

  return (
    <Card>
      <CardContent className="pt-6">
        <StepIndicator currentStep={step} />
        {step === 1 && <StepBusinessInfo categories={categories} />}
        {step === 2 && <StepContactInfo />}
        {step === 3 && <StepAddress />}
        {step === 4 && <StepLogoUpload />}
        {step === 5 && <ReviewStep />}
      </CardContent>
    </Card>
  );
}
