import { redirect } from "next/navigation";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { getAdminSession } from "@/lib/auth";
import { getPortfolioState } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const state = await getPortfolioState();
  const projects = [...state.projects].sort((a, b) => a.order - b.order);
  const gallery = [...state.gallery].sort((a, b) => a.order - b.order);
  const activities = [...state.activities].sort((a, b) => a.order - b.order);
  const papers = [...state.papers].sort((a, b) => a.order - b.order);
  const certificates = [...state.certificates].sort((a, b) => a.order - b.order);

  return (
    <AdminDashboard
      adminEmail={session.email}
      initialProjects={projects}
      initialGallery={gallery}
      initialActivities={activities}
      initialPapers={papers}
      initialProfile={state.profile}
      initialCertificates={certificates}
      initialMessages={state.messages}
    />
  );
}
