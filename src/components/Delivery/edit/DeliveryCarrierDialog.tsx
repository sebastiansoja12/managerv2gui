import React, {useEffect, useState} from "react";
import {MenuItem, TextField} from "components/ui";
import CourierService from "../../../hooks/CourierService";
import DeliveryOverviewService from "../../../hooks/DeliveryOverviewService";
import pl from "../../../i18n/translate";
import {CourierDto} from "../../Couriers/dto/CourierDto";
import {courierName, courierSupplierId, findCourier} from "../../Deliveries/details/deliveryDetails";
import {Delivery} from "../model/Delivery";
import DeliveryEditDialog from "./DeliveryEditDialog";

type DeliveryCarrierDialogProps = {
    delivery: Delivery;
    vehicleName: (vehicleId: string) => string;
    onClose: () => void;
    onSaved: () => void;
};

function DeliveryCarrierDialog({delivery: {id, carrier}, vehicleName, onClose, onSaved}: DeliveryCarrierDialogProps) {
    const [couriers, setCouriers] = useState<CourierDto[]>([]);
    const [supplierId, setSupplierId] = useState(carrier?.supplierId || "");
    const labels = pl.deliveries.details;

    useEffect(() => {
        let active = true;
        CourierService.getAll()
            .then((response) => active && setCouriers(Array.isArray(response.data) ? response.data : []))
            .catch(() => active && setCouriers([]));
        return () => {active = false;};
    }, []);

    // The vehicle is not chosen here: it is the one assigned to the selected courier.
    const courier = findCourier(couriers, supplierId);
    const courierVehicle = courier?.vehicleId?.value;
    const keptVehicle = supplierId && supplierId === carrier?.supplierId ? carrier.vehicleId : null;
    const vehicleId = courier ? (courierVehicle ? String(courierVehicle) : null) : keptVehicle;

    const save = () => supplierId
        ? DeliveryOverviewService.assignCarrier(id, {
            supplierId: {value: supplierId},
            vehicleId: vehicleId ? {value: vehicleId} : null,
        })
        : DeliveryOverviewService.unassignCarrier(id);

    return (
        <DeliveryEditDialog title={carrier ? pl.deliveryOverview.edit.carrier : labels.assignCarrier} save={save}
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

export default DeliveryCarrierDialog;
