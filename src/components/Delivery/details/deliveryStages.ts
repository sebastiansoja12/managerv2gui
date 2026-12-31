import {sortSteps} from "../deliveryLabels";
import {Delivery, DeliveryStepStatus} from "../model/Delivery";

export const deliveryStages = ["CREATED", "COLLECTED", "ACCEPTED", "OUT_FOR_DELIVERY", "DELIVERED"] as const;

export type DeliveryStage = typeof deliveryStages[number];

export type DeliveryStageState = "done" | "current" | "canceled" | "pending";

export const stageOf = (status: DeliveryStepStatus): DeliveryStage | null => {
    if (status === "UNKNOWN") {
        return null;
    }
    return status === "ATTEMPT_FAILED" ? "OUT_FOR_DELIVERY" : status;
};

export const deliveryStageState = ({status, steps}: Pick<Delivery, "status" | "steps">, stage: DeliveryStage):
    DeliveryStageState => {
    const reached = sortSteps(steps).map((step) => stageOf(step.status)).filter(Boolean);
    if (!reached.includes(stage)) {
        return "pending";
    }
    if (reached[reached.length - 1] !== stage || status === "CLOSED") {
        return "done";
    }
    return status === "CANCELED" ? "canceled" : "current";
};
