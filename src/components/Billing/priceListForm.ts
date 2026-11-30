import pl from "../../i18n/translate";
import {Amount, DELIVERY_OPTIONS, PriceListDto, ReplacePriceListRequest, SERVICE_LEVELS} from "./model/Billing";

export const PRICE_LIST_CURRENCIES = ["PLN", "EUR", "CZK", "GBP", "CHF", "SEK", "NOK", "DKK", "HUF", "RON"];

const toNumber = (value: Amount | null | undefined) => (value === null || value === undefined || String(value).trim() === ""
    ? Number.NaN
    : Number(value));

const isNonNegative = (value: Amount | null | undefined) => {
    const number = toNumber(value);
    return Number.isFinite(number) && number >= 0;
};

const isPositive = (value: Amount | null | undefined) => {
    const number = toNumber(value);
    return Number.isFinite(number) && number > 0;
};

export const validatePriceList = (priceList: PriceListDto): string[] => {
    const translations = pl.billing.priceList.validation;
    const errors: string[] = [];
    if (!priceList.sizeClasses.length) {
        errors.push(translations.sizeClassRequired);
    }
    priceList.sizeClasses.forEach((sizeClass, index) => {
        const row = String(index + 1);
        if (!sizeClass.code.trim()) {
            errors.push(translations.sizeClassCode.replace("{row}", row));
        }
        if (![sizeClass.maxLengthCm, sizeClass.maxWidthCm, sizeClass.maxHeightCm].every(isPositive)) {
            errors.push(translations.sizeClassDimensions.replace("{row}", row));
        }
        if (!isNonNegative(sizeClass.netPrice)) {
            errors.push(translations.sizeClassPrice.replace("{row}", row));
        }
    });
    const codes = priceList.sizeClasses.map((sizeClass) => sizeClass.code.trim()).filter(Boolean);
    if (new Set(codes).size !== codes.length) {
        errors.push(translations.sizeClassDuplicate);
    }
    if (!priceList.weightBands.length) {
        errors.push(translations.weightBandRequired);
    }
    priceList.weightBands.forEach((weightBand, index) => {
        const row = String(index + 1);
        if (![weightBand.fromKgInclusive, weightBand.toKgExclusive, weightBand.netSurcharge].every(isNonNegative)
            || toNumber(weightBand.toKgExclusive) <= toNumber(weightBand.fromKgInclusive)) {
            errors.push(translations.weightBandRange.replace("{row}", row));
        }
    });
    if (![...SERVICE_LEVELS.map((serviceLevel) => priceList.serviceLevelMultipliers[serviceLevel]),
        ...DELIVERY_OPTIONS.map((deliveryOption) => priceList.deliveryOptionSurcharges[deliveryOption]),
        priceList.insurancePercent, priceList.vatPercent].every(isNonNegative)) {
        errors.push(translations.rates);
    }
    return errors;
};

export const toPriceListRequest = (priceList: PriceListDto): ReplacePriceListRequest => ({
    currency: priceList.currency,
    sizeClasses: priceList.sizeClasses.map((sizeClass) => ({
        code: sizeClass.code.trim(),
        maxLengthCm: toNumber(sizeClass.maxLengthCm),
        maxWidthCm: toNumber(sizeClass.maxWidthCm),
        maxHeightCm: toNumber(sizeClass.maxHeightCm),
        netPrice: toNumber(sizeClass.netPrice),
    })),
    weightBands: priceList.weightBands.map((weightBand) => ({
        fromKgInclusive: toNumber(weightBand.fromKgInclusive),
        toKgExclusive: toNumber(weightBand.toKgExclusive),
        netSurcharge: toNumber(weightBand.netSurcharge),
    })),
    serviceLevelMultipliers: Object.fromEntries(SERVICE_LEVELS.map((serviceLevel) => [
        serviceLevel, toNumber(priceList.serviceLevelMultipliers[serviceLevel]),
    ])) as ReplacePriceListRequest["serviceLevelMultipliers"],
    deliveryOptionSurcharges: Object.fromEntries(DELIVERY_OPTIONS.map((deliveryOption) => [
        deliveryOption, toNumber(priceList.deliveryOptionSurcharges[deliveryOption]),
    ])) as ReplacePriceListRequest["deliveryOptionSurcharges"],
    insurancePercent: toNumber(priceList.insurancePercent),
    vatPercent: toNumber(priceList.vatPercent),
});
