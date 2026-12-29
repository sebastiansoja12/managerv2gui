import {ApiResult, QueryParams} from "../api/ApiResult";
import BackendClient from "../api/BackendClient";
import {Delivery, DeliveryFilter, DeliveryListPage, DeliverySort} from "../components/Delivery/model/Delivery";
import http from "../http-common";
import pl from "../i18n/translate";

const client = new BackendClient(http);

const queryParams = (page: number, size: number, filter: DeliveryFilter, sort: DeliverySort): QueryParams => {
    const params: QueryParams = {page, size, sort: sort.field, direction: sort.direction};
    Object.entries(filter).forEach(([name, value]) => {
        const param = Array.isArray(value) ? value.join(",") : value;
        if (param) {
            params[name] = param;
        }
    });
    return params;
};

// Until the backend switches to the new Delivery module, the same addresses answer without target and status.
const isNewDelivery = (delivery: {target?: unknown; status?: unknown}) => Boolean(delivery.target && delivery.status);

const requireNewDeliveries = <T, >(response: ApiResult<T>, deliveries: Array<{target?: unknown; status?: unknown}>) => {
    if (!deliveries.every(isNewDelivery)) {
        throw new Error(pl.deliveryOverview.unavailable);
    }
    return response;
};

const query = (page: number, size: number, filter: DeliveryFilter, sort: DeliverySort) =>
    client.get<DeliveryListPage>("/deliveries/query", {params: queryParams(page, size, filter, sort)})
        .then((response) => requireNewDeliveries(response, response.data.items));

const get = (deliveryId: string) =>
    client.get<Delivery>(`/deliveries/${encodeURIComponent(deliveryId)}`)
        .then((response) => requireNewDeliveries(response, [response.data]));

const DeliveryOverviewService = {query, get};

export default DeliveryOverviewService;
