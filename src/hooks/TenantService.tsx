import http from "../http-super-admin";
import {CreateTenantRequest, Tenant, TenantIdResponse, UpdateTenantRequest} from "../components/Tenants/model/Tenant";

const getAll = () => http.get<Tenant[]>("/tenants");

const getById = (tenantId: string | number) => http.get<Tenant>(`/tenants/${tenantId}`);

const create = (request: CreateTenantRequest) => http.post<TenantIdResponse>("/tenants", request);

const update = (tenantId: string, request: UpdateTenantRequest) => (
    http.put<Tenant>(`/tenants/${tenantId}`, request)
);

const TenantService = {
    getAll,
    getById,
    create,
    update,
};

export default TenantService;
