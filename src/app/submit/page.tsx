import { getGroupedCategories } from "@/lib/categories";
import { SubmitFormClient } from "@/components/forms/submit-form-client";

export const dynamic = "force-dynamic";

export default async function SubmitPage() {
  const categories = await getGroupedCategories();

  return (
    <div className="min-h-screen bg-background py-8 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold text-primary">
            Submit Your Business
          </h1>
          <p className="text-muted-foreground mt-2">
            Add your business to the US-Bangladesh Yellow Pages 2026
          </p>
        </div>
        <SubmitFormClient categories={categories} />
      </div>
    </div>
  );
}
