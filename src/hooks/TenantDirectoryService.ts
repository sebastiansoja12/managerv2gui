import http from "../http-super-admin";
import Department from "../class/depots/Department";
import {CourierDto} from "../components/Couriers/dto/CourierDto";
import {User} from "../components/Users/model/User";

export type CreateTenantDepartmentRequest = {
    departmentCode: string;
    city: string;
    street: string;
    postalCode: string;
    countryCode: string;
    taxId: string;
    telephoneNumber: string;
    openingHours: string;
    email: string;
    departmentType: string;
};

export type CreateTenantCourierRequest = {
    supplierCode: string;
    firstName: string;
    lastName: string;
    telephoneNumber: string;
    departmentCode: string;
};

export type CreatedValueResponse = {
    value: string | number;
};

const getUsers = (tenantId: string | number) => (
    http.get<User[]>(`/tenants/${tenantId}/users`).then((response) => response.data)
);

const getDepartments = (tenantId: string | number) => (
    http.get<Department[]>(`/tenants/${tenantId}/departments`).then((response) => response.data)
);

const getCouriers = (tenantId: string | number) => (
    http.get<CourierDto[]>(`/tenants/${tenantId}/couriers`).then((response) => response.data)
);

const createDepartment = (tenantId: string | number, request: CreateTenantDepartmentRequest) => (
    http.post<CreatedValueResponse>(`/tenants/${tenantId}/departments`, request)
);

const createCourier = (tenantId: string | number, request: CreateTenantCourierRequest) => (
    http.post<CreatedValueResponse>(`/tenants/${tenantId}/couriers`, request)
);

const TenantDirectoryService = {
    getUsers,
    getDepartments,
    getCouriers,
    createDepartment,
    createCourier,
};

export default TenantDirectoryService;
