import React from "react";
import {fireEvent, render, screen, waitFor} from "@testing-library/react";
import AuditLogService from "../../hooks/AuditLogService";
import DepartmentService from "../../hooks/DepartmentService";
import ShipmentService from "../../hooks/ShipmentService";
import UserManagementService from "../../hooks/UserManagementService";
import pl from "../../i18n/translate";
import AuditLogPage from "./AuditLogPage";
import {AuditLogEntryDto} from "./model/AuditLogEntry";

jest.mock("../../api/errorMessage", () => ({
    getBackendErrorMessage: (_error: unknown, fallback: string) => fallback,
}));
jest.mock("../../hooks/AuditLogService", () => ({__esModule: true, default: {search: jest.fn()}}));
jest.mock("../../hooks/DepartmentService", () => ({__esModule: true, default: {getAll: jest.fn()}}));
jest.mock("../../hooks/ShipmentService", () => ({
    __esModule: true,
    default: {getByTrackingNumber: jest.fn(), getById: jest.fn()},
}));
jest.mock("../../hooks/UserManagementService", () => ({__esModule: true, default: {getAll: jest.fn()}}));

const search = AuditLogService.search as jest.Mock;
const getByTrackingNumber = ShipmentService.getByTrackingNumber as jest.Mock;
const getById = ShipmentService.getById as jest.Mock;

const shipmentEntry: AuditLogEntryDto = {
    id: 1,
    resourceType: "SHIPMENT",
    resourceId: "8412",
    action: "RECIPIENT_CHANGED",
    changes: ["firstName", "lastName", "city", "street"].map((field) => ({
        field: `recipient.${field}`, previousValue: `old ${field}`, currentValue: `new ${field}`,
    })),
    userId: 7,
    username: "jan.kowalski",
    system: false,
    departmentId: 3,
    occurredAt: "2026-12-25T12:00:00Z",
};

const paymentEntry: AuditLogEntryDto = {
    ...shipmentEntry,
    id: 2,
    resourceType: "PAYMENT",
    resourceId: "77",
    action: "PAID",
    changes: [
        {field: "status", previousValue: null, currentValue: "PAID"},
        {field: "channel", previousValue: null, currentValue: "COUNTER"},
        {field: "method", previousValue: null, currentValue: "null"},
        {field: "priceQuoteId", previousValue: null, currentValue: null},
    ],
    system: true,
    userId: null,
    username: null,
    departmentId: null,
};

const pageOf = (content: AuditLogEntryDto[], totalElements = content.length) => (
    {data: {content, page: 0, size: 20, totalElements}, status: 200}
);
const page = pl.auditLog.page;
const linkName = (type: "SHIPMENT" | "PALLET" | "DELIVERY", id: string) => (
    page.openResource.replace("{resource}", `${pl.auditLog.resourceTypes[type]} #${id}`)
);
const noFilters = {resourceType: "", resourceId: "", userId: ""};

