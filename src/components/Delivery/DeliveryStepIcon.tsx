import React from "react";
import {FactCheckOutlined, InfoOutlined, LocalShipping, Person, ReportProblemOutlined, TaskAlt,
    Warehouse} from "components/ui/icons";
import {DeliveryStepStatus} from "./model/Delivery";

const icons: Record<DeliveryStepStatus, React.ElementType> = {
    CREATED: FactCheckOutlined,
    COLLECTED: Person,
    ACCEPTED: Warehouse,
    OUT_FOR_DELIVERY: LocalShipping,
    ATTEMPT_FAILED: ReportProblemOutlined,
    DELIVERED: TaskAlt,
    UNKNOWN: InfoOutlined,
};

function DeliveryStepIcon({status}: {status: DeliveryStepStatus}) {
    const Icon = icons[status];
    return <Icon/>;
}

export default DeliveryStepIcon;
