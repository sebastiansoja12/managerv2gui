import React from "react";
import {KeyboardArrowDown, KeyboardArrowUp} from "components/ui/icons";
import {Link} from "react-router-dom";
import Department from "../../../class/depots/Department";
import pl from "../../../i18n/translate";
import {departmentCodeLabel, formatDeliveryDateTime} from "../../Deliveries/deliveryLabels";
import {useDeliveryPeople} from "../../Deliveries/details/useDeliveryPeople";
import DeliveryTargetLink from "../DeliveryTargetLink";
import {deliveryAttemptResultLabel, deliveryMethodLabel, deliveryOverviewPath, deliveryStatusLabel,
    deliveryStatusTone, deliveryStepStatusLabel, deliveryStepTone, deliveryTargetTypeLabel,
    isDeliveryActive} from "../deliveryLabels";
import {DeliveryListItem, DeliverySort, DeliverySortField} from "../model/Delivery";

type DeliveryTableProps = {
    deliveries: DeliveryListItem[];
    departments: Department[];
    sort: DeliverySort;
    onSort: (field: DeliverySortField) => void;
};

type Column = {
    label: string;
    sortField?: DeliverySortField;
    className?: string;
};

function ColumnHeader({column, sort, onSort}: {column: Column} & Pick<DeliveryTableProps, "sort" | "onSort">) {
    const {label, sortField, className} = column;
    if (!sortField) {
        return <th className={className}>{label}</th>;
    }
    const active = sort.field === sortField;
    const ascending = sort.direction === "asc";
    return (
        <th className={className} aria-sort={active ? (ascending ? "ascending" : "descending") : undefined}>
            <button type="button" className={active ? "dlv-sort is-active" : "dlv-sort"}
                    onClick={() => onSort(sortField)}>
                {label}
                {active && (ascending ? <KeyboardArrowUp/> : <KeyboardArrowDown/>)}
            </button>
        </th>
    );
}

function DeliveryTable({deliveries, departments, sort, onSort}: DeliveryTableProps) {
    const {courierCode} = useDeliveryPeople();
    const columns: Column[] = [
        {label: pl.deliveries.columns.delivery, sortField: "METHOD"},
        {label: pl.deliveries.columns.target, sortField: "TARGET"},
        {label: pl.deliveries.columns.route},
        {label: pl.deliveryOverview.currentDepartment},
        {label: pl.deliveries.columns.status, sortField: "STATUS"},
        {label: pl.deliveryOverview.filters.lastStep, sortField: "LAST_STEP_STATUS"},
        {label: pl.deliveries.courierLabel},
        {label: pl.deliveries.columns.created, sortField: "CREATED"},
        {label: pl.deliveryOverview.closedAt, sortField: "CLOSED_AT"},
        {label: pl.deliveries.columns.steps, sortField: "STEP_COUNT", className: "dlv-numeric"},
    ];

    return (
        <div className="tm-table-wrap">
            <table className="tm-orders-table dlv-table">
                <thead>
                <tr>{columns.map((column) =>
                    <ColumnHeader key={column.label} column={column} sort={sort} onSort={onSort}/>)}</tr>
                </thead>
                <tbody>
                {deliveries.map((delivery) => (
                    <tr key={delivery.id} className={isDeliveryActive(delivery.status) ? undefined : "is-inactive"}>
                        <td>
                            <div className="dlv-primary">
                                <Link className="dlv-target" title={delivery.id} to={deliveryOverviewPath(delivery.id)}
                                      aria-label={`${pl.deliveries.detailsTitle} ${delivery.id}`}>
                                    {delivery.id.slice(0, 8)}</Link>
                                <span className="dlv-secondary">{deliveryMethodLabel(delivery.method)}</span>
                            </div>
                        </td>
                        <td>
                            <div className="dlv-primary">
                                <DeliveryTargetLink target={delivery.target}/>
                                <span className="dlv-secondary">{deliveryTargetTypeLabel(delivery.target.type)}</span>
                            </div>
                        </td>
                        <td className="tm-destination-cell">
                            <span className="dlv-route">
                                <span className="dlv-department">
                                    {departmentCodeLabel(departments, delivery.originDepartmentId)}</span>
                                <span className="dlv-route-arrow" aria-hidden="true">→</span>
                                {delivery.destinationDepartmentId
                                    ? <span className="dlv-department">
                                        {departmentCodeLabel(departments, delivery.destinationDepartmentId)}</span>
                                    : <span className="dlv-status dlv-tone-warning">
                                        {pl.deliveries.destinationNotDetermined}</span>}
                            </span>
                        </td>
                        <td>{departmentCodeLabel(departments, delivery.currentDepartmentId)}</td>
                        <td>
                            <span className={`dlv-pill dlv-tone-${deliveryStatusTone(delivery.status)}`}>
                                {deliveryStatusLabel(delivery.status)}</span>
                        </td>
                        <td>
                            <div className="dlv-primary">
                                <span className={`dlv-status dlv-tone-${deliveryStepTone(delivery.lastStepStatus)}`}>
                                    {delivery.lastStepStatus
                                        ? deliveryStepStatusLabel(delivery.lastStepStatus) : pl.common.dash}</span>
                                {delivery.attemptResult && <span className="dlv-secondary">
                                    {deliveryAttemptResultLabel(delivery.attemptResult)}</span>}
                            </div>
                        </td>
                        <td>{courierCode(delivery.supplierId)}</td>
                        <td className="tm-muted-cell">{formatDeliveryDateTime(delivery.createdAt)}</td>
                        <td className="tm-muted-cell">{formatDeliveryDateTime(delivery.closedAt)}</td>
                        <td className="dlv-numeric">{delivery.stepCount}</td>
                    </tr>
                ))}
                </tbody>
            </table>
        </div>
    );
}

export default DeliveryTable;