describe("AuditLogPage", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        search.mockResolvedValue(pageOf([shipmentEntry]));
        (UserManagementService.getAll as jest.Mock).mockResolvedValue({
            data: [{userId: {value: 7}, username: "jan.kowalski"}],
        });
        (DepartmentService.getAll as jest.Mock).mockResolvedValue({
            data: [{departmentId: 3, departmentCode: {value: "KT1"}}],
        });
    });

    it("shows who changed what and expands the remaining fields", async () => {
        render(<AuditLogPage />);

        expect(await screen.findByText(pl.auditLog.actions.SHIPMENT.RECIPIENT_CHANGED)).toBeInTheDocument();
        expect(await screen.findByText("KT1")).toBeInTheDocument();
        expect(search).toHaveBeenCalledWith(noFilters, 0, 20);
        expect(screen.getByText("new city")).toBeInTheDocument();
        expect(screen.queryByText("new street")).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", {name: page.showAllChanges.replace("{count}", "1")}));
        expect(screen.getByText("new street")).toBeInTheDocument();
    });

    it("labels billing entries, skips empty values and does not link them", async () => {
        search.mockResolvedValue(pageOf([paymentEntry]));
        render(<AuditLogPage />);

        expect(await screen.findByText(pl.auditLog.actions.PAYMENT.PAID)).toBeInTheDocument();
        expect(screen.getByText(pl.billing.paymentStatuses.PAID)).toBeInTheDocument();
        expect(screen.getByText(pl.billing.channels.COUNTER)).toBeInTheDocument();
        expect(screen.getByText(pl.auditLog.systemActor)).toBeInTheDocument();
        expect(screen.queryByText("null")).not.toBeInTheDocument();
        expect(screen.queryByText(pl.auditLog.removed)).not.toBeInTheDocument();
        expect(screen.getByText(`${pl.auditLog.resourceTypes.PAYMENT} #77`).tagName).toBe("TD");
    });

    it("filters by the shipment found by its number and clears the filter", async () => {
        getByTrackingNumber.mockResolvedValue({data: {shipmentId: {value: "8412"}}});
        render(<AuditLogPage />);
        await screen.findByText(pl.auditLog.actions.SHIPMENT.RECIPIENT_CHANGED);

        fireEvent.change(screen.getByLabelText(page.trackingNumber), {target: {value: " PL123 "}});
        fireEvent.click(screen.getByRole("button", {name: page.search}));

        await waitFor(() => expect(search).toHaveBeenLastCalledWith(
            {resourceType: "SHIPMENT", resourceId: "8412", userId: ""}, 0, 20));
        expect(getByTrackingNumber).toHaveBeenCalledWith("PL123");

        fireEvent.click(await screen.findByRole("button", {name: page.clear}));
        await waitFor(() => expect(search).toHaveBeenLastCalledWith(noFilters, 0, 20));
        expect(screen.getByLabelText(page.trackingNumber)).toHaveValue("");
    });

    it("reports an unknown shipment number without changing the list", async () => {
        getByTrackingNumber.mockRejectedValue({status: 404, message: "not found"});
        render(<AuditLogPage />);
        await screen.findByText(pl.auditLog.actions.SHIPMENT.RECIPIENT_CHANGED);

        fireEvent.change(screen.getByLabelText(page.trackingNumber), {target: {value: "PL404"}});
        fireEvent.click(screen.getByRole("button", {name: page.search}));

        expect(await screen.findByText(page.shipmentNotFound)).toBeInTheDocument();
        expect(search).toHaveBeenCalledTimes(1);
    });

    it("moves between pages", async () => {
        search.mockResolvedValue(pageOf([shipmentEntry], 21));
        render(<AuditLogPage />);
        await screen.findByText(pl.auditLog.actions.SHIPMENT.RECIPIENT_CHANGED);

        fireEvent.click(screen.getByRole("button", {name: page.next}));

        await waitFor(() => expect(search).toHaveBeenLastCalledWith(noFilters, 1, 20));
        await waitFor(() => expect(screen.getByRole("button", {name: page.previous})).toBeEnabled());
        expect(screen.getByRole("button", {name: page.next})).toBeDisabled();
    });

    it("opens shipments, pallets and deliveries in tabs", async () => {
        const onOpenTab = jest.fn();
        getById.mockResolvedValue({data: {trackingNumber: {value: "PL123"}}});
        search.mockResolvedValue(pageOf([
            shipmentEntry,
            {...shipmentEntry, id: 3, resourceType: "PALLET", resourceId: "5", action: "LOADED", changes: []},
            {...shipmentEntry, id: 4, resourceType: "DELIVERY", resourceId: "d-9", action: "CREATED", changes: []},
        ]));
        render(<AuditLogPage onOpenTab={onOpenTab} />);

        fireEvent.click(await screen.findByRole("button", {name: linkName("SHIPMENT", "8412")}));
        await waitFor(() => expect(onOpenTab).toHaveBeenCalledWith(
            expect.objectContaining({path: "/shipments/tracking/PL123/edit"})));
        expect(getById).toHaveBeenCalledWith("8412");

        fireEvent.click(screen.getByRole("button", {name: linkName("PALLET", "5")}));
        expect(onOpenTab).toHaveBeenLastCalledWith(expect.objectContaining({path: "/pallets/by-id/5"}));

        fireEvent.click(screen.getByRole("button", {name: linkName("DELIVERY", "d-9")}));
        expect(onOpenTab).toHaveBeenLastCalledWith(expect.objectContaining({path: "/deliveries/d-9/edit"}));
    });

    it("shows the empty and the error state", async () => {
        search.mockResolvedValueOnce(pageOf([])).mockRejectedValueOnce({message: "failed"});
        render(<AuditLogPage />);

        expect(await screen.findByText(pl.auditLog.empty)).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", {name: pl.common.refresh}));
        expect(await screen.findByText(pl.auditLog.loadError)).toBeInTheDocument();
        expect(screen.queryByText(pl.auditLog.empty)).not.toBeInTheDocument();
    });
});
