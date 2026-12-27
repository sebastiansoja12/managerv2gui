export type SignatureMethod = "DIGITAL" | "HANDWRITTEN" | "BIOMETRIC" | "NONE";

export type DeliverySignature = {
    signatureId: string;
    signerName: string;
    signedAt: string;
    signatureMethod: SignatureMethod;
    documentReference: string | null;
    signature: string;
};

export type DeliveryStep = {
    stepNumber: number;
    attemptedAt: string;
    outcome: string;
    deliveryStatus: string | null;
    userId: string | null;
    departmentId: string | null;
    supplierId: string | null;
    vehicleId: string | null;
    signatureId: string | null;
    comment: string | null;
    commentCode?: string | null;
    failureReason: string | null;
    handoverPlace?: string | null;
    handoverReceivedBy?: string | null;
    handoverNote?: string | null;
};

export type Delivery = {
    id: string;
    targetType: string;
    targetId: string;
    shipmentId: string | null;
    trackingNumber?: string | null;
    type: string;
    deliveryStatus: string | null;
    lifecycleStatus: string;
    originDepartmentId: string | null;
    destinationDepartmentId: string | null;
    currentDepartmentId: string | null;
    pickupMethod: string | null;
    method: string | null;
    pickupPointId: string | null;
    deliveryPickupPointId: string | null;
    supplierId: string | null;
    vehicleId: string | null;
    signatureRequired: boolean | null;
    instructions: string | null;
    createdAt: string;
    plannedAt: string | null;
    deliveredAt: string | null;
    attemptLimit: number;
    steps: DeliveryStep[];
    collectedBy?: DeliveryCollection | null;
};

export type DeliveryRelation = {
    relation: "SOURCE" | "DERIVED" | "REPLACED_BY" | "REPLACES" | "CONTINUES" | "CONTINUED_BY";
    delivery: Delivery;
};

export type DeliveryCollection = {supplierId: string; vehicleId: string | null; collectedAt: string};

export type DeliveryHistoryEntry = {
    eventType: "CREATED" | "MODIFIED" | "ATTEMPT_RECORDED" | "COMPLETED" | "CANCELED";
    occurredAt: string;
    userId: string | null;
    deliveryStatus: string | null;
    lifecycleStatus: string;
    originDepartmentId: string | null;
    destinationDepartmentId: string | null;
    pickupMethod: string | null;
    method: string | null;
    pickupPointId: string | null;
    deliveryPickupPointId: string | null;
    supplierId: string | null;
    vehicleId: string | null;
    signatureRequired: boolean | null;
    instructions: string | null;
    plannedAt: string | null;
    stepCount: number;
    collectedBy?: DeliveryCollection | null;
};

export type DeliveryListItem = {
    id: string;
    shipmentId: string | null;
    trackingNumber?: string | null;
    targetType: string;
    targetId: string;
    type: string;
    deliveryStatus: string | null;
    lifecycleStatus: string;
    originDepartmentId: string | null;
    destinationDepartmentId: string | null;
    method: string | null;
    stepCount: number;
    createdAt: string;
    deliveredAt: string | null;
    supplierId?: string | null;
    lastStepStatus?: string | null;
};

export type CourierWorkState = "TO_DO" | "FAILED" | "COMPLETED";

export type CourierWorkReassignRequest = {
    deliveryIds: string[];
    currentSupplierId: string | null;
    nextSupplierId: string | null;
    nextVehicleId: string | null;
};

export type CourierWorkReassignResult = {
    changedDeliveryIds: string[];
};

export type CourierWorkSummary = {
    supplierId: string | null;
    toDo: number;
    failed: number;
    completed: number;
};

export type DeliveryListPage = {
    items: DeliveryListItem[];
    page: number;
    size: number;
    hasNext: boolean;
};

export type DeliveryRouteRequest = {
    originDepartmentId: number | null;
    destinationDepartmentId: number | null;
    pickupMethod: string | null;
    pickupPointId: string | null;
    deliveryPickupPointId: string | null;
};

export type DeliveryConditionsRequest = {
    method: string;
    signatureRequired: boolean;
    instructions: string | null;
    plannedAt: string | null;
};

export type DeliveryCarrierRequest = {
    supplierId: string | null;
    vehicleId: string | null;
};

export type DeliverySortField =
    "CREATED" | "DELIVERED_AT" | "SHIPMENT" | "TARGET" | "TYPE" | "DELIVERY_STATUS" | "LIFECYCLE_STATUS" | "METHOD"
    | "STEP_COUNT";

export type DeliveryQueryFilter = {
    shipmentIds?: string[];
    text?: string;
    lifecycleStatuses?: string[];
    hideCanceled?: boolean;
    hideCompleted?: boolean;
    deliveryStatuses?: string[];
    type?: string;
    targetType?: string;
    method?: string;
    departmentId?: string;
    missingDestination?: boolean;
    createdFrom?: string;
    createdTo?: string;
    sort?: DeliverySortField;
    direction?: "asc" | "desc";
};
