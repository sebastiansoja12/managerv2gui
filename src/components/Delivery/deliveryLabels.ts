import Department from "../../class/depots/Department";
import pl from "../../i18n/translate";
import {DeliveryAttemptResult, DeliveryCancelReason, DeliveryLocationType, DeliveryMethod,
    DeliveryRelation, DeliveryStatus, DeliveryStep, DeliveryStepStatus, DeliveryTarget, DeliveryTargetType, PickupMethod} from "./model/Delivery";

export const deliveryStatusLabel = (status: DeliveryStatus) => pl.deliveries.status[status];

export const deliveryCancelReasonLabel = (reason: DeliveryCancelReason) => pl.deliveries.cancelReason[reason];

export const deliveryStepStatusLabel = (status: DeliveryStepStatus) => pl.deliveries.stepStatus[status];

export const deliveryAttemptResultLabel = (result: DeliveryAttemptResult) => pl.deliveries.attemptResult[result];

export const deliveryLocationLabel = (type: DeliveryLocationType) => pl.deliveries.location[type];

export const deliveryRelationLabel = ({type, earlierDeliveryId}: DeliveryRelation, deliveryId: string) => {
    const labels = pl.deliveries.details.relation;
    const isEarlier = earlierDeliveryId === deliveryId;
    if (type === "CONSOLIDATION") {
        return isEarlier ? labels.REPLACED_BY : labels.REPLACES;
    }
    if (type === "CONTINUATION") {
        return isEarlier ? labels.CONTINUED_BY : labels.CONTINUES;
    }
    return isEarlier ? labels.DERIVED : labels.SOURCE;
};

export const deliveryTargetTypeLabel = (type: DeliveryTargetType) => pl.deliveries.target[type];

export const deliveryMethodLabel = (method: DeliveryMethod | null) =>
    method ? pl.deliveries.method[method] : pl.common.dash;

export const pickupMethodLabel = (method: PickupMethod) => pl.shipments.pickupMethod[method];

export const handoverPlaceLabel = (place: string) =>
    pl.deliveries.handoverPlace[place as keyof typeof pl.deliveries.handoverPlace] || place;

export const departmentCodeLabel = (departments: Department[], departmentId?: string | null) => departmentId
    ? departments.find((department) => String(department.departmentId) === departmentId)?.departmentCode?.value
        || departmentId
    : pl.common.dash;

export const formatDeliveryDateTime = (value?: string | null) => {
    if (!value) {
        return pl.common.dash;
    }
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? value
        : date.toLocaleString(pl.common.locale, {
            day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
        });
};

export const deliveryStatusTone = (status: DeliveryStatus) => ({
    CREATED: "neutral",
    IN_PROGRESS: "warning",
    CLOSED: "success",
    CANCELED: "danger",
}[status]);

export const deliveryStepTone = (status: DeliveryStepStatus | null) => {
    if (status === "DELIVERED") {
        return "success";
    }
    if (status === "ATTEMPT_FAILED") {
        return "danger";
    }
    return status === "OUT_FOR_DELIVERY" ? "warning" : "neutral";
};

export const isDeliveryActive = (status: DeliveryStatus) => status === "CREATED" || status === "IN_PROGRESS";

export const deliveryTargetPath = (target: DeliveryTarget) =>
    target.type === "PALLET" ? `/pallets/by-id/${encodeURIComponent(target.id)}` : null;

export const deliveryPath = (deliveryId: string) => `/deliveries/${encodeURIComponent(deliveryId)}`;

export const sortSteps = (steps: DeliveryStep[]) =>
    [...steps].sort((left, right) => left.stepNumber - right.stepNumber);

export const failedAttempts = (steps: DeliveryStep[]) =>
    steps.filter((step) => step.status === "ATTEMPT_FAILED").length;
