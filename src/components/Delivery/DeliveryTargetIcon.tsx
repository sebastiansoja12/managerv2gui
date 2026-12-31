import React from "react";
import {Inventory2, Layers} from "components/ui/icons";
import {DeliveryTargetType} from "./model/Delivery";

function DeliveryTargetIcon({type}: {type: DeliveryTargetType}) {
    return <span className="delivery-symbol" data-type={type}>{type === "PALLET" ? <Layers/> : <Inventory2/>}</span>;
}

export default DeliveryTargetIcon;
