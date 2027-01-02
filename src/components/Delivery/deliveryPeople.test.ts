import pl from "../../i18n/translate";
import {courierCodeLabel, courierSupplierId, userLabel} from "./deliveryPeople";

describe("delivery identifiers", () => {
    const courier = (supplierId: unknown) => ({
        supplierId, supplierCode: {value: "SUP"}, firstName: "Jan", lastName: "Nowak", telephoneNumber: "",
    }) as never;

    it("reads supplier ids sent as numbers, strings or wrapped values", () => {
        expect(courierSupplierId(courier(30))).toBe("30");
        expect(courierSupplierId(courier("6047483447382963523"))).toBe("6047483447382963523");
        expect(courierSupplierId(courier({value: "6047483447382963523"}))).toBe("6047483447382963523");
        expect(courierSupplierId(courier(null))).toBeNull();
    });
});

describe("people labels", () => {
    const users = [
        {userId: {value: 496925}, username: "s-soja"},
        {userId: {value: "6047483447382963523"}, username: "kurier.kt1"},
    ] as never[];
    const couriers = [
        {supplierId: "8639181497059506824", supplierCode: {value: "aezlgwa"}, firstName: "Sebastian", lastName: "Soja", telephoneNumber: ""},
    ] as never[];

    it("shows the username instead of the user id", () => {
        expect(userLabel(users, "496925")).toBe("s-soja");
        expect(userLabel(users, "6047483447382963523")).toBe("kurier.kt1");
        expect(userLabel(users, "1")).toBe("1");
        expect(userLabel(users, null)).toBe(pl.common.dash);
        expect(userLabel(users, "0")).toBe(pl.common.systemUser);
    });

    it("shows the supplier code instead of the supplier id", () => {
        expect(courierCodeLabel(couriers, "8639181497059506824")).toBe("aezlgwa");
        expect(courierCodeLabel(couriers, "42")).toBe("42");
        expect(courierCodeLabel(couriers, undefined)).toBe(pl.common.dash);
    });
});
