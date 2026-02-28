"use client";

import { useFormStore } from "@/stores/form-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useState, useRef } from "react";
import { X, ImageIcon, Facebook, Instagram, Linkedin, Youtube } from "lucide-react";
import Image from "next/image";

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function StepLogoUpload() {
  const { data, updateData, setStep } = useFormStore();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(data.logoUrl || null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError("Please upload a JPG, PNG, or WebP image.");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("File size must be under 2MB.");
      return;
    }

    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Upload failed");
      }

      const { url } = await res.json();
      updateData({ logoUrl: url });
      setPreview(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = () => {
    updateData({ logoUrl: "" });
    setPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-6">

      {/* Logo */}
      <div>
        <Label>Business Logo (optional)</Label>
        <p className="text-sm text-muted-foreground mb-3">
          Upload your business logo. Max 2MB, JPG/PNG/WebP.
        </p>

        {preview ? (
          <div className="relative inline-block">
            <Image
              src={preview}
              alt="Logo preview"
              width={128}
              height={128}
              className="w-32 h-32 object-contain border rounded-lg"
            />
            <button
              onClick={handleRemove}
              className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border rounded-lg p-8 text-center cursor-pointer hover:border-primary/50 transition-colors"
          >
            {uploading ? (
              <div className="flex flex-col items-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-2" />
                <p className="text-sm text-muted-foreground">Uploading...</p>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <ImageIcon className="w-10 h-10 text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">
                  Click to upload or drag and drop
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  JPG, PNG, or WebP up to 2MB
                </p>
              </div>
            )}
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp"
          onChange={handleFileChange}
          className="hidden"
        />

        {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
      </div>

      {/* Social Media */}
      <div>
        <h3 className="text-sm font-medium text-foreground mb-3">Social Media (optional)</h3>
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Facebook className="w-4 h-4 text-blue-600 shrink-0" />
            <Input
              value={data.facebookUrl}
              onChange={(e) => updateData({ facebookUrl: e.target.value })}
              placeholder="https://facebook.com/yourbusiness"
            />
          </div>
          <div className="flex items-center gap-2">
            <Instagram className="w-4 h-4 text-pink-500 shrink-0" />
            <Input
              value={data.instagramUrl}
              onChange={(e) => updateData({ instagramUrl: e.target.value })}
              placeholder="https://instagram.com/yourbusiness"
            />
          </div>
          <div className="flex items-center gap-2">
            <Linkedin className="w-4 h-4 text-blue-700 shrink-0" />
            <Input
              value={data.linkedInUrl}
              onChange={(e) => updateData({ linkedInUrl: e.target.value })}
              placeholder="https://linkedin.com/company/yourbusiness"
            />
          </div>
          <div className="flex items-center gap-2">
            <Youtube className="w-4 h-4 text-red-600 shrink-0" />
            <Input
              value={data.youtubeUrl}
              onChange={(e) => updateData({ youtubeUrl: e.target.value })}
              placeholder="https://youtube.com/@yourbusiness"
            />
          </div>
        </div>
      </div>

      {/* Languages */}
      <div>
        <Label htmlFor="languages">Languages Spoken (optional)</Label>
        <Input
          id="languages"
          value={data.languages}
          onChange={(e) => updateData({ languages: e.target.value })}
          placeholder="e.g. English, Bengali"
          className="mt-1"
        />
      </div>

      {/* Services */}
      <div>
        <Label htmlFor="services">Services / Specialties (optional)</Label>
        <Textarea
          id="services"
          value={data.services}
          onChange={(e) => updateData({ services: e.target.value })}
          placeholder="e.g. Tax filing, Accounting, Business registration, Notary"
          rows={3}
          className="mt-1"
        />
      </div>

      {/* Business Hours */}
      <div>
        <Label htmlFor="businessHours">Business Hours (optional)</Label>
        <Input
          id="businessHours"
          value={data.businessHours}
          onChange={(e) => updateData({ businessHours: e.target.value })}
          placeholder="e.g. Mon–Fri: 9am–6pm, Sat: 10am–4pm, Sun: Closed"
          className="mt-1"
        />
      </div>

      <div className="flex justify-between pt-4">
        <Button variant="outline" onClick={() => setStep(3)}>
          Back
        </Button>
        <Button onClick={() => setStep(5)} className="bg-primary hover:bg-primary/90">
          Next: Review
        </Button>
      </div>
    </div>
  );
}
