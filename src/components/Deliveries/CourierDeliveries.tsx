import React, {useEffect, useMemo, useState} from "react";
import {Alert, Button, CircularProgress, Typography} from "components/ui";
import {Person, Refresh, Visibility} from "components/ui/icons";
import {useNavigate} from "react-router-dom";
import {getBackendErrorMessage} from "../../api/errorMessage";
import {useAuthState} from "../../auth/AuthState";
import Department from "../../class/depots/Department";
import CarrierService from "../../hooks/CarrierService";
import CourierService from "../../hooks/CourierService";
import DeliveryService from "../../hooks/DeliveryService";
import DepartmentService from "../../hooks/DepartmentService";
import pl from "../../i18n/translate";
import {CarrierDto} from "../Carriers/model/Carrier";
import {CourierDto} from "../Couriers/dto/CourierDto";
import {
    buildCourierWorkRows,
    courierWorkStates,
    departmentCouriers,
    moveCourierWork,
    workCount,
} from "./courierWorkModel";
import DeliveryCarrierDialog from "./details/dialogs/DeliveryCarrierDialog";
import DeliveryTable from "./list/DeliveryTable";
import {CourierWorkState, CourierWorkSummary, DeliveryListItem} from "./model/Delivery";
import "../Shipment/styles/shipments.css";
import "./styles/deliveries.css";
import "./styles/courier-deliveries.css";

const PAGE_SIZE = 25;

const stateLabel = (state: CourierWorkState) => ({
    TO_DO: pl.deliveries.courierWork.toDo,
    FAILED: pl.deliveries.courierWork.failed,
    COMPLETED: pl.deliveries.courierWork.completed,
}[state]);

