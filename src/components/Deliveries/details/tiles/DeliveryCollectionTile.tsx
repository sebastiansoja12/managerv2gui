import React from "react";
import {Chip} from "components/ui";
import {LocalShipping} from "components/ui/icons";
import pl from "../../../../i18n/translate";
import {CarrierDto} from "../../../Carriers/model/Carrier";
import {courierVehicleOptions, vehicleLabel} from "../../../Couriers/courierOperationalData";
import {CourierDto} from "../../../Couriers/dto/CourierDto";
import {formatDeliveryDateTime} from "../../deliveryLabels";
import {Delivery} from "../../model/Delivery";
import {courierLabel} from "../deliveryDetails";
import DeliveryTile from "./DeliveryTile";

type DeliveryCollectionTileProps = {
    delivery: Delivery;
    couriers: CourierDto[];
    carriers: CarrierDto[];
};

function DeliveryCollectionTile({delivery, couriers, carriers}: DeliveryCollectionTileProps) {
    const collection = delivery.collectedBy;
    const collectedByAnotherCourier = Boolean(collection && delivery.supplierId
        && collection.supplierId !== delivery.supplierId);
    return <DeliveryTile wide icon={<LocalShipping fontSize="small"/>} title={pl.deliveries.details.collectionTitle}
                         action={collectedByAnotherCourier && <Chip size="small" color="warning"
                                                                    label={pl.deliveries.details.collectedByAnotherCourier}/>}
                         rows={[
        [pl.deliveries.supplierLabel, collection
            ? courierLabel(couriers, collection.supplierId) : pl.deliveries.details.notCollected],
        [pl.deliveries.vehicleLabel, collection?.vehicleId
            ? vehicleLabel(courierVehicleOptions(carriers, collection.vehicleId), collection.vehicleId)
            : pl.common.dash],
        [pl.deliveries.details.collectedAtLabel, formatDeliveryDateTime(collection?.collectedAt)],
    ]}/>;
}

export default DeliveryCollectionTile;
