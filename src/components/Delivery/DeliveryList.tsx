import React, {useCallback, useEffect, useState} from "react";
import {Alert, Button, CircularProgress, MenuItem, TextField, Typography} from "components/ui";
import {FilterList, Refresh} from "components/ui/icons";
import {getBackendErrorMessage} from "../../api/errorMessage";
import DeliveryOverviewService from "../../hooks/DeliveryOverviewService";
import pl from "../../i18n/translate";
import DeliveryFilters from "./list/DeliveryFilters";
import DeliveryTable from "./list/DeliveryTable";
import {defaultDeliveryFilter, defaultDeliverySort, deliveryPageSizes, toggleSort} from "./list/deliveryListModel";
import {DeliveryFilter, DeliveryListPage, DeliverySort, DeliverySortField} from "./model/Delivery";
import {useDepartments} from "./useDepartments";
import "../Shipment/styles/shipments.css";
import "../Deliveries/styles/deliveries.css";
import "./styles/delivery-overview.css";

const DEFAULT_PAGE_SIZE = 25;

function DeliveryList() {
    const departments = useDepartments();
    const [page, setPage] = useState(0);
    const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
    const [filter, setFilter] = useState<DeliveryFilter>(defaultDeliveryFilter);
    const [sort, setSort] = useState<DeliverySort>(defaultDeliverySort);
    const [filtersExpanded, setFiltersExpanded] = useState(false);
    const [reloadKey, setReloadKey] = useState(0);
    const [result, setResult] = useState<DeliveryListPage | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const reload = () => setReloadKey((current) => current + 1);

    const changeFilter = useCallback((next: DeliveryFilter) => {
        setFilter(next);
        setPage(0);
    }, []);

    const changeSort = (field: DeliverySortField) => {
        setSort((current) => toggleSort(current, field));
        setPage(0);
    };

    useEffect(() => {
        let active = true;
        setLoading(true);
        setError(null);
        DeliveryOverviewService.query(page, pageSize, filter, sort)
            .then((response) => active && setResult(response.data))
            .catch((loadError) => {
                if (active) {
                    setResult(null);
                    setError(getBackendErrorMessage(loadError, pl.deliveries.loadError));
                }
            })
            .finally(() => active && setLoading(false));
        return () => {active = false;};
    }, [filter, page, pageSize, reloadKey, sort]);

    const renderResult = () => {
        if (loading) {
            return <div className="deliveries-state" role="status">
                <CircularProgress size={24}/>{pl.deliveries.loading}</div>;
        }
        if (!result) {
            return null;
        }
        return result.items.length === 0
            ? <div className="deliveries-state">{pl.deliveries.empty}</div>
            : <DeliveryTable deliveries={result.items} departments={departments} sort={sort} onSort={changeSort}/>;
    };

    return (
        <div className="tm-page tm-page-shipment-catalog tm-page-shipment-list dlv-page delivery-overview-list">
            <div className="tm-content">
                <section className="tm-card tm-orders-card" aria-label={pl.deliveryOverview.title}>
                    <div className="tm-orders-header">
                        <div className="tm-orders-title">
                            <Typography variant="h5">{pl.deliveryOverview.title}</Typography>
                        </div>
                        <div className="tm-toolbar-actions">
                            <Button aria-expanded={filtersExpanded} startIcon={<FilterList/>} variant="outlined"
                                    onClick={() => setFiltersExpanded((expanded) => !expanded)}>
                                {pl.deliveries.filters.title}</Button>
                            <Button startIcon={<Refresh/>} variant="outlined" disabled={loading} onClick={reload}>
                                {pl.common.refresh}</Button>
                        </div>
                    </div>
                    {filtersExpanded && <div className="dlv-card-section">
                        <DeliveryFilters filter={filter} departments={departments} onChange={changeFilter}/></div>}
                    {error && <div className="dlv-card-section">
                        <Alert severity="error" action={
                            <Button variant="text" onClick={reload}>{pl.deliveries.retry}</Button>
                        }>{error}</Alert></div>}
                    {renderResult()}
                    <div className="tm-table-footer">
                        <div className="dlv-page-size">
                            <TextField select size="small" label={pl.deliveries.filters.pageSize}
                                       value={String(pageSize)}
                                       onChange={(event: React.ChangeEvent<HTMLSelectElement>) => {
                                           setPageSize(Number(event.target.value));
                                           setPage(0);
                                       }}>
                                {deliveryPageSizes.map((size) =>
                                    <MenuItem key={size} value={String(size)}>{size}</MenuItem>)}
                            </TextField>
                        </div>
                        <nav aria-label={pl.deliveries.page.replace("{page}", String(page + 1))}
                             className="tm-pagination">
                            <button aria-label={pl.deliveries.previous} disabled={loading || page === 0}
                                    onClick={() => setPage((current) => current - 1)} type="button">‹</button>
                            <button aria-current="page" className="tm-page-active" disabled={loading}
                                    type="button">{page + 1}</button>
                            <button aria-label={pl.deliveries.next} disabled={loading || !result?.hasNext}
                                    onClick={() => setPage((current) => current + 1)} type="button">›</button>
                        </nav>
                    </div>
                </section>
            </div>
        </div>
    );
}

export default DeliveryList;
