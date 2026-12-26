import pl from "../../i18n/translate";
import {AuditLogEntryDto, AuditLogResourceType} from "./model/AuditLogEntry";
import {isSystemUser} from "../../utils/systemUser";

export const auditLogActionLabel = (resourceType: AuditLogResourceType, action: string) => {
    const resourceActions = (pl.auditLog.actions as Record<string, Record<string, string> | string>)[resourceType];
    if (typeof resourceActions !== "object") {
        return pl.auditLog.actions.UNKNOWN;
    }
    return resourceActions?.[action] || pl.auditLog.actions.UNKNOWN;
};

export const auditLogResourceLabel = (entry: Pick<AuditLogEntryDto, "resourceType" | "resourceId">) => (
    `${pl.auditLog.resourceTypes[entry.resourceType] || entry.resourceType} #${entry.resourceId}`
);

export const auditLogFieldLabel = (field: string, resourceType?: AuditLogResourceType) => {
    if (resourceType === "PAYMENT" && field === "method") {
        return pl.auditLog.fields.paymentMethod;
    }
    const fields = pl.auditLog.fields as Record<string, string>;
    if (fields[field]) {
        return fields[field];
    }
    const [scope, ...rest] = field.split(".");
    const nestedField = rest.join(".");
    if (nestedField && fields[scope] && fields[nestedField]) {
        return `${fields[scope]} · ${fields[nestedField]}`;
    }
    return field;
};

export const auditLogActorLabel = (entry: Pick<AuditLogEntryDto, "system" | "username" | "userId">) => {
    if (entry.system || isSystemUser(entry.userId)) {
        return pl.auditLog.systemActor;
    }
    return entry.username || (entry.userId !== null ? String(entry.userId) : pl.common.dash);
};

const billingValueDictionaries: Partial<Record<AuditLogResourceType, Record<string, Record<string, string>>>> = {
    PAYMENT: {
        status: pl.billing.paymentStatuses,
        channel: pl.billing.channels,
        method: pl.billing.methods,
    },
    INVOICE: {type: pl.billing.invoiceTypes},
    BILLING_CUSTOMER: {status: pl.billing.customerStatuses},
};

const valueDictionary = (resourceType: AuditLogResourceType, field: string): Record<string, string> | undefined => {
    const fieldName = field.split(".").pop() || field;
    const billingDictionary = billingValueDictionaries[resourceType]?.[fieldName];
    if (billingDictionary) {
        return billingDictionary;
    }
    switch (fieldName) {
        case "shipmentStatus":
            return pl.shipments.status;
        case "shipmentType":
            return pl.shipments.type;
        case "shipmentPriority":
            return pl.shipments.priority;
        case "packagingType":
            return pl.shipments.packagingType;
        case "serviceLevel":
            return pl.shipments.serviceLevel;
        case "pickupMethod":
            return pl.shipments.pickupMethod;
        case "method":
            return pl.shipments.deliveryMethod;
        case "deliveryStatus":
            return pl.deliveries.status;
        case "status":
            return resourceType === "PICKUP_POINT" ? pl.pickupPoints.status : undefined;
        case "type":
            return resourceType === "PICKUP_POINT" ? pl.pickupPoints.type : undefined;
        default:
            return undefined;
    }
};

export const auditLogValueLabel = (resourceType: AuditLogResourceType, field: string, value: string | null) => {
    // The backend writes a missing payment method as the text "null".
    if (value === null || value === "" || value === "null") {
        return null;
    }
    if (value === "true" || value === "false") {
        return value === "true" ? pl.auditLog.yes : pl.auditLog.no;
    }
    return valueDictionary(resourceType, field)?.[value] || value;
};

export const formatAuditLogDate = (value: string) => new Date(value).toLocaleString(pl.common.locale);
