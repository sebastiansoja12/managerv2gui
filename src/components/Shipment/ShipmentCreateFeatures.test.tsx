import React from "react";
import {fireEvent, render, screen, waitFor} from "@testing-library/react";
import {MemoryRouter} from "react-router-dom";
import ShipmentService from "../../hooks/ShipmentService";
import ShipmentCreate from "./ShipmentCreate";
import pl from "../../i18n/translate";
import {OperatorCapabilitiesContext} from "../AppShell/OperatorCapabilitiesContext";
import {Feature} from "../Operators/model/Operator";

jest.mock("../../hooks/ShipmentService", () => ({
    __esModule: true,
    default: {create: jest.fn()},
}));

jest.mock("../../hooks/PickupPointService", () => ({
    __esModule: true,
    default: {findEligible: jest.fn()},
}));

const renderWithFeatures = (features: Feature[]) => render(
    <OperatorCapabilitiesContext.Provider value={{returnsStatus: "unavailable", paymentsStatus: "unavailable", features}}>
        <MemoryRouter><ShipmentCreate /></MemoryRouter>
    </OperatorCapabilitiesContext.Provider>,
);

const optionsOf = (label: string) => {
    fireEvent.click(screen.getByRole("combobox", {name: label}));
    const options = screen.getAllByRole("option").map((option) => (option.textContent || "").replace("✓", "").trim());
    fireEvent.click(screen.getAllByRole("option")[0]);
    return options;
};

beforeEach(() => {
    jest.clearAllMocks();
    (ShipmentService.create as jest.Mock).mockReturnValue(new Promise(() => undefined));
});

describe("shipment create respects operator features", () => {
    it("hides locker, pickup point, express and insurance options when they are disabled", () => {
        renderWithFeatures(["DOMESTIC_SHIPPING", "HOME_DELIVERY"]);

        const deliveryOptions = optionsOf(pl.shipments.form.fields.deliveryMethod);
        expect(deliveryOptions).toContain(pl.shipments.deliveryMethod.COURIER);
        expect(deliveryOptions).not.toContain(pl.shipments.deliveryMethod.LOCKER);
        expect(deliveryOptions).not.toContain(pl.shipments.deliveryMethod.PICKUP_POINT);
        expect(optionsOf(pl.shipments.form.fields.serviceLevel)).not.toContain(pl.shipments.serviceLevel.EXPRESS);
        expect(screen.queryByLabelText(pl.shipments.form.fields.declaredValue)).not.toBeInTheDocument();
    });

    it("switches the default delivery method when home delivery is disabled", async () => {
        renderWithFeatures(["DOMESTIC_SHIPPING", "PARCEL_LOCKERS"]);

        await waitFor(() => expect(screen.getByRole("combobox", {name: pl.shipments.form.fields.deliveryMethod}))
            .toHaveTextContent(pl.shipments.deliveryMethod.LOCKER));
    });

    it("keeps every option when features are not loaded", () => {
        render(<MemoryRouter><ShipmentCreate /></MemoryRouter>);

        expect(optionsOf(pl.shipments.form.fields.deliveryMethod)).toContain(pl.shipments.deliveryMethod.LOCKER);
        expect(screen.getByLabelText(pl.shipments.form.fields.declaredValue)).toBeInTheDocument();
    });
});
