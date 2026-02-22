import { prisma } from "@/lib/prisma";
import { AuditAction, Prisma } from "@prisma/client";

interface LogAuditParams {
  action: AuditAction;
  actorId?: string | null;
  actorEmail?: string | null;
  resource?: string | null;
  resourceId?: string | null;
  metadata?: Prisma.InputJsonValue | null;
  request?: Request | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export async function logAudit(params: LogAuditParams) {
  const {
    action,
    actorId,
    actorEmail,
    resource,
    resourceId,
    metadata,
    request,
    ipAddress,
    userAgent,
  } = params;

  const ip =
    ipAddress ||
    (request
      ? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
        request.headers.get("x-real-ip") ||
        null
      : null);

  const ua =
    userAgent ||
    (request ? request.headers.get("user-agent") || null : null);

  try {
    await prisma.auditLog.create({
      data: {
        action,
        actorId: actorId || null,
        actorEmail: actorEmail || null,
        resource: resource || null,
        resourceId: resourceId || null,
        metadata: metadata || undefined,
        ipAddress: ip,
        userAgent: ua,
      },
    });
  } catch (error) {
    // Audit logging should never break the main flow
    console.error("Failed to write audit log:", error);
  }
}
