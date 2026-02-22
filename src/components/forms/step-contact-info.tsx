"use client";

import { useFormStore } from "@/stores/form-store";
import { contactInfoSchema } from "@/lib/validations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";

export function StepContactInfo() {
  const { data, updateData, setStep } = useFormStore();
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleNext = () => {
    const result = contactInfoSchema.safeParse({
      contactName: data.contactName,
      contactEmail: data.contactEmail,
      contactPhone: data.contactPhone,
      contactWhatsApp: data.contactWhatsApp || undefined,
    });

    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach((err) => {
        if (err.path[0]) {
          fieldErrors[err.path[0] as string] = err.message;
        }
      });
      setErrors(fieldErrors);
      return;
    }

    setErrors({});
    setStep(3);
  };

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="contactName">
          Contact Name <span className="text-red-500">*</span>
        </Label>
        <Input
          id="contactName"
          value={data.contactName}
          onChange={(e) => updateData({ contactName: e.target.value })}
          placeholder="Full name of contact person"
        />
        {errors.contactName && (
          <p className="text-red-500 text-sm mt-1">{errors.contactName}</p>
        )}
      </div>

      <div>
        <Label htmlFor="contactEmail">
          Email <span className="text-red-500">*</span>
        </Label>
        <Input
          id="contactEmail"
          type="email"
          value={data.contactEmail}
          onChange={(e) => updateData({ contactEmail: e.target.value })}
          placeholder="business@example.com"
        />
        {errors.contactEmail && (
          <p className="text-red-500 text-sm mt-1">{errors.contactEmail}</p>
        )}
      </div>

      <div>
        <Label htmlFor="contactPhone">
          Phone <span className="text-red-500">*</span>
        </Label>
        <Input
          id="contactPhone"
          type="tel"
          value={data.contactPhone}
          onChange={(e) => updateData({ contactPhone: e.target.value })}
          placeholder="(555) 123-4567"
        />
        {errors.contactPhone && (
          <p className="text-red-500 text-sm mt-1">{errors.contactPhone}</p>
        )}
      </div>

      <div>
        <Label htmlFor="contactWhatsApp">WhatsApp (optional)</Label>
        <Input
          id="contactWhatsApp"
          type="tel"
          value={data.contactWhatsApp}
          onChange={(e) => updateData({ contactWhatsApp: e.target.value })}
          placeholder="+1 555 123 4567"
        />
        {errors.contactWhatsApp && (
          <p className="text-red-500 text-sm mt-1">{errors.contactWhatsApp}</p>
        )}
      </div>

      <div className="flex justify-between pt-4">
        <Button variant="outline" onClick={() => setStep(1)}>
          Back
        </Button>
        <Button onClick={handleNext} className="bg-amber-600 hover:bg-amber-700">
          Next: Address
        </Button>
      </div>
    </div>
  );
}
