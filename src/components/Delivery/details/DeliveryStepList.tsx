import React from "react";
import {RouteOutlined} from "components/ui/icons";
import Department from "../../../class/depots/Department";
import pl from "../../../i18n/translate";
import {departmentCodeLabel, formatDeliveryDateTime, handoverPlaceLabel} from "../../Deliveries/deliveryLabels";
import {pickupPointLabel} from "../../Deliveries/details/pickupPointLabels";
import {useDeliveryPeople} from "../../Deliveries/details/useDeliveryPeople";
import {PickupPointDetails} from "../../PickupPoints/model/PickupPoint";
import {deliveryAttemptResultLabel, deliveryLocationLabel, deliveryStepStatusLabel, deliveryStepTone,
    sortSteps} from "../deliveryLabels";
import DeliveryStepIcon from "../DeliveryStepIcon";
import {DeliveryStep} from "../model/Delivery";
import DeliverySection from "./DeliverySection";

type DeliveryStepListProps = {
    steps: DeliveryStep[];
    departments: Department[];
    pickupPoints: Record<string, PickupPointDetails>;
    vehicleName: (vehicleId: string) => string;
};

function DeliveryStepList({steps, departments, pickupPoints, vehicleName}: DeliveryStepListProps) {
    const {userName, courierCode} = useDeliveryPeople();

    const place = ({location}: DeliveryStep) => location && [
        deliveryLocationLabel(location.type),
        location.pickupPointId && pickupPointLabel(pickupPoints, location.pickupPointId),
        location.departmentId && departmentCodeLabel(departments, location.departmentId),
    ].filter(Boolean).join(" · ");

    const facts = ({userId, carrier, handoverReceipt, signatureId, comment}: DeliveryStep) => [
        [pl.deliveries.userLabel, userId && userName(userId)],
        [pl.deliveries.courierLabel, carrier && courierCode(carrier.supplierId)],
        [pl.deliveries.vehicleLabel, carrier?.vehicleId && vehicleName(carrier.vehicleId)],
        [pl.deliveries.handoverPlaceLabel, handoverReceipt?.handoverPlace
            && handoverPlaceLabel(handoverReceipt.handoverPlace)],
        [pl.deliveries.handoverReceivedByLabel, handoverReceipt?.receivedBy],
        [pl.deliveries.handoverNoteLabel, handoverReceipt?.note],
        [pl.deliveries.details.signatureIdLabel, signatureId],
        [pl.deliveries.commentLabel, comment],
    ].filter(([, value]) => value);

    return (
        <DeliverySection icon={RouteOutlined} title={pl.deliveryOverview.stepsTitle}
                         aside={<span className="delivery-badge" data-tone="neutral">{steps.length}</span>}>
            {steps.length === 0 && <p className="delivery-empty">{pl.deliveries.noSteps}</p>}
            <ol className="delivery-steps">
                {sortSteps(steps).reverse().map((step) => (
                    <li key={step.stepNumber} data-tone={deliveryStepTone(step.status)}>
                        <span className="delivery-step-icon"><DeliveryStepIcon status={step.status}/></span>
                        <div>
                            <strong>{deliveryStepStatusLabel(step.status)}</strong>
                            <time dateTime={step.occurredAt}>{formatDeliveryDateTime(step.occurredAt)}</time>
                            {step.attemptResult && <span className="delivery-badge" data-tone="danger">
                                {deliveryAttemptResultLabel(step.attemptResult)}</span>}
                            <p>{place(step)}</p>
                            {facts(step).map(([label, value]) => <p key={label}>{label}: {value}</p>)}
                        </div>
                    </li>
                ))}
            </ol>
        </DeliverySection>
    );
}

export default DeliveryStepList;
