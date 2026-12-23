import React from "react";
import {fireEvent, render, screen, waitFor, within} from "@testing-library/react";
import {MemoryRouter} from "react-router-dom";
import CarrierService from "../../hooks/CarrierService";
import CourierService from "../../hooks/CourierService";
import DeliveryService from "../../hooks/DeliveryService";
import DepartmentService from "../../hooks/DepartmentService";
import pl from "../../i18n/translate";
import CourierDeliveries from "./CourierDeliveries";
import {DeliveryListItem} from "./model/Delivery";

let mockDepartmentCode: string | null = "KT1";

jest.mock("../../auth/AuthState", () => ({useAuthState: () => ({user: {departmentCode: mockDepartmentCode}})}));
jest.mock("../../hooks/DeliveryService", () => ({
    __esModule: true,
    default: {
        getCourierWork: jest.fn(),
        getCourierWorkDeliveries: jest.fn(),
        assignSupplier: jest.fn(),
        unassignSupplier: jest.fn(),
    },
}));
jest.mock("../../hooks/CourierService", () => ({__esModule: true, default: {getAll: jest.fn()}}));
jest.mock("../../hooks/CarrierService", () => ({__esModule: true, default: {findAll: jest.fn()}}));
jest.mock("../../hooks/DepartmentService", () => ({__esModule: true, default: {getAll: jest.fn()}}));
jest.mock("../../api/errorMessage", () => ({
    getBackendErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

const service = DeliveryService as jest.Mocked<typeof DeliveryService>;
const work = pl.deliveries.courierWork;

const courier = (supplierId: string, firstName: string, departmentCode: string) => ({
    supplierId, supplierCode: {value: `C${supplierId}`}, firstName, lastName: "Nowak", telephoneNumber: "",
    departmentCode: {value: departmentCode},
});

const delivery: DeliveryListItem = {
    id: "delivery-1", shipmentId: "10", trackingNumber: "TRK-10", targetType: "SHIPMENT", targetId: "10",
    type: "OUTBOUND", deliveryStatus: "DEPOT", lifecycleStatus: "CREATED", originDepartmentId: "3",
    destinationDepartmentId: "3", method: "COURIER", stepCount: 1, createdAt: "2026-12-23T09:00:00", deliveredAt: null,
    supplierId: null, lastStepStatus: "DEPOT",
};

const renderView = () => render(<MemoryRouter><CourierDeliveries/></MemoryRouter>);

const courierButton = (name: RegExp) =>
    within(screen.getByRole("navigation", {name: work.couriers})).getByRole("button", {name});

describe("CourierDeliveries", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockDepartmentCode = "KT1";
        (DepartmentService.getAll as jest.Mock).mockResolvedValue({
            data: [{departmentId: 3, departmentCode: {value: "KT1"}}]});
        (CourierService.getAll as jest.Mock).mockResolvedValue({
            data: [courier("30", "Jan", "KT1"), courier("31", "Ewa", "KT1"), courier("32", "Adam", "WAW1"),
                {...courier("33", "Piotr", "KT1"), status: "DELETED"}]});
        (CarrierService.findAll as jest.Mock).mockResolvedValue({data: []});
        service.getCourierWork.mockResolvedValue({status: 200, data: [
            {supplierId: null, toDo: 1, failed: 0, completed: 0},
            {supplierId: "30", toDo: 4, failed: 2, completed: 7},
        ]});
        service.getCourierWorkDeliveries.mockResolvedValue({
            status: 200, data: {items: [delivery], page: 0, size: 25, hasNext: false}});
    });

    it("shows the department couriers with their work and the deliveries without a courier", async () => {
        renderView();

        expect(await screen.findByText("TRK-10")).toBeInTheDocument();
        expect(service.getCourierWork).toHaveBeenCalledWith("3");
        expect(service.getCourierWorkDeliveries).toHaveBeenCalledWith("3", null, "TO_DO", 0, 25);
        expect(courierButton(/Jan Nowak/)).toHaveTextContent(`${work.failed}: 2`);
        expect(courierButton(/Ewa Nowak/)).toHaveTextContent(`${work.toDo}: 0`);
        expect(screen.queryByText(/Adam Nowak/)).not.toBeInTheDocument();
        expect(screen.queryByText(/Piotr Nowak/)).not.toBeInTheDocument();
    });

    it("loads failed deliveries of the chosen courier and shows the last attempt status", async () => {
        renderView();
        await screen.findByText("TRK-10");
        service.getCourierWorkDeliveries.mockResolvedValue({status: 200, data: {
            items: [{...delivery, supplierId: "30", lastStepStatus: "UNAVAILABLE"}], page: 0, size: 25, hasNext: false}});

        fireEvent.click(courierButton(/Jan Nowak/));
        fireEvent.click(await screen.findByRole("button", {name: `${work.failed} (2)`}));

        await waitFor(() => expect(service.getCourierWorkDeliveries)
            .toHaveBeenLastCalledWith("3", "30", "FAILED", 0, 25));
        expect(await screen.findByText(pl.deliveries.status.UNAVAILABLE)).toBeInTheDocument();
    });

    it("assigns a courier and moves the delivery without waiting for the list to refresh", async () => {
        service.assignSupplier.mockResolvedValue({status: 200, data: {} as never});
        renderView();
        fireEvent.click(await screen.findByText("delivery"));
        fireEvent.click(screen.getByRole("button", {name: pl.deliveries.details.assignCarrier}));
        fireEvent.change(screen.getByLabelText(pl.deliveries.details.courierSelect), {target: {value: "31"}});
        fireEvent.click(screen.getByRole("button", {name: pl.deliveries.save}));

        await waitFor(() => expect(service.assignSupplier)
            .toHaveBeenCalledWith("delivery-1", {supplierId: "31", vehicleId: null}));
        expect(await screen.findByText(work.empty)).toBeInTheDocument();
        expect(courierButton(/Ewa Nowak/)).toHaveTextContent(`${work.toDo}: 1`);
        expect(courierButton(new RegExp(work.withoutCourier))).toHaveTextContent(`${work.toDo}: 0`);
    });

    it("keeps the delivery in place when the courier cannot be changed", async () => {
        service.assignSupplier.mockRejectedValue(new Error("conflict"));
        renderView();
        fireEvent.click(await screen.findByText("delivery"));
        fireEvent.click(screen.getByRole("button", {name: pl.deliveries.details.assignCarrier}));
        fireEvent.change(screen.getByLabelText(pl.deliveries.details.courierSelect), {target: {value: "31"}});
        fireEvent.click(screen.getByRole("button", {name: pl.deliveries.save}));

        expect(await screen.findByText(work.assignError)).toBeInTheDocument();
        expect(screen.getAllByText("TRK-10").length).toBeGreaterThan(0);
    });

    it("explains that the account has no department", async () => {
        mockDepartmentCode = null;
        renderView();

        expect(await screen.findByText(work.noDepartment)).toBeInTheDocument();
        expect(service.getCourierWork).not.toHaveBeenCalled();
    });
});
