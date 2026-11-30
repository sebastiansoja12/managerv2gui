import React, {useCallback, useEffect, useState} from "react";
import {Alert, Button, IconButton, MenuItem, TextField, Typography} from "components/ui";
import {Add, DeleteOutline, LocalOffer, Refresh, Save} from "components/ui/icons";
import {useAuthState} from "../../auth/AuthState";
import {canManageBilling} from "../../config/roleAccess";
import BillingService from "../../hooks/BillingService";
import pl from "../../i18n/translate";
import {billingErrorMessage, formatBillingDateTime} from "./billingPresentation";
import {
    DELIVERY_OPTIONS,
    DeliveryOption,
    PriceListDto,
    ReplacePriceListRequest,
    SERVICE_LEVELS,
    ServiceLevel,
    SizeClassDto,
    WeightBandDto,
} from "./model/Billing";
import {PRICE_LIST_CURRENCIES, toPriceListRequest, validatePriceList} from "./priceListForm";
import "../Pallets/styles/pallets.css";
import "./styles/billing.css";

const EMPTY_SIZE_CLASS: SizeClassDto = {code: "", maxLengthCm: "", maxWidthCm: "", maxHeightCm: "", netPrice: ""};
const EMPTY_WEIGHT_BAND: WeightBandDto = {fromKgInclusive: "", toKgExclusive: "", netSurcharge: ""};

