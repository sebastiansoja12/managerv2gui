import {activeFilterCount, defaultDeliveryFilter, toggleSort} from "./deliveryListModel";

describe("delivery list model", () => {
    it("counts only filters that differ from the defaults", () => {
        expect(activeFilterCount(defaultDeliveryFilter)).toBe(0);
        expect(activeFilterCount({...defaultDeliveryFilter, hideCanceled: false, text: "abc", statuses: [],
            missingDestination: false})).toBe(2);
    });

    it("toggles the same column and starts dates from the newest", () => {
        expect(toggleSort({field: "CREATED", direction: "desc"}, "CREATED").direction).toBe("asc");
        expect(toggleSort({field: "CREATED", direction: "desc"}, "TARGET").direction).toBe("asc");
        expect(toggleSort({field: "TARGET", direction: "asc"}, "CLOSED_AT").direction).toBe("desc");
    });
});
