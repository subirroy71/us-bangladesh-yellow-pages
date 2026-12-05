import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { nanoid } from "nanoid";
import { logAudit } from "@/lib/audit";
import { getApiRateLimiter, checkRateLimit } from "@/lib/rate-limit";
import { detectImageType } from "@/lib/image-type";

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB
const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";
  const { success } = await checkRateLimit(getApiRateLimiter(), `upload:${ip}`);
  if (!success) {
    return NextResponse.json(
      { error: "Too many uploads. Please try again later." },
      { status: 429 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "File too large. Maximum size is 2MB." },
        { status: 400 }
      );
    }

    // Use service role key for storage uploads
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    const buffer = Buffer.from(await file.arrayBuffer());
    const detectedType = detectImageType(buffer);
    if (!detectedType) {
      return NextResponse.json(
        { error: "Invalid file type. Only JPG, PNG, and WebP are accepted." },
        { status: 400 }
      );
    }

    const fileName = `logos/${nanoid()}.${EXTENSIONS[detectedType]}`;

    const { error: uploadError } = await supabase.storage
      .from("yellow-book")
      .upload(fileName, buffer, {
        contentType: detectedType,
        upsert: false,
      });

    if (uploadError) {
      console.error("Upload error:", uploadError);
      return NextResponse.json(
        { error: "Failed to upload file" },
        { status: 500 }
      );
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("yellow-book").getPublicUrl(fileName);

    await logAudit({
      action: "UPLOAD_LOGO",
      resource: "storage",
      resourceId: fileName,
      metadata: { fileSize: file.size, fileType: detectedType },
      request,
    });

    return NextResponse.json({ url: publicUrl });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { error: "Failed to process upload" },
      { status: 500 }
    );
  }
}
