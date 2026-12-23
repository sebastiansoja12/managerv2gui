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
        reassignCourierWork: jest.fn(),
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
            status: 200, data: {items: [delivery], page: 0, size: 100, hasNext: false}});
    });

    it("shows the department couriers with their work and the deliveries without a courier", async () => {
        renderView();

        expect(await screen.findByText("TRK-10")).toBeInTheDocument();
        expect(service.getCourierWork).toHaveBeenCalledWith("3");
        expect(service.getCourierWorkDeliveries).toHaveBeenCalledWith("3", null, "TO_DO", 0, 100);
        expect(courierButton(/Jan Nowak/)).toHaveTextContent(`${work.failed}: 2`);
        expect(courierButton(/Ewa Nowak/)).toHaveTextContent(`${work.toDo}: 0`);
        expect(screen.queryByText(/Adam Nowak/)).not.toBeInTheDocument();
        expect(screen.queryByText(/Piotr Nowak/)).not.toBeInTheDocument();
    });

    it("loads failed deliveries of the chosen courier and shows the last attempt status", async () => {
        renderView();
        await screen.findByText("TRK-10");
        service.getCourierWorkDeliveries.mockResolvedValue({status: 200, data: {
            items: [{...delivery, supplierId: "30", lastStepStatus: "UNAVAILABLE"}], page: 0, size: 100, hasNext: false}});

        fireEvent.click(courierButton(/Jan Nowak/));
        fireEvent.click(await screen.findByRole("button", {name: `${work.failed} (2)`}));

        await waitFor(() => expect(service.getCourierWorkDeliveries)
            .toHaveBeenLastCalledWith("3", "30", "FAILED", 0, 100));
        expect(await screen.findByText(pl.deliveries.status.UNAVAILABLE)).toBeInTheDocument();
    });

    const secondDelivery = {...delivery, id: "delivery-2", trackingNumber: "TRK-20"};

    const chooseCourier = (supplierId: string) => {
        fireEvent.change(screen.getByLabelText(pl.deliveries.details.courierSelect), {target: {value: supplierId}});
        fireEvent.click(screen.getByRole("button", {name: pl.deliveries.save}));
    };

    it("moves all selected deliveries to another courier without waiting for the list to refresh", async () => {
        service.getCourierWork.mockResolvedValue({status: 200, data: [
            {supplierId: null, toDo: 2, failed: 0, completed: 0}]});
        service.getCourierWorkDeliveries.mockResolvedValue({
            status: 200, data: {items: [delivery, secondDelivery], page: 0, size: 100, hasNext: false}});
        service.reassignCourierWork.mockResolvedValue({
            status: 200, data: {changedDeliveryIds: ["delivery-1", "delivery-2"]}});
        renderView();
        await screen.findByText("TRK-20");
        expect(screen.getByRole("button", {name: pl.deliveries.details.assignCarrier})).toBeDisabled();

        fireEvent.click(screen.getByRole("checkbox", {name: work.selectAll}));
        fireEvent.click(screen.getByRole("button", {name: pl.deliveries.details.assignCarrier}));
        chooseCourier("31");

        await waitFor(() => expect(service.reassignCourierWork).toHaveBeenCalledWith({
            deliveryIds: ["delivery-1", "delivery-2"], currentSupplierId: null, nextSupplierId: "31",
            nextVehicleId: null}));
        expect(await screen.findByText(work.empty)).toBeInTheDocument();
        expect(courierButton(/Ewa Nowak/)).toHaveTextContent(`${work.toDo}: 2`);
        expect(courierButton(new RegExp(work.withoutCourier))).toHaveTextContent(`${work.toDo}: 0`);
    });

    it("leaves the skipped delivery on the list and says how many were skipped", async () => {
        service.getCourierWorkDeliveries.mockResolvedValue({
            status: 200, data: {items: [delivery, secondDelivery], page: 0, size: 100, hasNext: false}});
        service.reassignCourierWork.mockResolvedValue({status: 200, data: {changedDeliveryIds: ["delivery-1"]}});
        renderView();
        await screen.findByText("TRK-20");

        fireEvent.click(screen.getByRole("checkbox", {name: work.selectAll}));
        fireEvent.click(screen.getByRole("button", {name: pl.deliveries.details.assignCarrier}));
        chooseCourier("31");

        expect(await screen.findByRole("status")).toBeInTheDocument();
        await waitFor(() => expect(screen.getByRole("status"))
            .toHaveTextContent(work.skipped.replace("{count}", "1")));
        expect(screen.queryByText("TRK-10")).not.toBeInTheDocument();
        expect(screen.getByText("TRK-20")).toBeInTheDocument();
    });

    it("keeps the selection when the courier cannot be changed", async () => {
        service.reassignCourierWork.mockRejectedValue(new Error("conflict"));
        renderView();
        fireEvent.click(await screen.findByText("TRK-10"));
        fireEvent.click(screen.getByRole("button", {name: pl.deliveries.details.assignCarrier}));
        chooseCourier("31");

        expect(await screen.findByText(work.assignError)).toBeInTheDocument();
        expect(screen.getByText("TRK-10")).toBeInTheDocument();
        expect(screen.getByText(work.selected.replace("{count}", "1"))).toBeInTheDocument();
    });

    it("explains that the account has no department", async () => {
        mockDepartmentCode = null;
        renderView();

        expect(await screen.findByText(work.noDepartment)).toBeInTheDocument();
        expect(service.getCourierWork).not.toHaveBeenCalled();
    });
});
