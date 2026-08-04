import { Redirect } from "expo-router";
import { useAuth } from "@/lib/auth";
import { Loader } from "@/components/ui";

type Role = "CONTRATANTE" | "PRESTADOR" | "ADMIN" | "GERENTE";

/** Impede telas autenticadas de montar (e disparar API) sem sessão válida. */
export function AuthGate({
  allow,
  children,
}: {
  allow: Role[];
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();

  if (loading) return <Loader />;
  if (!user) return <Redirect href="/login" />;
  if (!allow.includes(user.role)) return <Redirect href="/" />;

  return <>{children}</>;
}
