import React from "react";
import Department from "../../../class/depots/Department";
import pl from "../../../i18n/translate";
import {departmentCodeLabel} from "../../Deliveries/deliveryLabels";
import {pickupPointLabel} from "../../Deliveries/details/pickupPointLabels";
import {PickupPointDetails} from "../../PickupPoints/model/PickupPoint";
import DeliveryStepIcon from "../DeliveryStepIcon";
import {deliveryMethodLabel, deliveryStepStatusLabel} from "../deliveryLabels";
import {Delivery, DeliveryEndpoint} from "../model/Delivery";
import {deliveryStages, deliveryStageState} from "./deliveryStages";

type DeliveryRouteProps = {
    delivery: Delivery;
    departments: Department[];
    pickupPoints: Record<string, PickupPointDetails>;
};

function DeliveryRoute({delivery, departments, pickupPoints}: DeliveryRouteProps) {
    const endpoint = (label: string, {departmentId, method, pickupPointId}: DeliveryEndpoint) => {
        const city = departments.find((item) => String(item.departmentId) === departmentId)?.address?.city;
        return (
            <div className="delivery-route-end">
                <span>{label}</span>
                {departmentId
                    ? <strong>{departmentCodeLabel(departments, departmentId)}</strong>
                    : <strong className="delivery-missing">{pl.deliveries.destinationNotDetermined}</strong>}
                <span>{[city, method && deliveryMethodLabel(method)].filter(Boolean).join(" · ")}</span>
                {pickupPointId && <span>{pickupPointLabel(pickupPoints, pickupPointId)}</span>}
            </div>
        );
    };

    return (
        <div className="delivery-route">
            {endpoint(pl.deliveryOverview.originDepartment, delivery.origin)}
            <ol aria-label={pl.deliveries.details.progressTitle}>
                {deliveryStages.map((stage) => {
                    const state = deliveryStageState(delivery, stage);
                    return (
                        <li key={stage} data-state={state} aria-current={state === "current" ? "step" : undefined}>
                            <span><DeliveryStepIcon status={stage}/></span>{deliveryStepStatusLabel(stage)}</li>
                    );
                })}
            </ol>
            {endpoint(pl.deliveryOverview.destinationDepartment, delivery.destination)}
        </div>
    );
}

export default DeliveryRoute;
