import {ApiErrorResponse} from "../../api/ApiResult";
import pl from "../../i18n/translate";
import {AppTabDefinition} from "../AppShell/types";
import {Amount, BillingCustomerStatus, InvoiceStatus, PaymentStatus, ShipmentPaymentState} from "./model/Billing";

type ChipColor = "default" | "primary" | "success" | "warning" | "error";

export const paymentStatusColor = (status: PaymentStatus): ChipColor => ({
    PENDING: "warning",
    PAID: "success",
    REFUND_PENDING: "primary",
    REFUNDED: "default",
    EXPIRED: "error",
    CANCELED: "default",
} as Record<PaymentStatus, ChipColor>)[status];

export const invoiceStatusColor = (status: InvoiceStatus): ChipColor => ({
    DRAFT: "default",
    UNPAID: "warning",
    PAID: "success",
    CORRECTED: "default",
    ISSUED: "primary",
} as Record<InvoiceStatus, ChipColor>)[status];

export const shipmentPaymentStateColor = (state: ShipmentPaymentState): ChipColor => ({
    UNPAID: "warning",
    PAID: "success",
    NOT_REQUIRED: "default",
} as Record<ShipmentPaymentState, ChipColor>)[state];

export const customerStatusColor = (status: BillingCustomerStatus): ChipColor => (
    status === "ACTIVE" ? "success" : "error"
);

export const formatMoney = (amount: Amount | null | undefined, currency: string | null | undefined) => {
    if (amount === null || amount === undefined || amount === "") {
        return pl.common.dash;
    }
    const numericAmount = Number(amount);
    if (Number.isNaN(numericAmount)) {
        return `${amount} ${currency || ""}`.trim();
    }
    try {
        return new Intl.NumberFormat(pl.common.locale, {style: "currency", currency: currency || "PLN"}).format(numericAmount);
    } catch {
        return `${numericAmount.toFixed(2)} ${currency || ""}`.trim();
    }
};

export const formatBillingDateTime = (value: string | null | undefined) => (value
    ? new Date(value).toLocaleString(pl.common.locale, {
        day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
    })
    : pl.common.dash);

export const formatBillingDate = (value: string | null | undefined) => (value
    ? new Date(value).toLocaleDateString(pl.common.locale, {day: "2-digit", month: "2-digit", year: "numeric"})
    : pl.common.dash);

export const billingErrorMessage = (error: unknown, fallback: string) => {
    const apiError = error as ApiErrorResponse | undefined;
    if (apiError?.status === 403) {
        return pl.billing.common.forbidden;
    }
    if (apiError?.status === 409) {
        return pl.billing.common.conflict;
    }
    const message = apiError?.message?.trim();
    return apiError?.status && apiError.status >= 400 && apiError.status < 500 && message
        && message !== "Backend request failed"
        ? message
        : fallback;
};

export const paymentDetailsTab = (paymentId: string): AppTabDefinition => ({
    label: `${pl.billing.paymentDetails.tabTitle} #${paymentId}`,
    path: `/billing/payments/${encodeURIComponent(paymentId)}`,
});

export const invoiceDetailsPath = (invoiceId: string) => `/billing/invoices/${encodeURIComponent(invoiceId)}`;

export const identifierValue = (identifier: {value: number | string} | null | undefined) => (
    identifier ? String(identifier.value) : ""
);
