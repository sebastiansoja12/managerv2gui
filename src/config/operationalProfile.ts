export type OperationalProfile = "courier" | "warehouse";

const STORAGE_KEY = "manager.operationalProfile";

export const DEFAULT_OPERATIONAL_PROFILE: OperationalProfile = "warehouse";

export const operationalProfiles: OperationalProfile[] = ["courier", "warehouse"];

export const getOperationalProfile = (): OperationalProfile => {
    const savedProfile = localStorage.getItem(STORAGE_KEY);
    return savedProfile === "courier" || savedProfile === "warehouse"
        ? savedProfile
        : DEFAULT_OPERATIONAL_PROFILE;
};

export const setOperationalProfile = (profile: OperationalProfile) => {
    localStorage.setItem(STORAGE_KEY, profile);
};

const COURIER_ONLY_ROLES = ["SUPPLIER"];

const WAREHOUSE_ONLY_ROLES = ["WAREHOUSE"];

export const availableOperationalProfiles = (role?: string | null): OperationalProfile[] => {
    const normalizedRole = role?.toUpperCase() ?? "";
    if (COURIER_ONLY_ROLES.includes(normalizedRole)) {
        return ["courier"];
    }
    if (WAREHOUSE_ONLY_ROLES.includes(normalizedRole)) {
        return ["warehouse"];
    }
    return operationalProfiles;
};

export const resolveOperationalProfile = (
    role: string | null | undefined,
    selectedProfile: OperationalProfile,
): OperationalProfile => {
    const allowedProfiles = availableOperationalProfiles(role);
    return allowedProfiles.includes(selectedProfile) ? selectedProfile : allowedProfiles[0];
};

export const isReturnPath = (path: string) => path === "/returns" || path.startsWith("/returns/");

export const isBillingPath = (path: string) => path === "/billing" || path.startsWith("/billing/");

export const isPathAllowedForProfile = (path: string, profile: OperationalProfile) => {
    if (path === "/" || path === "/login" || path === "/profile") {
        return true;
    }

    if (/^\/shipments\/tracking\/[^/]+\/edit$/.test(path)
        || /^\/shipments\/tracking\/[^/]+\/history$/.test(path)
        || /^\/processes\/[^/]+$/.test(path)) {
        return true;
    }

    if (/^\/pallets\/tracking\/[^/]+$/.test(path)
        || /^\/pallets\/unload\/[^/]+$/.test(path)
        || /^\/departments\/[^/]+$/.test(path)
        || /^\/carriers\/[^/]+$/.test(path)
        || /^\/drivers\/[^/]+$/.test(path)
        || /^\/incidents\/[^/]+$/.test(path)
        || /^\/billing\/payments\/[^/]+$/.test(path)) {
        return profile === "warehouse";
    }

    if (/^\/deliveries\/[^/]+\/edit$/.test(path) || /^\/deliveries\/overview\/[^/]+$/.test(path)) {
        return profile === "warehouse";
    }

    const courierPaths = [
        "/shipment-control-center",
        "/shipment-details",
        "/shipments/list",
        "/processes",
        "/my-settings",
        "/vehicles",
        "/device-pairing",
        "/chat",
    ];

    const warehousePaths = [
        "/shipment-control-center",
        "/shipment-details",
        "/shipments/list",
        "/shipments/create",
        "/shipment-scanner",
        "/shipment-route",
        "/depots",
        "/pickup-points",
        "/pallets",
        "/pallets/scan",
        "/pallets/unload",
        "/pallets/create",
        "/pallets/create-from-shipments",
        "/pallets/cancelled",
        "/pallets/empty",
        "/carriers",
        "/drivers",
        "/fleet-map",
        "/warehouse-map",
        "/couriers",
        "/processes",
        "/returns",
        "/incidents",
        "/deliveries",
        "/deliveries/incomplete",
        "/deliveries/overview",
        "/deliveries/create",
        "/courier-deliveries",
        "/analytics",
        "/audit-log",
        "/global-configuration",
        "/billing",
        "/billing/invoices",
        "/billing/price-list",
        "/billing/customers",
        "/users",
        "/device-pairing",
        "/chat",
    ];

    return profile === "courier"
        ? courierPaths.includes(path)
        : warehousePaths.includes(path);
};
