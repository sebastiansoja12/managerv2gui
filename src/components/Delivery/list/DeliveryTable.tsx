import React from "react";
import {KeyboardArrowDown} from "components/ui/icons";
import {Link, useNavigate} from "react-router-dom";
import Department from "../../../class/depots/Department";
import pl from "../../../i18n/translate";
import {departmentCodeLabel, formatDeliveryDateTime} from "../../Deliveries/deliveryLabels";
import {useDeliveryPeople} from "../../Deliveries/details/useDeliveryPeople";
import DeliveryStatusBadge from "../DeliveryStatusBadge";
import DeliveryTargetIcon from "../DeliveryTargetIcon";
import {deliveryMethodLabel, deliveryOverviewPath, deliveryTargetTypeLabel, isDeliveryActive} from "../deliveryLabels";
import {DeliveryListItem, DeliverySort, DeliverySortField} from "../model/Delivery";
import DeliveryRowProgress from "./DeliveryRowProgress";

type DeliveryTableProps = {
    deliveries: DeliveryListItem[];
    departments: Department[];
    sort: DeliverySort;
    onSort: (field: DeliverySortField) => void;
};

type Column = {
    label: string;
    sortField?: DeliverySortField;
};

function ColumnHeader({column, sort, onSort}: {column: Column} & Pick<DeliveryTableProps, "sort" | "onSort">) {
    const {label, sortField} = column;
    if (!sortField) {
        return <th>{label}</th>;
    }
    const active = sort.field === sortField;
    const ascending = sort.direction === "asc";
    return (
        <th aria-sort={active ? (ascending ? "ascending" : "descending") : undefined}>
            <button type="button" data-active={active}
                    onClick={() => onSort(sortField)}>
                {label}
                {active && <KeyboardArrowDown/>}
            </button>
        </th>
    );
}

function DeliveryTable({deliveries, departments, sort, onSort}: DeliveryTableProps) {
    const {courierCode} = useDeliveryPeople();
    const navigate = useNavigate();

    const openRow = (event: React.MouseEvent<HTMLTableRowElement>, deliveryId: string) => {
        if (!(event.target as HTMLElement).closest("a")) {
            navigate(deliveryOverviewPath(deliveryId));
        }
    };

    const columns: Column[] = [
        {label: pl.deliveries.columns.target, sortField: "TARGET"},
        {label: pl.deliveries.columns.route},
        {label: pl.deliveryOverview.filters.lastStep, sortField: "LAST_STEP_STATUS"},
        {label: pl.deliveries.columns.status, sortField: "STATUS"},
        {label: pl.deliveryOverview.currentDepartment},
        {label: pl.deliveries.courierLabel},
        {label: pl.deliveries.columns.created, sortField: "CREATED"},
        {label: pl.deliveryOverview.closedAt, sortField: "CLOSED_AT"},
    ];

    return (
        <div className="delivery-table-scroll">
            <table className="delivery-table">
                <thead>
                <tr>{columns.map((column) =>
                    <ColumnHeader key={column.label} column={column} sort={sort} onSort={onSort}/>)}</tr>
                </thead>
                <tbody>
                {deliveries.map((delivery) => (
                    <tr key={delivery.id} data-inactive={!isDeliveryActive(delivery.status)}
                        onClick={(event) => openRow(event, delivery.id)}>
                        <td>
                            <div className="delivery-cell-target">
                                <DeliveryTargetIcon type={delivery.target.type}/>
                                <div>
                                    <Link to={deliveryOverviewPath(delivery.id)} title={delivery.id}>
                                        {delivery.target.id}</Link>
                                    <small>{deliveryTargetTypeLabel(delivery.target.type)} · {delivery.id.slice(0, 8)}</small>
                                </div>
                            </div>
                        </td>
                        <td>
                            <div className="delivery-cell-route">
                                <strong>{departmentCodeLabel(departments, delivery.originDepartmentId)}</strong>
                                <span aria-hidden="true">→</span>
                                {delivery.destinationDepartmentId
                                    ? <strong>{departmentCodeLabel(departments, delivery.destinationDepartmentId)}</strong>
                                    : <strong className="delivery-missing">
                                        {pl.deliveries.destinationNotDetermined}</strong>}
                            </div>
                            <small>{deliveryMethodLabel(delivery.method)}</small>
                        </td>
                        <td><DeliveryRowProgress delivery={delivery}/></td>
                        <td><DeliveryStatusBadge status={delivery.status}/></td>
                        <td>{departmentCodeLabel(departments, delivery.currentDepartmentId)}</td>
                        <td>{courierCode(delivery.supplierId)}</td>
                        <td>{formatDeliveryDateTime(delivery.createdAt)}</td>
                        <td>{formatDeliveryDateTime(delivery.closedAt)}</td>
                    </tr>
                ))}
                </tbody>
            </table>
        </div>
    );
}

export default DeliveryTable;
