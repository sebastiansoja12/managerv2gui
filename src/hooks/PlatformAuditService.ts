import http from "../http-super-admin";
import {PlatformAuditEntry} from "../components/SuperAdmin/audit/model/PlatformAuditEntry";

const getLatest = (tenantId?: string, limit = 200) => (
    http.get<PlatformAuditEntry[]>("/platform/audit-log", {
        params: {tenantId: tenantId || undefined, limit},
    }).then((response) => response.data)
);

const PlatformAuditService = {
    getLatest,
};

export default PlatformAuditService;
