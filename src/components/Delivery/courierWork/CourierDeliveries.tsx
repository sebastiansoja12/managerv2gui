import React, {useEffect, useMemo, useState} from "react";
import {Alert, Button, CircularProgress, Typography} from "components/ui";
import {Person, Refresh} from "components/ui/icons";
import {getBackendErrorMessage} from "../../../api/errorMessage";
import {useAuthState} from "../../../auth/AuthState";
import Department from "../../../class/depots/Department";
import CarrierService from "../../../hooks/CarrierService";
import CourierService from "../../../hooks/CourierService";
import DeliveryService from "../../../hooks/DeliveryService";
import DepartmentService from "../../../hooks/DepartmentService";
import pl from "../../../i18n/translate";
import {CarrierDto} from "../../Carriers/model/Carrier";
import {courierVehicleOptions, vehicleLabel} from "../../Couriers/courierOperationalData";
import {CourierDto} from "../../Couriers/dto/CourierDto";
import {
    buildCourierWorkRows,
    courierWorkStates,
    departmentCouriers,
    moveCourierWork,
    workCount,
} from "./courierWorkModel";
import CourierWorkTable from "./CourierWorkTable";
import CourierDialog from "../edit/CourierDialog";
import {CourierDelivery, CourierWorkState, CourierWorkSummary} from "../model/CourierWork";
import {DeliveryCarrier} from "../model/Delivery";
import "../../Shipment/styles/shipments.css";
import "../styles/deliveries.css";
import "../styles/courier-deliveries.css";

// Matches the most deliveries the system changes at once, so a whole page can be selected.
const PAGE_SIZE = 100;
const NEXT_PAGE_DELAY_MS = 1500;

const stateLabel = (state: CourierWorkState) => ({
    TO_DO: pl.deliveries.courierWork.toDo,
    FAILED: pl.deliveries.courierWork.failed,
    COMPLETED: pl.deliveries.courierWork.completed,
}[state]);

