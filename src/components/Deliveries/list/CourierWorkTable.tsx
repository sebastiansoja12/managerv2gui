import React from "react";
import {Checkbox} from "components/ui";
import {Link} from "react-router-dom";
import Department from "../../../class/depots/Department";
import pl from "../../../i18n/translate";
import {
    deliveryMethodLabel,
    deliveryStatusLabel,
    deliveryTargetLabel,
    departmentCodeLabel,
    formatDeliveryDateTime,
} from "../deliveryLabels";
import {DeliveryListItem} from "../model/Delivery";
import {deliveryStatusTone} from "./deliveryListModel";

type CourierWorkTableProps = {
    deliveries: DeliveryListItem[];
    departments: Department[];
    selectable: boolean;
    selectedIds: string[];
    onSelect: (deliveryIds: string[]) => void;
};

const deliveryName = (delivery: DeliveryListItem) => delivery.trackingNumber || delivery.targetId;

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
                const status = delivery.lastStepStatus || delivery.deliveryStatus;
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
                            <span className="dlv-secondary">
                                {deliveryTargetLabel(delivery.targetType)} · {deliveryMethodLabel(delivery.method)}
                            </span>
                        </td>
                        <td>
                            {departmentCodeLabel(departments, delivery.originDepartmentId)}
                            <span className="dlv-route-arrow" aria-hidden="true"> → </span>
                            {departmentCodeLabel(departments, delivery.destinationDepartmentId)}
                        </td>
                        <td>
                            <span className={`dlv-status dlv-tone-${deliveryStatusTone(status)}`}>
                                {deliveryStatusLabel(status)}
                            </span>
                        </td>
                        <td className="tm-muted-cell">{formatDeliveryDateTime(delivery.createdAt)}</td>
                        <td className="courier-work-open">
                            <Link to={`/deliveries/${encodeURIComponent(delivery.id)}/edit`}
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
