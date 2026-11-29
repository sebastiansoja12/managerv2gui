export type IdentifierDto = {
    value: number | string;
};

export type Amount = number | string;

export const PAYMENT_STATUSES = ["PENDING", "PAID", "REFUND_PENDING", "REFUNDED", "EXPIRED", "CANCELED"] as const;
export type PaymentStatus = typeof PAYMENT_STATUSES[number];

export const PAYMENT_CHANNELS = ["COUNTER", "ONLINE", "MANUAL"] as const;
export type PaymentChannel = typeof PAYMENT_CHANNELS[number];

export const PAYMENT_METHODS = ["CASH", "CARD", "STRIPE", "BANK_TRANSFER"] as const;
export type PaymentMethod = typeof PAYMENT_METHODS[number];

export const COUNTER_PAYMENT_METHODS = ["CASH", "CARD"] as const;
export type CounterPaymentMethod = typeof COUNTER_PAYMENT_METHODS[number];

export const MANUAL_PAYMENT_METHODS = ["BANK_TRANSFER", "CASH", "CARD"] as const;
export type ManualPaymentMethod = typeof MANUAL_PAYMENT_METHODS[number];

export const INVOICE_TYPES = ["INVOICE", "CORRECTION"] as const;
export type InvoiceType = typeof INVOICE_TYPES[number];

export const INVOICE_STATUSES = ["DRAFT", "UNPAID", "PAID", "CORRECTED", "ISSUED"] as const;
export type InvoiceStatus = typeof INVOICE_STATUSES[number];

export const BILLING_CUSTOMER_STATUSES = ["ACTIVE", "BLOCKED"] as const;
export type BillingCustomerStatus = typeof BILLING_CUSTOMER_STATUSES[number];

export const SERVICE_LEVELS = ["ECONOMY", "STANDARD", "EXPRESS"] as const;
export type ServiceLevel = typeof SERVICE_LEVELS[number];

export const DELIVERY_OPTIONS = ["COURIER", "PICKUP_POINT", "LOCKER"] as const;
export type DeliveryOption = typeof DELIVERY_OPTIONS[number];

export const SHIPMENT_PAYMENT_STATES = ["UNPAID", "PAID", "NOT_REQUIRED"] as const;
export type ShipmentPaymentState = typeof SHIPMENT_PAYMENT_STATES[number];

export type PaymentDto = {
    paymentId: IdentifierDto;
    priceQuoteId: IdentifierDto | null;
    invoiceId: IdentifierDto | null;
    amount: Amount;
    currency: string;
    channel: PaymentChannel;
    method: PaymentMethod | null;
    status: PaymentStatus;
    deadline: string | null;
    createdAt: string;
    paidAt: string | null;
    recordedBy: IdentifierDto | null;
    departmentId: IdentifierDto | null;
    buyerTaxId: string | null;
    refundRequestedAt: string | null;
    refundedAt: string | null;
    refundedBy: IdentifierDto | null;
};

export type PaymentPageDto = {
    payments: PaymentDto[];
    page: number;
    size: number;
    totalElements: number;
};

export type PaymentFilters = {
    status: PaymentStatus | "";
    priceQuoteId: string;
};

export type CounterPaymentRequest = {
    method: CounterPaymentMethod;
    buyerTaxId: string | null;
};

export type InvoicePartyDto = {
    name: string | null;
    taxId: string | null;
    street: string | null;
    postalCode: string | null;
    city: string | null;
    countryCode: string | null;
    email: string | null;
};

export type InvoiceLineDto = {
    description: string;
    vatPercent: Amount;
    net: Amount;
    vat: Amount;
    gross: Amount;
};

export type InvoiceDto = {
    invoiceId: IdentifierDto;
    number: string | null;
    type: InvoiceType;
    status: InvoiceStatus;
    correctedInvoiceId: IdentifierDto | null;
    correctedInvoiceNumber: string | null;
    paymentId: IdentifierDto | null;
    priceQuoteId: IdentifierDto | null;
    paymentMethod: PaymentMethod | null;
    issueDate: string;
    saleDate: string;
    seller: InvoicePartyDto;
    buyer: InvoicePartyDto;
    lines: InvoiceLineDto[];
    net: Amount;
    vat: Amount;
    gross: Amount;
    currency: string;
    issuedAt: string;
    paymentDeadline: string | null;
    paidAt: string | null;
    sellerBankAccount: string | null;
    documentAvailable: boolean;
};

export type ManualInvoiceLineForm = {
    description: string;
    net: string;
    vatPercent: string;
};

export type ManualInvoiceForm = {
    buyerName: string;
    buyerTaxId: string;
    buyerStreet: string;
    buyerPostalCode: string;
    buyerCity: string;
    buyerCountryCode: string;
    buyerEmail: string;
    saleDate: string;
    paymentDueDate: string;
    currency: string;
    lines: ManualInvoiceLineForm[];
};

export type ManualInvoiceRequest = {
    saleDate: string;
    paymentDueDate: string | null;
    currency: string;
    buyer: {
        name: string;
        taxId: string | null;
        street: string | null;
        postalCode: string | null;
        city: string | null;
        countryCode: string | null;
        email: string | null;
    };
    lines: Array<{
        description: string;
        net: number;
        vatPercent: number;
    }>;
};

export type InvoicePaymentRequest = {
    method: ManualPaymentMethod;
    paidAt: string;
};

export type InvoicePageDto = {
    invoices: InvoiceDto[];
    page: number;
    size: number;
    totalElements: number;
};

export type SizeClassDto = {
    code: string;
    maxLengthCm: Amount;
    maxWidthCm: Amount;
    maxHeightCm: Amount;
    netPrice: Amount;
};

export type WeightBandDto = {
    fromKgInclusive: Amount;
    toKgExclusive: Amount;
    netSurcharge: Amount;
};

export type PriceListDto = {
    priceListId: IdentifierDto | null;
    currency: string;
    sizeClasses: SizeClassDto[];
    weightBands: WeightBandDto[];
    serviceLevelMultipliers: Record<ServiceLevel, Amount>;
    deliveryOptionSurcharges: Record<DeliveryOption, Amount>;
    insurancePercent: Amount;
    vatPercent: Amount;
    updatedAt: string | null;
};

export type ReplacePriceListRequest = Omit<PriceListDto, "priceListId" | "updatedAt">;

export type BillingCustomerDto = {
    billingCustomerId: IdentifierDto;
    companyName: string;
    taxId: string;
    street: string | null;
    postalCode: string | null;
    city: string | null;
    countryCode: string | null;
    invoiceEmail: string;
    status: BillingCustomerStatus;
    userId: IdentifierDto | null;
    createdAt: string;
    updatedAt: string | null;
};

export type BillingCustomerForm = {
    companyName: string;
    taxId: string;
    street: string;
    postalCode: string;
    city: string;
    countryCode: string;
    invoiceEmail: string;
};

export type CreateBillingCustomerRequest = {
    companyName: string;
    taxId: string;
    street: string | null;
    postalCode: string | null;
    city: string | null;
    countryCode: string | null;
    invoiceEmail: string;
};

export type UpdateBillingCustomerRequest = Omit<CreateBillingCustomerRequest, "taxId">;

export type BillingCustomerApiKeyDto = {
    apiKey: string;
};
