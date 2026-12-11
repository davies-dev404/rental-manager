import { useAuth } from "@/lib/auth";

export function useAdminAuth() {
  const { user, isLoading, logout } = useAuth();
  const isAuthenticated = Boolean(user && user.token);
  const isSuperAdmin = Boolean(
    user && (user.isSuperAdmin === true || ["superadmin", "SUPER_ADMIN"].includes(user.role))
  );

  return {
    user,
    isLoading,
    isAuthenticated,
    isSuperAdmin,
    logout
  };
}
