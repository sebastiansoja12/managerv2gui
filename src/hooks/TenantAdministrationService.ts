import http from "../http-super-admin";
import {ShipmentConfigurationApi} from "../components/GlobalConfiguration/model/ShipmentConfiguration";
import {AssignSubscriptionRequest, TenantSubscription} from "../components/Subscription/model/Subscription";
import {
    TenantAccess,
    ReadModelRebuildJob,
    StartReadModelRebuildRequest,
} from "../components/SuperAdmin/tenants/model/TenantAdministration";

const tenantPath = (tenantId: string) => `/tenants/${encodeURIComponent(tenantId)}`;

const getAccess = (tenantId: string) => (
    http.get<TenantAccess>(`${tenantPath(tenantId)}/access`).then((response) => response.data)
);

const revokeSessions = (tenantId: string) => (
    http.post<void>(`${tenantPath(tenantId)}/access/sessions/revoke`).then(() => undefined)
);

const getShipmentSettings = (tenantId: string) => (
    http.get<ShipmentConfigurationApi>(`${tenantPath(tenantId)}/settings/shipment`).then((response) => response.data)
);

const updateShipmentSettings = (tenantId: string, configuration: ShipmentConfigurationApi) => (
    http.put<ShipmentConfigurationApi>(`${tenantPath(tenantId)}/settings/shipment`, configuration)
        .then((response) => response.data)
);

const changePayments = (tenantId: string, paymentsEnabled: boolean) => (
    http.put<ShipmentConfigurationApi>(`${tenantPath(tenantId)}/settings/payments`, {paymentsEnabled})
        .then((response) => response.data)
);

const getReadModelTypes = () => (
    http.get<string[]>("/platform/read-models/types").then((response) => response.data)
);

const getReadModelJobs = (tenantId: string) => (
    http.get<ReadModelRebuildJob[]>(`${tenantPath(tenantId)}/read-models/jobs`).then((response) => response.data)
);

const startReadModelRebuild = (tenantId: string, readModelType: string, request: StartReadModelRebuildRequest) => (
    http.post<ReadModelRebuildJob>(
        `${tenantPath(tenantId)}/read-models/${encodeURIComponent(readModelType)}/rebuild`,
        request,
    ).then((response) => response.data)
);

const getSubscription = (tenantId: string) => (
    http.get<TenantSubscription | "">(`${tenantPath(tenantId)}/subscription`)
        .then((response) => response.data || null)
);

const assignSubscription = (tenantId: string, request: AssignSubscriptionRequest) => (
    http.put<TenantSubscription>(`${tenantPath(tenantId)}/subscription`, request)
        .then((response) => response.data)
);

const TenantAdministrationService = {
    getAccess,
    revokeSessions,
    getShipmentSettings,
    updateShipmentSettings,
    changePayments,
    getReadModelTypes,
    getReadModelJobs,
    startReadModelRebuild,
    getSubscription,
    assignSubscription,
};

export default TenantAdministrationService;
