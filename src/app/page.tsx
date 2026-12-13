import { redirect } from "next/navigation";
import { getCurrentUserWithRole, getRoleHomePath } from "@/lib/auth/session";

export default async function HomePage() {
  const auth = await getCurrentUserWithRole();
  if (auth) {
    redirect(getRoleHomePath(auth.role));
  }
  redirect("/shop");
}
