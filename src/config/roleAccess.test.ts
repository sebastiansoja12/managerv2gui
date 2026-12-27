import {
    canEditDepartmentConfiguration,
    canEditTenantConfiguration,
    canManageBilling,
    canManageCourierConfiguration,
    isPathAllowedForRole,
} from "./roleAccess";

describe("roleAccess", () => {
    it.each(["USER", "MANAGER", "SUPPLIER", undefined])("hides configuration from %s", (role) => {
        expect(isPathAllowedForRole("/global-configuration", role)).toBe(false);
        expect(canManageCourierConfiguration(role)).toBe(false);
        expect(canEditTenantConfiguration(role)).toBe(false);
    });

    it("lets a department admin change only department scoped configuration", () => {
        expect(isPathAllowedForRole("/global-configuration", "ADMIN")).toBe(true);
        expect(canEditDepartmentConfiguration("ADMIN")).toBe(true);
        expect(canManageCourierConfiguration("ADMIN")).toBe(true);
        expect(canEditTenantConfiguration("ADMIN")).toBe(false);
    });

    it("lets a superadmin change the whole configuration", () => {
        expect(isPathAllowedForRole("/global-configuration", "SUPERADMIN")).toBe(true);
        expect(canEditTenantConfiguration("SUPERADMIN")).toBe(true);
    });

    it.each(["MANAGER", "ADMIN", "SUPERADMIN"])("lets %s manage billing customers and refunds", (role) => {
        expect(canManageBilling(role)).toBe(true);
        expect(isPathAllowedForRole("/billing/customers", role)).toBe(true);
    });

    it.each(["USER", "SUPPLIER", undefined])("hides billing customers from %s", (role) => {
        expect(canManageBilling(role)).toBe(false);
        expect(isPathAllowedForRole("/billing/customers", role)).toBe(false);
        expect(isPathAllowedForRole("/billing", role)).toBe(true);
    });

    it.each([["MANAGER", true], ["ADMIN", true], ["SUPERADMIN", true], ["USER", false], ["WAREHOUSE", false], ["SUPPLIER", false], [undefined, false]])(
        "sets audit log access for %s to %s", (role, allowed) => {
            expect(isPathAllowedForRole("/audit-log", role as string | undefined)).toBe(allowed);
        });

    it("does not restrict other paths", () => {
        expect(isPathAllowedForRole("/couriers", "USER")).toBe(true);
    });
});
