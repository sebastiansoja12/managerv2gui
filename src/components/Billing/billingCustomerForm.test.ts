import pl from "../../i18n/translate";
import {EMPTY_CUSTOMER_FORM, toCreateCustomerRequest, validateCustomerForm} from "./billingCustomerForm";

describe("billingCustomerForm", () => {
    const form = {...EMPTY_CUSTOMER_FORM, companyName: " Sklep ", taxId: "525-000-11-22", invoiceEmail: "faktury@sklep.pl", countryCode: "pl"};

    it("normalizes the request sent to the backend", () => {
        expect(validateCustomerForm(form, true)).toEqual([]);
        expect(toCreateCustomerRequest(form)).toEqual({
            companyName: "Sklep",
            taxId: "5250001122",
            street: null,
            postalCode: null,
            city: null,
            countryCode: "PL",
            invoiceEmail: "faktury@sklep.pl",
        });
    });

    it("rejects missing name, bad tax id, e-mail and country code", () => {
        expect(validateCustomerForm({...EMPTY_CUSTOMER_FORM, taxId: "12", invoiceEmail: "x", countryCode: "POL"}, true)).toEqual([
            pl.billing.customers.validation.companyName,
            pl.billing.customers.validation.taxId,
            pl.billing.customers.validation.invoiceEmail,
            pl.billing.customers.validation.countryCode,
        ]);
    });

    it("does not validate the tax id when editing", () => {
        expect(validateCustomerForm({...form, taxId: ""}, false)).toEqual([]);
    });
});
