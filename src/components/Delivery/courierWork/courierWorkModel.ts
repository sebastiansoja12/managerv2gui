import pl from "../../../i18n/translate";
import {CourierDto} from "../../Couriers/dto/CourierDto";
import {courierName, courierSupplierId, findCourier} from "../deliveryPeople";
import {CourierDeliveryStatus, CourierWorkState, CourierWorkSummary} from "../model/CourierWork";

export type CourierWorkRow = CourierWorkSummary & {
    name: string | null;
    otherDepartment: boolean;
};

export const courierWorkStates: CourierWorkState[] = ["TO_DO", "FAILED", "COMPLETED"];

export const courierDeliveryStatusLabel = (status: CourierDeliveryStatus) => pl.deliveries.courierWork.status[status];

export const courierDeliveryStatusTone = (status: CourierDeliveryStatus) => {
    if (status === "DELIVERED") {
        return "success";
    }
    if (status === "REJECTED" || status === "UNAVAILABLE") {
        return "danger";
    }
    return status === "DELIVERY" ? "warning" : "neutral";
};

const countFields: Record<CourierWorkState, "toDo" | "failed" | "completed"> = {
    TO_DO: "toDo",
    FAILED: "failed",
    COMPLETED: "completed",
};

const emptySummary = (supplierId: string | null): CourierWorkSummary =>
    ({supplierId, toDo: 0, failed: 0, completed: 0});

export const workCount = (summary: CourierWorkSummary, state: CourierWorkState) => summary[countFields[state]];

const hasWork = (summary: CourierWorkSummary) => summary.toDo + summary.failed + summary.completed > 0;

export const departmentCouriers = (couriers: CourierDto[], departmentCode: string) =>
    couriers.filter((courier) => courier.departmentCode?.value === departmentCode
        && (!courier.status || courier.status === "ACTIVE"));

// Deliveries without a courier come first, then active department couriers and anyone else who still has work here.
export const buildCourierWorkRows = (summaries: CourierWorkSummary[], couriers: CourierDto[],
                                     departmentCode: string): CourierWorkRow[] => {
    const homeIds = departmentCouriers(couriers, departmentCode)
        .map(courierSupplierId)
        .filter((supplierId): supplierId is string => supplierId !== null);
    const supplierIds = Array.from(new Set([
        ...homeIds,
        ...summaries.filter(hasWork).map((summary) => summary.supplierId)
            .filter((supplierId): supplierId is string => supplierId !== null),
    ]));
    const summaryOf = (supplierId: string | null) =>
        summaries.find((summary) => summary.supplierId === supplierId) || emptySummary(supplierId);
    const rows = supplierIds.map((supplierId) => {
        const courier = findCourier(couriers, supplierId);
        return {
            ...summaryOf(supplierId),
            name: courier ? courierName(courier) : supplierId,
            otherDepartment: Boolean(courier) && courier?.departmentCode?.value !== departmentCode,
        };
    }).sort((left, right) => (left.name || "").localeCompare(right.name || ""));
    return [{...summaryOf(null), name: null, otherDepartment: false}, ...rows];
};

// The delivery list is updated asynchronously, so a saved change is applied on screen without waiting for it.
export const moveCourierWork = (summaries: CourierWorkSummary[], from: string | null, to: string | null,
                                state: CourierWorkState, count: number): CourierWorkSummary[] => {
    if (from === to) {
        return summaries;
    }
    const field = countFields[state];
    const complete = [from, to].reduce((current, supplierId) =>
        current.some((summary) => summary.supplierId === supplierId)
            ? current : [...current, emptySummary(supplierId)], summaries);
    return complete.map((summary) => {
        if (summary.supplierId === from) {
            return {...summary, [field]: Math.max(0, summary[field] - count)};
        }
        return summary.supplierId === to ? {...summary, [field]: summary[field] + count} : summary;
    });
};
