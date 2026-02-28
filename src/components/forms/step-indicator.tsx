"use client";

import { cn } from "@/lib/utils";

const steps = [
  { number: 1, label: "Business Info" },
  { number: 2, label: "Contact" },
  { number: 3, label: "Address" },
  { number: 4, label: "Details" },
  { number: 5, label: "Review" },
];

export function StepIndicator({ currentStep }: { currentStep: number }) {
  return (
    <div className="flex items-center justify-center mb-8">
      {steps.map((step, index) => (
        <div key={step.number} className="flex items-center">
          <div className="flex flex-col items-center">
            <div
              className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium border-2 transition-colors",
                currentStep === step.number
                  ? "bg-primary border-primary text-primary-foreground"
                  : currentStep > step.number
                    ? "bg-green-600 border-green-600 text-white"
                    : "border text-muted-foreground"
              )}
            >
              {currentStep > step.number ? (
                <svg
                  className="w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              ) : (
                step.number
              )}
            </div>
            <span
              className={cn(
                "text-xs mt-1 hidden sm:block",
                currentStep === step.number
                  ? "text-primary font-medium"
                  : "text-muted-foreground"
              )}
            >
              {step.label}
            </span>
          </div>
          {index < steps.length - 1 && (
            <div
              className={cn(
                "w-8 sm:w-16 h-0.5 mx-1 sm:mx-2",
                currentStep > step.number ? "bg-green-600" : "bg-muted"
              )}
            />
          )}
        </div>
      ))}
    </div>
  );
}
