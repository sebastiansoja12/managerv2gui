import {departmentIdOf, EndpointInput, pickupPointIdOf} from "../create/deliveryCreateModel";
import {Delivery, DeliveryConditions, DeliveryEndpoint, DeliveryMethod, DeliveryPlanRequest,
    PickupMethod} from "../model/Delivery";

export type DeliveryRouteInput = {
    origin: EndpointInput<PickupMethod>;
    destination: EndpointInput<DeliveryMethod>;
};

const endpointRequest = <T, >(endpoint: DeliveryEndpoint, method: T) => ({
    departmentId: endpoint.departmentId ? departmentIdOf(endpoint.departmentId) : null,
    method,
    pickupPointId: endpoint.pickupPointId ? {value: endpoint.pickupPointId} : null,
});

const inputRequest = <T extends PickupMethod | DeliveryMethod>(input: EndpointInput<T>) => ({
    departmentId: departmentIdOf(input.departmentId),
    method: input.method,
    pickupPointId: pickupPointIdOf(input),
});

// The plan is saved as a whole, so each window sends the part it does not edit unchanged.
export const routePlan = ({conditions}: Delivery, {origin, destination}: DeliveryRouteInput): DeliveryPlanRequest => ({
    origin: inputRequest(origin),
    destination: inputRequest(destination),
    conditions: conditions ?? {signatureRequired: false, instructions: null, plannedAt: null},
});

export const conditionsPlan = ({origin, destination}: Delivery, conditions: DeliveryConditions): DeliveryPlanRequest => ({
    origin: endpointRequest(origin, origin.method),
    destination: endpointRequest(destination, destination.method),
    conditions,
});
