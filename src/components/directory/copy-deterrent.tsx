"use client";

import { useEffect } from "react";
import { useToast } from "@/hooks/use-toast";

export function CopyDeterrent() {
  const { toast } = useToast();

  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      // Only prevent on directory pages
      if (!window.location.pathname.startsWith("/directory")) return;
      e.preventDefault();
      toast({
        title: "Action not allowed",
        description: "Content copying is not permitted on this page.",
        variant: "destructive",
      });
    };

    const handleCopy = (e: ClipboardEvent) => {
      if (!window.location.pathname.startsWith("/directory")) return;
      e.preventDefault();
      toast({
        title: "Action not allowed",
        description: "Content copying is not permitted on this page.",
        variant: "destructive",
      });
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!window.location.pathname.startsWith("/directory")) return;
      // Ctrl+C, Ctrl+A, Ctrl+P
      if (
        (e.ctrlKey || e.metaKey) &&
        (e.key === "c" || e.key === "a" || e.key === "p")
      ) {
        e.preventDefault();
        toast({
          title: "Action not allowed",
          description: "This action is not permitted on directory pages.",
          variant: "destructive",
        });
      }
    };

    document.addEventListener("contextmenu", handleContextMenu);
    document.addEventListener("copy", handleCopy);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("contextmenu", handleContextMenu);
      document.removeEventListener("copy", handleCopy);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [toast]);

  return null;
}
