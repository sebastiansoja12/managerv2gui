import http from "../http-super-admin";
import {
    CreateTenantUserRequest,
    UserIdResponse,
} from "../components/SuperAdmin/tenants/model/TenantUser";

const create = (tenantId: string | number, request: CreateTenantUserRequest) => (
    http.post<UserIdResponse>(`/tenants/${tenantId}/users`, request)
);

const TenantUserService = {
    create,
};

export default TenantUserService;
