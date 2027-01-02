import React from "react";
import {fireEvent, render, screen, waitFor, within} from "@testing-library/react";
import {MemoryRouter, Route, Routes} from "react-router-dom";
import {isPathAllowedForProfile} from "../../config/operationalProfile";
import CarrierService from "../../hooks/CarrierService";
import CourierService from "../../hooks/CourierService";
import DeliveryService from "../../hooks/DeliveryService";
import DepartmentService from "../../hooks/DepartmentService";
import PickupPointService from "../../hooks/PickupPointService";
import pl from "../../i18n/translate";
import {getTabTitle} from "../AppShell/tabConfig";
import DeliveryDetails from "./DeliveryDetails";
import DeliveryList from "./DeliveryList";
import {Delivery, DeliveryListItem} from "./model/Delivery";

jest.mock("../../hooks/DeliveryService", () => ({__esModule: true, default: {query: jest.fn(), get: jest.fn(),
    getRelations: jest.fn(),
    assignCarrier: jest.fn(), unassignCarrier: jest.fn(), changePlan: jest.fn()}}));
jest.mock("../../hooks/CourierService", () => ({__esModule: true, default: {getAll: jest.fn()}}));
jest.mock("../../hooks/DepartmentService", () => ({__esModule: true, default: {getAll: jest.fn()}}));
jest.mock("../../hooks/CarrierService", () => ({__esModule: true, default: {findAll: jest.fn()}}));
jest.mock("../../hooks/PickupPointService", () => ({__esModule: true, default: {getById: jest.fn()}}));
jest.mock("../../api/errorMessage", () => ({getBackendErrorMessage: (error: Error) => error.message}));
jest.mock("../AuditLog/AuditLogTimeline", () => ({__esModule: true, default: () => null}));
jest.mock("./useDeliveryPeople", () => ({
    useDeliveryPeople: () => ({
        userName: (id?: string | null) => id ? `user-${id}` : "-",
        courierCode: (id?: string | null) => id ? `courier-${id}` : "-",
    }),
}));

const service = DeliveryService as jest.Mocked<typeof DeliveryService>;

const item: DeliveryListItem = {
    id: "6ce57331-8ef7-4a81-bf0f-14baa23231ad",
    target: {type: "PALLET", id: "PAL-1"},
    status: "IN_PROGRESS",
    originDepartmentId: "3",
    destinationDepartmentId: null,
    currentDepartmentId: "5",
    method: "DEPARTMENT",
    stepCount: 4,
    createdAt: "2026-12-29T08:00:00",
    closedAt: null,
    supplierId: "30",
    lastStepStatus: "ATTEMPT_FAILED",
    attemptResult: "REJECTED",
};

const delivery: Delivery = {
    id: item.id,
    target: {type: "SHIPMENT", id: "9223372036854775001"},
    status: "CANCELED",
    cancelReason: "REDIRECTED",
    origin: {departmentId: "3", method: "COURIER", pickupPointId: null},
    destination: {departmentId: "5", method: "PICKUP_POINT", pickupPointId: "point-1"},
    carrier: {supplierId: "30", vehicleId: null},
    collectedBy: null,
    currentDepartmentId: "3",
    acceptedAt: null,
    conditions: {signatureRequired: true, instructions: "Ring twice", plannedAt: null},
    createdAt: "2026-12-29T08:00:00",
    closedAt: "2026-12-29T12:00:00",
    steps: [
        {stepNumber: 2, status: "ATTEMPT_FAILED", location: {type: "RECIPIENT", departmentId: "5", pickupPointId: null},
            attemptResult: "RECIPIENT_UNAVAILABLE", occurredAt: "2026-12-29T11:00:00", userId: "7",
            carrier: {supplierId: "30", vehicleId: null}, comment: "Nobody home", signatureId: null, handoverReceipt: null},
        {stepNumber: 1, status: "CREATED", location: {type: "SENDER", departmentId: "3", pickupPointId: null},
            attemptResult: null, occurredAt: "2026-12-29T08:00:00", userId: null, carrier: null, comment: null,
            signatureId: null, handoverReceipt: null},
    ],
};

const renderAt = (path: string) => render(
    <MemoryRouter initialEntries={[path]}>
        <Routes>
            <Route path="/deliveries" element={<DeliveryList/>}/>
            <Route path="/deliveries/incomplete" element={<DeliveryList incomplete/>}/>
            <Route path="/deliveries/:deliveryId" element={<DeliveryDetails/>}/>
        </Routes>
    </MemoryRouter>);

