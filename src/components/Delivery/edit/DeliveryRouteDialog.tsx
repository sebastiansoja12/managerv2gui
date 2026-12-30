import React, {useState} from "react";
import Department from "../../../class/depots/Department";
import DeliveryOverviewService from "../../../hooks/DeliveryOverviewService";
import pl from "../../../i18n/translate";
import {pickupMethodLabel} from "../../Deliveries/deliveryLabels";
import {pickupPointLabel} from "../../Deliveries/details/pickupPointLabels";
import {PickupPointDetails} from "../../PickupPoints/model/PickupPoint";
import {isEndpointComplete} from "../create/deliveryCreateModel";
import DeliveryEndpointFields from "../create/DeliveryEndpointFields";
import {deliveryMethodLabel} from "../deliveryLabels";
import {Delivery, DeliveryEndpoint, deliveryMethods, pickupMethods} from "../model/Delivery";
import DeliveryEditDialog from "./DeliveryEditDialog";
import {DeliveryRouteInput, routePlan} from "./deliveryPlan";

type DeliveryRouteDialogProps = {
    delivery: Delivery;
    departments: Department[];
    pickupPoints: Record<string, PickupPointDetails>;
    onClose: () => void;
    onSaved: () => void;
};

function DeliveryRouteDialog({delivery, departments, pickupPoints, onClose, onSaved}: DeliveryRouteDialogProps) {
    const input = ({departmentId, method, pickupPointId}: DeliveryEndpoint) => ({
        departmentId: departmentId || "",
        method: method || "COURIER",
        pickupPointId: pickupPointId || "",
        pickupPointName: pickupPointId ? pickupPointLabel(pickupPoints, pickupPointId) : "",
    });
    const [route, setRoute] = useState<DeliveryRouteInput>({
        origin: input(delivery.origin),
        destination: input(delivery.destination),
    });
    const labels = pl.deliveryOverview;

    return (
        <DeliveryEditDialog title={labels.edit.route}
                            complete={isEndpointComplete(route.origin) && isEndpointComplete(route.destination)}
                            save={() => DeliveryOverviewService.changePlan(delivery.id, routePlan(delivery, route))}
                            onClose={onClose} onSaved={onSaved}>
            <DeliveryEndpointFields value={route.origin} departments={departments} methods={pickupMethods}
                                    methodLabel={pickupMethodLabel} labels={{
                                        department: labels.originDepartment,
                                        method: labels.originMethod,
                                        pickupPoint: labels.originPickupPoint,
                                    }} onChange={(origin) => setRoute((current) => ({...current, origin}))}/>
            <DeliveryEndpointFields value={route.destination} departments={departments} methods={deliveryMethods}
                                    methodLabel={deliveryMethodLabel} labels={{
                                        department: labels.destinationDepartment,
                                        method: labels.destinationMethod,
                                        pickupPoint: labels.destinationPickupPoint,
                                    }} onChange={(destination) => setRoute((current) => ({...current, destination}))}/>
        </DeliveryEditDialog>
    );
}

export default DeliveryRouteDialog;
