import pl from "../../i18n/translate";
import {
    BillingCustomerDto,
    InvoiceDto,
    ManualInvoiceForm,
    ManualInvoiceLineForm,
    ManualInvoiceRequest,
} from "./model/Billing";

const TAX_ID_PATTERN = /^[A-Za-z0-9]{5,20}$/;
const COUNTRY_CODE_PATTERN = /^[A-Za-z]{2}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const AMOUNT_PATTERN = /^\d+([.,]\d{1,2})?$/;

export const DEFAULT_VAT_PERCENT = "23";

export const emptyInvoiceLine = (): ManualInvoiceLineForm => ({description: "", net: "", vatPercent: DEFAULT_VAT_PERCENT});

const todayIso = () => {
    const now = new Date();
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

export const emptyInvoiceForm = (): ManualInvoiceForm => ({
    buyerName: "",
    buyerTaxId: "",
    buyerStreet: "",
    buyerPostalCode: "",
    buyerCity: "",
    buyerCountryCode: "PL",
    buyerEmail: "",
    saleDate: todayIso(),
    paymentDueDate: "",
    currency: "PLN",
    lines: [emptyInvoiceLine()],
});

const amount = (value: string) => Number(value.trim().replace(",", "."));

const optional = (value: string) => value.trim() || null;

const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export const lineTotals = (line: ManualInvoiceLineForm) => {
    const net = AMOUNT_PATTERN.test(line.net.trim()) ? amount(line.net) : 0;
    const vatPercent = Number.isFinite(amount(line.vatPercent)) ? amount(line.vatPercent) : 0;
    const vat = round(net * vatPercent / 100);
    return {net: round(net), vat, gross: round(net + vat)};
};

export const formTotals = (form: ManualInvoiceForm) => form.lines.map(lineTotals).reduce(
    (total, line) => ({net: round(total.net + line.net), vat: round(total.vat + line.vat), gross: round(total.gross + line.gross)}),
    {net: 0, vat: 0, gross: 0},
);

export const fillBuyerFromCustomer = (form: ManualInvoiceForm, customer: BillingCustomerDto): ManualInvoiceForm => ({
    ...form,
    buyerName: customer.companyName,
    buyerTaxId: customer.taxId,
    buyerStreet: customer.street || "",
    buyerPostalCode: customer.postalCode || "",
    buyerCity: customer.city || "",
    buyerCountryCode: customer.countryCode || "",
    buyerEmail: customer.invoiceEmail,
});

const dateOnly = (value: string | null) => {
    if (!value) {
        return "";
    }
    const date = new Date(value);
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

export const toInvoiceForm = (invoice: InvoiceDto): ManualInvoiceForm => ({
    buyerName: invoice.buyer.name || "",
    buyerTaxId: invoice.buyer.taxId || "",
    buyerStreet: invoice.buyer.street || "",
    buyerPostalCode: invoice.buyer.postalCode || "",
    buyerCity: invoice.buyer.city || "",
    buyerCountryCode: invoice.buyer.countryCode || "",
    buyerEmail: invoice.buyer.email || "",
    saleDate: invoice.saleDate,
    paymentDueDate: dateOnly(invoice.paymentDeadline),
    currency: invoice.currency,
    lines: invoice.lines.map((line) => ({
        description: line.description,
        net: String(Number(line.net).toFixed(2)),
        vatPercent: String(Number(line.vatPercent)),
    })),
});

export const validateInvoiceForm = (form: ManualInvoiceForm): string[] => {
    const translations = pl.billing.invoiceEditor.validation;
    const errors: string[] = [];
    if (!form.buyerName.trim()) {
        errors.push(translations.buyerName);
    }
    if (form.buyerTaxId.trim() && !TAX_ID_PATTERN.test(form.buyerTaxId.replace(/[\s-]/g, ""))) {
        errors.push(translations.buyerTaxId);
    }
    if (form.buyerCountryCode.trim() && !COUNTRY_CODE_PATTERN.test(form.buyerCountryCode.trim())) {
        errors.push(translations.buyerCountryCode);
    }
    if (form.buyerEmail.trim() && !EMAIL_PATTERN.test(form.buyerEmail.trim())) {
        errors.push(translations.buyerEmail);
    }
    if (!form.saleDate) {
        errors.push(translations.saleDate);
    }
    if (form.paymentDueDate && form.saleDate && form.paymentDueDate < form.saleDate) {
        errors.push(translations.paymentDueDate);
    }
    if (!form.lines.length) {
        errors.push(translations.linesRequired);
    }
    form.lines.forEach((line, index) => {
        const row = String(index + 1);
        if (!line.description.trim()) {
            errors.push(translations.lineDescription.replace("{row}", row));
        }
        if (!AMOUNT_PATTERN.test(line.net.trim()) || amount(line.net) <= 0) {
            errors.push(translations.lineNet.replace("{row}", row));
        }
        const vatPercent = amount(line.vatPercent);
        if (!line.vatPercent.trim() || !Number.isFinite(vatPercent) || vatPercent < 0 || vatPercent > 100) {
            errors.push(translations.lineVat.replace("{row}", row));
        }
    });
    return errors;
};

export const toInvoiceRequest = (form: ManualInvoiceForm): ManualInvoiceRequest => ({
    saleDate: form.saleDate,
    paymentDueDate: form.paymentDueDate || null,
    currency: form.currency,
    buyer: {
        name: form.buyerName.trim(),
        taxId: optional(form.buyerTaxId.replace(/[\s-]/g, "")),
        street: optional(form.buyerStreet),
        postalCode: optional(form.buyerPostalCode),
        city: optional(form.buyerCity),
        countryCode: optional(form.buyerCountryCode.toUpperCase()),
        email: optional(form.buyerEmail),
    },
    lines: form.lines.map((line) => ({
        description: line.description.trim(),
        net: amount(line.net),
        vatPercent: amount(line.vatPercent),
    })),
});

export const isManualInvoice = (invoice: InvoiceDto) => invoice.type === "INVOICE" && !invoice.priceQuoteId;

export const toDateTimeLocal = (value: string | null | undefined) => {
    const date = value ? new Date(value) : new Date();
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

export const fromDateTimeLocal = (value: string) => new Date(value).toISOString();
