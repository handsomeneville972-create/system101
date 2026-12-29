import { redirect } from "next/navigation";
import { OnboardingForm } from "@/components/onboarding/OnboardingForm";
import { getUser } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase-server";

export const instant = false;

export default async function Onboarding() {
  const user = await getUser();
  if (!user) redirect("/auth/sign-in?next=/onboarding");

  const sb = await supabaseServer();
  const [{ data: profile }, { data: authData }] = await Promise.all([
    sb
      .from("profiles")
      .select("display_name, username, interest, goals, age_gate_required, age_verified_at")
      .eq("id", user.id)
      .maybeSingle(),
    sb.auth.getUser(),
  ]);
  const requiresAgeVerification = Boolean(
    profile?.age_gate_required && !profile?.age_verified_at,
  );
  if (profile?.interest && !requiresAgeVerification) redirect("/home");
  const meta = (authData.user?.user_metadata ?? {}) as Record<string, unknown>;
  const initialBirthDate =
    requiresAgeVerification && typeof meta.birth_date === "string"
      ? meta.birth_date
      : "";

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-2xl font-semibold">Onboarding</h1>
      <p className="mt-1 text-sm text-zinc-400">
        Pick a username and interest. Tell goals.
      </p>
      <OnboardingForm
        profile={profile}
        requiresAgeVerification={requiresAgeVerification}
        initialBirthDate={initialBirthDate}
      />
    </div>
  );
}
