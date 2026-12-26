const normalizedRole = (role?: string | null) => (role || "").toUpperCase();

export const canEditTenantConfiguration = (role?: string | null) => normalizedRole(role) === "SUPERADMIN";

export const canEditDepartmentConfiguration = (role?: string | null) => (
    ["ADMIN", "SUPERADMIN"].includes(normalizedRole(role))
);

export const canManageCourierConfiguration = canEditDepartmentConfiguration;

export const canActOnBehalfOfAnyDepartment = canEditTenantConfiguration;

export const canManageBilling = (role?: string | null) => (
    ["MANAGER", "ADMIN", "SUPERADMIN"].includes(normalizedRole(role))
);

export const canReadAuditLog = canManageBilling;

const roleRestrictedPaths: Record<string, (role?: string | null) => boolean> = {
    "/global-configuration": canEditDepartmentConfiguration,
    "/billing/customers": canManageBilling,
    "/audit-log": canReadAuditLog,
};

export const isPathAllowedForRole = (path: string, role?: string | null) => (
    roleRestrictedPaths[path]?.(role) ?? true
);
