import React, {FormEvent, useCallback, useEffect, useRef, useState} from "react";
import {useNavigate, useParams} from "react-router-dom";
import {Alert, Button, Chip, TextField, Typography} from "components/ui";
import {LocationOn} from "components/ui/icons";
import {ApiErrorResponse} from "../../api/ApiResult";
import ShipmentEditService from "../../hooks/ShipmentEditService";
import pl from "../../i18n/translate";
import {findDemoShipment} from "./model/demoShipment";
import {TrackedShipment} from "./model/trackedShipment";
import {trackingStageOf} from "./model/trackingStage";
import TrackingActions from "./TrackingActions";
import TrackingHistory from "./TrackingHistory";
import TrackingProgress from "./TrackingProgress";

const resolveTrackingError = (error: unknown): string => {
    const messages = pl.shipmentTracking.errors;
    switch ((error as ApiErrorResponse)?.status) {
        case 404:
            return messages.notFound;
        case 429:
            return messages.tooManyRequests;
        default:
            return messages.generic;
    }
};

function ShipmentTrackingApplication() {
    const {trackingNumber = ""} = useParams<{trackingNumber: string}>();
    const navigate = useNavigate();
    const translations = pl.shipmentTracking;
    const [enteredNumber, setEnteredNumber] = useState(trackingNumber);
    const [shipment, setShipment] = useState<TrackedShipment | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const latestLookup = useRef(0);

    const loadShipment = useCallback(async () => {
        const lookup = ++latestLookup.current;
        setShipment(null);
        setError(null);
        if (!trackingNumber) {
            setLoading(false);
            return;
        }
        const demoShipment = findDemoShipment(trackingNumber);
        if (demoShipment) {
            setShipment(demoShipment);
            setLoading(false);
            return;
        }
        setLoading(true);
        try {
            const response = await ShipmentEditService.getShipment(trackingNumber);
            if (lookup === latestLookup.current) {
                setShipment(response.data);
            }
        } catch (loadError) {
            if (lookup === latestLookup.current) {
                setError(resolveTrackingError(loadError));
            }
        } finally {
            if (lookup === latestLookup.current) {
                setLoading(false);
            }
        }
    }, [trackingNumber]);

    useEffect(() => {
        setEnteredNumber(trackingNumber);
        loadShipment();
        return () => {
            latestLookup.current++;
        };
    }, [trackingNumber, loadShipment]);

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const nextNumber = enteredNumber.trim();
        if (nextNumber === trackingNumber) {
            loadShipment();
        } else {
            navigate(`/track/${encodeURIComponent(nextNumber)}`);
        }
    };

    const stage = shipment ? trackingStageOf(shipment.status) : null;

    return (
        <main className="login-page grid min-h-screen place-items-center bg-background px-4 py-10">
            <section className="login-card grid w-full max-w-2xl gap-5 rounded-3xl border border-border bg-card p-6 text-left shadow-floating sm:p-8">
                <header className="flex items-center gap-4">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-primary text-primary-foreground"><LocationOn/></span>
                    <div>
                        <Typography component="h1" variant="h4">{translations.page.title}</Typography>
                        <p className="m-0 mt-1 text-sm text-muted-foreground">{translations.page.subtitle}</p>
                    </div>
                </header>

                <form className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto]" onSubmit={submit}>
                    <TextField
                        id="shipment-tracking-number"
                        label={translations.lookup.trackingNumber}
                        value={enteredNumber}
                        onChange={(event: React.ChangeEvent<HTMLInputElement>) => setEnteredNumber(event.target.value)}
                    />
                    <Button disabled={loading || !enteredNumber.trim()} type="submit" variant="contained">
                        {translations.lookup.submit}
                    </Button>
                </form>

                {error ? <Alert severity="error">{error}</Alert> : null}

                <div aria-live="polite" className="grid gap-5 empty:hidden">
                    {loading ? <p className="m-0 text-sm text-muted-foreground">{translations.page.loading}</p> : null}
                    {shipment ? (
                        <>
                            <div className="flex flex-wrap items-center justify-between gap-3 border-0 border-t border-solid border-border pt-5">
                                <span className="text-sm text-muted-foreground">
                                    {translations.lookup.trackingNumber}: <strong className="text-foreground">{shipment.trackingNumber}</strong>
                                </span>
                                <Chip color="primary" label={pl.shipments.status[shipment.status] || shipment.status}/>
                            </div>
                            {stage ? <TrackingProgress stage={stage}/> : null}
                            <p className="m-0 text-foreground">
                                {translations.descriptions[shipment.status] || translations.unknownStatus}
                            </p>
                            {shipment.history?.length ? <TrackingHistory events={shipment.history}/> : null}
                            <TrackingActions shipment={shipment}/>
                        </>
                    ) : null}
                </div>
            </section>
        </main>
    );
}

export default ShipmentTrackingApplication;
