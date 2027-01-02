import {DeliveryFilter, DeliverySort, DeliverySortField} from "../model/Delivery";

export const defaultDeliveryFilter: DeliveryFilter = {hideCanceled: true, hideClosed: false};

export const incompleteDeliveryFilter: DeliveryFilter = {
    hideCanceled: true, hideClosed: true, missingDestination: true, targetType: "SHIPMENT",
};

export const defaultDeliverySort: DeliverySort = {field: "CREATED", direction: "desc"};

export const deliveryPageSizes = [10, 25, 50, 100] as const;

const isSet = (value: unknown) => Array.isArray(value) ? value.length > 0 : Boolean(value);

export const activeFilterCount = (filter: DeliveryFilter, defaultFilter: DeliveryFilter) => {
    const names = Object.keys({...defaultFilter, ...filter}) as Array<keyof DeliveryFilter>;
    return names.filter((name) => name in defaultFilter
        ? (filter[name] || false) !== defaultFilter[name]
        : isSet(filter[name])).length;
};

export const toggleSort = (current: DeliverySort, field: DeliverySortField): DeliverySort => {
    if (current.field === field) {
        return {field, direction: current.direction === "asc" ? "desc" : "asc"};
    }
    return {field, direction: field === "CREATED" || field === "CLOSED_AT" ? "desc" : "asc"};
};
