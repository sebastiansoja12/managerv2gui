import http from "../http-super-admin";
import {
    ChangeMaintenanceModeRequest,
    ChangeSystemVariableRequest,
    DeadLetter,
    DeadLetterStatus,
    MaintenanceMode,
    SystemStatus,
    SystemVariable,
} from "../components/SuperAdmin/system/model/SystemStatus";

const getStatus = () => http.get<SystemStatus>("/platform/system/status").then((response) => response.data);

const getMaintenance = () => (
    http.get<MaintenanceMode>("/platform/system/maintenance").then((response) => response.data)
);

const updateMaintenance = (request: ChangeMaintenanceModeRequest) => (
    http.put<MaintenanceMode>("/platform/system/maintenance", request).then((response) => response.data)
);

const getVariables = () => (
    http.get<SystemVariable[]>("/platform/system/variables").then((response) => response.data)
);

const updateVariable = (key: string, request: ChangeSystemVariableRequest) => (
    http.put<SystemVariable>(`/platform/system/variables/${encodeURIComponent(key)}`, request)
        .then((response) => response.data)
);

const getDeadLetters = (status: DeadLetterStatus) => (
    http.get<DeadLetter[]>("/platform/system/dead-letters", {params: {status}}).then((response) => response.data)
);

const retryDeadLetter = (id: string) => (
    http.post<DeadLetter>(`/platform/system/dead-letters/${encodeURIComponent(id)}/retry`).then((response) => response.data)
);

const discardDeadLetter = (id: string) => (
    http.post<DeadLetter>(`/platform/system/dead-letters/${encodeURIComponent(id)}/discard`).then((response) => response.data)
);

const PlatformSystemService = {
    getStatus,
    getMaintenance,
    updateMaintenance,
    getVariables,
    updateVariable,
    getDeadLetters,
    retryDeadLetter,
    discardDeadLetter,
};

export default PlatformSystemService;
