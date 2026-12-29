import {DeliveryFilter, DeliverySort, DeliverySortField} from "../model/Delivery";

export const defaultDeliveryFilter: DeliveryFilter = {hideCanceled: true, hideClosed: false};

export const defaultDeliverySort: DeliverySort = {field: "CREATED", direction: "desc"};

export const deliveryPageSizes = [10, 25, 50, 100] as const;

const isSet = (value: unknown) => Array.isArray(value) ? value.length > 0 : Boolean(value);

export const activeFilterCount = (filter: DeliveryFilter) => {
    const names = Object.keys({...defaultDeliveryFilter, ...filter}) as Array<keyof DeliveryFilter>;
    return names.filter((name) => typeof defaultDeliveryFilter[name] === "boolean"
        ? Boolean(filter[name]) !== defaultDeliveryFilter[name]
        : isSet(filter[name])).length;
};

export const toggleSort = (current: DeliverySort, field: DeliverySortField): DeliverySort => {
    if (current.field === field) {
        return {field, direction: current.direction === "asc" ? "desc" : "asc"};
    }
    return {field, direction: field === "CREATED" || field === "CLOSED_AT" ? "desc" : "asc"};
};
