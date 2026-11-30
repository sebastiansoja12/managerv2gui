import pl from "../../i18n/translate";
import {PriceListDto} from "./model/Billing";
import {toPriceListRequest, validatePriceList} from "./priceListForm";

const priceList = (overrides: Partial<PriceListDto> = {}): PriceListDto => ({
    priceListId: {value: 1},
    currency: "PLN",
    sizeClasses: [{code: "S", maxLengthCm: "30", maxWidthCm: "20", maxHeightCm: "10", netPrice: "12.5"}],
    weightBands: [{fromKgInclusive: "0", toKgExclusive: "5", netSurcharge: "0"}],
    serviceLevelMultipliers: {ECONOMY: "0.9", STANDARD: "1", EXPRESS: "1.5"},
    deliveryOptionSurcharges: {COURIER: "0", PICKUP_POINT: "1", LOCKER: "2"},
    insurancePercent: "1",
    vatPercent: "23",
    updatedAt: null,
    ...overrides,
});

describe("priceListForm", () => {
    it("accepts a complete price list and converts amounts to numbers", () => {
        expect(validatePriceList(priceList())).toEqual([]);
        expect(toPriceListRequest(priceList())).toEqual(expect.objectContaining({
            currency: "PLN",
            sizeClasses: [{code: "S", maxLengthCm: 30, maxWidthCm: 20, maxHeightCm: 10, netPrice: 12.5}],
            serviceLevelMultipliers: {ECONOMY: 0.9, STANDARD: 1, EXPRESS: 1.5},
            vatPercent: 23,
        }));
    });

    it("reports invalid size classes, weight bands and rates", () => {
        const errors = validatePriceList(priceList({
            sizeClasses: [
                {code: "S", maxLengthCm: "0", maxWidthCm: "20", maxHeightCm: "10", netPrice: "-1"},
                {code: "S", maxLengthCm: "30", maxWidthCm: "20", maxHeightCm: "10", netPrice: "1"},
            ],
            weightBands: [{fromKgInclusive: "5", toKgExclusive: "5", netSurcharge: "0"}],
            vatPercent: "-23",
        }));

        expect(errors).toEqual(expect.arrayContaining([
            pl.billing.priceList.validation.sizeClassDimensions.replace("{row}", "1"),
            pl.billing.priceList.validation.sizeClassPrice.replace("{row}", "1"),
            pl.billing.priceList.validation.sizeClassDuplicate,
            pl.billing.priceList.validation.weightBandRange.replace("{row}", "1"),
            pl.billing.priceList.validation.rates,
        ]));
    });
});
