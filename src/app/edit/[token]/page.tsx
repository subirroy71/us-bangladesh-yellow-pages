import { EditFormClient } from "@/components/forms/edit-form-client";
import { getGroupedCategories } from "@/lib/categories";

export const dynamic = "force-dynamic";

export default async function EditPage({
  params,
}: {
  params: { token: string };
}) {
  const categories = await getGroupedCategories();

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold text-amber-600">
            Edit Your Listing
          </h1>
          <p className="text-gray-600 mt-2">
            Update your business information below. Changes will require
            re-approval.
          </p>
        </div>
        <EditFormClient token={params.token} categories={categories} />
      </div>
    </div>
  );
}
