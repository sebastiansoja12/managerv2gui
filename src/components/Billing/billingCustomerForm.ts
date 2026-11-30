import pl from "../../i18n/translate";
import {
    BillingCustomerDto,
    BillingCustomerForm,
    CreateBillingCustomerRequest,
    UpdateBillingCustomerRequest,
} from "./model/Billing";

export const EMPTY_CUSTOMER_FORM: BillingCustomerForm = {
    companyName: "",
    taxId: "",
    street: "",
    postalCode: "",
    city: "",
    countryCode: "",
    invoiceEmail: "",
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TAX_ID_PATTERN = /^[A-Za-z0-9]{5,20}$/;
const COUNTRY_CODE_PATTERN = /^[A-Z]{2}$/;

const optional = (value: string) => value.trim() || null;

export const toCustomerForm = (customer: BillingCustomerDto): BillingCustomerForm => ({
    companyName: customer.companyName,
    taxId: customer.taxId,
    street: customer.street || "",
    postalCode: customer.postalCode || "",
    city: customer.city || "",
    countryCode: customer.countryCode || "",
    invoiceEmail: customer.invoiceEmail,
});

export const validateCustomerForm = (form: BillingCustomerForm, creating: boolean): string[] => {
    const translations = pl.billing.customers.validation;
    const errors: string[] = [];
    if (!form.companyName.trim()) {
        errors.push(translations.companyName);
    }
    if (creating && !TAX_ID_PATTERN.test(form.taxId.replace(/[\s-]/g, ""))) {
        errors.push(translations.taxId);
    }
    if (!EMAIL_PATTERN.test(form.invoiceEmail.trim())) {
        errors.push(translations.invoiceEmail);
    }
    if (form.countryCode.trim() && !COUNTRY_CODE_PATTERN.test(form.countryCode.trim().toUpperCase())) {
        errors.push(translations.countryCode);
    }
    return errors;
};

export const toUpdateCustomerRequest = (form: BillingCustomerForm): UpdateBillingCustomerRequest => ({
    companyName: form.companyName.trim(),
    street: optional(form.street),
    postalCode: optional(form.postalCode),
    city: optional(form.city),
    countryCode: optional(form.countryCode.toUpperCase()),
    invoiceEmail: form.invoiceEmail.trim(),
});

export const toCreateCustomerRequest = (form: BillingCustomerForm): CreateBillingCustomerRequest => ({
    ...toUpdateCustomerRequest(form),
    taxId: form.taxId.replace(/[\s-]/g, ""),
});
