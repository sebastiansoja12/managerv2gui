import React, {useEffect, useState} from "react";
import {Alert, Box, Button, CircularProgress, Typography} from "components/ui";
import {ArrowBack, DirectionsCar, History, LocalShipping, Refresh, Route} from "components/ui/icons";
import {useNavigate, useParams} from "react-router-dom";
import {getBackendErrorMessage} from "../../api/errorMessage";
import CarrierService from "../../hooks/CarrierService";
import DeliveryOverviewService from "../../hooks/DeliveryOverviewService";
import pl from "../../i18n/translate";
import AuditLogTimeline from "../AuditLog/AuditLogTimeline";
import {CarrierDto} from "../Carriers/model/Carrier";
import {courierVehicleOptions, vehicleLabel} from "../Couriers/courierOperationalData";
import {departmentCodeLabel, formatDeliveryDateTime} from "../Deliveries/deliveryLabels";
import {pickupPointLabel} from "../Deliveries/details/pickupPointLabels";
import DeliveryTile, {DeliveryCard} from "../Deliveries/details/tiles/DeliveryTile";
import {useDeliveryPeople} from "../Deliveries/details/useDeliveryPeople";
import DeliveryTargetLink from "./DeliveryTargetLink";
import {deliveryCancelReasonLabel, deliveryMethodLabel, deliveryStatusLabel, deliveryStatusTone,
    deliveryTargetTypeLabel, failedAttempts} from "./deliveryLabels";
import DeliveryProgress from "./details/DeliveryProgress";
import DeliveryStepList from "./details/DeliveryStepList";
import {usePickupPoints} from "./details/usePickupPoints";
import {Delivery} from "./model/Delivery";
import {useDepartments} from "./useDepartments";
import "../Shipment/styles/shipments.css";
import "../Deliveries/styles/deliveries.css";
import "./styles/delivery-overview.css";

