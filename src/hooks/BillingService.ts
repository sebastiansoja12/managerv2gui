import BackendClient from "../api/BackendClient";
import {
    BillingCustomerApiKeyDto,
    BillingCustomerDto,
    CounterPaymentRequest,
    CreateBillingCustomerRequest,
    InvoiceDto,
    InvoicePageDto,
    InvoicePaymentRequest,
    ManualInvoiceRequest,
    PaymentDto,
    PaymentFilters,
    PaymentPageDto,
    PriceListDto,
    ReplacePriceListRequest,
    UpdateBillingCustomerRequest,
} from "../components/Billing/model/Billing";
import http from "../http-common";

const client = new BackendClient(http);

const encoded = (identifier: number | string) => encodeURIComponent(String(identifier));

const findPayments = (filters: PaymentFilters, page = 0, size = 20) => client.get<PaymentPageDto>("/billing/payments", {
    params: {
        status: filters.status || undefined,
        priceQuoteId: filters.priceQuoteId.trim() || undefined,
        page,
        size,
    },
});

const findPaymentByPriceQuote = async (priceQuoteId: string): Promise<PaymentDto | null> => {
    const response = await client.get<PaymentPageDto>("/billing/payments", {params: {priceQuoteId, page: 0, size: 1}});
    return response.data.payments[0] ?? null;
};

const getPayment = (paymentId: number | string) => client.get<PaymentDto>(`/billing/payments/${encoded(paymentId)}`);

const recordCounterPayment = (priceQuoteId: number | string, request: CounterPaymentRequest) =>
    client.post<CounterPaymentRequest, PaymentDto>(`/billing/quotes/${encoded(priceQuoteId)}/counter-payment`, request);

const requestRefund = (paymentId: number | string) =>
    client.post<undefined, PaymentDto>(`/billing/payments/${encoded(paymentId)}/refund`, undefined);

const confirmCounterRefund = (paymentId: number | string) =>
    client.post<undefined, PaymentDto>(`/billing/payments/${encoded(paymentId)}/counter-refund`, undefined);

const getInvoice = (invoiceId: number | string) => client.get<InvoiceDto>(`/billing/invoices/${encoded(invoiceId)}`);

const findInvoices = (priceQuoteId: string, page = 0, size = 20) => client.get<InvoicePageDto>("/billing/invoices", {
    params: {priceQuoteId: priceQuoteId.trim() || undefined, page, size},
});

const createInvoiceDraft = (request: ManualInvoiceRequest) =>
    client.post<ManualInvoiceRequest, InvoiceDto>("/billing/invoices", request);

const updateInvoiceDraft = (invoiceId: number | string, request: ManualInvoiceRequest) =>
    client.put<ManualInvoiceRequest, InvoiceDto>(`/billing/invoices/${encoded(invoiceId)}`, request);

const issueInvoiceDraft = (invoiceId: number | string) =>
    client.post<undefined, InvoiceDto>(`/billing/invoices/${encoded(invoiceId)}/issue`, undefined);

const discardInvoiceDraft = (invoiceId: number | string) =>
    client.delete<undefined, void>(`/billing/invoices/${encoded(invoiceId)}`, undefined);

const recordInvoicePayment = (invoiceId: number | string, request: InvoicePaymentRequest) =>
    client.post<InvoicePaymentRequest, InvoiceDto>(`/billing/invoices/${encoded(invoiceId)}/payment`, request);

const changeInvoicePayment = (invoiceId: number | string, request: InvoicePaymentRequest) =>
    client.put<InvoicePaymentRequest, InvoiceDto>(`/billing/invoices/${encoded(invoiceId)}/payment`, request);

const downloadInvoicePdf = async (invoiceId: number | string, invoiceNumber: string) => {
    const response = await http.get<Blob>(`/billing/invoices/${encoded(invoiceId)}/pdf`, {responseType: "blob"});
    const blob = response.data.type === "application/pdf" ? response.data : new Blob([response.data], {type: "application/pdf"});
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = `${invoiceNumber.replace(/[^A-Za-z0-9_-]+/g, "-")}.pdf`;
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
};

const getPriceList = () => client.get<PriceListDto>("/billing/price-list");

const replacePriceList = (request: ReplacePriceListRequest) =>
    client.put<ReplacePriceListRequest, PriceListDto>("/billing/price-list", request);

const findCustomers = () => client.get<BillingCustomerDto[]>("/billing/customers");

const createCustomer = (request: CreateBillingCustomerRequest) =>
    client.post<CreateBillingCustomerRequest, BillingCustomerDto>("/billing/customers", request);

const updateCustomer = (billingCustomerId: number | string, request: UpdateBillingCustomerRequest) =>
    client.put<UpdateBillingCustomerRequest, BillingCustomerDto>(`/billing/customers/${encoded(billingCustomerId)}`, request);

const blockCustomer = (billingCustomerId: number | string) =>
    client.post<undefined, BillingCustomerDto>(`/billing/customers/${encoded(billingCustomerId)}/block`, undefined);

const unblockCustomer = (billingCustomerId: number | string) =>
    client.post<undefined, BillingCustomerDto>(`/billing/customers/${encoded(billingCustomerId)}/unblock`, undefined);

const regenerateCustomerApiKey = (billingCustomerId: number | string) =>
    client.post<undefined, BillingCustomerApiKeyDto>(`/billing/customers/${encoded(billingCustomerId)}/api-key`, undefined);

const BillingService = {
    findPayments,
    findPaymentByPriceQuote,
    getPayment,
    recordCounterPayment,
    requestRefund,
    confirmCounterRefund,
    findInvoices,
    getInvoice,
    downloadInvoicePdf,
    createInvoiceDraft,
    updateInvoiceDraft,
    issueInvoiceDraft,
    discardInvoiceDraft,
    recordInvoicePayment,
    changeInvoicePayment,
    getPriceList,
    replacePriceList,
    findCustomers,
    createCustomer,
    updateCustomer,
    blockCustomer,
    unblockCustomer,
    regenerateCustomerApiKey,
};

export default BillingService;
