import {DeliveryStatus, DeliveryStep, DeliveryStepStatus} from "../model/Delivery";
import {deliveryStages, deliveryStageState} from "./deliveryStages";

const step = (status: DeliveryStepStatus, index: number): DeliveryStep => ({
    stepNumber: index + 1, status, location: null, attemptResult: null, occurredAt: "2026-12-29T10:00:00",
    userId: null, carrier: null, comment: null, signatureId: null, handoverReceipt: null,
});

const states = (status: DeliveryStatus, ...steps: DeliveryStepStatus[]) =>
    deliveryStages.map((stage) => deliveryStageState({status, steps: steps.map(step)}, stage));

describe("delivery progress", () => {
    it("leaves a skipped stage pending", () => {
        expect(states("IN_PROGRESS", "CREATED", "ACCEPTED")).toEqual(["done", "pending", "current", "pending", "pending"]);
    });

    it("shows a failed attempt as out for delivery", () => {
        expect(states("IN_PROGRESS", "CREATED", "COLLECTED", "ACCEPTED", "OUT_FOR_DELIVERY", "ATTEMPT_FAILED"))
            .toEqual(["done", "done", "done", "current", "pending"]);
    });

    it("goes back to the department after a failed attempt", () => {
        expect(states("IN_PROGRESS", "CREATED", "ACCEPTED", "OUT_FOR_DELIVERY", "ATTEMPT_FAILED", "ACCEPTED"))
            .toEqual(["done", "pending", "current", "done", "pending"]);
    });

    it("marks the last reached stage of a canceled delivery", () => {
        expect(states("CANCELED", "CREATED")).toEqual(["canceled", "pending", "pending", "pending", "pending"]);
    });

    it("finishes a closed delivery", () => {
        expect(states("CLOSED", "CREATED", "COLLECTED", "ACCEPTED", "OUT_FOR_DELIVERY", "DELIVERED"))
            .toEqual(["done", "done", "done", "done", "done"]);
    });
});
