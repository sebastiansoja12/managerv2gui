import {TrackedShipment} from "./trackedShipment";

const demoShipment: TrackedShipment = {
    trackingNumber: "123",
    status: "OUT_FOR_DELIVERY",
    reroutable: false,
    maskedEmail: null,
    history: [
        {status: "CREATED", occurredAt: "2026-12-22T11:20:00", city: "Gdańsk"},
        {status: "COLLECTED", occurredAt: "2026-12-22T16:05:00", city: "Gdańsk"},
        {status: "SENT", occurredAt: "2026-12-22T19:30:00", city: "Gdańsk"},
        {status: "ACCEPTED", occurredAt: "2026-12-23T03:15:00", city: "Łódź"},
        {status: "SENT", occurredAt: "2026-12-23T15:50:00", city: "Łódź"},
        {status: "ACCEPTED", occurredAt: "2026-12-23T21:40:00", city: "Katowice"},
        {status: "OUT_FOR_DELIVERY", occurredAt: "2026-12-24T08:10:00", city: "Katowice"},
    ],
};

// Preview data for `npm start` only; production builds always ask the backend.
export const findDemoShipment = (trackingNumber: string): TrackedShipment | null => (
    process.env.NODE_ENV === "development" && trackingNumber === demoShipment.trackingNumber ? demoShipment : null
);
