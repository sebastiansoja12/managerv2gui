import React from "react";
import {deliveryStatusLabel, deliveryStatusTone} from "./deliveryLabels";
import {DeliveryStatus} from "./model/Delivery";

function DeliveryStatusBadge({status}: {status: DeliveryStatus}) {
    return <span className="delivery-badge" data-tone={deliveryStatusTone(status)}>{deliveryStatusLabel(status)}</span>;
}

export default DeliveryStatusBadge;
