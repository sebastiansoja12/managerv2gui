import React, {useEffect, useMemo, useState} from "react";
import {Alert, Button, IconButton, MenuItem, TextField, Typography} from "components/ui";
import {FactCheckOutlined, Refresh} from "components/ui/icons";
import {ApiErrorResponse} from "../../api/ApiResult";
import {getBackendErrorMessage} from "../../api/errorMessage";
import Department from "../../class/depots/Department";
import AuditLogService from "../../hooks/AuditLogService";
import DepartmentService from "../../hooks/DepartmentService";
import ShipmentService from "../../hooks/ShipmentService";
import UserManagementService from "../../hooks/UserManagementService";
import pl from "../../i18n/translate";
import {AppTabDefinition} from "../AppShell/types";
import {deliveryPath} from "../Delivery/deliveryLabels";
import {User} from "../Users/model/User";
import AuditLogChanges from "./AuditLogChanges";
import {
    auditLogActionLabel,
    auditLogActorLabel,
    auditLogResourceLabel,
    formatAuditLogDate,
} from "./auditLogLabels";
import {
    AUDIT_LOG_RESOURCE_TYPES,
    AuditLogEntryDto,
    AuditLogFilters,
    AuditLogResourceType,
} from "./model/AuditLogEntry";
import "../Pallets/styles/pallets.css";
import "./styles/audit-log.css";

type AuditLogPageProps = {
    onOpenTab?: (tab: AppTabDefinition) => void;
};

const PAGE_SIZE = 20;
const VISIBLE_CHANGES = 3;
const LINKED_RESOURCE_TYPES: AuditLogResourceType[] = ["SHIPMENT", "PALLET", "DELIVERY"];
const INITIAL_FILTERS: AuditLogFilters = {resourceType: "", resourceId: "", userId: ""};

