import React from "react";
import {AccessTime} from "components/ui/icons";
import pl from "../../../i18n/translate";
import {formatDeliveryDateTime} from "../deliveryLabels";
import {Delivery} from "../model/Delivery";
import DeliveryFacts from "./DeliveryFacts";
import DeliverySection from "./DeliverySection";

function DeliveryDates({delivery: {createdAt, acceptedAt, closedAt, conditions}}: {delivery: Delivery}) {
    return (
        <DeliverySection icon={AccessTime} title={pl.deliveries.timeCardTitle}>
            <DeliveryFacts items={[
                [pl.deliveries.columns.created, formatDeliveryDateTime(createdAt)],
                [pl.deliveries.acceptedAt, acceptedAt && formatDeliveryDateTime(acceptedAt)],
                [pl.deliveries.plannedLabel, conditions?.plannedAt && formatDeliveryDateTime(conditions.plannedAt)],
                [pl.deliveries.closedAt, closedAt && formatDeliveryDateTime(closedAt)],
            ]}/>
        </DeliverySection>
    );
}

export default DeliveryDates;
