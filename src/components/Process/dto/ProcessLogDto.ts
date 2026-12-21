import {ValueObject} from "../../../utils/valueObject";

export interface DeviceInformationDto {
    deviceId?: string | null;
    departmentCode?: ValueObject<string>;
    userId?: number | null;
    username?: string | null;
    deviceType?: string | null;
    deviceUserType?: string | null;
    version?: string | null;
}

export interface CommunicationLogDto {
    id?: number | null;
    exchangeType?: string | null;
    processType?: string | null;
    sourceService?: string | null;
    targetService?: string | null;
    deviceId?: string | null;
    createdBy?: number | null;
    createdByUsername?: string | null;
    updatedBy?: number | null;
    updatedByUsername?: string | null;
    departmentCode?: ValueObject<string>;
    request?: string | null;
    response?: string | null;
    contentFormat?: string | null;
    outcome?: string | null;
    problemCode?: string | null;
    faultDescription?: string | null;
    startedAt?: string | null;
    finishedAt?: string | null;
    createdAt?: string | null;
    updatedAt?: string | null;
    durationMs?: number | null;
    traceId?: string | null;
}

export interface ProcessLogDto {
    processId: string;
    request?: string | null;
    response?: string | null;
    createdAt?: string | null;
    modifiedAt?: string | null;
    status?: string | null;
    faultDescription?: string | null;
    deviceInformation?: DeviceInformationDto | null;
    communicationLogs: CommunicationLogDto[];
}

export interface PageDto<T> {
    content: T[];
    totalElements: number;
    totalPages: number;
    number: number;
    size: number;
    first: boolean;
    last: boolean;
    numberOfElements: number;
}