const mockPage = (items: DeliveryListItem[], hasNext = false) =>
    service.query.mockResolvedValue({status: 200, data: {items, page: 0, size: 25, hasNext}});

beforeEach(() => {
    jest.clearAllMocks();
    (DepartmentService.getAll as jest.Mock).mockResolvedValue({data: [
        {departmentId: 3, departmentCode: {value: "KT1"}}, {departmentId: 5, departmentCode: {value: "WAW1"}}]});
    (CarrierService.findAll as jest.Mock).mockResolvedValue({data: []});
    (PickupPointService.getById as jest.Mock).mockRejectedValue(new Error("missing"));
    service.get.mockResolvedValue({status: 200, data: delivery});
    service.getRelations.mockResolvedValue({status: 200, data: []});
});

describe("delivery list", () => {
    it("shows the new status, last step and attempt result", async () => {
        mockPage([item]);
        renderAt("/deliveries");

        const row = await screen.findByRole("row", {name: /PAL-1/});
        expect(within(row).getByText(pl.deliveries.status.IN_PROGRESS)).toBeInTheDocument();
        expect(within(row).getByText(pl.deliveries.stepStatus.ATTEMPT_FAILED)).toBeInTheDocument();
        expect(within(row).getByText(pl.deliveries.attemptResult.REJECTED)).toBeInTheDocument();
        expect(within(row).getByText(pl.deliveries.destinationNotDetermined)).toBeInTheDocument();
        expect(await within(row).findByText("WAW1")).toBeInTheDocument();
    });

    it("filters by status and returns to the first page", async () => {
        mockPage([item], true);
        renderAt("/deliveries");
        await screen.findByText("PAL-1");
        fireEvent.click(screen.getByRole("button", {name: pl.deliveries.next}));
        await waitFor(() => expect(service.query.mock.calls.at(-1)?.[0]).toBe(1));

        fireEvent.click(screen.getByRole("button", {name: pl.deliveries.status.CANCELED}));

        await waitFor(() => expect(service.query).toHaveBeenLastCalledWith(0, 25,
            expect.objectContaining({statuses: ["CANCELED"], hideCanceled: false}), {field: "CREATED", direction: "desc"}));
        await screen.findByText("PAL-1");
    });

    it("searches by the entered text", async () => {
        mockPage([item]);
        renderAt("/deliveries");
        await screen.findByText("PAL-1");
        fireEvent.change(screen.getByLabelText(pl.deliveries.filters.text), {target: {value: " PAL "}});

        await waitFor(() => expect(service.query).toHaveBeenLastCalledWith(0, 25,
            expect.objectContaining({text: "PAL"}), expect.anything()));
    });

    it("sorts by a column", async () => {
        mockPage([item]);
        renderAt("/deliveries");
        fireEvent.click(await screen.findByRole("button", {name: pl.deliveries.columns.target}));

        await waitFor(() => expect(service.query).toHaveBeenLastCalledWith(0, 25, expect.anything(),
            {field: "TARGET", direction: "asc"}));
        await screen.findByText("PAL-1");
    });

    it("shows the empty state", async () => {
        mockPage([]);
        renderAt("/deliveries");
        expect(await screen.findByText(pl.deliveries.empty)).toBeInTheDocument();
    });

    it("shows only open shipment deliveries without a destination on the incomplete view", async () => {
        mockPage([]);
        renderAt("/deliveries/incomplete");

        expect(await screen.findByText(pl.deliveries.incomplete.empty)).toBeInTheDocument();
        expect(screen.getByRole("heading", {name: pl.navigation.incompleteDeliveries})).toBeInTheDocument();
        expect(service.query).toHaveBeenCalledWith(0, 25, {hideCanceled: true, hideClosed: true,
            missingDestination: true, targetType: "SHIPMENT"}, expect.anything());
    });

    it("shows an error and retries", async () => {
        service.query.mockRejectedValueOnce(new Error("No data"));
        renderAt("/deliveries");
        expect(await screen.findByText("No data")).toBeInTheDocument();

        mockPage([item]);
        fireEvent.click(screen.getByRole("button", {name: pl.deliveries.retry}));
        expect(await screen.findByText("PAL-1")).toBeInTheDocument();
        expect(screen.queryByText("No data")).not.toBeInTheDocument();
    });

    it("opens the details from the row", async () => {
        mockPage([item]);
        renderAt("/deliveries");
        fireEvent.click(await screen.findByRole("link", {name: "PAL-1"}));

        expect(await screen.findByText(pl.deliveries.cancelReason.REDIRECTED)).toBeInTheDocument();
        expect(service.get).toHaveBeenCalledWith(item.id);
    });
});

