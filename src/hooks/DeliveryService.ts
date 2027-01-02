import {ApiResult, QueryParams} from "../api/ApiResult";
import BackendClient from "../api/BackendClient";
import {CourierIntakeFilter, CourierIntakePage} from "../components/Delivery/model/CourierIntake";
import {CourierDeliveryPage, CourierWorkReassignRequest, CourierWorkReassignResult, CourierWorkState,
    CourierWorkSummary} from "../components/Delivery/model/CourierWork";
import {CreateDeliveryRequest, Delivery, DeliveryCarrierRequest, DeliveryFilter, DeliveryListPage, DeliveryPlanRequest,
    DeliveryRelation, DeliverySort, DeliveryTarget, DeriveDeliveryRequest} from "../components/Delivery/model/Delivery";
import http from "../http-common";

const client = new BackendClient(http);

const DELIVERIES = "/deliveries";

const COURIER_WORK = `${DELIVERIES}/courier-work`;

const queryParams = (base: QueryParams, filter: DeliveryFilter | CourierIntakeFilter): QueryParams => {
    const params: QueryParams = {...base};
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
    client.get<DeliveryListPage>(`${DELIVERIES}/query`, {
        params: queryParams({page, size, sort: sort.field, direction: sort.direction.toUpperCase()}, filter),
    }).then(withPlainIds);

const queryIntakes = (page: number, size: number, filter: CourierIntakeFilter) =>
    client.get<CourierIntakePage>(`${DELIVERIES}/intakes`, {params: queryParams({page, size}, filter)})
        .then(withPlainIds);

const deliveryUrl = (deliveryId: string) => `${DELIVERIES}/${encodeURIComponent(deliveryId)}`;

const get = (deliveryId: string) =>
    client.get<Delivery>(deliveryUrl(deliveryId))
        .then(withPlainIds);

const getLatest = ({type, id}: DeliveryTarget) =>
    client.get<Delivery>(`${DELIVERIES}/targets/${type}/${encodeURIComponent(id)}`)
        .then(withPlainIds);

const getRelations = (deliveryId: string) =>
    client.get<DeliveryRelation[]>(`${deliveryUrl(deliveryId)}/relations`)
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

const getCourierWork = (departmentId: string) =>
    client.get<CourierWorkSummary[]>(COURIER_WORK, {params: {departmentId}})
        .then(withPlainIds);

const getCourierWorkDeliveries = (departmentId: string, supplierId: string | null, state: CourierWorkState,
                                  page: number, size: number) =>
    client.get<CourierDeliveryPage>(`${COURIER_WORK}/deliveries`, {
        params: supplierId === null ? {departmentId, state, page, size} : {departmentId, supplierId, state, page, size},
    });

const toIdDto = (value: string | null) => value === null ? null : {value};

const reassignCourierWork = (request: CourierWorkReassignRequest) =>
    client.put<unknown, CourierWorkReassignResult>(`${COURIER_WORK}/suppliers`, {
        deliveryIds: request.deliveryIds.map(toIdDto),
        currentSupplierId: toIdDto(request.currentSupplierId),
        nextSupplierId: toIdDto(request.nextSupplierId),
        nextVehicleId: toIdDto(request.nextVehicleId),
    }).then(withPlainIds);

const DeliveryService = {
    query,
    queryIntakes,
    get,
    getLatest,
    getRelations,
    create,
    createDerived,
    assignCarrier,
    unassignCarrier,
    changePlan,
    getCourierWork,
    getCourierWorkDeliveries,
    reassignCourierWork,
};

export default DeliveryService;
