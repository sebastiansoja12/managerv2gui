import {ShipmentStatusDto} from "../../Shipment/dto/ShipmentDto";

export const trackingStages = ["REGISTERED", "COLLECTED", "IN_TRANSIT", "OUT_FOR_DELIVERY", "DELIVERED"] as const;

export type TrackingStage = typeof trackingStages[number];

// ACCEPTED and SENT alternate in every department on the way, so the client sees them as one stage.
const stageByStatus: Partial<Record<ShipmentStatusDto, TrackingStage>> = {
    PLANNED: "REGISTERED",
    CREATED: "REGISTERED",
    PREPARED: "REGISTERED",
    COLLECTED: "COLLECTED",
    ACCEPTED: "IN_TRANSIT",
    SENT: "IN_TRANSIT",
    OUT_FOR_DELIVERY: "OUT_FOR_DELIVERY",
    HANDOVER: "DELIVERED",
    DELIVERY: "DELIVERED",
};

export const trackingStageOf = (status: ShipmentStatusDto): TrackingStage | null => stageByStatus[status] || null;