function DeliveryDetails() {
    const {deliveryId = ""} = useParams();
    const navigate = useNavigate();
    const departments = useDepartments();
    const {courierCode} = useDeliveryPeople();
    const [carriers, setCarriers] = useState<CarrierDto[]>([]);
    const [delivery, setDelivery] = useState<Delivery | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);
    const pickupPoints = usePickupPoints(delivery);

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
        DeliveryOverviewService.get(deliveryId)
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

    const vehicleName = (vehicleId: string | null | undefined) => vehicleId
        ? vehicleLabel(courierVehicleOptions(carriers, vehicleId), vehicleId) : pl.common.dash;

    const renderDelivery = ({target, status, cancelReason, origin, destination, carrier, collectedBy, conditions,
                                ...details}: Delivery) => (
        <>
            <DeliveryProgress delivery={delivery as Delivery}/>
            <div className="dlv-detail-layout">
                <main className="dlv-detail-main" aria-label={pl.deliveries.informationTitle}>
                    <DeliveryTile wide icon={<LocalShipping fontSize="small"/>} title={pl.deliveryOverview.stateTitle}
                                  rows={[
                                      [pl.deliveries.columns.target,
                                          <>{deliveryTargetTypeLabel(target.type)} <DeliveryTargetLink target={target}/></>],
                                      [pl.deliveries.columns.status, deliveryStatusLabel(status)],
                                      [pl.deliveryOverview.cancelReasonLabel, cancelReason
                                          ? deliveryCancelReasonLabel(cancelReason) : pl.common.dash],
                                      [pl.deliveryOverview.currentDepartment,
                                          departmentCodeLabel(departments, details.currentDepartmentId)],
                                      [pl.deliveries.details.failedAttemptsLabel, failedAttempts(details.steps)],
                                      [pl.deliveries.columns.created, formatDeliveryDateTime(details.createdAt)],
                                      [pl.deliveryOverview.closedAt, formatDeliveryDateTime(details.closedAt)],
                                  ]}/>
                    <DeliveryTile wide icon={<Route fontSize="small"/>} title={pl.deliveries.details.routeTitle} rows={[
                        [pl.deliveryOverview.originDepartment, departmentCodeLabel(departments, origin.departmentId)],
                        [pl.deliveryOverview.originMethod, deliveryMethodLabel(origin.method)],
                        [pl.deliveryOverview.originPickupPoint, pickupPointLabel(pickupPoints, origin.pickupPointId)],
                        [pl.deliveryOverview.acceptedAt, formatDeliveryDateTime(details.acceptedAt)],
                        [pl.deliveryOverview.destinationDepartment, destination.departmentId
                            ? departmentCodeLabel(departments, destination.departmentId)
                            : pl.deliveries.destinationNotDetermined],
                        [pl.deliveryOverview.destinationMethod, deliveryMethodLabel(destination.method)],
                        [pl.deliveryOverview.destinationPickupPoint,
                            pickupPointLabel(pickupPoints, destination.pickupPointId)],
                    ]}/>
                    <DeliveryTile icon={<DirectionsCar fontSize="small"/>} title={pl.deliveries.details.carrierTitle}
                                  rows={[
                                      [pl.deliveries.courierLabel, carrier
                                          ? courierCode(carrier.supplierId) : pl.deliveries.details.noCarrier],
                                      [pl.deliveries.vehicleLabel, vehicleName(carrier?.vehicleId)],
                                      [pl.deliveryOverview.collectedBy, courierCode(collectedBy?.supplierId)],
                                      [pl.deliveryOverview.collectedAt,
                                          formatDeliveryDateTime(collectedBy?.collectedAt)],
                                      [pl.deliveryOverview.releasedAt, formatDeliveryDateTime(collectedBy?.releasedAt)],
                                  ]}/>
                    <DeliveryTile icon={<History fontSize="small"/>} title={pl.deliveryOverview.conditionsTitle} rows={[
                        [pl.deliveries.details.signatureRequiredLabel, conditions?.signatureRequired
                            ? pl.deliveries.details.yes : pl.deliveries.details.no],
                        [pl.deliveries.plannedLabel, formatDeliveryDateTime(conditions?.plannedAt)],
                        [pl.deliveries.details.instructionsLabel, conditions?.instructions || pl.common.dash],
                    ]}/>
                    <DeliveryCard wide title={pl.auditLog.title}>
                        <div className="dlv-detail-card-body">
                            <AuditLogTimeline resourceId={details.id} resourceType="DELIVERY" reloadKey={reloadKey}
                                              departmentLabel={(departmentId) =>
                                                  departmentCodeLabel(departments, String(departmentId))}/>
                        </div>
                    </DeliveryCard>
                </main>
                <aside className="dlv-detail-rail" aria-label={pl.deliveryOverview.stepsTitle}>
                    <div className="shipment-dashboard-card dlv-detail-history">
                        <div className="shipment-dashboard-card-header">
                            <div className="shipment-dashboard-card-title">
                                <span><History fontSize="small"/></span>
                                <Typography variant="h6">{pl.deliveryOverview.stepsTitle}</Typography>
                            </div>
                            <span className="deliveries-badge">{details.steps.length}</span>
                        </div>
                        <div className="dlv-detail-history-body">
                            <DeliveryStepList steps={details.steps} departments={departments}
                                              pickupPoints={pickupPoints} vehicleName={vehicleName}/>
                        </div>
                    </div>
                </aside>
            </div>
        </>
    );

    return (
        <div className="shipments-page shipment-cc-page dlv-detail-page">
            <div className="shipments-shell shipment-cc-shell">
                <div className="shipments-header">
                    <div className="shipments-title">
                        <span className="shipments-title-icon"><LocalShipping/></span>
                        <Box>
                            <span className="shipment-cc-kicker">{pl.deliveries.detailsTitle}</span>
                            <div className="shipment-cc-title-row">
                                <Typography variant="h4">{deliveryId}</Typography>
                                {delivery && <span className={`dlv-pill dlv-tone-${deliveryStatusTone(delivery.status)}`}>
                                    {deliveryStatusLabel(delivery.status)}</span>}
                            </div>
                        </Box>
                    </div>
                    <div className="shipment-edit-header-actions" role="group"
                         aria-label={pl.deliveries.details.operationsTitle}>
                        <Button variant="outlined" startIcon={<ArrowBack/>}
                                onClick={() => navigate("/deliveries/overview")}>{pl.deliveries.backToList}</Button>
                        <Button variant="outlined" startIcon={<Refresh/>} disabled={loading}
                                onClick={() => setReloadKey((current) => current + 1)}>{pl.common.refresh}</Button>
                    </div>
                </div>
                {error && <Alert severity="error">{error}</Alert>}
                {loading && <div className="shipments-panel shipment-edit-loader" role="status">
                    <CircularProgress size={30}/><span>{pl.deliveries.loadingDetails}</span></div>}
                {!loading && delivery && renderDelivery(delivery)}
            </div>
        </div>
    );
}

export default DeliveryDetails;
