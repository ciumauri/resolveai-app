import { Redirect, type Href } from "expo-router";
import { useAuth } from "@/lib/auth";
import { Loader } from "@/components/ui";

type Role = "CONTRATANTE" | "PRESTADOR" | "ADMIN" | "GERENTE";

function homeForRole(role: Role): Href {
  if (role === "CONTRATANTE") return "/(contratante)";
  if (role === "PRESTADOR" || role === "GERENTE" || role === "ADMIN") return "/(prestador)";
  return "/";
}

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
  if (user.must_change_password) return <Redirect href="/nova-senha" />;
  if (!allow.includes(user.role)) {
    return <Redirect href={homeForRole(user.role)} />;
  }

  return <>{children}</>;
}
