export const deliveryStatuses = ["CREATED", "IN_PROGRESS", "CLOSED", "CANCELED"] as const;

export const deliveryStepStatuses = [
    "CREATED", "COLLECTED", "ACCEPTED", "OUT_FOR_DELIVERY", "ATTEMPT_FAILED", "DELIVERED", "UNKNOWN",
] as const;

export const deliveryAttemptResults = ["RECIPIENT_UNAVAILABLE", "REJECTED"] as const;

export const deliveryTargetTypes = ["SHIPMENT", "PALLET"] as const;

export const deliveryMethods = ["COURIER", "PICKUP_POINT", "LOCKER", "DEPARTMENT"] as const;

export const pickupMethods = ["DEPARTMENT", "COURIER", "PICKUP_POINT", "LOCKER"] as const;

export const deliveryKinds = ["NEW", "RETURN", "REDIRECT", "SPLIT"] as const;

export type DeliveryStatus = typeof deliveryStatuses[number];

export type DeliveryStepStatus = typeof deliveryStepStatuses[number];

export type DeliveryAttemptResult = typeof deliveryAttemptResults[number];

export type DeliveryTargetType = typeof deliveryTargetTypes[number];

export type DeliveryMethod = typeof deliveryMethods[number];

export type PickupMethod = typeof pickupMethods[number];

export type DeliveryKind = typeof deliveryKinds[number];

export type DeliveryCancelReason =
    "SHIPMENT_WITHDRAWN" | "REROUTED" | "REDIRECTED" | "RETURNED" | "CONSOLIDATED" | "PALLET_LOADING_REVERTED"
    | "MANUAL";

export type DeliveryLocationType = "SENDER" | "PICKUP_POINT" | "LOCKER" | "DEPARTMENT" | "COURIER" | "RECIPIENT";

export type DeliveryTarget = {
    type: DeliveryTargetType;
    id: string;
};

export type DeliveryEndpoint = {
    departmentId: string | null;
    method: DeliveryMethod | null;
    pickupPointId: string | null;
};

export type DeliveryCarrier = {
    supplierId: string;
    vehicleId: string | null;
};

export type DeliveryCollection = DeliveryCarrier & {
    collectedAt: string;
    releasedAt: string | null;
};

export type DeliveryConditions = {
    signatureRequired: boolean;
    instructions: string | null;
    plannedAt: string | null;
};

export type DeliveryLocation = {
    type: DeliveryLocationType;
    departmentId: string | null;
    pickupPointId: string | null;
};

export type HandoverReceipt = {
    handoverPlace: string | null;
    receivedBy: string | null;
    note: string | null;
};

export type DeliveryStep = {
    stepNumber: number;
    status: DeliveryStepStatus;
    location: DeliveryLocation | null;
    attemptResult: DeliveryAttemptResult | null;
    occurredAt: string;
    userId: string | null;
    carrier: DeliveryCarrier | null;
    comment: string | null;
    signatureId: string | null;
    handoverReceipt: HandoverReceipt | null;
};

export type Delivery = {
    id: string;
    target: DeliveryTarget;
    status: DeliveryStatus;
    cancelReason: DeliveryCancelReason | null;
    origin: DeliveryEndpoint;
    destination: DeliveryEndpoint;
    carrier: DeliveryCarrier | null;
    collectedBy: DeliveryCollection | null;
    currentDepartmentId: string | null;
    acceptedAt: string | null;
    conditions: DeliveryConditions | null;
    createdAt: string;
    closedAt: string | null;
    steps: DeliveryStep[];
};

export type DeliveryRelationType = "REDIRECT" | "RETURN" | "SPLIT" | "CONSOLIDATION" | "CONTINUATION";

export type DeliveryRelation = {
    earlierDeliveryId: string;
    laterDeliveryId: string;
    type: DeliveryRelationType;
    createdAt: string;
};

export type DeliveryListItem = {
    id: string;
    target: DeliveryTarget;
    status: DeliveryStatus;
    originDepartmentId: string | null;
    destinationDepartmentId: string | null;
    currentDepartmentId: string | null;
    method: DeliveryMethod | null;
    stepCount: number;
    createdAt: string;
    closedAt: string | null;
    supplierId: string | null;
    lastStepStatus: DeliveryStepStatus | null;
    attemptResult: DeliveryAttemptResult | null;
};

export type DeliveryListPage = {
    items: DeliveryListItem[];
    page: number;
    size: number;
    hasNext: boolean;
};

export type DeliverySortField =
    "CREATED" | "CLOSED_AT" | "TARGET" | "LAST_STEP_STATUS" | "STATUS" | "METHOD" | "STEP_COUNT";

export type DeliverySort = {
    field: DeliverySortField;
    direction: "asc" | "desc";
};

export type DeliveryFilter = {
    text?: string;
    statuses?: DeliveryStatus[];
    hideCanceled?: boolean;
    hideClosed?: boolean;
    lastStepStatuses?: DeliveryStepStatus[];
    attemptResults?: DeliveryAttemptResult[];
    targetType?: DeliveryTargetType;
    method?: DeliveryMethod;
    departmentId?: string;
    currentDepartmentId?: string;
    missingDestination?: boolean;
    createdFrom?: string;
    createdTo?: string;
};

type ValueId<T> = {
    value: T;
};

export type CreateDeliveryRequest = {
    target: DeliveryTarget;
    originDepartmentId: ValueId<number>;
    pickupMethod: PickupMethod;
    originPickupPointId: ValueId<string> | null;
    destinationDepartmentId: ValueId<number>;
    deliveryMethod: DeliveryMethod;
    destinationPickupPointId: ValueId<string> | null;
    signatureRequired: boolean;
};

export type DeliveryCarrierRequest = {
    supplierId: ValueId<string>;
    vehicleId: ValueId<string> | null;
};

type EndpointRequest<T> = {
    departmentId: ValueId<number> | null;
    method: T;
    pickupPointId: ValueId<string> | null;
};

export type DeliveryPlanRequest = {
    origin: EndpointRequest<PickupMethod | null>;
    destination: EndpointRequest<DeliveryMethod | null>;
    conditions: DeliveryConditions;
};

export type DeriveDeliveryRequest = {
    target: DeliveryTarget;
    source: DeliveryTarget;
    derivationType: Exclude<DeliveryKind, "NEW">;
    destinationDepartmentId: ValueId<number> | null;
    signatureRequired: boolean;
};
