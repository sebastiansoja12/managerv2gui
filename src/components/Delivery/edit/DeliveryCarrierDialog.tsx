import React, {useEffect, useState} from "react";
import CourierService from "../../../hooks/CourierService";
import DeliveryService from "../../../hooks/DeliveryService";
import pl from "../../../i18n/translate";
import {CourierDto} from "../../Couriers/dto/CourierDto";
import {Delivery, DeliveryCarrier} from "../model/Delivery";
import CourierDialog from "./CourierDialog";

type DeliveryCarrierDialogProps = {
    delivery: Delivery;
    vehicleName: (vehicleId: string) => string;
    onClose: () => void;
    onSaved: () => void;
};

function DeliveryCarrierDialog({delivery: {id, carrier}, vehicleName, onClose, onSaved}: DeliveryCarrierDialogProps) {
    const [couriers, setCouriers] = useState<CourierDto[]>([]);

    useEffect(() => {
        let active = true;
        CourierService.getAll()
            .then((response) => active && setCouriers(Array.isArray(response.data) ? response.data : []))
            .catch(() => active && setCouriers([]));
        return () => {active = false;};
    }, []);

    const save = (next: DeliveryCarrier | null) => next
        ? DeliveryService.assignCarrier(id, {
            supplierId: {value: next.supplierId},
            vehicleId: next.vehicleId ? {value: next.vehicleId} : null,
        })
        : DeliveryService.unassignCarrier(id);

    return <CourierDialog title={carrier ? pl.deliveries.edit.carrier : pl.deliveries.details.assignCarrier}
                          couriers={couriers} carrier={carrier} vehicleName={vehicleName} save={save}
                          onClose={onClose} onSaved={onSaved}/>;
}

export default DeliveryCarrierDialog;
