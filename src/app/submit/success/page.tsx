import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle } from "lucide-react";

export default function SubmitSuccessPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <Card className="max-w-md w-full">
        <CardContent className="pt-6 text-center">
          <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Listing Submitted!
          </h1>
          <p className="text-gray-600 mb-4">
            Thank you for submitting your business listing. It is now pending
            review by an administrator.
          </p>
          <p className="text-sm text-gray-500 mb-6">
            An email with your edit link has been sent to the contact email you
            provided. Keep it safe — it&apos;s your only way to edit your
            listing.
          </p>
          <div className="space-y-2">
            <Link href="/submit">
              <Button className="w-full bg-amber-600 hover:bg-amber-700">
                Submit Another Listing
              </Button>
            </Link>
            <Link href="/">
              <Button variant="outline" className="w-full">
                Back to Home
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