function CourierDeliveries() {
    const translations = pl.deliveries.courierWork;
    const navigate = useNavigate();
    const {user} = useAuthState();
    const departmentCode = user?.departmentCode || "";
    const [departments, setDepartments] = useState<Department[]>([]);
    const [couriers, setCouriers] = useState<CourierDto[]>([]);
    const [carriers, setCarriers] = useState<CarrierDto[]>([]);
    const [departmentId, setDepartmentId] = useState<string | null>(null);
    const [summaries, setSummaries] = useState<CourierWorkSummary[]>([]);
    const [supplierId, setSupplierId] = useState<string | null>(null);
    const [state, setState] = useState<CourierWorkState>("TO_DO");
    const [page, setPage] = useState(0);
    const [deliveries, setDeliveries] = useState<DeliveryListItem[]>([]);
    const [hasNextPage, setHasNextPage] = useState(false);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);
    const [loading, setLoading] = useState(true);
    const [listLoading, setListLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [listError, setListError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [assignError, setAssignError] = useState<string | null>(null);
    const [assigning, setAssigning] = useState<DeliveryListItem | null>(null);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        setSupplierId(null);
        setState("TO_DO");
        setPage(0);
        setNotice(null);
    }, [departmentCode]);

    useEffect(() => {
        let active = true;
        const load = async () => {
            setError(null);
            if (!departmentCode) {
                setDepartmentId(null);
                setError(translations.noDepartment);
                setLoading(false);
                return;
            }
            setLoading(true);
            try {
                const loadedDepartments = (await DepartmentService.getAll()).data || [];
                const department = loadedDepartments
                    .find((candidate) => candidate.departmentCode?.value === departmentCode);
                if (!department) {
                    throw new Error("Department not found");
                }
                const id = String(department.departmentId);
                const [work, loadedCouriers] = await Promise.all([
                    DeliveryService.getCourierWork(id),
                    CourierService.getAll(),
                ]);
                if (active) {
                    setDepartments(loadedDepartments);
                    setCouriers(loadedCouriers.data || []);
                    setSummaries(work.data);
                    setDepartmentId(id);
                }
            } catch (failure) {
                if (active) {
                    setDepartmentId(null);
                    setError(getBackendErrorMessage(failure, pl.deliveries.loadError));
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };
        load();
        return () => {active = false;};
    }, [departmentCode, reloadKey, translations]);

    useEffect(() => {
        let active = true;
        // Carriers only describe the courier's vehicle in the dialog, so a failure must not block the screen.
        CarrierService.findAll()
            .then((response) => active && setCarriers(response.data || []))
            .catch(() => active && setCarriers([]));
        return () => {active = false;};
    }, []);

    useEffect(() => {
        if (!departmentId) {
            return undefined;
        }
        let active = true;
        setListLoading(true);
        setListError(null);
        setSelectedId(null);
        DeliveryService.getCourierWorkDeliveries(departmentId, supplierId, state, page, PAGE_SIZE)
            .then((response) => {
                if (active) {
                    setDeliveries(response.data.items);
                    setHasNextPage(response.data.hasNext);
                }
            })
            .catch((failure) => {
                if (active) {
                    setDeliveries([]);
                    setHasNextPage(false);
                    setListError(getBackendErrorMessage(failure, pl.deliveries.loadError));
                }
            })
            .finally(() => active && setListLoading(false));
        return () => {active = false;};
    }, [departmentId, page, reloadKey, state, supplierId]);

    const rows = useMemo(() => buildCourierWorkRows(summaries, couriers, departmentCode),
        [couriers, departmentCode, summaries]);
    const selectedRow = rows.find((row) => row.supplierId === supplierId) || rows[0];
    // The delivery status stays at the department until handover, so the last attempt is what the dispatcher needs.
    const visibleDeliveries = useMemo(() => deliveries.map((delivery) => (
        {...delivery, deliveryStatus: delivery.lastStepStatus || delivery.deliveryStatus})), [deliveries]);
    const selected = visibleDeliveries.find((delivery) => delivery.id === selectedId) || null;
    // Completed work belongs to a courier, so the group without one has nothing to show there.
    const availableStates = courierWorkStates.filter((candidate) => supplierId !== null || candidate !== "COMPLETED");

    const openWork = (nextSupplierId: string | null, nextState: CourierWorkState) => {
        setSupplierId(nextSupplierId);
        setState(nextSupplierId === null && nextState === "COMPLETED" ? "TO_DO" : nextState);
        setPage(0);
        setNotice(null);
    };

    const openDelivery = (delivery: DeliveryListItem) =>
        navigate(`/deliveries/${encodeURIComponent(delivery.id)}/edit`);

    const saveCourier = async (delivery: DeliveryListItem, nextSupplierId: string | null, save: () => Promise<unknown>) => {
        setSaving(true);
        setAssignError(null);
        try {
            await save();
            setAssigning(null);
            setNotice(translations.assigned.replace("{id}", delivery.trackingNumber || delivery.id));
            if (nextSupplierId !== supplierId) {
                setSummaries((current) => moveCourierWork(current, supplierId, nextSupplierId, state));
                setDeliveries((current) => current.filter((candidate) => candidate.id !== delivery.id));
                setSelectedId(null);
            }
        } catch (failure) {
            setAssigning(null);
            setAssignError(getBackendErrorMessage(failure, translations.assignError));
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="tm-page tm-page-shipment-catalog tm-page-shipment-list dlv-page">
            <div className="tm-content">
                <section className="tm-card tm-orders-card" aria-label={pl.navigation.courierDeliveries}>
                    <div className="tm-orders-header">
                        <div className="tm-orders-title">
                            <Typography variant="h5">
                                {pl.navigation.courierDeliveries}{departmentCode ? ` · ${departmentCode}` : ""}
                            </Typography>
                        </div>
                        <div className="tm-toolbar-actions">
                            <Button startIcon={<Refresh/>} variant="outlined" disabled={loading}
                                    onClick={() => {
                                        setNotice(null);
                                        setAssignError(null);
                                        setReloadKey((current) => current + 1);
                                    }}>
                                {pl.common.refresh}
                            </Button>
                        </div>
                    </div>
                    {error || notice || assignError ? (
                        <div className="dlv-card-section">
                            {error && <Alert severity="error">{error}</Alert>}
                            {notice && <Alert severity="success">{notice}</Alert>}
                            {assignError && <Alert severity="error">{assignError}</Alert>}
                        </div>
                    ) : null}
                    {loading && !departmentId ? (
                        <div className="deliveries-state"><CircularProgress size={24}/>{pl.deliveries.loading}</div>
                    ) : departmentId && !error ? (
                        <div className="courier-work">
                            <nav className="courier-work-list" aria-label={translations.couriers}>
                                {rows.map((row) => (
                                    <button key={row.supplierId || "none"} type="button"
                                            className={row.supplierId === supplierId
                                                ? "courier-work-item is-active" : "courier-work-item"}
                                            aria-current={row.supplierId === supplierId ? "true" : undefined}
                                            onClick={() => openWork(row.supplierId, state)}>
                                        <strong>{row.name || translations.withoutCourier}</strong>
                                        {row.otherDepartment && <small>{translations.otherDepartment}</small>}
                                        <span className="courier-work-counts">
                                            <span>{translations.toDo}: {row.toDo}</span>
                                            <span className={row.failed ? "is-failed" : undefined}>
                                                {translations.failed}: {row.failed}</span>
                                            {row.supplierId !== null
                                                && <span>{translations.completed}: {row.completed}</span>}
                                        </span>
                                    </button>
                                ))}
                            </nav>
                            <div className="courier-work-deliveries">
                                <div className="courier-work-states" role="group"
                                     aria-label={selectedRow.name || translations.withoutCourier}>
                                    {availableStates.map((candidate) => (
                                        <button key={candidate} type="button" aria-pressed={candidate === state}
                                                className={candidate === state ? "is-active" : undefined}
                                                onClick={() => openWork(supplierId, candidate)}>
                                            {stateLabel(candidate)} ({workCount(selectedRow, candidate)})
                                        </button>
                                    ))}
                                </div>
                                {listError ? (
                                    <div className="dlv-card-section"><Alert severity="error">{listError}</Alert></div>
                                ) : listLoading ? (
                                    <div className="deliveries-state"><CircularProgress size={24}/>{pl.deliveries.loading}</div>
                                ) : visibleDeliveries.length === 0 ? (
                                    <div className="deliveries-state">{translations.empty}</div>
                                ) : (
                                    <div className="tm-results-layout">
                                        <DeliveryTable deliveries={visibleDeliveries} departments={departments}
                                                       sort={{field: "CREATED", direction: "asc"}}
                                                       selectedId={selectedId}
                                                       onSelect={(delivery) => setSelectedId(delivery.id)}
                                                       onOpen={openDelivery}/>
                                        <aside className="tm-selection-actions" aria-label={pl.deliveries.actionsTitle}>
                                            <strong>{pl.deliveries.actionsTitle}</strong>
                                            <span className="tm-selection-id">
                                                {selected ? selected.trackingNumber || selected.id : pl.deliveries.selectHint}
                                            </span>
                                            <Button disabled={!selected} startIcon={<Visibility/>} variant="contained"
                                                    onClick={() => selected && openDelivery(selected)}>
                                                {pl.deliveries.edit}
                                            </Button>
                                            {state !== "COMPLETED" && (
                                                <Button disabled={!selected} startIcon={<Person/>} variant="outlined"
                                                        onClick={() => {
                                                            setNotice(null);
                                                            setAssignError(null);
                                                            setAssigning(selected);
                                                        }}>
                                                    {supplierId === null
                                                        ? pl.deliveries.details.assignCarrier : translations.changeCourier}
                                                </Button>
                                            )}
                                        </aside>
                                    </div>
                                )}
                                <div className="tm-table-footer">
                                    <nav className="tm-pagination"
                                         aria-label={pl.deliveries.page.replace("{page}", String(page + 1))}>
                                        <button aria-label={pl.deliveries.previous} disabled={listLoading || page === 0}
                                                onClick={() => setPage((current) => current - 1)} type="button">‹</button>
                                        <button aria-current="page" className="tm-page-active" disabled={listLoading}
                                                type="button">{page + 1}</button>
                                        <button aria-label={pl.deliveries.next} disabled={listLoading || !hasNextPage}
                                                onClick={() => setPage((current) => current + 1)} type="button">›</button>
                                    </nav>
                                </div>
                            </div>
                        </div>
                    ) : null}
                </section>
                {assigning && (
                    <DeliveryCarrierDialog title={pl.deliveries.details.carrierTitle}
                                           couriers={departmentCouriers(couriers, departmentCode)} carriers={carriers}
                                           supplierId={supplierId} vehicleId={null} busy={saving}
                                           onClose={() => setAssigning(null)}
                                           onSubmit={(request) => saveCourier(assigning, request.supplierId,
                                               () => DeliveryService.assignSupplier(assigning.id, request))}
                                           onUnassign={() => saveCourier(assigning, null,
                                               () => DeliveryService.unassignSupplier(assigning.id))}/>
                )}
            </div>
        </div>
    );
}

export default CourierDeliveries;
