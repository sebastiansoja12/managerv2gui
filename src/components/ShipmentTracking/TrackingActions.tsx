import React from "react";
import {Link} from "react-router-dom";
import {Button} from "components/ui";
import pl from "../../i18n/translate";
import {isReturnable, TrackedShipment} from "./model/trackedShipment";
import {trackingStageOf} from "./model/trackingStage";

const ACTION_CLASS = "flex min-h-10 w-full items-center justify-center rounded-xl border border-border px-4 text-sm font-semibold text-foreground no-underline";

type TrackingActionProps = {
    available: boolean;
    label: string;
    to: string;
    unavailableHint: string;
};

function TrackingAction({available, label, to, unavailableHint}: TrackingActionProps) {
    if (available) {
        return <Link data-ui="button" data-variant="outlined" className={ACTION_CLASS} to={to}>{label}</Link>;
    }
    return (
        <div className="grid content-start gap-1">
            <Button disabled fullWidth variant="outlined">{label}</Button>
            <span className="text-center text-xs text-muted-foreground">{unavailableHint}</span>
        </div>
    );
}

function TrackingActions({shipment}: {shipment: TrackedShipment}) {
    const translations = pl.shipmentTracking;
    const onUsualPath = trackingStageOf(shipment.status) !== null;
    const returnable = isReturnable(shipment);

    if (!onUsualPath && !shipment.reroutable && !returnable) {
        return null;
    }
    return (
        <div className="grid items-start gap-3 sm:grid-cols-2">
            {onUsualPath || shipment.reroutable ? (
                <TrackingAction available={shipment.reroutable} label={translations.editData}
                                to={`/shipment-edit/${encodeURIComponent(shipment.trackingNumber)}`}
                                unavailableHint={translations.editUnavailable}/>
            ) : null}
            {onUsualPath || returnable ? (
                <TrackingAction available={returnable} label={translations.requestReturn} to="/return-request"
                                unavailableHint={translations.returnUnavailable}/>
            ) : null}
        </div>
    );
}

export default TrackingActions;
