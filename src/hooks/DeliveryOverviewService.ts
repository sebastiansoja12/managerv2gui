import {ApiResult, QueryParams} from "../api/ApiResult";
import BackendClient from "../api/BackendClient";
import {CreateDeliveryRequest, Delivery, DeliveryCarrierRequest, DeliveryFilter, DeliveryListPage, DeliveryPlanRequest,
    DeliverySort, DeriveDeliveryRequest} from "../components/Delivery/model/Delivery";
import http from "../http-common";

const client = new BackendClient(http);

const DELIVERIES = "/v2/deliveries";

const queryParams = (page: number, size: number, filter: DeliveryFilter, sort: DeliverySort): QueryParams => {
    const params: QueryParams = {page, size, sort: sort.field, direction: sort.direction.toUpperCase()};
    Object.entries(filter).forEach(([name, value]) => {
        const param = Array.isArray(value) ? value.join(",") : value;
        if (param) {
            params[name] = param;
        }
    });
    return params;
};

// The API returns identifiers as {value: ...}; the views use them as strings.
const plainIds = (value: unknown): unknown => {
    if (Array.isArray(value)) {
        return value.map(plainIds);
    }
    if (!value || typeof value !== "object") {
        return value;
    }
    const entries = Object.entries(value);
    return entries.length === 1 && entries[0][0] === "value"
        ? String(entries[0][1])
        : Object.fromEntries(entries.map(([name, entry]) => [name, plainIds(entry)]));
};

const withPlainIds = <T, >(response: ApiResult<T>): ApiResult<T> => ({...response, data: plainIds(response.data) as T});

const query = (page: number, size: number, filter: DeliveryFilter, sort: DeliverySort) =>
    client.get<DeliveryListPage>(`${DELIVERIES}/query`, {params: queryParams(page, size, filter, sort)})
        .then(withPlainIds);

const deliveryUrl = (deliveryId: string) => `${DELIVERIES}/${encodeURIComponent(deliveryId)}`;

const get = (deliveryId: string) =>
    client.get<Delivery>(deliveryUrl(deliveryId))
        .then(withPlainIds);

const create = (request: CreateDeliveryRequest) =>
    client.post<CreateDeliveryRequest, string>(DELIVERIES, request)
        .then(withPlainIds);

const createDerived = (request: DeriveDeliveryRequest) =>
    client.post<DeriveDeliveryRequest, string>(`${DELIVERIES}/derived`, request)
        .then(withPlainIds);

const assignCarrier = (deliveryId: string, request: DeliveryCarrierRequest) =>
    client.put<DeliveryCarrierRequest, void>(`${deliveryUrl(deliveryId)}/carriers`, request);

const unassignCarrier = (deliveryId: string) =>
    client.delete<undefined, void>(`${deliveryUrl(deliveryId)}/carriers`, undefined);

const changePlan = (deliveryId: string, request: DeliveryPlanRequest) =>
    client.put<DeliveryPlanRequest, void>(`${deliveryUrl(deliveryId)}/plans`, request);

const DeliveryOverviewService = {query, get, create, createDerived, assignCarrier, unassignCarrier, changePlan};

export default DeliveryOverviewService;
