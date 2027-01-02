import React from "react";
import {Link} from "react-router-dom";
import {Layers} from "components/ui/icons";
import pl from "../../i18n/translate";
import {deliveryCancelReasonLabel, deliveryPath} from "./deliveryLabels";
import {Delivery, DeliveryRelation} from "./model/Delivery";

type DeliveryReplacedNoticeProps = {
    delivery: Delivery;
    relations: DeliveryRelation[];
};

function DeliveryReplacedNotice({delivery: {id, cancelReason}, relations}: DeliveryReplacedNoticeProps) {
    if (cancelReason !== "CONSOLIDATED") {
        return null;
    }
    const replacement = relations.find(({type, earlierDeliveryId}) =>
        type === "CONSOLIDATION" && earlierDeliveryId === id);

    return (
        <div className="delivery-replaced" role="note">
            <Layers/>
            <strong>{deliveryCancelReasonLabel(cancelReason)}</strong>
            {replacement && <Link to={deliveryPath(replacement.laterDeliveryId)}>
                {pl.deliveries.details.openPalletDelivery}</Link>}
        </div>
    );
}

export default DeliveryReplacedNotice;