function CourierDeliveries() {
    const translations = pl.deliveries.courierWork;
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
    const [deliveries, setDeliveries] = useState<CourierDelivery[]>([]);
    const [hasNextPage, setHasNextPage] = useState(false);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [reloadKey, setReloadKey] = useState(0);
    const [loading, setLoading] = useState(true);
    const [listLoading, setListLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [listError, setListError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [assignError, setAssignError] = useState<string | null>(null);
    const [assigning, setAssigning] = useState(false);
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
        setSelectedIds([]);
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
    const openWork = (nextSupplierId: string | null, nextState: CourierWorkState) => {
        setSupplierId(nextSupplierId);
        setState(nextSupplierId === null && nextState === "COMPLETED" ? "TO_DO" : nextState);
        setPage(0);
        setNotice(null);
        setAssignError(null);
    };

    const saveCourier = async (carrier: DeliveryCarrier | null) => {
        const nextSupplierId = carrier?.supplierId ?? null;
        setAssigning(false);
        if (nextSupplierId === supplierId) {
            return;
        }
        setSaving(true);
        setNotice(null);
        setAssignError(null);
        try {
            const {changedDeliveryIds} = (await DeliveryService.reassignCourierWork({
                deliveryIds: selectedIds,
                currentSupplierId: supplierId,
                nextSupplierId,
                nextVehicleId: carrier?.vehicleId ?? null,
            })).data;
            const skipped = selectedIds.length - changedDeliveryIds.length;
            const remaining = deliveries.filter((delivery) => !changedDeliveryIds.includes(delivery.id));
            setNotice(translations.changed.replace("{count}", String(changedDeliveryIds.length))
                + (skipped ? ` ${translations.skipped.replace("{count}", String(skipped))}` : ""));
            setSummaries((current) => moveCourierWork(current, supplierId, nextSupplierId, state,
                changedDeliveryIds.length));
            setDeliveries(remaining);
            setSelectedIds([]);
            if (remaining.length === 0 && hasNextPage) {
                // The list is updated asynchronously, so the next deliveries are loaded after a short while.
                window.setTimeout(() => setReloadKey((current) => current + 1), NEXT_PAGE_DELAY_MS);
            }
        } catch (failure) {
            setAssignError(getBackendErrorMessage(failure, translations.assignError));
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="tm-page tm-page-shipment-catalog tm-page-shipment-list courier-work-page">
            <div className="tm-content">
                <section className="tm-card tm-orders-card" aria-label={pl.navigation.courierDeliveries}>
                    <div className="tm-orders-header">
                        <div className="tm-orders-title">
                            <Typography variant="h5">
                                {pl.navigation.courierDeliveries}{departmentCode ? ` · ${departmentCode}` : ""}
                            </Typography>
                        </div>
                        <div className="courier-work-feedback" role="status">
                            {assignError ? <span className="is-error">{assignError}</span> : notice}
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
                    {error && <div className="courier-work-error"><Alert severity="error">{error}</Alert></div>}
                    {loading && !departmentId ? (
                        <div className="delivery-empty"><CircularProgress size={24}/>{pl.deliveries.loading}</div>
                    ) : departmentId && !error ? (
                        <div className="courier-work">
                            <nav className="courier-work-list" aria-label={translations.couriers}>
                                {rows.map((row) => (
                                    <button key={row.supplierId || "none"} type="button"
                                            className={row.supplierId === supplierId
                                                ? "courier-work-item is-active" : "courier-work-item"}
                                            aria-current={row.supplierId === supplierId ? "true" : undefined}
                                            onClick={() => openWork(row.supplierId, state)}>
                                        <strong title={row.name || undefined}>
                                            {row.name || translations.withoutCourier}
                                            {row.otherDepartment && <small> · {translations.otherDepartment}</small>}
                                        </strong>
                                        <span className="courier-work-counts">
                                            <span>{translations.toDo}: {row.toDo}</span>
                                            <span className={row.failed ? "is-failed" : undefined}>
                                                {translations.failed}: {row.failed}</span>
                                            {row.supplierId !== null
                                                && <span>{translations.completedShort}: {row.completed}</span>}
                                        </span>
                                    </button>
                                ))}
                            </nav>
                            <div className="courier-work-deliveries">
                                <div className="courier-work-toolbar">
                                    <div className="courier-work-states" role="group"
                                         aria-label={selectedRow.name || translations.withoutCourier}>
                                        {courierWorkStates.map((candidate) => (
                                            <button key={candidate} type="button" aria-pressed={candidate === state}
                                                    // Completed work always belongs to a courier.
                                                    disabled={supplierId === null && candidate === "COMPLETED"}
                                                    className={candidate === state ? "is-active" : undefined}
                                                    onClick={() => openWork(supplierId, candidate)}>
                                                {stateLabel(candidate)} ({workCount(selectedRow, candidate)})
                                            </button>
                                        ))}
                                    </div>
                                    <span className="courier-work-selected">
                                        {translations.selected.replace("{count}", String(selectedIds.length))}
                                    </span>
                                    <Button startIcon={<Person/>} variant="contained"
                                            disabled={selectedIds.length === 0 || listLoading || saving}
                                            onClick={() => setAssigning(true)}>
                                        {supplierId === null
                                            ? pl.deliveries.details.assignCarrier : translations.changeCourier}
                                    </Button>
                                </div>
                                <div className={listLoading || saving
                                    ? "courier-work-results is-loading" : "courier-work-results"}
                                     aria-busy={listLoading || saving}>
                                    {listError ? (
                                        <div className="courier-work-error"><Alert severity="error">{listError}</Alert></div>
                                    ) : deliveries.length > 0 ? (
                                        <CourierWorkTable deliveries={deliveries} departments={departments}
                                                          selectable={state !== "COMPLETED" && !listLoading && !saving}
                                                          selectedIds={selectedIds} onSelect={setSelectedIds}/>
                                    ) : (
                                        <div className="courier-work-empty">
                                            {listLoading ? <CircularProgress size={24}/> : translations.empty}
                                        </div>
                                    )}
                                </div>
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
                    <CourierDialog
                        title={translations.dialogTitle.replace("{count}", String(selectedIds.length))}
                        couriers={departmentCouriers(couriers, departmentCode)}
                        carrier={supplierId ? {supplierId, vehicleId: null} : null}
                        vehicleName={(vehicleId) => vehicleLabel(courierVehicleOptions(carriers, vehicleId), vehicleId)}
                        save={saveCourier} onClose={() => setAssigning(false)} onSaved={() => setAssigning(false)}/>
                )}
            </div>
        </div>
    );
}

export default CourierDeliveries;
