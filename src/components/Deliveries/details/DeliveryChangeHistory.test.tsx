import React from "react";
import {render, screen} from "@testing-library/react";
import pl from "../../../i18n/translate";
import {CourierDto} from "../../Couriers/dto/CourierDto";
import {DeliveryHistoryEntry} from "../model/Delivery";
import DeliveryChangeHistory from "./DeliveryChangeHistory";

jest.mock("./useDeliveryPeople", () => ({
    useDeliveryPeople: () => ({userName: (userId?: string | null) => userId || "-"}),
}));

const couriers = [
    {supplierId: 3, supplierCode: {value: "KUR-03"}, firstName: "Adam", lastName: "Nowak"},
    {supplierId: 4, supplierCode: {value: "KUR-04"}, firstName: "Ewa", lastName: "Kowalska"},
] as unknown as CourierDto[];

const entry = (overrides: Partial<DeliveryHistoryEntry> = {}): DeliveryHistoryEntry => ({
    eventType: "CREATED",
    occurredAt: "2026-12-27T08:00:00",
    userId: "1",
    deliveryStatus: "DEPOT",
    lifecycleStatus: "CREATED",
    originDepartmentId: null,
    destinationDepartmentId: null,
    pickupMethod: null,
    method: "COURIER",
    pickupPointId: null,
    deliveryPickupPointId: null,
    supplierId: "3",
    vehicleId: null,
    signatureRequired: false,
    instructions: null,
    plannedAt: null,
    stepCount: 0,
    collectedBy: null,
    ...overrides,
});

const collection = {supplierId: "4", vehicleId: null, collectedAt: "2026-12-27T09:00:00"};

const renderHistory = (history: DeliveryHistoryEntry[]) => render(
    <DeliveryChangeHistory history={history} departments={[]} couriers={couriers} pickupPoints={{}}/>,
);

describe("DeliveryChangeHistory", () => {
    it("shows the collecting courier without a change of the assigned courier", () => {
        renderHistory([
            entry(),
            entry({eventType: "MODIFIED", occurredAt: "2026-12-27T09:00:00", collectedBy: collection}),
        ]);

        expect(screen.getByText("Odebrał").nextSibling).toHaveTextContent(`${pl.common.dash} → Ewa Kowalska (KUR-04)`);
        expect(screen.queryByText(pl.deliveries.supplierLabel)).not.toBeInTheDocument();
    });

    it("shows no collection change for entries saved before the field existed", () => {
        renderHistory([
            entry({collectedBy: undefined}),
            entry({eventType: "MODIFIED", occurredAt: "2026-12-27T09:00:00", stepCount: 1}),
        ]);

        expect(screen.queryByText("Odebrał")).not.toBeInTheDocument();
    });
});
