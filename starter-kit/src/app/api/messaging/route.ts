import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const SENDERS = new Set(["patient", "dentist"]);

async function findOrCreateThreadForScan(scanId: string) {
  const existing = await prisma.thread.findFirst({
    where: { patientId: scanId },
  });
  if (existing) return existing;
  return prisma.thread.create({
    data: { patientId: scanId },
  });
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const threadId = searchParams.get("threadId");
    const scanId = searchParams.get("scanId");

    if (threadId) {
      const messages = await prisma.message.findMany({
        where: { threadId },
        orderBy: { createdAt: "asc" },
      });
      return NextResponse.json({ messages, threadId });
    }

    if (scanId) {
      const thread = await prisma.thread.findFirst({
        where: { patientId: scanId },
      });
      if (!thread) {
        return NextResponse.json({ messages: [], threadId: null });
      }
      const messages = await prisma.message.findMany({
        where: { threadId: thread.id },
        orderBy: { createdAt: "asc" },
      });
      return NextResponse.json({ messages, threadId: thread.id });
    }

    return NextResponse.json({ error: "Missing threadId or scanId" }, { status: 400 });
  } catch (err) {
    console.error("Messaging GET error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { threadId, scanId, content, sender } = body as {
      threadId?: string;
      scanId?: string;
      content?: string;
      sender?: string;
    };

    if (typeof content !== "string" || !content.trim()) {
      return NextResponse.json({ error: "content is required" }, { status: 400 });
    }

    if (typeof sender !== "string" || !SENDERS.has(sender)) {
      return NextResponse.json({ error: "sender must be patient or dentist" }, { status: 400 });
    }

    let resolvedThreadId = threadId;

    if (!resolvedThreadId && scanId) {
      const thread = await findOrCreateThreadForScan(scanId);
      resolvedThreadId = thread.id;
    }

    if (!resolvedThreadId) {
      return NextResponse.json({ error: "Missing threadId or scanId" }, { status: 400 });
    }

    const thread = await prisma.thread.findUnique({ where: { id: resolvedThreadId } });
    if (!thread) {
      return NextResponse.json({ error: "Thread not found" }, { status: 404 });
    }

    await prisma.message.create({
      data: {
        threadId: resolvedThreadId,
        content: content.trim(),
        sender,
      },
    });

    return NextResponse.json({ ok: true, threadId: resolvedThreadId });
  } catch (err) {
    console.error("Messaging API Error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
