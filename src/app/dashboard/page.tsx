import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";

export default async function DashboardIndexPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }
  if (user.role === "OWNER") {
    redirect("/dashboard/owner");
  }
  redirect("/dashboard/tenant");
}
