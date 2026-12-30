import React from "react";
import {MenuItem, TextField} from "components/ui";
import {deliveryTargetTypeLabel} from "../deliveryLabels";
import {deliveryTargetTypes, DeliveryTargetType} from "../model/Delivery";
import {TargetInput} from "./deliveryCreateModel";

type DeliveryTargetFieldsProps = {
    value: TargetInput;
    typeLabel: string;
    numberLabels: Record<DeliveryTargetType, string>;
    onChange: (value: TargetInput) => void;
};

function DeliveryTargetFields({value, typeLabel, numberLabels, onChange}: DeliveryTargetFieldsProps) {
    return (
        <div className="delivery-create-grid">
            <TextField select size="small" label={typeLabel} value={value.type}
                       onChange={(event: React.ChangeEvent<HTMLSelectElement>) =>
                           onChange({...value, type: event.target.value as DeliveryTargetType})}>
                {deliveryTargetTypes.map((type) =>
                    <MenuItem key={type} value={type}>{deliveryTargetTypeLabel(type)}</MenuItem>)}
            </TextField>
            <TextField required size="small" label={numberLabels[value.type]} value={value.trackingNumber}
                       onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                           onChange({...value, trackingNumber: event.target.value})}/>
        </div>
    );
}

export default DeliveryTargetFields;
