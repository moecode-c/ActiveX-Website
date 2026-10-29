import { AdminNav } from "@/components/admin/nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { requireBoard } from "@/lib/auth";
import { connectDB, hasDB } from "@/lib/db";
import { Application, Department } from "@/models";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireBoard();

  let pending = 0;
  let departmentName: string | null = null;

  if (hasDB()) {
    try {
      await connectDB();
      pending = await Application.countDocuments({ decision: "pending" });
      if (session.department) {
        const dept = await Department.findById(session.department).select("name").lean();
        departmentName = dept?.name ?? null;
      }
    } catch {
      /* the dashboard still renders without a database */
    }
  }

  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <AdminNav
        user={{
          name: session.name,
          role: session.role,
          avatar: session.avatar,
          departmentName,
        }}
        pendingApplications={pending}
      />

      <div className="min-w-0 flex-1">
        <div className="sticky top-0 z-30 hidden items-center justify-end gap-2 border-b-2 border-[var(--border)] bg-[var(--bg)]/85 px-6 py-3 backdrop-blur-xl lg:flex">
          <ThemeToggle />
        </div>
        <main className="p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
