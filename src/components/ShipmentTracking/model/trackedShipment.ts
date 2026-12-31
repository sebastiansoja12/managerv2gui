import {ShipmentStatusDto} from "../../Shipment/dto/ShipmentDto";
import {ShipmentEditSummary} from "../../ShipmentEdit/dto/ShipmentEdit";

export type TrackingEvent = {
    status: ShipmentStatusDto;
    occurredAt: string;
    city: string;
};

// The backend does not expose the history to clients yet, so only the demo shipment has it.
export type TrackedShipment = ShipmentEditSummary & {
    history?: TrackingEvent[];
};

export const isReturnable = (shipment: TrackedShipment) => shipment.status === "DELIVERY";
