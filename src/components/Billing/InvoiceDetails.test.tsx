import React from "react";
import {fireEvent, render, screen} from "@testing-library/react";
import {MemoryRouter, Route, Routes} from "react-router-dom";
import BillingService from "../../hooks/BillingService";
import pl from "../../i18n/translate";
import InvoiceDetails from "./InvoiceDetails";
import {invoice} from "./billingTestFixtures";

jest.mock("../../hooks/BillingService", () => ({
    __esModule: true,
    default: {
        getInvoice: jest.fn(),
        downloadInvoicePdf: jest.fn(),
        issueInvoiceDraft: jest.fn(),
        recordInvoicePayment: jest.fn(),
        findCustomers: jest.fn(),
    },
}));

jest.mock("../../auth/AuthState", () => ({
    useAuthState: () => ({user: {role: "MANAGER"}}),
}));

const billingService = BillingService as jest.Mocked<typeof BillingService>;

const renderDetails = () => render(
    <MemoryRouter initialEntries={["/billing/invoices/7"]}>
        <Routes>
            <Route path="/billing/invoices/:invoiceId" element={<InvoiceDetails />} />
            <Route path="/billing/payments/:paymentId" element={<p>payment details</p>} />
        </Routes>
    </MemoryRouter>
);

describe("InvoiceDetails", () => {
    beforeEach(() => {
        billingService.getInvoice.mockResolvedValue({status: 200, data: invoice(7, {
            status: "UNPAID",
            paymentId: null,
            paymentMethod: null,
            buyer: {name: "Jan Nadawca", taxId: "5250000000", street: "Nadawcza 1", postalCode: "40-001",
                city: "Katowice", countryCode: "PL", email: null},
            lines: [{description: "Size class S", vatPercent: 23, net: 20, vat: 4.6, gross: 24.6}],
        })} as never);
        billingService.downloadInvoicePdf.mockResolvedValue(undefined as never);
    });

    it("shows status, buyer, deadline and lines of an unpaid invoice", async () => {
        renderDetails();

        expect(await screen.findByText("FV/2026/11/7")).toBeInTheDocument();
        expect(screen.getByText(pl.billing.invoiceStatuses.UNPAID)).toBeInTheDocument();
        expect(screen.getByText(`${pl.billing.invoiceDetails.taxId}: 5250000000`)).toBeInTheDocument();
        expect(screen.getByText("40-001 Katowice")).toBeInTheDocument();
        expect(screen.getByText(pl.billing.invoiceDetails.paymentDeadline)).toBeInTheDocument();
        expect(screen.getByText("Size class S")).toBeInTheDocument();
        expect(screen.getByText("PL61109010140000071219812874")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", {name: pl.billing.invoiceDetails.download}));

        expect(billingService.downloadInvoicePdf).toHaveBeenCalledWith("7", "FV/2026/11/7");
    });

    it("opens the payment of a paid invoice", async () => {
        billingService.getInvoice.mockResolvedValue({status: 200, data: invoice(7, {paymentId: {value: 31}})} as never);
        renderDetails();

        fireEvent.click(await screen.findByRole("button", {name: "#31"}));

        expect(await screen.findByText("payment details")).toBeInTheDocument();
    });

    it("reports a missing invoice", async () => {
        billingService.getInvoice.mockRejectedValue({status: 404, message: "Not found"});
        renderDetails();

        expect(await screen.findByText(pl.billing.invoiceDetails.notFound)).toBeInTheDocument();
    });

    it("issues a draft after confirmation", async () => {
        billingService.getInvoice.mockResolvedValue({status: 200, data: invoice(7, {
            number: null, status: "DRAFT", priceQuoteId: null, paymentId: null, paymentMethod: null,
            documentAvailable: false,
        })} as never);
        billingService.issueInvoiceDraft.mockResolvedValue({status: 200, data: invoice(7, {
            number: "FV/2026/11/0001", status: "UNPAID", priceQuoteId: null, paymentId: null,
        })} as never);
        renderDetails();

        expect(await screen.findByText(pl.billing.invoiceDetails.draftTitle)).toBeInTheDocument();
        expect(screen.getByRole("button", {name: pl.billing.invoiceDetails.download})).toBeDisabled();
        fireEvent.click(screen.getByRole("button", {name: pl.billing.invoiceDetails.issue}));
        fireEvent.click(screen.getByRole("button", {name: pl.billing.common.confirm}));

        expect(await screen.findByText("FV/2026/11/0001")).toBeInTheDocument();
        expect(billingService.issueInvoiceDraft).toHaveBeenCalledWith("7");
    });

    it("records a bank transfer for an issued manual invoice", async () => {
        billingService.getInvoice.mockResolvedValue({status: 200, data: invoice(7, {
            status: "UNPAID", priceQuoteId: null, paymentId: null, paymentMethod: null, paidAt: null,
        })} as never);
        billingService.recordInvoicePayment.mockResolvedValue({status: 200, data: invoice(7, {
            status: "PAID", priceQuoteId: null, paymentId: {value: 40}, paymentMethod: "BANK_TRANSFER",
        })} as never);
        renderDetails();

        fireEvent.click(await screen.findByRole("button", {name: pl.billing.invoicePayment.recordTitle}));
        fireEvent.click(screen.getByRole("button", {name: pl.common.saveChanges}));

        expect(await screen.findByRole("button", {name: "#40"})).toBeInTheDocument();
        expect(billingService.recordInvoicePayment).toHaveBeenCalledWith("7",
            expect.objectContaining({method: "BANK_TRANSFER"}));
    });

    it("does not offer manual payment for an invoice of a price quote", async () => {
        renderDetails();

        expect(await screen.findByText("FV/2026/11/7")).toBeInTheDocument();
        expect(screen.queryByRole("button", {name: pl.billing.invoicePayment.recordTitle})).not.toBeInTheDocument();
    });
});
