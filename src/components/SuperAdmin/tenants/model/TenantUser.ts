export type TenantUserRole = "USER" | "MANAGER" | "ADMIN" | "SUPERADMIN" | "SUPPLIER" | "WAREHOUSE";

export type CreateTenantUserRequest = {
    firstName: string;
    lastName: string;
    username: string;
    email: string;
    role: TenantUserRole;
    departmentCode: string;
    language: string;
};

export type UserIdResponse = {
    value: string | number;
};

export const createEmptyTenantUserRequest = (): CreateTenantUserRequest => ({
    firstName: "",
    lastName: "",
    username: "",
    email: "",
    role: "USER",
    departmentCode: "",
    language: "pl",
});
