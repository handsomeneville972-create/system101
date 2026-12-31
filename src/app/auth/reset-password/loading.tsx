import { AuthSkeleton } from "@/components/ui/route-skeletons";

export default function ResetPasswordLoading() {
  return <AuthSkeleton label="Loading password reset…" />;
}