describe("delivery details", () => {
    const plan = {
        origin: {departmentId: {value: 3}, method: "COURIER", pickupPointId: null},
        destination: {departmentId: {value: 5}, method: "PICKUP_POINT", pickupPointId: {value: "point-1"}},
        conditions: {signatureRequired: true, instructions: "Ring twice", plannedAt: null},
    };
    const openEdit = async (name: string) => {
        fireEvent.click(await screen.findByRole("button", {name}));
        return within(await screen.findByRole("dialog"));
    };
    const saveEdit = () => fireEvent.click(screen.getByRole("button", {name: pl.deliveries.save}));

    it("shows the newest step first with place, attempt result and comment", async () => {
        renderAt(`/deliveries/${item.id}`);

        const steps = within(await screen.findByRole("complementary", {name: pl.deliveries.stepsTitle}))
            .getAllByRole("listitem");
        expect(steps).toHaveLength(2);
        expect(within(steps[1]).getByText(new RegExp(pl.deliveries.location.SENDER))).toBeInTheDocument();
        expect(within(steps[0]).getByText(pl.deliveries.attemptResult.RECIPIENT_UNAVAILABLE)).toBeInTheDocument();
        expect(within(steps[0]).getByText(/Nobody home/)).toBeInTheDocument();
        expect(screen.getByText("Ring twice")).toBeInTheDocument();
        expect(screen.getByText("point-1")).toBeInTheDocument();
    });

    it("links a consolidated delivery to the pallet delivery and to the delivery it continues", async () => {
        service.getRelations.mockResolvedValue({status: 200, data: [
            {earlierDeliveryId: item.id, laterDeliveryId: "pallet-run", type: "CONSOLIDATION",
                createdAt: "2026-12-29T12:00:00"},
            {earlierDeliveryId: "previous-run", laterDeliveryId: item.id, type: "CONTINUATION",
                createdAt: "2026-12-29T08:00:00"},
        ]} as never);
        renderAt(`/deliveries/${item.id}`);

        const related = within(await screen.findByRole("region", {name: pl.deliveries.details.relatedTitle}));
        const [pallet, previous] = related.getAllByRole("listitem");
        expect(service.getRelations).toHaveBeenCalledWith(item.id);
        expect(within(pallet).getByText(pl.deliveries.details.relation.REPLACED_BY)).toBeInTheDocument();
        expect(within(pallet).getByRole("link", {name: "pallet-run"})).toHaveAttribute("href", "/deliveries/pallet-run");
        expect(within(previous).getByText(pl.deliveries.details.relation.CONTINUES)).toBeInTheDocument();
        expect(within(previous).getByRole("link", {name: "previous-run"}))
            .toHaveAttribute("href", "/deliveries/previous-run");
    });

    it("says that the delivery was replaced by a pallet delivery and links to it", async () => {
        service.get.mockResolvedValue({status: 200, data: {...delivery, cancelReason: "CONSOLIDATED"}});
        service.getRelations.mockResolvedValue({status: 200, data: [{earlierDeliveryId: item.id,
            laterDeliveryId: "pallet-run", type: "CONSOLIDATION", createdAt: "2026-12-29T12:00:00"}]});
        renderAt(`/deliveries/${item.id}`);

        const notice = within(await screen.findByRole("note"));
        expect(notice.getByText(pl.deliveries.cancelReason.CONSOLIDATED)).toBeInTheDocument();
        expect(await notice.findByRole("link", {name: pl.deliveries.details.openPalletDelivery}))
            .toHaveAttribute("href", "/deliveries/pallet-run");
    });

    it("keeps the details when related deliveries cannot be loaded", async () => {
        service.getRelations.mockRejectedValue(new Error("No relations"));
        renderAt(`/deliveries/${item.id}`);

        expect(await screen.findByText("No relations")).toBeInTheDocument();
        expect(screen.getByText("Ring twice")).toBeInTheDocument();
    });

    describe("editing", () => {
        beforeEach(() => {
            service.get.mockResolvedValue({status: 200, data: {...delivery, status: "IN_PROGRESS"}} as never);
            service.assignCarrier.mockResolvedValue({status: 204} as never);
            service.unassignCarrier.mockResolvedValue({status: 204} as never);
            service.changePlan.mockResolvedValue({status: 204} as never);
            (CourierService.getAll as jest.Mock).mockResolvedValue({data: [{
                firstName: "Jan", lastName: "Nowak", supplierCode: {value: "KR1"},
                supplierId: {value: "8848895274846433832"}, vehicleId: {value: "21"},
            }]});
            renderAt(`/deliveries/${item.id}`);
        });

        it("assigns another courier with the courier's vehicle and reloads", async () => {
            const dialog = await openEdit(pl.deliveries.edit.carrier);
            await dialog.findByRole("option", {name: "Jan Nowak (KR1)", hidden: true});
            fireEvent.click(dialog.getByLabelText(pl.deliveries.details.courierSelect));
            fireEvent.click(screen.getByRole("option", {name: "Jan Nowak (KR1)"}));
            saveEdit();

            await waitFor(() => expect(service.assignCarrier).toHaveBeenCalledWith(item.id,
                {supplierId: {value: "8848895274846433832"}, vehicleId: {value: "21"}}));
            await waitFor(() => expect(service.get).toHaveBeenCalledTimes(2));
            expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        });

        it("unassigns the courier", async () => {
            const dialog = await openEdit(pl.deliveries.edit.carrier);
            fireEvent.change(dialog.getByLabelText(pl.deliveries.details.courierSelect), {target: {value: ""}});
            saveEdit();
            await waitFor(() => expect(service.unassignCarrier).toHaveBeenCalledWith(item.id));
        });

        it("changes conditions and keeps the route", async () => {
            const dialog = await openEdit(pl.deliveries.edit.conditions);
            fireEvent.change(dialog.getByLabelText(pl.deliveries.details.instructionsLabel), {target: {value: " Gate 2 "}});
            saveEdit();
            await waitFor(() => expect(service.changePlan).toHaveBeenCalledWith(item.id,
                {...plan, conditions: {...plan.conditions, instructions: "Gate 2"}}));
        });

        it("locks the route after pickup", async () => {
            await screen.findByRole("button", {name: pl.deliveries.edit.conditions});
            expect(screen.getByRole("button", {name: pl.deliveries.edit.carrier})).toBeInTheDocument();
            expect(screen.queryByRole("button", {name: pl.deliveries.edit.route})).not.toBeInTheDocument();
        });

        it("keeps the window open and shows why saving failed", async () => {
            service.changePlan.mockRejectedValue(new Error("Refused"));
            const dialog = await openEdit(pl.deliveries.edit.conditions);
            saveEdit();
            expect(await dialog.findByText("Refused")).toBeInTheDocument();
        });
    });

    it("changes the route before pickup and keeps the conditions", async () => {
        service.get.mockResolvedValue({status: 200, data: {...delivery, status: "CREATED"}} as never);
        service.changePlan.mockResolvedValue({status: 204} as never);
        renderAt(`/deliveries/${item.id}`);
        const dialog = await openEdit(pl.deliveries.edit.route);
        fireEvent.change(dialog.getByLabelText(pl.deliveries.destinationMethod), {target: {value: "DEPARTMENT"}});
        saveEdit();
        await waitFor(() => expect(service.changePlan).toHaveBeenCalledWith(item.id,
            {...plan, destination: {departmentId: {value: 5}, method: "DEPARTMENT", pickupPointId: null}}));
    });

    it("offers no changes of a canceled delivery", async () => {
        renderAt(`/deliveries/${item.id}`);
        await screen.findByText("Ring twice");
        Object.values(pl.deliveries.edit).forEach((name) =>
            expect(screen.queryByRole("button", {name})).not.toBeInTheDocument());
    });

    it("shows a load error", async () => {
        service.get.mockRejectedValue(new Error("Not found"));
        renderAt("/deliveries/unknown");
        expect(await screen.findByText("Not found")).toBeInTheDocument();
    });
});

it("registers the views for the warehouse profile only", () => {
    expect(getTabTitle("/deliveries")).toBe(pl.navigation.allDeliveries);
    expect(getTabTitle("/deliveries/incomplete")).toBe(pl.navigation.incompleteDeliveries);
    expect(getTabTitle("/deliveries/intakes")).toBe(pl.navigation.courierIntakes);
    expect(getTabTitle("/deliveries/d-1")).toBe(`${pl.deliveries.detailsTitle} d-1`);
    ["/deliveries", "/deliveries/incomplete", "/deliveries/intakes", "/deliveries/d-1"].forEach((path) => {
        expect(isPathAllowedForProfile(path, "warehouse")).toBe(true);
        expect(isPathAllowedForProfile(path, "courier")).toBe(false);
    });
});
