import {Tenant, tenantToDraft} from "../../Tenants/model/Tenant";
import pl from "../../../i18n/translate";
import {isTenantDraftDirty, validateTenantData} from "./TenantDataPanel";

const tenant = {
    tenantId: {value: 20},
    registeringUserId: {value: 1},
    taxId: {value: "1234567890"},
    companyName: "Acme",
    contactEmail: "office@acme.pl",
    contactPhone: "+48123456789",
    contractStartDate: "2026-01-01",
    contractEndDate: "2026-12-31",
    foundedDate: "2020-05-01",
    status: "ACTIVE",
} as unknown as Tenant;

describe("TenantDataPanel helpers", () => {
    test("detects edited tenant data", () => {
        const draft = tenantToDraft(tenant);

        expect(isTenantDraftDirty(tenant, draft)).toBe(false);
        expect(isTenantDraftDirty(tenant, {...draft, companyName: "Acme Logistics"})).toBe(true);
    });

    test("accepts complete tenant data", () => {
        expect(validateTenantData(tenantToDraft(tenant))).toEqual([]);
    });

    test("reports missing name, invalid email and inverted contract dates", () => {
        const errors = validateTenantData({
            ...tenantToDraft(tenant),
            companyName: " ",
            contactEmail: "office",
            contractStartDate: "2026-12-31",
            contractEndDate: "2026-01-01",
        });

        expect(errors).toEqual([
            pl.superAdmin.tenantData.validation.companyName,
            pl.superAdmin.tenantData.validation.email,
            pl.superAdmin.tenantData.validation.contractDates,
        ]);
    });
});
