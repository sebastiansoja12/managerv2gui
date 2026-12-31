import React from "react";
import {Radar} from "components/ui/icons";
import Department from "../../../class/depots/Department";
import pl from "../../../i18n/translate";
import {departmentCodeLabel} from "../../Deliveries/deliveryLabels";
import {deliveryCancelReasonLabel, deliveryStepStatusLabel, failedAttempts, sortSteps} from "../deliveryLabels";
import {Delivery} from "../model/Delivery";
import DeliveryFacts from "./DeliveryFacts";
import DeliverySection from "./DeliverySection";

function DeliveryState({delivery, departments}: {delivery: Delivery; departments: Department[]}) {
    const labels = pl.deliveryOverview;
    const lastStep = sortSteps(delivery.steps).at(-1);
    const failed = failedAttempts(delivery.steps);

    return (
        <DeliverySection icon={Radar} title={labels.stateTitle}>
            <DeliveryFacts items={[
                [labels.currentDepartment, departmentCodeLabel(departments, delivery.currentDepartmentId)],
                [labels.filters.lastStep, lastStep && deliveryStepStatusLabel(lastStep.status)],
                [pl.deliveries.details.failedAttemptsLabel,
                    <span className="delivery-badge" data-tone={failed > 0 ? "danger" : "neutral"}>{failed}</span>],
                [labels.cancelReasonLabel, delivery.cancelReason && deliveryCancelReasonLabel(delivery.cancelReason)],
            ]}/>
        </DeliverySection>
    );
}

export default DeliveryState;
