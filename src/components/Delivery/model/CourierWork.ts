import {DeliveryMethod, DeliveryTargetType} from "./Delivery";

export type CourierWorkState = "TO_DO" | "FAILED" | "COMPLETED";

export type CourierDeliveryStatus =
    "DEPOT" | "DELIVERY" | "DELIVERED" | "REJECTED" | "UNAVAILABLE" | "UNKNOWN";

export type CourierWorkSummary = {
    supplierId: string | null;
    toDo: number;
    failed: number;
    completed: number;
};

export type CourierDelivery = {
    id: string;
    trackingNumber: string | null;
    targetType: DeliveryTargetType;
    targetId: string;
    originDepartmentId: string | null;
    destinationDepartmentId: string | null;
    method: DeliveryMethod | null;
    createdAt: string;
    lastStepStatus: CourierDeliveryStatus;
};

export type CourierDeliveryPage = {
    items: CourierDelivery[];
    page: number;
    size: number;
    hasNext: boolean;
};

export type CourierWorkReassignRequest = {
    deliveryIds: string[];
    currentSupplierId: string | null;
    nextSupplierId: string | null;
    nextVehicleId: string | null;
};

export type CourierWorkReassignResult = {
    changedDeliveryIds: string[];
};
