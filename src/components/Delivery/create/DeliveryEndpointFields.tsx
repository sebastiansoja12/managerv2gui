import React from "react";
import {MenuItem, TextField} from "components/ui";
import Department from "../../../class/depots/Department";
import PickupPointPicker from "../../Deliveries/details/dialogs/PickupPointPicker";
import DepartmentPicker from "../../Departments/DepartmentPicker";
import {DeliveryMethod, PickupMethod} from "../model/Delivery";
import {EndpointInput, usesPickupPoint} from "./deliveryCreateModel";

type DeliveryEndpointFieldsProps<T extends PickupMethod | DeliveryMethod> = {
    value: EndpointInput<T>;
    departments: Department[];
    methods: readonly T[];
    methodLabel: (method: T) => string;
    labels: {department: string; method: string; pickupPoint: string};
    onChange: (value: EndpointInput<T>) => void;
};

function DeliveryEndpointFields<T extends PickupMethod | DeliveryMethod>(
    {value, departments, methods, methodLabel, labels, onChange}: DeliveryEndpointFieldsProps<T>) {
    return (
        <div className="delivery-create-grid">
            <DepartmentPicker floating required departments={departments} label={labels.department}
                              value={value.departmentId}
                              onChange={(departmentId) => onChange({...value, departmentId})}/>
            <TextField select size="small" label={labels.method} value={value.method}
                       onChange={(event: React.ChangeEvent<HTMLSelectElement>) => onChange({...value,
                           method: event.target.value as T, pickupPointId: "", pickupPointName: ""})}>
                {methods.map((method) => <MenuItem key={method} value={method}>{methodLabel(method)}</MenuItem>)}
            </TextField>
            {usesPickupPoint(value.method) && <PickupPointPicker
                label={labels.pickupPoint} value={value.pickupPointId} selectedLabel={value.pickupPointName}
                onChange={(pickupPointId, pickupPointName) => onChange({...value, pickupPointId, pickupPointName})}/>}
        </div>
    );
}

export default DeliveryEndpointFields;
