import React from "react";
import {fireEvent, render, screen, waitFor} from "@testing-library/react";
import BillingService from "../../hooks/BillingService";
import pl from "../../i18n/translate";
import {ShipmentDto} from "../Shipment/dto/ShipmentDto";
import ShipmentPaymentRows from "./ShipmentPaymentRows";
import {invoice, payment} from "./billingTestFixtures";

jest.mock("../../hooks/BillingService", () => ({
    __esModule: true,
    default: {findPaymentByPriceQuote: jest.fn(), findInvoices: jest.fn(), recordCounterPayment: jest.fn(), downloadInvoicePdf: jest.fn()},
}));

const billingService = BillingService as jest.Mocked<typeof BillingService>;

const shipment = (overrides: Partial<ShipmentDto>) => ({
    price: {amount: 24.6, currency: "PLN"},
    paymentState: "UNPAID",
    priceQuoteId: {value: 501},
    ...overrides,
} as ShipmentDto);

const renderRows = (shipmentDto: ShipmentDto) => render(<dl><ShipmentPaymentRows shipment={shipmentDto} /></dl>);

const openPaymentDialog = async () => {
    const button = await screen.findByRole("button", {name: pl.billing.shipmentPayment.recordPayment});
    await waitFor(() => expect(button).toBeEnabled());
    fireEvent.click(button);
};

describe("ShipmentPaymentRows", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        billingService.findPaymentByPriceQuote.mockResolvedValue(payment(1));
        billingService.findInvoices.mockResolvedValue({status: 200, data: {invoices: [], page: 0, size: 20, totalElements: 0}} as never);
        billingService.recordCounterPayment.mockResolvedValue({status: 200, data: payment(1, {status: "PAID", method: "CASH"})} as never);
    });

    it("records a counter payment for an unpaid shipment", async () => {
        renderRows(shipment({}));

        await openPaymentDialog();
        fireEvent.change(screen.getByLabelText(pl.billing.counterPayment.method), {target: {value: "CARD"}});
        fireEvent.click(screen.getByRole("button", {name: pl.billing.counterPayment.submit}));

        await waitFor(() => expect(billingService.recordCounterPayment).toHaveBeenCalledWith("501", {method: "CARD", buyerTaxId: null}));
        expect(await screen.findByText(pl.billing.shipmentPayment.confirming)).toBeInTheDocument();
        expect(screen.queryByText(/NIP/)).not.toBeInTheDocument();
    });

    it("shows the invoice of a paid shipment without the payment action", async () => {
        billingService.findPaymentByPriceQuote.mockResolvedValue(payment(1, {status: "PAID", method: "CASH"}));
        billingService.findInvoices.mockResolvedValue({status: 200, data: {invoices: [invoice(7)], page: 0, size: 20, totalElements: 1}} as never);
        renderRows(shipment({paymentState: "PAID"}));

        expect(await screen.findByText("FV/2026/11/7")).toBeInTheDocument();
        expect(screen.getByText(pl.billing.methods.CASH)).toBeInTheDocument();
        expect(screen.queryByRole("button", {name: pl.billing.shipmentPayment.recordPayment})).not.toBeInTheDocument();
    });

    it("does not ask Billing for shipments without a price quote", async () => {
        renderRows(shipment({paymentState: "NOT_REQUIRED", priceQuoteId: null}));

        expect(screen.getByText(pl.billing.shipmentPaymentStates.NOT_REQUIRED)).toBeInTheDocument();
        expect(billingService.findPaymentByPriceQuote).not.toHaveBeenCalled();
    });
});
