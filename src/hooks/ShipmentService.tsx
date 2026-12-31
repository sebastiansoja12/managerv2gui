import BackendClient from "../api/BackendClient";
import http from "../http-common";
import {
    PersonApi,
    PersonType,
    ShipmentCreateRequestApi,
    ShipmentCreateResponseDto,
    ShipmentDetailsDto,
    ShipmentDto,
    ShipmentPageDto,
    ShipmentResponseInformation,
    ShipmentReturnRequestApi,
    ShipmentSearchRequestApi,
} from "../components/Shipment/dto/ShipmentDto";

const client = new BackendClient(http);

const create = (data: ShipmentCreateRequestApi) => {
    return client.post<ShipmentCreateRequestApi, ShipmentCreateResponseDto>(
        "/shipments",
        data
    );
};

const search = (data: ShipmentSearchRequestApi) => {
    return client.post<ShipmentSearchRequestApi, ShipmentPageDto>("/shipments/read-model/search", data);
};

const trackingPath = (trackingNumber: string) => `/shipments/tracking-numbers/${encodeURIComponent(trackingNumber)}`;

const getByTrackingNumber = (trackingNumber: string) => {
    return client.get<ShipmentDto>(trackingPath(trackingNumber));
};

const getById = (shipmentId: string) => {
    return client.get<ShipmentDto>(`/shipments/${encodeURIComponent(shipmentId)}`);
};

const getControlCenterByTrackingNumber = (trackingNumber: string) => {
    return client.get<ShipmentDetailsDto>(`${trackingPath(trackingNumber)}/control-center`);
};

const cancel = (trackingNumber: string) => {
    return client.put<undefined, void>(`${trackingPath(trackingNumber)}/cancel`, undefined);
};

const returnShipment = (data: ShipmentReturnRequestApi) => {
    return client.put<ShipmentReturnRequestApi, ShipmentResponseInformation>("/shipments/returns", data);
};

const updatePerson = (trackingNumber: string, personType: PersonType, data: PersonApi) => {
    return client.put<PersonApi, ShipmentResponseInformation>(`${trackingPath(trackingNumber)}/person`, data, {
        personType,
    });
};

const updateSender = (trackingNumber: string, data: PersonApi) => {
    return updatePerson(trackingNumber, "SENDER", data);
};

const updateRecipient = (trackingNumber: string, data: PersonApi) => {
    return updatePerson(trackingNumber, "RECIPIENT", data);
};

const ShipmentService = {
    create,
    search,
    getByTrackingNumber,
    getById,
    getControlCenterByTrackingNumber,
    cancel,
    returnShipment,
    updatePerson,
    updateSender,
    updateRecipient,
};

export default ShipmentService;
