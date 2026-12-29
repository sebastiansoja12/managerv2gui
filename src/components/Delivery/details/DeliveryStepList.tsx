import React from "react";
import Department from "../../../class/depots/Department";
import pl from "../../../i18n/translate";
import {departmentCodeLabel, formatDeliveryDateTime, handoverPlaceLabel} from "../../Deliveries/deliveryLabels";
import {pickupPointLabel} from "../../Deliveries/details/pickupPointLabels";
import {useDeliveryPeople} from "../../Deliveries/details/useDeliveryPeople";
import {PickupPointDetails} from "../../PickupPoints/model/PickupPoint";
import {deliveryAttemptResultLabel, deliveryLocationLabel, deliveryStepStatusLabel, sortSteps} from "../deliveryLabels";
import {DeliveryStep} from "../model/Delivery";

type DeliveryStepListProps = {
    steps: DeliveryStep[];
    departments: Department[];
    pickupPoints: Record<string, PickupPointDetails>;
    vehicleName: (vehicleId: string | null | undefined) => string;
};

function DeliveryStepList({steps, departments, pickupPoints, vehicleName}: DeliveryStepListProps) {
    const {userName, courierCode} = useDeliveryPeople();

    if (steps.length === 0) {
        return <div className="deliveries-state">{pl.deliveries.noSteps}</div>;
    }

    const placeLabel = ({location}: DeliveryStep) => {
        if (!location) {
            return pl.common.dash;
        }
        const place = deliveryLocationLabel(location.type);
        return location.pickupPointId ? `${place} · ${pickupPointLabel(pickupPoints, location.pickupPointId)}` : place;
    };

    const facts = (step: DeliveryStep): Array<[string, string]> => [
        [pl.deliveryOverview.occurredAt, formatDeliveryDateTime(step.occurredAt)],
        [pl.deliveryOverview.place, placeLabel(step)],
        [pl.deliveries.departmentLabel, departmentCodeLabel(departments, step.location?.departmentId)],
        [pl.deliveries.userLabel, userName(step.userId)],
        [pl.deliveries.courierLabel, courierCode(step.carrier?.supplierId)],
        [pl.deliveries.vehicleLabel, vehicleName(step.carrier?.vehicleId)],
    ];

    const extras = (step: DeliveryStep): Array<[string, string | null | undefined]> => [
        [pl.deliveries.handoverPlaceLabel, handoverPlaceLabel(step.handoverReceipt?.handoverPlace)],
        [pl.deliveries.handoverReceivedByLabel, step.handoverReceipt?.receivedBy],
        [pl.deliveries.handoverNoteLabel, step.handoverReceipt?.note],
        [pl.deliveries.details.signatureIdLabel, step.signatureId],
        [pl.deliveries.commentLabel, step.comment],
    ];

    return (
        <ol className="deliveries-timeline">
            {sortSteps(steps).map((step) => (
                <li key={step.stepNumber}>
                    <span className="deliveries-step-number">{step.stepNumber}</span>
                    <div>
                        <div className="deliveries-step-heading">
                            <strong>{deliveryStepStatusLabel(step.status)}</strong>
                            {step.attemptResult && <span className="deliveries-badge deliveries-badge-danger">
                                {deliveryAttemptResultLabel(step.attemptResult)}</span>}
                        </div>
                        <dl className="deliveries-attempt-details">
                            {facts(step).map(([label, value]) =>
                                <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
                        </dl>
                        {extras(step).filter(([, value]) => value).map(([label, value]) =>
                            <p key={label}>{label}: {value}</p>)}
                    </div>
                </li>
            ))}
        </ol>
    );
}

export default DeliveryStepList;
