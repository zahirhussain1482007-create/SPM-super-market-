import { redirect } from "next/navigation";
import { getCurrentUserWithRole, getRoleHomePath } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const auth = await getCurrentUserWithRole();
  if (auth) {
    redirect(getRoleHomePath(auth.role));
  }
  redirect("/shop");
}
