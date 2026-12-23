import {QueryParams} from "../api/ApiResult";
import BackendClient from "../api/BackendClient";
import {
    CourierWorkReassignRequest,
    CourierWorkReassignResult,
    CourierWorkState,
    CourierWorkSummary,
    Delivery,
    DeliveryCarrierRequest,
    DeliveryConditionsRequest,
    DeliveryHistoryEntry,
    DeliveryListPage,
    DeliveryQueryFilter,
    DeliveryRelation,
    DeliveryRouteRequest,
    DeliverySignature,
} from "../components/Deliveries/model/Delivery";
import http from "../http-common";

const client = new BackendClient(http);

const queryParams = (page: number, size: number, filter: DeliveryQueryFilter): QueryParams => {
    const params: QueryParams = {page, size};
    Object.entries(filter).forEach(([name, value]) => {
        if (Array.isArray(value)) {
            if (value.length) {
                params[name] = value.join(",");
            }
        } else if (value !== undefined && value !== "" && value !== false) {
            params[name] = value;
        }
    });
    return params;
};

const query = (page: number, size: number, filter: DeliveryQueryFilter = {}) =>
    client.get<DeliveryListPage>("/deliveries/query", {params: queryParams(page, size, filter)});

type IdDto = {value: string | number};

type CourierWorkSummaryResponse = Omit<CourierWorkSummary, "supplierId"> & {supplierId: IdDto | null};

const toIdDto = (value: string | null): IdDto | null => value === null ? null : {value};

const getCourierWork = (departmentId: number | string) =>
    client.get<CourierWorkSummaryResponse[]>("/deliveries/courier-work", {params: {departmentId}})
        .then((response) => ({
            ...response,
            data: response.data.map((summary): CourierWorkSummary =>
                ({...summary, supplierId: summary.supplierId && String(summary.supplierId.value)})),
        }));

const getCourierWorkDeliveries = (departmentId: number | string, supplierId: string | null, state: CourierWorkState,
                                  page: number, size: number) =>
    client.get<DeliveryListPage>("/deliveries/courier-work/deliveries", {
        params: supplierId === null ? {departmentId, state, page, size} : {departmentId, supplierId, state, page, size},
    });

const reassignCourierWork = (request: CourierWorkReassignRequest) =>
    client.put<unknown, {changedDeliveryIds: IdDto[]}>("/deliveries/courier-work/suppliers", {
        deliveryIds: request.deliveryIds.map(toIdDto),
        currentSupplierId: toIdDto(request.currentSupplierId),
        nextSupplierId: toIdDto(request.nextSupplierId),
        nextVehicleId: toIdDto(request.nextVehicleId),
    }).then((response) => ({
        ...response,
        data: {changedDeliveryIds: response.data.changedDeliveryIds.map((id) => String(id.value))} as CourierWorkReassignResult,
    }));

const getByDepartment = (departmentId: number | string, offset: number, limit: number) =>
    client.get<Delivery[]>("/deliveries", {params: {offset, limit, departmentId}});

const get = (deliveryId: string) => client.get<Delivery>(`/deliveries/${encodeURIComponent(deliveryId)}`);

const getByTrackingNumber = (trackingNumber: string) =>
    client.get<Delivery>(`/deliveries/by-tracking-number/${encodeURIComponent(trackingNumber)}`);

const getByPalletId = (palletId: string) =>
    client.get<Delivery>(`/deliveries/by-pallet/${encodeURIComponent(palletId)}`);

const deliveryPath = (deliveryId: string) => `/deliveries/${encodeURIComponent(deliveryId)}`;

const stepPath = (deliveryId: string, stepNumber: number) => `${deliveryPath(deliveryId)}/steps/${stepNumber}`;

const getRelated = (deliveryId: string) => client.get<DeliveryRelation[]>(`${deliveryPath(deliveryId)}/related`);

const getHistory = (deliveryId: string) =>
    client.get<DeliveryHistoryEntry[]>(`${deliveryPath(deliveryId)}/history`);

const getSignature = (deliveryId: string) =>
    client.get<DeliverySignature>(`${deliveryPath(deliveryId)}/signature`);

const assignSupplier = (deliveryId: string, request: DeliveryCarrierRequest) =>
    client.put<DeliveryCarrierRequest, Delivery>(`${deliveryPath(deliveryId)}/supplier`, request);

const unassignSupplier = (deliveryId: string) =>
    client.delete<undefined, Delivery>(`${deliveryPath(deliveryId)}/supplier`, undefined);

const changeRoute = (deliveryId: string, request: DeliveryRouteRequest) =>
    client.put<DeliveryRouteRequest, Delivery>(`${deliveryPath(deliveryId)}/route`, request);

const resolveDestination = (deliveryId: string) =>
    client.post<Record<string, never>, Delivery>(`${deliveryPath(deliveryId)}/destination/resolve`, {});

const changeConditions = (deliveryId: string, request: DeliveryConditionsRequest) =>
    client.put<DeliveryConditionsRequest, Delivery>(`${deliveryPath(deliveryId)}/conditions`, request);

const registerAttempt = (deliveryId: string, deliveryStatus: string, comment: string | null) =>
    client.post<{deliveryStatus: string; comment: string | null}, Delivery>(`${deliveryPath(deliveryId)}/attempts`,
        {deliveryStatus, comment});

const complete = (deliveryId: string) =>
    client.post<Record<string, never>, Delivery>(`${deliveryPath(deliveryId)}/complete`, {});

const commentStep = (deliveryId: string, stepNumber: number, comment: string | null) =>
    client.put<{comment: string | null}, Delivery>(`${stepPath(deliveryId, stepNumber)}/comment`, {comment});

const correctStepStatus = (deliveryId: string, stepNumber: number, deliveryStatus: string) =>
    client.put<{deliveryStatus: string}, Delivery>(`${stepPath(deliveryId, stepNumber)}/status`, {deliveryStatus});

const attachStepSignature = (deliveryId: string, stepNumber: number, signatureId: string) =>
    client.put<{signatureId: string}, Delivery>(`${stepPath(deliveryId, stepNumber)}/signature`, {signatureId});

const reassignStepCarrier = (deliveryId: string, stepNumber: number, request: DeliveryCarrierRequest) =>
    client.put<DeliveryCarrierRequest, Delivery>(`${stepPath(deliveryId, stepNumber)}/carrier`, request);

const cancel = (deliveryId: string) =>
    client.post<Record<string, never>, void>(`/deliveries/${encodeURIComponent(deliveryId)}/cancel`, {});

const DeliveryService = {
    query,
    getCourierWork,
    getCourierWorkDeliveries,
    reassignCourierWork,
    getByDepartment,
    get,
    getByTrackingNumber,
    getByPalletId,
    getRelated,
    getHistory,
    getSignature,
    assignSupplier,
    unassignSupplier,
    changeRoute,
    resolveDestination,
    changeConditions,
    registerAttempt,
    complete,
    commentStep,
    correctStepStatus,
    attachStepSignature,
    reassignStepCarrier,
    cancel,
};

export default DeliveryService;
