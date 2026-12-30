import React from "react";
import {Button} from "components/ui";
import {ArrowBack, Edit, Refresh} from "components/ui/icons";
import {useNavigate} from "react-router-dom";
import Department from "../../../class/depots/Department";
import pl from "../../../i18n/translate";
import {PickupPointDetails} from "../../PickupPoints/model/PickupPoint";
import DeliveryStatusBadge from "../DeliveryStatusBadge";
import DeliveryTargetIcon from "../DeliveryTargetIcon";
import DeliveryTargetLink from "../DeliveryTargetLink";
import {deliveryTargetTypeLabel} from "../deliveryLabels";
import {Delivery} from "../model/Delivery";
import DeliveryRoute from "./DeliveryRoute";

type DeliveryHeroProps = {
    delivery: Delivery;
    departments: Department[];
    pickupPoints: Record<string, PickupPointDetails>;
    onRefresh: () => void;
    onEditRoute?: () => void;
};

function DeliveryHero({delivery, departments, pickupPoints, onRefresh, onEditRoute}: DeliveryHeroProps) {
    const navigate = useNavigate();

    return (
        <section className="delivery-box delivery-hero" aria-label={pl.deliveries.detailsTitle}>
            <div className="delivery-hero-top">
                <DeliveryTargetIcon type={delivery.target.type}/>
                <div className="delivery-hero-name">
                    <span>{deliveryTargetTypeLabel(delivery.target.type)}</span>
                    <div>
                        <h1><DeliveryTargetLink target={delivery.target}/></h1>
                        <DeliveryStatusBadge status={delivery.status}/>
                    </div>
                    <code>{delivery.id}</code>
                </div>
                <div className="delivery-hero-actions" role="group" aria-label={pl.deliveries.details.operationsTitle}>
                    <Button variant="outlined" startIcon={<ArrowBack/>}
                            onClick={() => navigate("/deliveries/overview")}>{pl.deliveries.backToList}</Button>
                    <Button variant="outlined" startIcon={<Refresh/>} onClick={onRefresh}>{pl.common.refresh}</Button>
                    {onEditRoute && <Button startIcon={<Edit/>} onClick={onEditRoute}>
                        {pl.deliveryOverview.edit.route}</Button>}
                </div>
            </div>
            <DeliveryRoute delivery={delivery} departments={departments} pickupPoints={pickupPoints}/>
        </section>
    );
}

export default DeliveryHero;
