import pl from "../../i18n/translate";
import {DeliveryAttemptResult, DeliveryCancelReason, DeliveryLocationType, DeliveryMethod, DeliveryStatus,
    DeliveryStep, DeliveryStepStatus, DeliveryTarget, DeliveryTargetType} from "./model/Delivery";

export const deliveryStatusLabel = (status: DeliveryStatus) => pl.deliveryOverview.status[status];

export const deliveryCancelReasonLabel = (reason: DeliveryCancelReason) => pl.deliveryOverview.cancelReason[reason];

export const deliveryStepStatusLabel = (status: DeliveryStepStatus) => pl.deliveryOverview.stepStatus[status];

export const deliveryAttemptResultLabel = (result: DeliveryAttemptResult) => pl.deliveryOverview.attemptResult[result];

export const deliveryLocationLabel = (type: DeliveryLocationType) => pl.deliveryOverview.location[type];

export const deliveryTargetTypeLabel = (type: DeliveryTargetType) => pl.deliveries.target[type];

export const deliveryMethodLabel = (method: DeliveryMethod | null) =>
    method ? pl.deliveryOverview.method[method] : pl.common.dash;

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

export const deliveryOverviewPath = (deliveryId: string) => `/deliveries/overview/${encodeURIComponent(deliveryId)}`;

export const sortSteps = (steps: DeliveryStep[]) =>
    [...steps].sort((left, right) => left.stepNumber - right.stepNumber);

export const failedAttempts = (steps: DeliveryStep[]) =>
    steps.filter((step) => step.status === "ATTEMPT_FAILED").length;
