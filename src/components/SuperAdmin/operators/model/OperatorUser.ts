export type OperatorUserRole = "USER" | "MANAGER" | "ADMIN" | "SUPERADMIN" | "SUPPLIER" | "WAREHOUSE";

export type CreateOperatorUserRequest = {
    firstName: string;
    lastName: string;
    username: string;
    email: string;
    role: OperatorUserRole;
    departmentCode: string;
    language: string;
};

export type UserIdResponse = {
    value: string | number;
};

export const createEmptyOperatorUserRequest = (): CreateOperatorUserRequest => ({
    firstName: "",
    lastName: "",
    username: "",
    email: "",
    role: "USER",
    departmentCode: "",
    language: "pl",
});
