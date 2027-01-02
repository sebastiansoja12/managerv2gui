import React from "react";
import {fireEvent, render, screen, waitFor, within} from "@testing-library/react";
import {MemoryRouter} from "react-router-dom";
import DeliveryService from "../../../hooks/DeliveryService";
import DepartmentService from "../../../hooks/DepartmentService";
import ShipmentService from "../../../hooks/ShipmentService";
import pl from "../../../i18n/translate";
import {CourierDto} from "../../Couriers/dto/CourierDto";
import {CourierIntake} from "../model/CourierIntake";
import CourierIntakes from "./CourierIntakes";

jest.mock("../../../hooks/DeliveryService", () => ({__esModule: true, default: {queryIntakes: jest.fn()}}));
jest.mock("../../../hooks/DepartmentService", () => ({__esModule: true, default: {getAll: jest.fn()}}));
jest.mock("../../../hooks/ShipmentService", () => ({__esModule: true, default: {getTrackingNumbers: jest.fn()}}));
jest.mock("../../../api/errorMessage", () => ({getBackendErrorMessage: (error: Error) => error.message}));

const mockCourier: CourierDto = {supplierId: "30", supplierCode: {value: "KUR30"}, firstName: "Jan",
    lastName: "Nowak", telephoneNumber: "500600700"};

jest.mock("../useDeliveryPeople", () => ({
    useDeliveryPeople: () => ({couriers: [mockCourier], userName: (id?: string | null) => `user-${id}`}),
}));

const service = DeliveryService as jest.Mocked<typeof DeliveryService>;
const shipments = ShipmentService as jest.Mocked<typeof ShipmentService>;

const shipment: CourierIntake = {id: "s-1", target: {type: "SHIPMENT", id: "9223372036854775001"},
    courier: {supplierId: "30", vehicleId: null}, departmentId: "3", acceptedBy: "7",
    broughtAt: "2027-01-02T08:00:00"};

const pallet: CourierIntake = {...shipment, id: "s-2", target: {type: "PALLET", id: "PAL-1"}};

const mockPage = (items: CourierIntake[], hasNext = false) =>
    service.queryIntakes.mockResolvedValue({status: 200, data: {items, page: 0, size: 25, hasNext}});

const renderScreen = () => render(<MemoryRouter><CourierIntakes/></MemoryRouter>);

beforeEach(() => {
    (DepartmentService.getAll as jest.Mock).mockResolvedValue({data: [
        {departmentId: 3, departmentCode: {value: "KT1"}}]});
    shipments.getTrackingNumbers.mockResolvedValue({status: 200, data: {"9223372036854775001": "KT1-2027-1"}});
});

it("shows who brought shipments and pallets, with links to them", async () => {
    mockPage([shipment, pallet]);
    renderScreen();

    const row = await screen.findByRole("row", {name: /KT1-2027-1/});
    expect(within(row).getByRole("link")).toHaveAttribute("href", "/shipments/tracking/KT1-2027-1/edit");
    expect(within(row).getByText("KUR30")).toBeInTheDocument();
    expect(within(row).getByText("Jan Nowak")).toBeInTheDocument();
    expect(within(row).getByText("user-7")).toBeInTheDocument();
    expect(await within(row).findByText("KT1")).toBeInTheDocument();
    expect(screen.getByRole("link", {name: "PAL-1"})).toHaveAttribute("href", "/pallets/by-id/PAL-1");
    expect(shipments.getTrackingNumbers).toHaveBeenCalledWith(["9223372036854775001"]);
});

it("keeps the shipment id when the tracking numbers cannot be loaded", async () => {
    shipments.getTrackingNumbers.mockRejectedValue(new Error("unavailable"));
    mockPage([shipment]);
    renderScreen();

    expect(await screen.findByText("9223372036854775001")).toBeInTheDocument();
});

it("filters by courier, type and date from the first page", async () => {
    mockPage([pallet], true);
    renderScreen();
    await screen.findByText("PAL-1");
    expect(shipments.getTrackingNumbers).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", {name: pl.deliveries.next}));
    await waitFor(() => expect(service.queryIntakes).toHaveBeenLastCalledWith(1, 25, {}));

    fireEvent.change(screen.getByLabelText(pl.deliveries.courierLabel), {target: {value: "30"}});
    fireEvent.change(screen.getByLabelText(pl.deliveries.intakes.type), {target: {value: "PALLET"}});
    fireEvent.change(screen.getByLabelText(pl.deliveries.intakes.broughtFrom), {target: {value: "2027-01-02"}});
    await waitFor(() => expect(service.queryIntakes).toHaveBeenLastCalledWith(0, 25,
        {supplierId: "30", targetType: "PALLET", broughtFrom: "2027-01-02"}));

    fireEvent.click(screen.getByRole("button", {name: pl.deliveries.filters.reset}));
    await waitFor(() => expect(service.queryIntakes).toHaveBeenLastCalledWith(0, 25, {}));
});

it("shows the empty state", async () => {
    mockPage([]);
    renderScreen();

    expect(await screen.findByText(pl.deliveries.intakes.empty)).toBeInTheDocument();
});

it("shows an error and retries", async () => {
    service.queryIntakes.mockRejectedValueOnce(new Error("No data"));
    mockPage([pallet]);
    renderScreen();

    expect(await screen.findByText("No data")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", {name: pl.deliveries.retry}));
    expect(await screen.findByText("PAL-1")).toBeInTheDocument();
});
