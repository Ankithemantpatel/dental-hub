import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const MAX_IMAGES = 8;
const MAX_IMAGE_CHARS = 1_500_000;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const images: unknown = body?.images;

    if (!Array.isArray(images) || images.length === 0) {
      return NextResponse.json({ error: "images must be a non-empty array" }, { status: 400 });
    }

    if (images.length > MAX_IMAGES) {
      return NextResponse.json({ error: "too many images" }, { status: 400 });
    }

    for (const img of images) {
      if (typeof img !== "string" || !img.startsWith("data:image/")) {
        return NextResponse.json({ error: "each image must be a data URL string" }, { status: 400 });
      }
    }

    const joined = images.join(",");
    if (joined.length > MAX_IMAGE_CHARS) {
      return NextResponse.json({ error: "payload too large" }, { status: 413 });
    }

    const scan = await prisma.$transaction(async (tx) => {
      const s = await tx.scan.create({
        data: {
          status: "completed",
          images: joined,
        },
      });
      await tx.notification.create({
        data: {
          userId: "clinic-default",
          title: "Scan completed",
          message: `Patient scan ${s.id} is ready for telehealth review.`,
          read: false,
        },
      });
      return s;
    });

    return NextResponse.json({
      ok: true,
      scanId: scan.id,
      message: "Scan stored and clinic notified",
    });
  } catch (err) {
    console.error("Scan submission error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
