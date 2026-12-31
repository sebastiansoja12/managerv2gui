import DeliveryOverviewService from "../../../hooks/DeliveryOverviewService";
import PalletService from "../../../hooks/PalletService";
import ShipmentService from "../../../hooks/ShipmentService";
import {CreateDeliveryRequest, DeliveryKind, DeliveryMethod, DeliveryTarget, DeliveryTargetType, DeriveDeliveryRequest,
    PickupMethod} from "../model/Delivery";

export type TargetInput = {
    type: DeliveryTargetType;
    trackingNumber: string;
};

export type EndpointInput<T extends PickupMethod | DeliveryMethod> = {
    departmentId: string;
    method: T;
    pickupPointId: string;
    pickupPointName: string;
};

export type DeliveryForm = {
    kind: DeliveryKind;
    target: TargetInput;
    source: TargetInput;
    origin: EndpointInput<PickupMethod>;
    destination: EndpointInput<DeliveryMethod>;
    signatureRequired: boolean;
};

const emptyTarget: TargetInput = {type: "SHIPMENT", trackingNumber: ""};

const emptyEndpoint = {departmentId: "", method: "COURIER", pickupPointId: "", pickupPointName: ""} as const;

export const emptyDeliveryForm: DeliveryForm = {
    kind: "NEW",
    target: emptyTarget,
    source: emptyTarget,
    origin: emptyEndpoint,
    destination: emptyEndpoint,
    signatureRequired: false,
};

export const usesPickupPoint = (method: PickupMethod | DeliveryMethod) =>
    method === "PICKUP_POINT" || method === "LOCKER";

export const isEndpointComplete = ({departmentId, method, pickupPointId}: EndpointInput<PickupMethod | DeliveryMethod>) =>
    Boolean(departmentId) && (!usesPickupPoint(method) || Boolean(pickupPointId));

export const isDeliveryFormComplete = ({kind, target, source, origin, destination}: DeliveryForm) =>
    Boolean(target.trackingNumber.trim()) && (kind === "NEW"
        ? isEndpointComplete(origin) && isEndpointComplete(destination)
        : Boolean(source.trackingNumber.trim()));

// Users know tracking numbers, while a delivery points at the identifier behind them.
const findTarget = async ({type, trackingNumber}: TargetInput): Promise<DeliveryTarget> => {
    const number = trackingNumber.trim();
    const id = type === "PALLET"
        ? (await PalletService.getByTrackingNumber(number)).data.palletId
        : (await ShipmentService.getByTrackingNumber(number)).data.shipmentId.value;
    return {type, id: String(id)};
};

export const departmentIdOf = (departmentId: string) => ({value: Number(departmentId)});

export const pickupPointIdOf = ({method, pickupPointId}: EndpointInput<PickupMethod | DeliveryMethod>) =>
    usesPickupPoint(method) ? {value: pickupPointId} : null;

const createRequest = ({origin, destination, signatureRequired}: DeliveryForm, target: DeliveryTarget):
    CreateDeliveryRequest => ({
    target,
    originDepartmentId: departmentIdOf(origin.departmentId),
    pickupMethod: origin.method,
    originPickupPointId: pickupPointIdOf(origin),
    destinationDepartmentId: departmentIdOf(destination.departmentId),
    deliveryMethod: destination.method,
    destinationPickupPointId: pickupPointIdOf(destination),
    signatureRequired,
});

const deriveRequest = ({destination, signatureRequired}: DeliveryForm,
                              derivationType: DeriveDeliveryRequest["derivationType"],
                              target: DeliveryTarget, source: DeliveryTarget): DeriveDeliveryRequest => ({
    target,
    source,
    derivationType,
    destinationDepartmentId: destination.departmentId ? departmentIdOf(destination.departmentId) : null,
    signatureRequired,
});

export const createDelivery = async (form: DeliveryForm): Promise<string> => {
    const target = await findTarget(form.target);
    if (form.kind === "NEW") {
        return (await DeliveryOverviewService.create(createRequest(form, target))).data;
    }
    const source = await findTarget(form.source);
    return (await DeliveryOverviewService.createDerived(deriveRequest(form, form.kind, target, source))).data;
};
