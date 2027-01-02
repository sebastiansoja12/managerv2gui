import React, {useState} from "react";
import {MenuItem, TextField} from "components/ui";
import pl from "../../../i18n/translate";
import {CourierDto} from "../../Couriers/dto/CourierDto";
import {courierName, courierSupplierId, findCourier} from "../deliveryPeople";
import {DeliveryCarrier} from "../model/Delivery";
import DeliveryEditDialog from "./DeliveryEditDialog";

type CourierDialogProps = {
    title: string;
    couriers: CourierDto[];
    carrier: DeliveryCarrier | null;
    vehicleName: (vehicleId: string) => string;
    save: (carrier: DeliveryCarrier | null) => Promise<unknown>;
    onClose: () => void;
    onSaved: () => void;
};

function CourierDialog({title, couriers, carrier, vehicleName, save, onClose, onSaved}: CourierDialogProps) {
    const [supplierId, setSupplierId] = useState(carrier?.supplierId || "");
    const labels = pl.deliveries.details;

    // The vehicle is not chosen here: it is the one assigned to the selected courier.
    const courier = findCourier(couriers, supplierId);
    const courierVehicle = courier?.vehicleId?.value;
    const keptVehicle = supplierId && supplierId === carrier?.supplierId ? carrier.vehicleId : null;
    const vehicleId = courier ? (courierVehicle ? String(courierVehicle) : null) : keptVehicle;

    return (
        <DeliveryEditDialog title={title} save={() => save(supplierId ? {supplierId, vehicleId} : null)}
                            onClose={onClose} onSaved={onSaved}>
            <div className="delivery-create-grid">
                <TextField select size="small" label={labels.courierSelect} value={supplierId}
                           onChange={(event: React.ChangeEvent<HTMLSelectElement>) =>
                               setSupplierId(event.target.value)}>
                    <MenuItem value="">{labels.noCarrier}</MenuItem>
                    {carrier && !findCourier(couriers, carrier.supplierId)
                        && <MenuItem value={carrier.supplierId}>{carrier.supplierId}</MenuItem>}
                    {couriers.filter(courierSupplierId).map((option) =>
                        <MenuItem key={courierSupplierId(option)} value={courierSupplierId(option) as string}>
                            {courierName(option)}</MenuItem>)}
                </TextField>
                <TextField disabled size="small" label={labels.courierVehicle}
                           value={vehicleId ? vehicleName(vehicleId)
                               : supplierId ? labels.courierHasNoVehicle : pl.common.dash}/>
            </div>
        </DeliveryEditDialog>
    );
}

export default CourierDialog;
