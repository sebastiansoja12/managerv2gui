import BackendClient from "../api/BackendClient";
import {AuditLogEntryPageDto, AuditLogFilters, AuditLogResourceType} from "../components/AuditLog/model/AuditLogEntry";
import http from "../http-common";

const client = new BackendClient(http);

const findByResource = (resourceType: AuditLogResourceType, resourceId: string, page = 0, size = 20) => (
    client.get<AuditLogEntryPageDto>(
        `/audit-log/${resourceType}/${encodeURIComponent(resourceId)}`,
        {params: {page, size}},
    )
);

const search = (filters: AuditLogFilters, page = 0, size = 20) => (
    client.get<AuditLogEntryPageDto>("/audit-log", {
        params: {
            resourceType: filters.resourceType || undefined,
            resourceId: filters.resourceId || undefined,
            userId: filters.userId || undefined,
            page,
            size,
        },
    })
);

const AuditLogService = {findByResource, search};

export default AuditLogService;
