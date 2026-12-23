import http from "../http-super-admin";
import {
    DepartmentAssignmentRun,
    TenantApiKey,
    TenantDataErasure,
    TenantDevice,
    TenantJobRun,
    TenantOnboarding,
} from "../components/SuperAdmin/tenants/model/TenantOperations";

const tenantPath = (tenantId: string) => `/tenants/${encodeURIComponent(tenantId)}`;

const getOnboarding = (tenantId: string) => (
    http.get<TenantOnboarding>(`${tenantPath(tenantId)}/onboarding`).then((response) => response.data)
);

const getDevices = (tenantId: string) => (
    http.get<TenantDevice[]>(`${tenantPath(tenantId)}/devices`).then((response) => response.data)
);

const revokeDevice = (tenantId: string, deviceId: string) => (
    http.post<void>(`${tenantPath(tenantId)}/devices/${encodeURIComponent(deviceId)}/revoke`).then(() => undefined)
);

const changeDeviceStatus = (tenantId: string, deviceId: string, status: "ACTIVE" | "BLOCKED") => (
    http.put<void>(`${tenantPath(tenantId)}/devices/${encodeURIComponent(deviceId)}/status`, {status})
        .then(() => undefined)
);

const getApiKeys = (tenantId: string) => (
    http.get<TenantApiKey[]>(`${tenantPath(tenantId)}/api-keys`).then((response) => response.data)
);

const revokeApiKey = (tenantId: string, userId: number) => (
    http.delete<void>(`${tenantPath(tenantId)}/api-keys/${userId}`).then(() => undefined)
);

const fileNameFromDisposition = (disposition: string | undefined, fallback: string) => {
    const match = disposition?.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
    return match ? decodeURIComponent(match[1]) : fallback;
};

const downloadExport = async (tenantId: string) => {
    const response = await http.get<Blob>(`${tenantPath(tenantId)}/data-export`, {responseType: "blob"});
    const fileName = fileNameFromDisposition(
        response.headers?.["content-disposition"] as string | undefined,
        `tenant-${tenantId}-export.json`,
    );
    const url = window.URL.createObjectURL(response.data);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    return fileName;
};

const getLastErasure = (tenantId: string) => (
    http.get<TenantDataErasure | "">(`${tenantPath(tenantId)}/data-erasure`)
        .then((response) => (response.status === 200 && response.data ? response.data : null))
);

const eraseData = (tenantId: string, confirmation: string) => (
    http.post<TenantDataErasure>(`${tenantPath(tenantId)}/data-erasure`, {confirmation})
        .then((response) => response.data)
);

const getTenantJobs = () => (
    http.get<string[]>("/platform/tenant-jobs").then((response) => response.data)
);

const runTenantJob = (tenantId: string, jobType: string) => (
    http.post<TenantJobRun>(`${tenantPath(tenantId)}/admin-actions/jobs/${encodeURIComponent(jobType)}`)
        .then((response) => response.data)
);

const getCourierAssignmentRuns = (tenantId: string) => (
    http.get<DepartmentAssignmentRun[]>(`${tenantPath(tenantId)}/admin-actions/courier-assignment-runs`)
        .then((response) => response.data)
);

const TenantOperationsService = {
    getOnboarding,
    getDevices,
    revokeDevice,
    changeDeviceStatus,
    getApiKeys,
    revokeApiKey,
    downloadExport,
    getLastErasure,
    eraseData,
    getTenantJobs,
    runTenantJob,
    getCourierAssignmentRuns,
};

export default TenantOperationsService;
