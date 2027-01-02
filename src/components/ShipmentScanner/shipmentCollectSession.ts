import {IntakeSource, PendingShipment} from "./model/ShipmentCollect";

const STORAGE_PREFIX = "manager.shipmentCollect.";

export type ShipmentCollectSession = {
    pendingShipments: PendingShipment[];
    intakeSource: IntakeSource;
    courierCode: string;
};

const emptySession: ShipmentCollectSession = {pendingShipments: [], intakeSource: "COURIER", courierCode: ""};

export const readShipmentCollectSession = (userId: string | number): ShipmentCollectSession => {
    try {
        const storedValue = window.sessionStorage.getItem(`${STORAGE_PREFIX}${userId}`);
        if (!storedValue) {
            return emptySession;
        }
        const parsed = JSON.parse(storedValue) as Partial<ShipmentCollectSession>;
        return {
            pendingShipments: Array.isArray(parsed.pendingShipments) ? parsed.pendingShipments : [],
            intakeSource: parsed.intakeSource === "DEPARTMENT" ? "DEPARTMENT" : "COURIER",
            courierCode: typeof parsed.courierCode === "string" ? parsed.courierCode : "",
        };
    } catch (error) {
        return emptySession;
    }
};

export const saveShipmentCollectSession = (userId: string | number, session: ShipmentCollectSession) => {
    try {
        window.sessionStorage.setItem(`${STORAGE_PREFIX}${userId}`, JSON.stringify(session));
    } catch (error) {
        // Storage can be unavailable; the list then lives only until the view is closed.
    }
};
