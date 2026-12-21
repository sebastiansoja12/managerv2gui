import React from "react";
import {render, screen} from "@testing-library/react";
import pl from "../../../i18n/translate";
import DeliveryStepCard from "./DeliveryStepCard";
import {DeliveryStep} from "../model/Delivery";

jest.mock("../../../hooks/UserManagementService", () => ({
    __esModule: true,
    default: {getAll: () => Promise.resolve({data: []})},
}));
jest.mock("../../../hooks/CourierService", () => ({
    __esModule: true,
    default: {getAll: () => Promise.resolve({data: []})},
}));

const step = (overrides: Partial<DeliveryStep>): DeliveryStep => ({
    stepNumber: 2, attemptedAt: "2026-12-20T10:00:00", outcome: "SUCCEEDED", deliveryStatus: "DELIVERED",
    userId: null, departmentId: null, supplierId: null, vehicleId: null, signatureId: null, comment: null,
    failureReason: null, ...overrides,
});

const renderStep = (deliveryStep: DeliveryStep) => render(
    <ul>
        <DeliveryStepCard step={deliveryStep} departments={[]} couriers={[]} active={false} busy={false}
                          onAction={jest.fn()}/>
    </ul>);

test("shows which neighbour received the shipment and the courier's note", async () => {
    renderStep(step({handoverPlace: "NEIGHBOUR", handoverReceivedBy: "Ewa Sąsiadka", handoverNote: "nr 5"}));

    expect(await screen.findByText(`${pl.deliveries.handoverPlaceLabel}: ${pl.deliveries.handoverPlace.NEIGHBOUR}`))
        .toBeInTheDocument();
    expect(screen.getByText(`${pl.deliveries.handoverReceivedByLabel}: Ewa Sąsiadka`)).toBeInTheDocument();
    expect(screen.getByText(`${pl.deliveries.handoverNoteLabel}: nr 5`)).toBeInTheDocument();
});

test("leaves out who received the shipment when nobody did", async () => {
    renderStep(step({handoverPlace: "SAFE_PLACE", handoverNote: "za furtką"}));

    expect(await screen.findByText(`${pl.deliveries.handoverNoteLabel}: za furtką`)).toBeInTheDocument();
    expect(screen.queryByText(new RegExp(pl.deliveries.handoverReceivedByLabel))).not.toBeInTheDocument();
});
