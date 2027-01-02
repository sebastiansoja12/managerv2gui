import React from "react";
import {Checkbox} from "components/ui";
import {Link} from "react-router-dom";
import Department from "../../../class/depots/Department";
import pl from "../../../i18n/translate";
import {deliveryMethodLabel, deliveryPath, deliveryTargetTypeLabel, departmentCodeLabel,
    formatDeliveryDateTime} from "../deliveryLabels";
import {CourierDelivery} from "../model/CourierWork";
import {courierDeliveryStatusLabel, courierDeliveryStatusTone} from "./courierWorkModel";

type CourierWorkTableProps = {
    deliveries: CourierDelivery[];
    departments: Department[];
    selectable: boolean;
    selectedIds: string[];
    onSelect: (deliveryIds: string[]) => void;
};

const deliveryName = (delivery: CourierDelivery) => delivery.trackingNumber || delivery.targetId;

function CourierWorkTable({deliveries, departments, selectable, selectedIds, onSelect}: CourierWorkTableProps) {
    const translations = pl.deliveries.courierWork;
    const allSelected = deliveries.length > 0 && selectedIds.length === deliveries.length;

    const toggle = (deliveryId: string) => onSelect(selectedIds.includes(deliveryId)
        ? selectedIds.filter((selectedId) => selectedId !== deliveryId)
        : [...selectedIds, deliveryId]);

    return (
        <table className="tm-orders-table courier-work-table">
            <thead>
            <tr>
                <th className="courier-work-check">
                    <Checkbox checked={allSelected} disabled={!selectable || deliveries.length === 0}
                              aria-label={translations.selectAll}
                              onChange={() => onSelect(allSelected ? [] : deliveries.map((delivery) => delivery.id))}/>
                </th>
                <th>{pl.deliveries.columns.target}</th>
                <th>{pl.deliveries.columns.route}</th>
                <th>{translations.lastStatus}</th>
                <th>{pl.deliveries.columns.created}</th>
                <th className="courier-work-open"/>
            </tr>
            </thead>
            <tbody>
            {deliveries.map((delivery) => {
                const selected = selectedIds.includes(delivery.id);
                return (
                    <tr key={delivery.id} className={selectable ? "tm-clickable-row" : undefined}
                        aria-selected={selected} onClick={selectable ? () => toggle(delivery.id) : undefined}>
                        <td className="courier-work-check" onClick={(event) => event.stopPropagation()}>
                            <Checkbox checked={selected} disabled={!selectable}
                                      aria-label={translations.selectDelivery.replace("{id}", deliveryName(delivery))}
                                      onChange={() => toggle(delivery.id)}/>
                        </td>
                        <td>
                            <strong className="courier-work-number" title={deliveryName(delivery)}>
                                {deliveryName(delivery)}</strong>
                            <span className="courier-work-secondary">
                                {deliveryTargetTypeLabel(delivery.targetType)} · {deliveryMethodLabel(delivery.method)}
                            </span>
                        </td>
                        <td>
                            {departmentCodeLabel(departments, delivery.originDepartmentId)}
                            <span aria-hidden="true"> → </span>
                            {departmentCodeLabel(departments, delivery.destinationDepartmentId)}
                        </td>
                        <td>
                            <span className="delivery-badge" data-tone={courierDeliveryStatusTone(delivery.lastStepStatus)}>
                                {courierDeliveryStatusLabel(delivery.lastStepStatus)}
                            </span>
                        </td>
                        <td className="tm-muted-cell">{formatDeliveryDateTime(delivery.createdAt)}</td>
                        <td className="courier-work-open">
                            <Link to={deliveryPath(delivery.id)}
                                  onClick={(event) => event.stopPropagation()}>{translations.open}</Link>
                        </td>
                    </tr>
                );
            })}
            </tbody>
        </table>
    );
}

export default CourierWorkTable;
