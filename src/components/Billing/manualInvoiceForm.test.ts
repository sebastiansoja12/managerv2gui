import pl from "../../i18n/translate";
import {
    emptyInvoiceForm,
    fillBuyerFromCustomer,
    formTotals,
    toInvoiceForm,
    toInvoiceRequest,
    validateInvoiceForm,
} from "./manualInvoiceForm";
import {invoice} from "./billingTestFixtures";
import {ManualInvoiceForm} from "./model/Billing";

describe("manualInvoiceForm", () => {
    const form: ManualInvoiceForm = {
        ...emptyInvoiceForm(),
        buyerName: " Hurtownia ",
        buyerTaxId: "526-025-09-95",
        buyerCountryCode: "pl",
        saleDate: "2026-11-20",
        paymentDueDate: "2026-12-10",
        lines: [
            {description: " Usługa ", net: "100,50", vatPercent: "23"},
            {description: "Opakowanie", net: "10", vatPercent: "8"},
        ],
    };

    it("normalizes the request sent to the backend", () => {
        expect(validateInvoiceForm(form)).toEqual([]);
        expect(toInvoiceRequest(form)).toEqual({
            saleDate: "2026-11-20",
            paymentDueDate: "2026-12-10",
            currency: "PLN",
            buyer: {name: "Hurtownia", taxId: "5260250995", street: null, postalCode: null, city: null, countryCode: "PL", email: null},
            lines: [
                {description: "Usługa", net: 100.5, vatPercent: 23},
                {description: "Opakowanie", net: 10, vatPercent: 8},
            ],
        });
    });

    it("computes VAT and gross totals per line", () => {
        expect(formTotals(form)).toEqual({net: 110.5, vat: 23.92, gross: 134.42});
    });

    it("rejects missing buyer, bad lines and a due date before the sale date", () => {
        const validation = pl.billing.invoiceEditor.validation;

        expect(validateInvoiceForm({
            ...form,
            buyerName: "",
            paymentDueDate: "2026-11-01",
            lines: [{description: "", net: "-1", vatPercent: "150"}],
        })).toEqual([
            validation.buyerName,
            validation.paymentDueDate,
            validation.lineDescription.replace("{row}", "1"),
            validation.lineNet.replace("{row}", "1"),
            validation.lineVat.replace("{row}", "1"),
        ]);
    });

    it("fills the buyer from a billing customer", () => {
        const filled = fillBuyerFromCustomer(form, {
            billingCustomerId: {value: 3}, companyName: "Sklep", taxId: "5250001122", street: "Długa 1",
            postalCode: "00-001", city: "Warszawa", countryCode: "PL", invoiceEmail: "faktury@sklep.pl",
            status: "ACTIVE", userId: null, createdAt: "2026-11-01T10:00:00Z", updatedAt: null,
        });

        expect(filled.buyerName).toBe("Sklep");
        expect(filled.buyerEmail).toBe("faktury@sklep.pl");
        expect(filled.lines).toBe(form.lines);
    });

    it("loads a draft into the form", () => {
        const loaded = toInvoiceForm(invoice(7, {
            lines: [{description: "Usługa", vatPercent: 23, net: 100, vat: 23, gross: 123}],
        }));

        expect(loaded.buyerName).toBe("Jan Nadawca");
        expect(loaded.lines).toEqual([{description: "Usługa", net: "100.00", vatPercent: "23"}]);
    });
});
