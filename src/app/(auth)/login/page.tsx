import { redirect } from "next/navigation";
import { OAuthLoginForm } from "@/components/auth/oauth-login-form";
import { getCurrentUser } from "@/lib/auth/session";
import { getAppUserById } from "@/server/repositories/app-users-repo";

export default async function LoginPage() {
  const user = await getCurrentUser();

  if (!user) {
    return <OAuthLoginForm />;
  }

  const appUser = await getAppUserById(user.id);

  if (!appUser) {
    return <OAuthLoginForm />;
  }

  if (appUser.status === "pending") {
    redirect("/pending-approval");
  }

  redirect("/dashboard");
}
