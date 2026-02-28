import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { AuditTable } from "@/components/admin/audit-table";
import { AuditAction } from "@prisma/client";

interface Props {
  searchParams: { action?: string; page?: string; email?: string };
}

export default async function AdminAuditPage({ searchParams }: Props) {
  const { user, profile } = await requireAdmin();

  await logAudit({
    action: "VIEW_AUDIT_LOG",
    actorId: user.id,
    actorEmail: profile.email,
    resource: "audit_log",
  });

  const action = searchParams.action as AuditAction | undefined;
  const email = searchParams.email || undefined;
  const page = parseInt(searchParams.page || "1", 10);
  const pageSize = 50;

  const where: Record<string, unknown> = {};
  if (action) where.action = action;
  if (email) where.actorEmail = { contains: email, mode: "insensitive" };

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.auditLog.count({ where }),
  ]);

  const actions = Object.values(AuditAction);

  return (
    <div>
      <h1 className="text-2xl font-bold text-foreground mb-6">Audit Journal</h1>
      <AuditTable
        logs={logs}
        total={total}
        page={page}
        pageSize={pageSize}
        currentAction={action || "ALL"}
        currentEmail={email || ""}
        actions={actions}
      />
    </div>
  );
}
