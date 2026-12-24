import React from "react";
import pl from "../../i18n/translate";
import {TrackingEvent} from "./model/trackedShipment";

type TrackingHistoryProps = {
    events: TrackingEvent[];
};

const eventLabel = (status: TrackingEvent["status"]) => (
    (pl.shipmentTracking.events as Partial<Record<TrackingEvent["status"], string>>)[status] || pl.shipments.status[status]
);

const formatDate = (occurredAt: string) => new Date(occurredAt).toLocaleString(pl.common.locale, {
    day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit",
});

function TrackingHistory({events}: TrackingHistoryProps) {
    const newestFirst = [...events].sort((first, second) => second.occurredAt.localeCompare(first.occurredAt));

    return (
        <section aria-labelledby="shipment-tracking-history">
            <h2 id="shipment-tracking-history" className="m-0 mb-2 text-base font-semibold text-foreground">{pl.shipmentTracking.history}</h2>
            <ol className="m-0 list-none p-0">
                {newestFirst.map((event, index) => (
                    <li key={`${event.occurredAt}-${event.status}`}
                        className={`grid grid-cols-[6.5rem_minmax(0,1fr)_auto] items-baseline gap-3 border-0 border-t border-solid border-border py-2.5 text-sm ${index === 0 ? "font-semibold text-foreground" : "text-muted-foreground"}`}>
                        <time dateTime={event.occurredAt} className="tabular-nums">{formatDate(event.occurredAt)}</time>
                        <span>{eventLabel(event.status)}</span>
                        <span>{event.city}</span>
                    </li>
                ))}
            </ol>
        </section>
    );
}

export default TrackingHistory;