function AuditLogPage({onOpenTab}: AuditLogPageProps) {
    const translations = pl.auditLog.page;
    const [entries, setEntries] = useState<AuditLogEntryDto[]>([]);
    const [totalElements, setTotalElements] = useState(0);
    const [filters, setFilters] = useState<AuditLogFilters>(INITIAL_FILTERS);
    const [page, setPage] = useState(0);
    const [reloadKey, setReloadKey] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);
    const [trackingNumber, setTrackingNumber] = useState("");
    const [searching, setSearching] = useState(false);
    const [users, setUsers] = useState<User[]>([]);
    const [departments, setDepartments] = useState<Department[]>([]);

    useEffect(() => {
        let active = true;
        // Without these lists the log stays readable: ids replace the names.
        UserManagementService.getAll()
            .then((response) => active && setUsers(response.data))
            .catch(() => undefined);
        DepartmentService.getAll()
            .then((response) => active && setDepartments(response.data))
            .catch(() => undefined);
        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        let active = true;
        setLoading(true);
        setError(null);
        AuditLogService.search(filters, page, PAGE_SIZE)
            .then((response) => {
                if (active) {
                    setEntries(response.data.content);
                    setTotalElements(response.data.totalElements);
                }
            })
            .catch((loadError) => {
                if (active) {
                    setEntries([]);
                    setTotalElements(0);
                    setError(getBackendErrorMessage(loadError, pl.auditLog.loadError));
                }
            })
            .finally(() => {
                if (active) {
                    setLoading(false);
                }
            });
        return () => {
            active = false;
        };
    }, [filters, page, reloadKey]);

    const departmentCodes = useMemo(
        () => new Map(departments.map((department) => [String(department.departmentId), department.departmentCode?.value])),
        [departments],
    );
    const sortedUsers = useMemo(
        () => [...users].sort((left, right) => left.username.localeCompare(right.username, pl.common.locale)),
        [users],
    );

    const departmentLabel = (departmentId: number | null) => (
        departmentId === null ? pl.common.dash : departmentCodes.get(String(departmentId)) || `#${departmentId}`
    );

    const applyFilters = (changes: Partial<AuditLogFilters>) => {
        setActionError(null);
        setPage(0);
        setFilters((current) => ({...current, ...changes}));
    };

    const changeResourceType = (resourceType: AuditLogResourceType | "") => {
        setTrackingNumber("");
        applyFilters({resourceType, resourceId: ""});
    };

    const clearFilters = () => {
        setTrackingNumber("");
        applyFilters(INITIAL_FILTERS);
    };

    const searchShipment = async (event: React.FormEvent) => {
        event.preventDefault();
        const searchedNumber = trackingNumber.trim();
        if (!searchedNumber) {
            applyFilters({resourceId: ""});
            return;
        }
        setSearching(true);
        setActionError(null);
        try {
            const response = await ShipmentService.getByTrackingNumber(searchedNumber);
            applyFilters({resourceType: "SHIPMENT", resourceId: String(response.data.shipmentId.value)});
        } catch (searchError) {
            setActionError((searchError as ApiErrorResponse | undefined)?.status === 404
                ? translations.shipmentNotFound
                : getBackendErrorMessage(searchError, translations.shipmentNotFound));
        } finally {
            setSearching(false);
        }
    };

    const openResource = async (entry: AuditLogEntryDto) => {
        setActionError(null);
        if (entry.resourceType === "PALLET") {
            onOpenTab?.({
                label: auditLogResourceLabel(entry),
                path: `/pallets/by-id/${encodeURIComponent(entry.resourceId)}`,
            });
            return;
        }
        if (entry.resourceType === "DELIVERY") {
            onOpenTab?.({
                label: `${pl.deliveries.detailsTitle} ${entry.resourceId}`,
                path: deliveryPath(entry.resourceId),
            });
            return;
        }
        try {
            const response = await ShipmentService.getById(entry.resourceId);
            const shipmentNumber = response.data.trackingNumber.value;
            onOpenTab?.({
                label: pl.home.trackingLookup.detailsTabLabel.replace("{trackingNumber}", shipmentNumber),
                path: `/shipments/tracking/${encodeURIComponent(shipmentNumber)}/edit`,
            });
        } catch (openError) {
            setActionError(getBackendErrorMessage(openError, translations.openError));
        }
    };

    const lastPage = Math.max(0, Math.ceil(totalElements / PAGE_SIZE) - 1);
    const filtersActive = Boolean(filters.resourceType || filters.resourceId || filters.userId);
    const columns = [
        translations.columns.occurredAt,
        translations.columns.actor,
        translations.columns.department,
        translations.columns.resource,
        translations.columns.change,
    ];

    return (
        <main className="pallet-page">
            <div className="pallet-shell pallet-shell-wide">
                <section className="pallet-header">
                    <div className="pallet-title">
                        <span className="pallet-title-icon"><FactCheckOutlined /></span>
                        <div>
                            <Typography variant="h4">{translations.title}</Typography>
                            <p>{translations.subtitle}</p>
                        </div>
                    </div>
                    <div className="pallet-actions">
                        <IconButton aria-label={pl.common.refresh} title={pl.common.refresh}
                                    onClick={() => setReloadKey((current) => current + 1)}>
                            <Refresh fontSize="small" />
                        </IconButton>
                    </div>
                </section>

                {error ? <Alert severity="error">{error}</Alert> : null}
                {actionError ? <Alert severity="error">{actionError}</Alert> : null}

                <section className="pallet-panel">
                    <form className="audit-log-filters" onSubmit={searchShipment}>
                        <TextField select label={translations.columns.resource} size="small" value={filters.resourceType}
                                   onChange={(event: React.ChangeEvent<HTMLSelectElement>) => (
                                       changeResourceType(event.target.value as AuditLogResourceType | "")
                                   )}>
                            <MenuItem value="">{pl.common.all}</MenuItem>
                            {AUDIT_LOG_RESOURCE_TYPES.map((resourceType) => (
                                <MenuItem key={resourceType} value={resourceType}>{pl.auditLog.resourceTypes[resourceType]}</MenuItem>
                            ))}
                        </TextField>
                        <TextField select label={translations.columns.actor} size="small" value={filters.userId}
                                   onChange={(event: React.ChangeEvent<HTMLSelectElement>) => (
                                       applyFilters({userId: event.target.value})
                                   )}>
                            <MenuItem value="">{translations.allUsers}</MenuItem>
                            {sortedUsers.map((user) => (
                                <MenuItem key={String(user.userId.value)} value={String(user.userId.value)}>{user.username}</MenuItem>
                            ))}
                        </TextField>
                        <TextField label={translations.trackingNumber} size="small" value={trackingNumber}
                                   onChange={(event: React.ChangeEvent<HTMLInputElement>) => setTrackingNumber(event.target.value)} />
                        <div className="audit-log-filter-actions">
                            <Button disabled={searching} type="submit" variant="outlined">{translations.search}</Button>
                            {filtersActive || trackingNumber ? (
                                <Button type="button" variant="text" onClick={clearFilters}>{translations.clear}</Button>
                            ) : null}
                        </div>
                    </form>
                    <div className="pallet-table-wrap">
                        <table className="pallet-table audit-log-table">
                            <thead>
                                <tr>{columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr><td className="pallet-empty" colSpan={columns.length}>{pl.auditLog.loading}</td></tr>
                                ) : entries.length ? entries.map((entry) => {
                                    const resourceLabel = auditLogResourceLabel(entry);
                                    return (
                                        <tr key={entry.id}>
                                            <td className="audit-log-nowrap">
                                                <time dateTime={entry.occurredAt}>{formatAuditLogDate(entry.occurredAt)}</time>
                                            </td>
                                            <td>{auditLogActorLabel(entry)}</td>
                                            <td className="audit-log-nowrap">{departmentLabel(entry.departmentId)}</td>
                                            <td className="audit-log-resource">
                                                {LINKED_RESOURCE_TYPES.includes(entry.resourceType) ? (
                                                    <button aria-label={translations.openResource.replace("{resource}", resourceLabel)}
                                                            className="pallet-link" type="button" onClick={() => openResource(entry)}>
                                                        {resourceLabel}
                                                    </button>
                                                ) : resourceLabel}
                                            </td>
                                            <td>
                                                <strong>{auditLogActionLabel(entry.resourceType, entry.action)}</strong>
                                                <AuditLogChanges entry={entry} limit={VISIBLE_CHANGES} />
                                            </td>
                                        </tr>
                                    );
                                }) : error ? null : (
                                    <tr>
                                        <td className="pallet-empty" colSpan={columns.length}>
                                            {filtersActive ? translations.noMatches : pl.auditLog.empty}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    <div className="pallet-pagination">
                        <span>{translations.pageInfo.replace("{page}", String(page + 1)).replace("{pages}", String(lastPage + 1))}</span>
                        <Button disabled={page === 0 || loading} variant="outlined"
                                onClick={() => setPage((current) => Math.max(0, current - 1))}>
                            {translations.previous}
                        </Button>
                        <Button disabled={page >= lastPage || loading} variant="outlined"
                                onClick={() => setPage((current) => current + 1)}>
                            {translations.next}
                        </Button>
                    </div>
                </section>
            </div>
        </main>
    );
}

export default AuditLogPage;
