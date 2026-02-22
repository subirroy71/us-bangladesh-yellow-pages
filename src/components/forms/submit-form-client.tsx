"use client";

import { useFormStore } from "@/stores/form-store";
import { StepIndicator } from "./step-indicator";
import { StepBusinessInfo } from "./step-business-info";
import { StepContactInfo } from "./step-contact-info";
import { StepAddress } from "./step-address";
import { StepLogoUpload } from "./step-logo-upload";
import { StepReview } from "./step-review";
import { Card, CardContent } from "@/components/ui/card";
import type { CategoryGroup } from "@/lib/categories";

interface Props {
  categories: CategoryGroup[];
}

export function SubmitFormClient({ categories }: Props) {
  const { step } = useFormStore();

  return (
    <Card>
      <CardContent className="pt-6">
        <StepIndicator currentStep={step} />
        {step === 1 && <StepBusinessInfo categories={categories} />}
        {step === 2 && <StepContactInfo />}
        {step === 3 && <StepAddress />}
        {step === 4 && <StepLogoUpload />}
        {step === 5 && <StepReview categories={categories} />}
      </CardContent>
    </Card>
  );
}
