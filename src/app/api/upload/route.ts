import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

// POST - Upload file
// This is a placeholder - implement actual storage integration later
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // TODO: Implement actual file upload to storage service
    // For now, convert to base64 data URL as a placeholder
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64 = buffer.toString("base64");
    const dataUrl = `data:${file.type};base64,${base64}`;

    // In production, you would:
    // 1. Upload to S3, Cloudflare R2, Vercel Blob, or another storage service
    // 2. Return the public URL
    //
    // Example with Vercel Blob:
    // import { put } from '@vercel/blob';
    // const blob = await put(file.name, file, { access: 'public' });
    // return NextResponse.json({ url: blob.url, filename: file.name, mediaType: file.type });

    return NextResponse.json({
      url: dataUrl,
      filename: file.name,
      mediaType: file.type,
      // Note: This is a placeholder. In production, use a proper storage service.
      placeholder: true,
    });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
