import React from "react";
import {Link} from "react-router-dom";
import Department from "../../../class/depots/Department";
import pl from "../../../i18n/translate";
import {CourierDto} from "../../Couriers/dto/CourierDto";
import {deliveryTargetTypeLabel, departmentCodeLabel, formatDeliveryDateTime} from "../deliveryLabels";
import {courierCodeLabel, findCourier} from "../deliveryPeople";
import DeliveryTargetIcon from "../DeliveryTargetIcon";
import DeliveryTargetLink from "../DeliveryTargetLink";
import {CourierIntake} from "../model/CourierIntake";

type CourierIntakeTableProps = {
    intakes: CourierIntake[];
    trackingNumbers: Record<string, string>;
    couriers: CourierDto[];
    departments: Department[];
    userName: (userId?: string | null) => string;
};

function CourierIntakeTable({intakes, trackingNumbers, couriers, departments, userName}: CourierIntakeTableProps) {
    const columns = [pl.deliveries.intakes.target, pl.deliveries.courierLabel, pl.deliveries.filters.department,
        pl.deliveries.intakes.acceptedBy, pl.deliveries.intakes.broughtAt];

    const targetLink = ({target}: CourierIntake) => {
        const trackingNumber = target.type === "SHIPMENT" ? trackingNumbers[target.id] : undefined;
        return trackingNumber
            ? <Link to={`/shipments/tracking/${encodeURIComponent(trackingNumber)}/edit`}>{trackingNumber}</Link>
            : <DeliveryTargetLink target={target}/>;
    };

    return (
        <div className="delivery-table-scroll">
            <table className="delivery-table courier-intake-table">
                <thead>
                <tr>{columns.map((column) => <th key={column}>{column}</th>)}</tr>
                </thead>
                <tbody>
                {intakes.map((intake) => {
                    const courier = findCourier(couriers, intake.courier.supplierId);
                    return (
                        <tr key={intake.id}>
                            <td>
                                <div className="delivery-cell-target">
                                    <DeliveryTargetIcon type={intake.target.type}/>
                                    <div>
                                        {targetLink(intake)}
                                        <small>{deliveryTargetTypeLabel(intake.target.type)}</small>
                                    </div>
                                </div>
                            </td>
                            <td>
                                <strong>{courierCodeLabel(couriers, intake.courier.supplierId)}</strong>
                                {courier && <small>{courier.firstName} {courier.lastName}</small>}
                            </td>
                            <td>{departmentCodeLabel(departments, intake.departmentId)}</td>
                            <td>{userName(intake.acceptedBy)}</td>
                            <td>{formatDeliveryDateTime(intake.broughtAt)}</td>
                        </tr>
                    );
                })}
                </tbody>
            </table>
        </div>
    );
}

export default CourierIntakeTable;
