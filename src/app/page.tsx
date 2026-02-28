import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { BookOpen, Send, Shield, Users } from "lucide-react";
import { getUserProfile } from "@/lib/auth";
import { SignedInHeader } from "@/components/home-header";

export default async function HomePage() {
  const profile = await getUserProfile();

  return (
    <div className="min-h-screen bg-gradient-to-b from-brand-light to-background">
      {/* Header */}
      <header className="border-b bg-card/80 backdrop-blur-sm sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-7 h-7 text-primary" />
            <span className="text-xl font-bold text-foreground">
              Yellow Pages <span className="text-primary">2026</span>
            </span>
          </div>
          <div className="flex gap-2 items-center">
            {profile ? (
              <SignedInHeader userName={profile.name || profile.email} />
            ) : (
              <>
                <Link href="/auth/login">
                  <Button variant="outline" size="sm">
                    Sign In
                  </Button>
                </Link>
                <Link href="/submit">
                  <Button size="sm" className="bg-primary hover:bg-primary/90">
                    Submit Listing
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 py-20 text-center">
        <h1 className="text-4xl sm:text-5xl font-bold text-foreground mb-4">
          US-Bangladesh{" "}
          <span className="text-primary">Business Directory</span>
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8">
          The comprehensive directory connecting the Bangladeshi-American
          business community across the United States. Submit your business
          today and be part of the 2026 edition.
        </p>
        <div className="flex gap-3 justify-center flex-wrap">
          <Link href="/submit">
            <Button size="lg" className="bg-primary hover:bg-primary/90">
              <Send className="w-4 h-4 mr-2" />
              Submit Your Business
            </Button>
          </Link>
          <Link href="/directory">
            <Button size="lg" variant="outline">
              <BookOpen className="w-4 h-4 mr-2" />
              Browse Directory
            </Button>
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-4 py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardContent className="pt-6 text-center">
              <Send className="w-10 h-10 text-primary mx-auto mb-3" />
              <h3 className="text-lg font-semibold mb-2">Easy Submission</h3>
              <p className="text-muted-foreground text-sm">
                Submit your business in minutes with our simple 5-step form. No
                account required — just fill in your details and submit.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <Users className="w-10 h-10 text-primary mx-auto mb-3" />
              <h3 className="text-lg font-semibold mb-2">Community Directory</h3>
              <p className="text-muted-foreground text-sm">
                Browse 70+ business categories across 12 industry groups.
                Find Bangladeshi-American businesses in every US state.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <Shield className="w-10 h-10 text-primary mx-auto mb-3" />
              <h3 className="text-lg font-semibold mb-2">Verified Listings</h3>
              <p className="text-muted-foreground text-sm">
                Every listing is reviewed by our admin team before publication.
                Edit your listing anytime using your secure edit link.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t bg-muted mt-16">
        <div className="max-w-6xl mx-auto px-4 py-8 text-center text-sm text-muted-foreground">
          <p>&copy; 2026 US-Bangladesh Yellow Pages. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
