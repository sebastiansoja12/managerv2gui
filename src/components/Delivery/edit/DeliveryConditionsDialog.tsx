import React, {useState} from "react";
import {Checkbox, FormControlLabel, TextField} from "components/ui";
import DeliveryOverviewService from "../../../hooks/DeliveryOverviewService";
import pl from "../../../i18n/translate";
import {fromDateTimeInput, toDateTimeInput} from "../../Deliveries/details/deliveryDetails";
import {Delivery} from "../model/Delivery";
import DeliveryEditDialog from "./DeliveryEditDialog";
import {conditionsPlan} from "./deliveryPlan";

type DeliveryConditionsDialogProps = {
    delivery: Delivery;
    onClose: () => void;
    onSaved: () => void;
};

function DeliveryConditionsDialog({delivery, onClose, onSaved}: DeliveryConditionsDialogProps) {
    const [signatureRequired, setSignatureRequired] = useState(Boolean(delivery.conditions?.signatureRequired));
    const [instructions, setInstructions] = useState(delivery.conditions?.instructions || "");
    const [plannedAt, setPlannedAt] = useState(toDateTimeInput(delivery.conditions?.plannedAt));

    const save = () => DeliveryOverviewService.changePlan(delivery.id, conditionsPlan(delivery, {
        signatureRequired,
        instructions: instructions.trim() || null,
        plannedAt: fromDateTimeInput(plannedAt),
    }));

    return (
        <DeliveryEditDialog title={pl.deliveryOverview.edit.conditions} save={save} onClose={onClose} onSaved={onSaved}>
            <div className="delivery-edit-fields">
                <TextField size="small" type="datetime-local" label={pl.deliveries.plannedLabel} value={plannedAt}
                           onChange={(event: React.ChangeEvent<HTMLInputElement>) => setPlannedAt(event.target.value)}/>
                <TextField multiline rows={3} label={pl.deliveries.details.instructionsLabel} value={instructions}
                           onChange={(event: React.ChangeEvent<HTMLTextAreaElement>) =>
                               setInstructions(event.target.value)}/>
                <FormControlLabel label={pl.deliveryOverview.create.signatureRequired} control={
                    <Checkbox checked={signatureRequired}
                              onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                                  setSignatureRequired(event.target.checked)}/>
                }/>
            </div>
        </DeliveryEditDialog>
    );
}

export default DeliveryConditionsDialog;
