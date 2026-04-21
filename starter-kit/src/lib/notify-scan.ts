import { prisma } from "@/lib/prisma";

const DEFAULT_CLINIC_USER_ID = "clinic-default";

export async function createScanCompletedNotification(scanId: string) {
  return prisma.notification.create({
    data: {
      userId: DEFAULT_CLINIC_USER_ID,
      title: "Scan completed",
      message: `A patient finished scan ${scanId}. Open telehealth to review.`,
      read: false,
    },
  });
}
