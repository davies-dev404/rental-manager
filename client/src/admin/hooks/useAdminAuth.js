import { useAuth } from "@/lib/auth";

export function useAdminAuth() {
  const { user, isLoading, logout } = useAuth();
  const isAuthenticated = Boolean(user && user.token);
  const isSuperAdmin = Boolean(
    user && (user.isSuperAdmin === true || ["superadmin", "SUPER_ADMIN"].includes(user.role))
  );

  const permissions = user?.permissions || null;
  const adminRole = user?.adminRole || (isSuperAdmin ? { name: "Super Admin", slug: "super-admin" } : null);

  const hasPermission = (permKey) => {
    if (!permKey) return true;
    if (!isSuperAdmin) return false;
    // Root superadmin / legacy sessions without a restricted adminRoleId have full access
    if (!permissions) return true;
    if (adminRole?.slug === "super-admin") return true;
    return permissions[permKey] === true;
  };

  return {
    user,
    adminRole,
    permissions,
    hasPermission,
    isLoading,
    isAuthenticated,
    isSuperAdmin,
    logout
  };
}
