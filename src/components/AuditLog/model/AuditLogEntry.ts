export const AUDIT_LOG_RESOURCE_TYPES = [
    "SHIPMENT",
    "DELIVERY",
    "PALLET",
    "PICKUP_POINT",
    "DELIVERY_NETWORK",
    "PAYMENT",
    "INVOICE",
    "PRICE_LIST",
    "BILLING_CUSTOMER",
] as const;

export type AuditLogResourceType = typeof AUDIT_LOG_RESOURCE_TYPES[number];

export interface AuditLogFilters {
    resourceType: AuditLogResourceType | "";
    resourceId: string;
    userId: string;
}

export interface AuditLogChangeDto {
    field: string;
    previousValue: string | null;
    currentValue: string | null;
}

export interface AuditLogEntryDto {
    id: number;
    resourceType: AuditLogResourceType;
    resourceId: string;
    action: string;
    changes: AuditLogChangeDto[];
    userId: number | null;
    username: string | null;
    system: boolean;
    departmentId: number | null;
    occurredAt: string;
}

export interface AuditLogEntryPageDto {
    content: AuditLogEntryDto[];
    page: number;
    size: number;
    totalElements: number;
}