function PriceListEditor() {
    const translations = pl.billing.priceList;
    const {user} = useAuthState();
    const editable = canManageBilling(user?.role);
    const [priceList, setPriceList] = useState<PriceListDto | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [validationErrors, setValidationErrors] = useState<string[]>([]);
    const [saved, setSaved] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        setValidationErrors([]);
        setSaved(false);
        try {
            setPriceList((await BillingService.getPriceList()).data);
        } catch (loadError) {
            setPriceList(null);
            setError(billingErrorMessage(loadError, translations.loadError));
        } finally {
            setLoading(false);
        }
    }, [translations.loadError]);

    useEffect(() => {
        load();
    }, [load]);

    const change = (changePriceList: (current: PriceListDto) => PriceListDto) => {
        setSaved(false);
        setPriceList((current) => current ? changePriceList(current) : current);
    };

    const changeSizeClass = (index: number, field: keyof SizeClassDto, value: string) => change((current) => ({
        ...current,
        sizeClasses: current.sizeClasses.map((sizeClass, sizeClassIndex) => sizeClassIndex === index ? {...sizeClass, [field]: value} : sizeClass),
    }));

    const changeWeightBand = (index: number, field: keyof WeightBandDto, value: string) => change((current) => ({
        ...current,
        weightBands: current.weightBands.map((weightBand, weightBandIndex) => weightBandIndex === index ? {...weightBand, [field]: value} : weightBand),
    }));

    const save = async () => {
        if (!priceList) {
            return;
        }
        const errors = validatePriceList(priceList);
        setValidationErrors(errors);
        if (errors.length) {
            return;
        }
        setSaving(true);
        setError(null);
        try {
            const request: ReplacePriceListRequest = toPriceListRequest(priceList);
            setPriceList((await BillingService.replacePriceList(request)).data);
            setSaved(true);
        } catch (saveError) {
            setError(billingErrorMessage(saveError, translations.saveError));
        } finally {
            setSaving(false);
        }
    };

    if (loading && !priceList) {
        return <main className="pallet-page billing-page"><p className="pallet-empty">{pl.common.loading}</p></main>;
    }

    if (!priceList) {
        return (
            <main className="pallet-page billing-page">
                <Alert severity="error" action={<Button variant="outlined" onClick={load}>{pl.common.refresh}</Button>}>
                    {error || translations.loadError}
                </Alert>
            </main>
        );
    }

    const numberField = (label: string, value: string | number, onChange: (value: string) => void) => (
        <TextField label={label} size="small" value={String(value ?? "")} disabled={!editable || saving}
                   inputProps={{inputMode: "decimal"}}
                   onChange={(event: React.ChangeEvent<HTMLInputElement>) => onChange(event.target.value.replace(",", "."))} />
    );

    return (
        <main className="pallet-page billing-page">
            <div className="pallet-shell pallet-shell-wide">
                <section className="pallet-header">
                    <div className="pallet-title">
                        <span className="pallet-title-icon"><LocalOffer /></span>
                        <div>
                            <Typography variant="h4">{translations.title}</Typography>
                            <p>{translations.updatedAt.replace("{date}", formatBillingDateTime(priceList.updatedAt))}</p>
                        </div>
                    </div>
                    <div className="pallet-actions">
                        {editable ? (
                            <Button startIcon={<Save fontSize="small" />} disabled={saving} onClick={save}>{pl.common.saveChanges}</Button>
                        ) : null}
                        <IconButton aria-label={pl.common.refresh} title={pl.common.refresh} onClick={load}>
                            <Refresh fontSize="small" />
                        </IconButton>
                    </div>
                </section>

                {!editable ? <Alert severity="info">{translations.readOnly}</Alert> : null}
                {error ? <Alert severity="error">{error}</Alert> : null}
                {saved ? <Alert severity="success">{translations.saved}</Alert> : null}
                {validationErrors.length ? (
                    <Alert severity="error">
                        <ul className="billing-validation">{validationErrors.map((validationError) => <li key={validationError}>{validationError}</li>)}</ul>
                    </Alert>
                ) : null}

                <section className="pallet-panel">
                    <div className="billing-form-grid">
                        <TextField select label={translations.currency} size="small" value={priceList.currency} disabled={!editable || saving}
                                   onChange={(event: React.ChangeEvent<HTMLSelectElement>) => change((current) => ({...current, currency: event.target.value}))}>
                            {PRICE_LIST_CURRENCIES.map((currency) => <MenuItem key={currency} value={currency}>{currency}</MenuItem>)}
                        </TextField>
                        {numberField(translations.vatPercent, priceList.vatPercent, (value) => change((current) => ({...current, vatPercent: value})))}
                        {numberField(translations.insurancePercent, priceList.insurancePercent, (value) => change((current) => ({...current, insurancePercent: value})))}
                    </div>
                </section>

                <section className="pallet-panel">
                    <div className="billing-section-header">
                        <Typography variant="h6">{translations.sizeClasses}</Typography>
                        {editable ? (
                            <Button size="small" variant="outlined" startIcon={<Add fontSize="small" />} disabled={saving}
                                    onClick={() => change((current) => ({...current, sizeClasses: [...current.sizeClasses, {...EMPTY_SIZE_CLASS}]}))}>
                                {translations.addSizeClass}
                            </Button>
                        ) : null}
                    </div>
                    {priceList.sizeClasses.map((sizeClass, index) => (
                        <div className="billing-row-form" key={`size-class-${index}`}>
                            <TextField label={translations.code} size="small" value={sizeClass.code} disabled={!editable || saving}
                                       onChange={(event: React.ChangeEvent<HTMLInputElement>) => changeSizeClass(index, "code", event.target.value.toUpperCase())} />
                            {numberField(translations.maxLengthCm, sizeClass.maxLengthCm, (value) => changeSizeClass(index, "maxLengthCm", value))}
                            {numberField(translations.maxWidthCm, sizeClass.maxWidthCm, (value) => changeSizeClass(index, "maxWidthCm", value))}
                            {numberField(translations.maxHeightCm, sizeClass.maxHeightCm, (value) => changeSizeClass(index, "maxHeightCm", value))}
                            {numberField(translations.netPrice, sizeClass.netPrice, (value) => changeSizeClass(index, "netPrice", value))}
                            {editable ? (
                                <IconButton aria-label={translations.removeSizeClass} title={translations.removeSizeClass} disabled={saving}
                                            onClick={() => change((current) => ({...current, sizeClasses: current.sizeClasses.filter((_, sizeClassIndex) => sizeClassIndex !== index)}))}>
                                    <DeleteOutline fontSize="small" />
                                </IconButton>
                            ) : null}
                        </div>
                    ))}
                </section>

                <section className="pallet-panel">
                    <div className="billing-section-header">
                        <Typography variant="h6">{translations.weightBands}</Typography>
                        {editable ? (
                            <Button size="small" variant="outlined" startIcon={<Add fontSize="small" />} disabled={saving}
                                    onClick={() => change((current) => ({...current, weightBands: [...current.weightBands, {...EMPTY_WEIGHT_BAND}]}))}>
                                {translations.addWeightBand}
                            </Button>
                        ) : null}
                    </div>
                    {priceList.weightBands.map((weightBand, index) => (
                        <div className="billing-row-form" key={`weight-band-${index}`}>
                            {numberField(translations.fromKg, weightBand.fromKgInclusive, (value) => changeWeightBand(index, "fromKgInclusive", value))}
                            {numberField(translations.toKg, weightBand.toKgExclusive, (value) => changeWeightBand(index, "toKgExclusive", value))}
                            {numberField(translations.netSurcharge, weightBand.netSurcharge, (value) => changeWeightBand(index, "netSurcharge", value))}
                            {editable ? (
                                <IconButton aria-label={translations.removeWeightBand} title={translations.removeWeightBand} disabled={saving}
                                            onClick={() => change((current) => ({...current, weightBands: current.weightBands.filter((_, weightBandIndex) => weightBandIndex !== index)}))}>
                                    <DeleteOutline fontSize="small" />
                                </IconButton>
                            ) : null}
                        </div>
                    ))}
                </section>

                <section className="pallet-panel">
                    <Typography variant="h6">{translations.serviceLevelMultipliers}</Typography>
                    <div className="billing-form-grid">
                        {SERVICE_LEVELS.map((serviceLevel: ServiceLevel) => (
                            <React.Fragment key={serviceLevel}>
                                {numberField(pl.billing.serviceLevels[serviceLevel], priceList.serviceLevelMultipliers[serviceLevel],
                                    (value) => change((current) => ({...current, serviceLevelMultipliers: {...current.serviceLevelMultipliers, [serviceLevel]: value}})))}
                            </React.Fragment>
                        ))}
                    </div>
                    <Typography variant="h6">{translations.deliveryOptionSurcharges}</Typography>
                    <div className="billing-form-grid">
                        {DELIVERY_OPTIONS.map((deliveryOption: DeliveryOption) => (
                            <React.Fragment key={deliveryOption}>
                                {numberField(pl.billing.deliveryOptions[deliveryOption], priceList.deliveryOptionSurcharges[deliveryOption],
                                    (value) => change((current) => ({...current, deliveryOptionSurcharges: {...current.deliveryOptionSurcharges, [deliveryOption]: value}})))}
                            </React.Fragment>
                        ))}
                    </div>
                </section>
            </div>
        </main>
    );
}

export default PriceListEditor;
