import React from "react";
import pl from "../../../i18n/translate";
import {deliveryStatusLabel} from "../deliveryLabels";
import {DeliveryStatus, deliveryStatuses} from "../model/Delivery";

type DeliveryStatusTabsProps = {
    value?: DeliveryStatus;
    onChange: (status?: DeliveryStatus) => void;
};

function DeliveryStatusTabs({value, onChange}: DeliveryStatusTabsProps) {
    const tab = (label: string, status?: DeliveryStatus) => (
        <button key={label} type="button" aria-pressed={value === status} onClick={() => onChange(status)}>{label}</button>
    );

    return (
        <div className="delivery-tabs" role="group" aria-label={pl.deliveries.filters.deliveryStatus}>
            {tab(pl.deliveries.filters.all)}
            {deliveryStatuses.map((status) => tab(deliveryStatusLabel(status), status))}
        </div>
    );
}

export default DeliveryStatusTabs;
