import React, {useEffect, useState} from "react";
import {Alert, Button, CircularProgress} from "components/ui";
import {History} from "components/ui/icons";
import {useParams} from "react-router-dom";
import {getBackendErrorMessage} from "../../api/errorMessage";
import CarrierService from "../../hooks/CarrierService";
import DeliveryService from "../../hooks/DeliveryService";
import pl from "../../i18n/translate";
import AuditLogTimeline from "../AuditLog/AuditLogTimeline";
import {CarrierDto} from "../Carriers/model/Carrier";
import {courierVehicleOptions, vehicleLabel} from "../Couriers/courierOperationalData";
import DeliveryConditions from "./details/DeliveryConditions";
import DeliveryCourier from "./details/DeliveryCourier";
import DeliveryDates from "./details/DeliveryDates";
import DeliveryHero from "./details/DeliveryHero";
import DeliveryRelations from "./details/DeliveryRelations";
import DeliverySection from "./details/DeliverySection";
import DeliveryState from "./details/DeliveryState";
import DeliveryStepList from "./details/DeliveryStepList";
import {usePickupPoints} from "./details/usePickupPoints";
import DeliveryCarrierDialog from "./edit/DeliveryCarrierDialog";
import DeliveryConditionsDialog from "./edit/DeliveryConditionsDialog";
import DeliveryRouteDialog from "./edit/DeliveryRouteDialog";
import DeliveryReplacedNotice from "./DeliveryReplacedNotice";
import {departmentCodeLabel, isDeliveryActive} from "./deliveryLabels";
import {Delivery} from "./model/Delivery";
import {useDeliveryRelations} from "./useDeliveryRelations";
import {useDepartments} from "./useDepartments";
import "./styles/deliveries.css";

type DeliveryEdit = "carrier" | "route" | "conditions";

function DeliveryDetails() {
    const {deliveryId = ""} = useParams();
    const departments = useDepartments();
    const [carriers, setCarriers] = useState<CarrierDto[]>([]);
    const [delivery, setDelivery] = useState<Delivery | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);
    const [editing, setEditing] = useState<DeliveryEdit | null>(null);
    const pickupPoints = usePickupPoints(delivery);
    const {relations, error: relationsError} = useDeliveryRelations(delivery?.id);

    const reload = () => setReloadKey((current) => current + 1);

    useEffect(() => {
        let active = true;
        CarrierService.findAll(false)
            .then((response) => active && setCarriers(Array.isArray(response.data) ? response.data : []))
            .catch(() => active && setCarriers([]));
        return () => {active = false;};
    }, []);

    useEffect(() => {
        let active = true;
        setLoading(true);
        setError(null);
        DeliveryService.get(deliveryId)
            .then((response) => active && setDelivery(response.data))
            .catch((loadError) => {
                if (active) {
                    setDelivery(null);
                    setError(getBackendErrorMessage(loadError, pl.deliveries.loadDetailsError));
                }
            })
            .finally(() => active && setLoading(false));
        return () => {active = false;};
    }, [deliveryId, reloadKey]);

    const vehicleName = (vehicleId: string) => vehicleLabel(courierVehicleOptions(carriers, vehicleId), vehicleId);

    if (loading || !delivery) {
        return (
            <div className="delivery-screen">
                {error
                    ? <Alert severity="error" action={
                        <Button variant="text" onClick={reload}>{pl.deliveries.retry}</Button>}>{error}</Alert>
                    : <div className="delivery-empty" role="status">
                        <CircularProgress size={24}/>{pl.deliveries.loadingDetails}</div>}
            </div>
        );
    }

    // A closed or canceled delivery can no longer be changed, and the route is locked after pickup.
    const edit = (part: DeliveryEdit) => isDeliveryActive(delivery.status) ? () => setEditing(part) : undefined;
    const closeEdit = () => setEditing(null);
    const showSaved = () => {
        closeEdit();
        reload();
    };

    return (
        <div className="delivery-screen">
            <DeliveryHero delivery={delivery} departments={departments} pickupPoints={pickupPoints} onRefresh={reload}
                          onEditRoute={delivery.status === "CREATED" ? edit("route") : undefined}/>
            <DeliveryReplacedNotice delivery={delivery} relations={relations}/>
            <div className="delivery-layout">
                <main className="delivery-boxes" aria-label={pl.deliveries.informationTitle}>
                    <DeliveryState delivery={delivery} departments={departments}/>
                    <DeliveryDates delivery={delivery}/>
                    <DeliveryCourier delivery={delivery} vehicleName={vehicleName} onEdit={edit("carrier")}/>
                    <DeliveryConditions delivery={delivery} onEdit={edit("conditions")}/>
                    <DeliveryRelations deliveryId={delivery.id} relations={relations} error={relationsError}/>
                    <DeliverySection wide icon={History} title={pl.auditLog.title}>
                        <AuditLogTimeline resourceId={delivery.id} resourceType="DELIVERY" reloadKey={reloadKey}
                                          departmentLabel={(departmentId) =>
                                              departmentCodeLabel(departments, String(departmentId))}/>
                    </DeliverySection>
                </main>
                <aside aria-label={pl.deliveries.stepsTitle}>
                    <DeliveryStepList steps={delivery.steps} departments={departments} pickupPoints={pickupPoints}
                                      vehicleName={vehicleName}/>
                </aside>
            </div>
            {editing === "carrier" && <DeliveryCarrierDialog delivery={delivery} vehicleName={vehicleName}
                                                             onClose={closeEdit} onSaved={showSaved}/>}
            {editing === "route" && <DeliveryRouteDialog delivery={delivery} departments={departments}
                                                         pickupPoints={pickupPoints} onClose={closeEdit}
                                                         onSaved={showSaved}/>}
            {editing === "conditions" && <DeliveryConditionsDialog delivery={delivery} onClose={closeEdit}
                                                                   onSaved={showSaved}/>}
        </div>
    );
}

export default DeliveryDetails;
