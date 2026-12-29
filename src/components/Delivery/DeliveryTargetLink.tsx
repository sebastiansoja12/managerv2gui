import React from "react";
import {Link} from "react-router-dom";
import {deliveryTargetPath} from "./deliveryLabels";
import {DeliveryTarget} from "./model/Delivery";

function DeliveryTargetLink({target}: {target: DeliveryTarget}) {
    const path = deliveryTargetPath(target);
    return path
        ? <Link className="dlv-target" title={target.id} to={path}>{target.id}</Link>
        : <span className="dlv-target" title={target.id}>{target.id}</span>;
}

export default DeliveryTargetLink;
