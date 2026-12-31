import React from "react";
import {fireEvent, render, screen, waitFor} from "@testing-library/react";
import {MemoryRouter, Route, Routes} from "react-router-dom";
import ShipmentEditService from "../../hooks/ShipmentEditService";
import pl from "../../i18n/translate";
import {ShipmentStatusDto, shipmentStatuses} from "../Shipment/dto/ShipmentDto";
import ShipmentTrackingApplication from "./ShipmentTrackingApplication";
import {trackingStageOf} from "./model/trackingStage";

jest.mock("../../hooks/ShipmentEditService", () => ({
    __esModule: true,
    default: {getShipment: jest.fn()},
}));

const mockedService = ShipmentEditService as jest.Mocked<typeof ShipmentEditService>;
const translations = pl.shipmentTracking;

const shipmentInStatus = (status: ShipmentStatusDto, reroutable = false) => mockedService.getShipment.mockResolvedValue({
    data: {trackingNumber: "TRK-001", status, reroutable, maskedEmail: "j***@example.com"},
    status: 200,
});

const renderPage = (path = "/track/TRK-001") => render(
    <MemoryRouter initialEntries={[path]}>
        <Routes>
            <Route path="/track" element={<ShipmentTrackingApplication/>}/>
            <Route path="/track/:trackingNumber" element={<ShipmentTrackingApplication/>}/>
        </Routes>
    </MemoryRouter>
);

describe("ShipmentTrackingApplication", () => {
    beforeEach(() => jest.clearAllMocks());

    it("tracks the shipment entered by the client", async () => {
        shipmentInStatus("SENT");
        renderPage("/track");
        expect(mockedService.getShipment).not.toHaveBeenCalled();

        fireEvent.change(screen.getByLabelText(translations.lookup.trackingNumber), {target: {value: " TRK-001 "}});
        fireEvent.click(screen.getByRole("button", {name: translations.lookup.submit}));

        expect(await screen.findByText(translations.descriptions.SENT)).toBeInTheDocument();
        expect(mockedService.getShipment).toHaveBeenCalledWith("TRK-001");
    });

    it("marks the current stage and does not reveal the sender e-mail", async () => {
        shipmentInStatus("OUT_FOR_DELIVERY");
        renderPage();

        const stage = (await screen.findByText(translations.stages.OUT_FOR_DELIVERY)).closest("li");
        expect(stage).toHaveAttribute("aria-current", "step");
        expect(screen.queryByText(/example\.com/)).not.toBeInTheDocument();
        expect(screen.queryByRole("link", {name: translations.editData})).not.toBeInTheDocument();
    });

    it("explains the status instead of the progress when the shipment left the usual path", async () => {
        shipmentInStatus("LOST");
        renderPage();

        expect(await screen.findByText(translations.descriptions.LOST)).toBeInTheDocument();
        expect(screen.queryByRole("list")).not.toBeInTheDocument();
    });

    it("leads to the data change while the shipment can still be edited", async () => {
        shipmentInStatus("CREATED", true);
        renderPage();

        expect(await screen.findByRole("link", {name: translations.editData})).toHaveAttribute("href", "/shipment-edit/TRK-001");
    });

    it("explains why the unavailable actions cannot be used yet", async () => {
        shipmentInStatus("OUT_FOR_DELIVERY");
        renderPage();

        expect(await screen.findByRole("button", {name: translations.editData})).toBeDisabled();
        expect(screen.getByText(translations.editUnavailable)).toBeInTheDocument();
        expect(screen.getByRole("button", {name: translations.requestReturn})).toBeDisabled();
        expect(screen.getByText(translations.returnUnavailable)).toBeInTheDocument();
    });

    it("leads to the return request for a delivered shipment", async () => {
        shipmentInStatus("DELIVERY");
        renderPage();

        expect(await screen.findByRole("link", {name: translations.requestReturn})).toHaveAttribute("href", "/return-request");
    });

    it("does not lead to the return request for an undeliverable shipment", async () => {
        shipmentInStatus("UNDELIVERABLE");
        renderPage();

        expect(await screen.findByText(translations.descriptions.UNDELIVERABLE)).toBeInTheDocument();
        expect(screen.queryByRole("link", {name: translations.requestReturn})).not.toBeInTheDocument();
    });

    it("hides the history when the system does not provide it", async () => {
        shipmentInStatus("SENT");
        renderPage();

        await screen.findByText(translations.descriptions.SENT);
        expect(screen.queryByText(translations.history)).not.toBeInTheDocument();
    });

    it.each([
        [404, translations.errors.notFound],
        [429, translations.errors.tooManyRequests],
        [500, translations.errors.generic],
    ])("explains error %s", async (status, message) => {
        mockedService.getShipment.mockRejectedValue({status, message: "Backend request failed"});
        renderPage();

        expect(await screen.findByText(message)).toBeInTheDocument();
    });

    it("repeats the lookup when the same number is submitted again", async () => {
        mockedService.getShipment.mockRejectedValueOnce({status: 500, message: "Backend request failed"});
        renderPage();
        await screen.findByText(translations.errors.generic);

        shipmentInStatus("SENT");
        fireEvent.click(screen.getByRole("button", {name: translations.lookup.submit}));

        expect(await screen.findByText(translations.descriptions.SENT)).toBeInTheDocument();
        await waitFor(() => expect(screen.queryByText(translations.errors.generic)).not.toBeInTheDocument());
    });
});

describe("trackingStageOf", () => {
    it("keeps the shipment on its way when it is accepted in the next department", () => {
        expect(trackingStageOf("ACCEPTED")).toBe(trackingStageOf("SENT"));
    });

    it("has a client description for every status", () => {
        [...shipmentStatuses, "UNDELIVERABLE" as const].forEach((status) => (
            expect(translations.descriptions[status]).toBeTruthy()
        ));
    });
});
