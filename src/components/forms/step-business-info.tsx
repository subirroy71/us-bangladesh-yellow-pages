"use client";

import { useFormStore } from "@/stores/form-store";
import { businessInfoSchema } from "@/lib/validations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useState } from "react";
import type { CategoryGroup } from "@/lib/categories";
import { CategorySelect } from "./category-select";

interface Props {
  categories: CategoryGroup[];
}

export function StepBusinessInfo({ categories }: Props) {
  const { data, updateData, setStep } = useFormStore();
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleNext = () => {
    const result = businessInfoSchema.safeParse({
      businessName: data.businessName,
      categoryId: data.categoryId,
      description: data.description || undefined,
      website: data.website || undefined,
      yearEstablished: data.yearEstablished,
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
    setStep(2);
  };

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="businessName">
          Business Name <span className="text-red-500">*</span>
        </Label>
        <Input
          id="businessName"
          value={data.businessName}
          onChange={(e) => updateData({ businessName: e.target.value })}
          placeholder="Enter your business name"
        />
        {errors.businessName && (
          <p className="text-red-500 text-sm mt-1">{errors.businessName}</p>
        )}
      </div>

      <div>
        <Label htmlFor="category">
          Category <span className="text-red-500">*</span>
        </Label>
        <CategorySelect
          categories={categories}
          value={data.categoryId}
          onChange={(value) => updateData({ categoryId: value })}
        />
        {errors.categoryId && (
          <p className="text-red-500 text-sm mt-1">{errors.categoryId}</p>
        )}
      </div>

      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={data.description}
          onChange={(e) => updateData({ description: e.target.value })}
          placeholder="Brief description of your business"
          rows={3}
        />
        {errors.description && (
          <p className="text-red-500 text-sm mt-1">{errors.description}</p>
        )}
      </div>

      <div>
        <Label htmlFor="website">Website</Label>
        <Input
          id="website"
          value={data.website}
          onChange={(e) => updateData({ website: e.target.value })}
          placeholder="https://www.example.com"
        />
        {errors.website && (
          <p className="text-red-500 text-sm mt-1">{errors.website}</p>
        )}
      </div>

      <div>
        <Label htmlFor="yearEstablished">Year Established</Label>
        <Input
          id="yearEstablished"
          type="number"
          value={data.yearEstablished ?? ""}
          onChange={(e) =>
            updateData({
              yearEstablished: e.target.value
                ? parseInt(e.target.value, 10)
                : null,
            })
          }
          placeholder="e.g., 2015"
        />
        {errors.yearEstablished && (
          <p className="text-red-500 text-sm mt-1">{errors.yearEstablished}</p>
        )}
      </div>

      <div className="flex justify-end pt-4">
        <Button onClick={handleNext} className="bg-amber-600 hover:bg-amber-700">
          Next: Contact Info
        </Button>
      </div>
    </div>
  );
}
