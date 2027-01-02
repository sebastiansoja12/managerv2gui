import React, {useEffect, useState} from "react";
import {Alert, Button, CircularProgress} from "components/ui";
import {Refresh} from "components/ui/icons";
import {getBackendErrorMessage} from "../../../api/errorMessage";
import DeliveryService from "../../../hooks/DeliveryService";
import ShipmentService from "../../../hooks/ShipmentService";
import pl from "../../../i18n/translate";
import DeliveryPager from "../list/DeliveryPager";
import {CourierIntake, CourierIntakeFilter, CourierIntakePage} from "../model/CourierIntake";
import {useDeliveryPeople} from "../useDeliveryPeople";
import {useDepartments} from "../useDepartments";
import CourierIntakeFilters from "./CourierIntakeFilters";
import CourierIntakeTable from "./CourierIntakeTable";
import "../styles/deliveries.css";

const DEFAULT_PAGE_SIZE = 25;

// The intakes hold only shipment ids. Without the numbers the ids stay on screen.
const loadTrackingNumbers = (intakes: CourierIntake[]): Promise<Record<string, string>> => {
    const shipmentIds = intakes.filter(({target}) => target.type === "SHIPMENT").map(({target}) => target.id);
    return shipmentIds.length === 0
        ? Promise.resolve({})
        : ShipmentService.getTrackingNumbers(shipmentIds).then(({data}) => data).catch(() => ({}));
};

function CourierIntakes() {
    const texts = pl.deliveries.intakes;
    const departments = useDepartments();
    const {couriers, userName} = useDeliveryPeople();
    const [page, setPage] = useState(0);
    const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
    const [filter, setFilter] = useState<CourierIntakeFilter>({});
    const [reloadKey, setReloadKey] = useState(0);
    const [result, setResult] = useState<CourierIntakePage | null>(null);
    const [trackingNumbers, setTrackingNumbers] = useState<Record<string, string>>({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const reload = () => setReloadKey((current) => current + 1);

    const changeFilter = (next: CourierIntakeFilter) => {
        setFilter(next);
        setPage(0);
    };

    useEffect(() => {
        let active = true;
        setLoading(true);
        setError(null);
        DeliveryService.queryIntakes(page, pageSize, filter)
            .then(async ({data}) => {
                const numbers = await loadTrackingNumbers(data.items);
                if (active) {
                    setTrackingNumbers(numbers);
                    setResult(data);
                }
            })
            .catch((loadError) => {
                if (active) {
                    setResult(null);
                    setError(getBackendErrorMessage(loadError, texts.loadError));
                }
            })
            .finally(() => active && setLoading(false));
        return () => {active = false;};
    }, [filter, page, pageSize, reloadKey, texts.loadError]);

    const renderResult = () => {
        if (error) {
            return <Alert severity="error" action={
                <Button variant="text" onClick={reload}>{pl.deliveries.retry}</Button>}>{error}</Alert>;
        }
        if (!result) {
            return <div className="delivery-empty" role="status"><CircularProgress size={24}/>{texts.loading}</div>;
        }
        return result.items.length === 0
            ? <div className="delivery-empty">{texts.empty}</div>
            : <CourierIntakeTable intakes={result.items} trackingNumbers={trackingNumbers} couriers={couriers}
                                  departments={departments} userName={userName}/>;
    };

    return (
        <div className="delivery-screen delivery-list">
            <header className="delivery-list-top">
                <div>
                    <h1>{pl.navigation.courierIntakes}</h1>
                    <p>{texts.subtitle}</p>
                </div>
                <Button startIcon={<Refresh/>} variant="outlined" disabled={loading} onClick={reload}>
                    {pl.common.refresh}</Button>
            </header>
            <CourierIntakeFilters filter={filter} couriers={couriers} departments={departments}
                                  onChange={changeFilter}/>
            <section className="delivery-box delivery-list-box" aria-label={pl.navigation.courierIntakes}
                     aria-busy={loading}>
                {renderResult()}
                <DeliveryPager page={page} pageSize={pageSize} hasNext={Boolean(result?.hasNext)} loading={loading}
                               onPage={setPage} onPageSize={setPageSize}/>
            </section>
        </div>
    );
}

export default CourierIntakes;
