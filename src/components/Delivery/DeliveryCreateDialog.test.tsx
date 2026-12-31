import React from "react";
import {fireEvent, render, screen, waitFor, within} from "@testing-library/react";
import DeliveryOverviewService from "../../hooks/DeliveryOverviewService";
import DepartmentService from "../../hooks/DepartmentService";
import PalletService from "../../hooks/PalletService";
import PickupPointService from "../../hooks/PickupPointService";
import ShipmentService from "../../hooks/ShipmentService";
import pl from "../../i18n/translate";
import DeliveryCreateDialog from "./DeliveryCreateDialog";
import {DeliveryKind} from "./model/Delivery";

jest.mock("../../api/errorMessage", () => ({getBackendErrorMessage: (error: {message: string}) => error.message}));
jest.mock("../../hooks/DeliveryOverviewService", () => ({
    __esModule: true, default: {create: jest.fn(), createDerived: jest.fn()}}));
jest.mock("../../hooks/DepartmentService", () => ({__esModule: true, default: {getAll: jest.fn()}}));
jest.mock("../../hooks/PalletService", () => ({__esModule: true, default: {getByTrackingNumber: jest.fn()}}));
jest.mock("../../hooks/ShipmentService", () => ({__esModule: true, default: {getByTrackingNumber: jest.fn()}}));
jest.mock("../../hooks/PickupPointService", () => ({__esModule: true, default: {search: jest.fn()}}));

const labels = pl.deliveryOverview.create;
const service = DeliveryOverviewService as jest.Mocked<typeof DeliveryOverviewService>;
const onCreated = jest.fn();
const onClose = jest.fn();

const setValue = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(new RegExp(`^${label}`)), {target: {value}});

const chooseDepartment = async (label: string, code: string) => {
    const picker = screen.getByRole("combobox", {name: new RegExp(`^${label}`)});
    fireEvent.focus(picker);
    fireEvent.mouseDown(within(await screen.findByRole("listbox", {name: label})).getByText(code));
    fireEvent.blur(picker);
};

const submit = () => fireEvent.click(screen.getByRole("button", {name: labels.submit}));

const openForm = async (kind: DeliveryKind) => {
    render(<DeliveryCreateDialog onClose={onClose} onCreated={onCreated}/>);
    fireEvent.click(screen.getByText(labels.kind[kind].title));
    await waitFor(() => expect(DepartmentService.getAll).toHaveBeenCalled());
};

beforeEach(() => {
    jest.clearAllMocks();
    (DepartmentService.getAll as jest.Mock).mockResolvedValue({data: [
        {departmentId: 3, departmentCode: {value: "KT1"}}, {departmentId: 5, departmentCode: {value: "WAW1"}}]});
    (ShipmentService.getByTrackingNumber as jest.Mock).mockImplementation((number: string) =>
        Promise.resolve({data: {shipmentId: {value: `id-${number}`}}}));
    (PalletService.getByTrackingNumber as jest.Mock).mockResolvedValue({data: {palletId: "PAL-1"}});
    (PickupPointService.search as jest.Mock).mockResolvedValue({data: {items: [
        {pickupPointId: {value: "point-1"}, code: "P1", name: "Shop"}]}});
    service.create.mockResolvedValue({status: 201, data: "new"} as never);
    service.createDerived.mockResolvedValue({status: 201, data: "returned"} as never);
});

it("creates a pallet delivery to a pickup point and passes on its identifier", async () => {
    await openForm("NEW");
    setValue(labels.targetType, "PALLET");
    setValue(labels.trackingNumber.PALLET, " 777 ");
    await chooseDepartment(pl.deliveryOverview.originDepartment, "KT1");
    await chooseDepartment(pl.deliveryOverview.destinationDepartment, "WAW1");
    setValue(pl.deliveryOverview.originMethod, "DEPARTMENT");
    setValue(pl.deliveryOverview.destinationMethod, "PICKUP_POINT");
    fireEvent.click(screen.getByLabelText(labels.signatureRequired));

    submit();
    expect(screen.getByText(labels.required)).toBeInTheDocument();
    expect(service.create).not.toHaveBeenCalled();

    setValue(pl.deliveryOverview.destinationPickupPoint, "Shop");
    fireEvent.click(await screen.findByRole("option", {name: /P1/}));
    submit();

    await waitFor(() => expect(onCreated).toHaveBeenCalledWith("new"));
    expect(PalletService.getByTrackingNumber).toHaveBeenCalledWith("777");
    expect(service.create).toHaveBeenCalledWith({
        target: {type: "PALLET", id: "PAL-1"},
        originDepartmentId: {value: 3}, pickupMethod: "DEPARTMENT", originPickupPointId: null,
        destinationDepartmentId: {value: 5}, deliveryMethod: "PICKUP_POINT",
        destinationPickupPointId: {value: "point-1"}, signatureRequired: true,
    });
});

it("creates a return and passes on its identifier", async () => {
    await openForm("RETURN");
    setValue(labels.trackingNumber.SHIPMENT, "2");
    setValue(labels.sourceNumber.SHIPMENT, "1");
    submit();

    await waitFor(() => expect(onCreated).toHaveBeenCalledWith("returned"));
    expect(service.createDerived).toHaveBeenCalledWith({
        target: {type: "SHIPMENT", id: "id-2"}, source: {type: "SHIPMENT", id: "id-1"},
        derivationType: "RETURN", destinationDepartmentId: null, signatureRequired: false,
    });
    expect(service.create).not.toHaveBeenCalled();
});

it("keeps the form when the shipment is not found", async () => {
    (ShipmentService.getByTrackingNumber as jest.Mock).mockRejectedValue({status: 404, message: "Not found"});
    await openForm("SPLIT");
    setValue(labels.trackingNumber.SHIPMENT, "2");
    setValue(labels.sourceNumber.SHIPMENT, "1");
    submit();

    expect(await screen.findByText("Not found")).toBeInTheDocument();
    expect(screen.getByDisplayValue("2")).toBeInTheDocument();
    expect(service.createDerived).not.toHaveBeenCalled();
    expect(onCreated).not.toHaveBeenCalled();
});

it("returns to the options and closes from there", async () => {
    await openForm("REDIRECT");
    fireEvent.click(screen.getByRole("button", {name: labels.back}));

    expect(screen.getByText(labels.kind.NEW.title)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", {name: pl.common.cancel}));
    expect(onClose).toHaveBeenCalled();
});
