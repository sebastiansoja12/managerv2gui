import React from "react";
import pl from "../../../i18n/translate";
import {deliveryAttemptResultLabel, deliveryStepStatusLabel} from "../deliveryLabels";
import {deliveryStages, stageOf} from "../details/deliveryStages";
import {DeliveryListItem} from "../model/Delivery";

function DeliveryRowProgress({delivery}: {delivery: DeliveryListItem}) {
    const {status, lastStepStatus, attemptResult} = delivery;
    const stage = lastStepStatus && stageOf(lastStepStatus);
    const reached = stage ? deliveryStages.indexOf(stage) : -1;
    const tone = status === "CANCELED" || lastStepStatus === "ATTEMPT_FAILED" ? "danger"
        : status === "CLOSED" ? "success" : "primary";

    return (
        <div className="delivery-row-progress" data-tone={tone}>
            <span>{lastStepStatus ? deliveryStepStatusLabel(lastStepStatus) : pl.common.dash}</span>
            <span className="delivery-row-track" aria-hidden="true">
                {deliveryStages.map((item, index) => <i key={item} data-reached={index <= reached}/>)}
            </span>
            {attemptResult && <small>{deliveryAttemptResultLabel(attemptResult)}</small>}
        </div>
    );
}

export default DeliveryRowProgress;
