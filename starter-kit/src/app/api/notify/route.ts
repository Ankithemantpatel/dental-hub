import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createScanCompletedNotification } from "@/lib/notify-scan";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { scanId, status } = body as { scanId?: string; status?: string };

    if (status === "completed" && scanId) {
      const scan = await prisma.scan.findUnique({ where: { id: scanId } });
      if (!scan) {
        return NextResponse.json({ error: "Scan not found" }, { status: 404 });
      }

      const notification = await createScanCompletedNotification(scanId);

      return NextResponse.json({
        ok: true,
        message: "Notification recorded",
        notificationId: notification.id,
      });
    }

    return NextResponse.json({ ok: true, message: "No action taken" });
  } catch (err) {
    console.error("Notification API Error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
