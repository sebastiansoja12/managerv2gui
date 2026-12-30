import React from "react";
import {LocalShipping, Person} from "components/ui/icons";
import pl from "../../../i18n/translate";
import {formatDeliveryDateTime} from "../../Deliveries/deliveryLabels";
import {useDeliveryPeople} from "../../Deliveries/details/useDeliveryPeople";
import DeliveryEditButton from "../edit/DeliveryEditButton";
import {Delivery} from "../model/Delivery";
import DeliveryFacts from "./DeliveryFacts";
import DeliverySection from "./DeliverySection";

type DeliveryCourierProps = {
    delivery: Delivery;
    vehicleName: (vehicleId: string) => string;
    onEdit?: () => void;
};

function DeliveryCourier({delivery: {carrier, collectedBy}, vehicleName, onEdit}: DeliveryCourierProps) {
    const {courierCode} = useDeliveryPeople();
    const labels = pl.deliveryOverview;

    return (
        <DeliverySection icon={LocalShipping} title={pl.deliveries.details.carrierTitle}
                         aside={onEdit && (carrier
                             ? <DeliveryEditButton label={labels.edit.carrier} onClick={onEdit}/>
                             : <DeliveryEditButton label={pl.deliveries.details.assignCarrier}
                                                   text={labels.edit.assign} onClick={onEdit}/>)}>
            <div className="delivery-courier" data-assigned={Boolean(carrier)}>
                <span><Person/></span>
                <div>
                    <strong>{carrier ? courierCode(carrier.supplierId) : pl.deliveries.details.noCarrier}</strong>
                    {carrier?.vehicleId && <small>{vehicleName(carrier.vehicleId)}</small>}
                </div>
            </div>
            {collectedBy && <DeliveryFacts items={[
                [labels.collectedBy, courierCode(collectedBy.supplierId)],
                [labels.collectedAt, formatDeliveryDateTime(collectedBy.collectedAt)],
                [labels.releasedAt, collectedBy.releasedAt && formatDeliveryDateTime(collectedBy.releasedAt)],
            ]}/>}
        </DeliverySection>
    );
}

export default DeliveryCourier;
