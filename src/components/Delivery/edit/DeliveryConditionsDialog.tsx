import React, {useState} from "react";
import {Checkbox, FormControlLabel, TextField} from "components/ui";
import DeliveryService from "../../../hooks/DeliveryService";
import pl from "../../../i18n/translate";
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
    const [plannedAt, setPlannedAt] = useState(delivery.conditions?.plannedAt?.slice(0, 16) || "");

    const save = () => DeliveryService.changePlan(delivery.id, conditionsPlan(delivery, {
        signatureRequired,
        instructions: instructions.trim() || null,
        plannedAt: plannedAt ? `${plannedAt}:00` : null,
    }));

    return (
        <DeliveryEditDialog title={pl.deliveries.edit.conditions} save={save} onClose={onClose} onSaved={onSaved}>
            <div className="delivery-edit-fields">
                <TextField size="small" type="datetime-local" label={pl.deliveries.plannedLabel} value={plannedAt}
                           onChange={(event: React.ChangeEvent<HTMLInputElement>) => setPlannedAt(event.target.value)}/>
                <TextField multiline rows={3} label={pl.deliveries.details.instructionsLabel} value={instructions}
                           onChange={(event: React.ChangeEvent<HTMLTextAreaElement>) =>
                               setInstructions(event.target.value)}/>
                <FormControlLabel label={pl.deliveries.create.signatureRequired} control={
                    <Checkbox checked={signatureRequired}
                              onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                                  setSignatureRequired(event.target.checked)}/>
                }/>
            </div>
        </DeliveryEditDialog>
    );
}

export default DeliveryConditionsDialog;
