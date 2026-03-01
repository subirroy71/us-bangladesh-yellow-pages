import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { BookOpen, Send, Shield, Users } from "lucide-react";
import { getUserProfile } from "@/lib/auth";
import { SignedInHeader } from "@/components/home-header";
import { prisma } from "@/lib/prisma";

export default async function HomePage() {
  const profile = await getUserProfile();
  const listingCount = await prisma.listing
    .count({ where: { status: "APPROVED" } })
    .catch(() => 0);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Nav */}
      <header className="border-b bg-card/80 backdrop-blur-sm sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-primary" />
            <span className="text-lg font-bold text-foreground">
              Yellow Pages <span className="text-primary">2026</span>
            </span>
          </div>
          <div className="flex gap-2 items-center">
            {profile ? (
              <SignedInHeader userName={profile.name || profile.email} />
            ) : (
              <>
                <Link href="/auth/login">
                  <Button variant="outline" size="sm">Sign In</Button>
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

      {/* Flag strip */}
      <div className="bg-primary/10 border-b border-primary/20">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-center gap-8 text-sm">
          <span className="flex items-center gap-2">
            <span className="text-2xl">🇺🇸</span>
            <span className="text-muted-foreground font-medium">United States</span>
          </span>
          <span className="text-primary/40 text-lg">·</span>
          <span className="flex items-center gap-2">
            <span className="text-2xl">🇧🇩</span>
            <span className="text-muted-foreground font-medium">Bangladesh</span>
          </span>
        </div>
      </div>

      {/* Hero */}
      <section className="flex-1 flex flex-col items-center justify-center text-center px-4 py-24">
        <p className="text-primary text-sm font-semibold tracking-widest uppercase mb-4">
          US–Bangladesh Yellow Pages
        </p>
        <h1 className="text-5xl sm:text-7xl font-bold text-foreground mb-4 leading-tight">
          Business<br />Directory
        </h1>
        <div className="inline-flex items-center gap-2 bg-secondary/10 border border-secondary/30 rounded-full px-4 py-1 text-secondary text-sm font-semibold mb-8">
          2026 Edition
        </div>
        <p className="text-muted-foreground max-w-xl mx-auto mb-10 text-base leading-relaxed">
          Connecting the Bangladeshi-American business community across the
          United States.{" "}
          {listingCount > 0 && (
            <span className="text-primary font-medium">{listingCount}+ businesses listed.</span>
          )}
        </p>
        <div className="flex gap-3 justify-center flex-wrap">
          <Link href="/submit">
            <Button size="lg" className="bg-primary hover:bg-primary/90 px-8">
              <Send className="w-4 h-4 mr-2" />
              Submit Your Business
            </Button>
          </Link>
          <Link href="/directory">
            <Button size="lg" variant="outline" className="px-8">
              <BookOpen className="w-4 h-4 mr-2" />
              Browse Directory
            </Button>
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-4 pb-20 w-full">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6 text-center">
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-3">
                <Send className="w-5 h-5 text-primary" />
              </div>
              <h3 className="text-base font-semibold mb-1">Easy Submission</h3>
              <p className="text-muted-foreground text-sm">
                5-step form, no account required.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-3">
                <Users className="w-5 h-5 text-primary" />
              </div>
              <h3 className="text-base font-semibold mb-1">Community Directory</h3>
              <p className="text-muted-foreground text-sm">
                70+ categories across every US state.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-3">
                <Shield className="w-5 h-5 text-primary" />
              </div>
              <h3 className="text-base font-semibold mb-1">Verified Listings</h3>
              <p className="text-muted-foreground text-sm">
                Every listing is reviewed before publication.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t bg-muted">
        <div className="max-w-6xl mx-auto px-4 py-6 text-center text-sm text-muted-foreground">
          <p>&copy; 2026 US-Bangladesh Yellow Pages. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
