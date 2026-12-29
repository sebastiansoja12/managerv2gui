import React from "react";
import pl from "../../../i18n/translate";
import {deliveryStepStatusLabel} from "../deliveryLabels";
import {Delivery} from "../model/Delivery";
import {deliveryStages, deliveryStageState} from "./deliveryStages";

function DeliveryProgress({delivery}: {delivery: Delivery}) {
    return (
        <section className="shipment-dashboard-card deliveries-progress delivery-overview-progress"
                 aria-label={pl.deliveries.details.progressTitle}>
            <ol>
                {deliveryStages.map((stage, index) => {
                    const state = deliveryStageState(delivery, stage);
                    return (
                        <li key={stage} data-state={state} aria-current={state === "current" ? "step" : undefined}>
                            <span className="deliveries-progress-dot">{index + 1}</span>
                            <span>{deliveryStepStatusLabel(stage)}</span>
                        </li>
                    );
                })}
            </ol>
        </section>
    );
}

export default DeliveryProgress;
