"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, LogOut, Home, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

interface Props {
  userName?: string;
}

export function DirectoryHeader({ userName }: Props) {
  const router = useRouter();

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <header className="border-b bg-white/90 backdrop-blur-sm sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2 text-gray-600 hover:text-gray-900">
            <Home className="w-4 h-4" />
            <span className="text-sm">Home</span>
          </Link>
          <span className="text-gray-300">|</span>
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-amber-600" />
            <span className="font-semibold text-gray-900">Business Directory</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {userName ? (
            <>
              <span className="text-sm text-gray-500 hidden sm:block">{userName}</span>
              <Button variant="outline" size="sm" onClick={handleSignOut}>
                <LogOut className="w-4 h-4 mr-1" />
                Sign Out
              </Button>
            </>
          ) : (
            <Link href="/auth/login?redirect=/directory">
              <Button variant="outline" size="sm">
                <LogIn className="w-4 h-4 mr-1" />
                Sign In for Full Access
              </Button>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
