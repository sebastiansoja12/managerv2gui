import React, {useCallback, useEffect, useState} from "react";
import {Alert, Button, CircularProgress, MenuItem, TextField} from "components/ui";
import {Add, ChevronRight, FilterList, Refresh} from "components/ui/icons";
import {useNavigate} from "react-router-dom";
import {getBackendErrorMessage} from "../../api/errorMessage";
import DeliveryService from "../../hooks/DeliveryService";
import pl from "../../i18n/translate";
import DeliveryCreateDialog from "./DeliveryCreateDialog";
import {deliveryPath} from "./deliveryLabels";
import DeliveryFilters from "./list/DeliveryFilters";
import DeliverySearch from "./list/DeliverySearch";
import DeliveryStatusTabs from "./list/DeliveryStatusTabs";
import DeliveryTable from "./list/DeliveryTable";
import {defaultDeliveryFilter, defaultDeliverySort, deliveryPageSizes, incompleteDeliveryFilter,
    toggleSort} from "./list/deliveryListModel";
import {DeliveryFilter, DeliveryListPage, DeliverySort, DeliverySortField, DeliveryStatus} from "./model/Delivery";
import {useDepartments} from "./useDepartments";
import "./styles/deliveries.css";

const DEFAULT_PAGE_SIZE = 25;

function DeliveryList({incomplete = false}: {incomplete?: boolean}) {
    const defaultFilter = incomplete ? incompleteDeliveryFilter : defaultDeliveryFilter;
    const title = incomplete ? pl.navigation.incompleteDeliveries : pl.deliveries.title;
    const navigate = useNavigate();
    const departments = useDepartments();
    const [page, setPage] = useState(0);
    const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
    const [filter, setFilter] = useState<DeliveryFilter>(defaultFilter);
    const [sort, setSort] = useState<DeliverySort>(defaultDeliverySort);
    const [filtersExpanded, setFiltersExpanded] = useState(false);
    const [createOpen, setCreateOpen] = useState(false);
    const [reloadKey, setReloadKey] = useState(0);
    const [result, setResult] = useState<DeliveryListPage | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const reload = () => setReloadKey((current) => current + 1);

    const changeFilter = useCallback((next: DeliveryFilter) => {
        setFilter(next);
        setPage(0);
    }, []);

    const search = useCallback((text: string) => {
        setFilter((current) => ({...current, text: text || undefined}));
        setPage(0);
    }, []);

    // A chosen status must not be hidden by the default filters.
    const changeStatus = (status?: DeliveryStatus) => changeFilter({
        ...filter,
        statuses: status && [status],
        hideCanceled: status !== "CANCELED",
        hideClosed: status !== "CLOSED" && filter.hideClosed,
    });

    const showCreated = (deliveryId: string) => {
        setCreateOpen(false);
        reload();
        navigate(deliveryPath(deliveryId));
    };

    const changeSort = (field: DeliverySortField) => {
        setSort((current) => toggleSort(current, field));
        setPage(0);
    };

    useEffect(() => {
        let active = true;
        setLoading(true);
        setError(null);
        DeliveryService.query(page, pageSize, filter, sort)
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
        if (error) {
            return <Alert severity="error" action={
                <Button variant="text" onClick={reload}>{pl.deliveries.retry}</Button>}>{error}</Alert>;
        }
        if (!result) {
            return <div className="delivery-empty" role="status">
                <CircularProgress size={24}/>{pl.deliveries.loading}</div>;
        }
        return result.items.length === 0
            ? <div className="delivery-empty">{incomplete ? pl.deliveries.incomplete.empty : pl.deliveries.empty}</div>
            : <DeliveryTable deliveries={result.items} departments={departments} sort={sort} onSort={changeSort}/>;
    };

    return (
        <div className="delivery-screen delivery-list">
            <header className="delivery-list-top">
                <div>
                    <h1>{title}</h1>
                    <p>{incomplete ? pl.deliveries.incomplete.subtitle : pl.deliveries.subtitle}</p>
                </div>
                <Button startIcon={<Refresh/>} variant="outlined" disabled={loading} onClick={reload}>
                    {pl.common.refresh}</Button>
                <Button startIcon={<Add/>} variant="contained" onClick={() => setCreateOpen(true)}>
                    {pl.deliveries.create.title}</Button>
            </header>
            <div className="delivery-list-tools">
                <DeliveryStatusTabs value={filter.statuses?.[0]} onChange={changeStatus}/>
                <DeliverySearch value={filter.text || ""} onChange={search}/>
                <Button aria-expanded={filtersExpanded} startIcon={<FilterList/>} variant="outlined"
                        onClick={() => setFiltersExpanded((expanded) => !expanded)}>
                    {pl.deliveries.filters.title}</Button>
            </div>
            {filtersExpanded && <DeliveryFilters filter={filter} defaultFilter={defaultFilter}
                                                departments={departments} onChange={changeFilter}/>}
            <section className="delivery-box delivery-list-box" aria-label={title} aria-busy={loading}>
                {renderResult()}
                <footer className="delivery-pager">
                    <TextField select size="small" aria-label={pl.deliveries.filters.pageSize}
                               title={pl.deliveries.filters.pageSize} value={String(pageSize)}
                               onChange={(event: React.ChangeEvent<HTMLSelectElement>) => {
                                   setPageSize(Number(event.target.value));
                                   setPage(0);
                               }}>
                        {deliveryPageSizes.map((size) =>
                            <MenuItem key={size} value={String(size)}>{size}</MenuItem>)}
                    </TextField>
                    <span>{pl.deliveries.page.replace("{page}", String(page + 1))}</span>
                    <button type="button" className="is-previous" aria-label={pl.deliveries.previous}
                            disabled={loading || page === 0}
                            onClick={() => setPage((current) => current - 1)}><ChevronRight/></button>
                    <button type="button" aria-label={pl.deliveries.next} disabled={loading || !result?.hasNext}
                            onClick={() => setPage((current) => current + 1)}><ChevronRight/></button>
                </footer>
            </section>
            {createOpen && <DeliveryCreateDialog onClose={() => setCreateOpen(false)} onCreated={showCreated}/>}
        </div>
    );
}

export default DeliveryList;
