import React from "react";
import {fireEvent, render, screen, waitFor, within} from "@testing-library/react";
import BillingService from "../../hooks/BillingService";
import pl from "../../i18n/translate";
import PaymentList from "./PaymentList";
import {payment} from "./billingTestFixtures";

jest.mock("../../hooks/BillingService", () => ({
    __esModule: true,
    default: {findPayments: jest.fn()},
}));

const billingService = BillingService as jest.Mocked<typeof BillingService>;

describe("PaymentList", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        billingService.findPayments.mockResolvedValue({
            status: 200,
            data: {payments: [payment(1), payment(2, {status: "PAID", method: "CARD", paidAt: "2026-11-27T11:00:00Z"})], page: 0, size: 20, totalElements: 2},
        } as never);
    });

    it("shows payments with translated statuses", async () => {
        render(<PaymentList />);

        const table = within(await screen.findByRole("table"));
        expect(await table.findByText("#1")).toBeInTheDocument();
        expect(table.getByText(pl.billing.paymentStatuses.PENDING)).toBeInTheDocument();
        expect(table.getByText(pl.billing.paymentStatuses.PAID)).toBeInTheDocument();
        expect(table.getByText(pl.billing.methods.CARD)).toBeInTheDocument();
    });

    it("filters by status and opens payment details in a tab", async () => {
        const onOpenTab = jest.fn();
        render(<PaymentList onOpenTab={onOpenTab} />);
        await screen.findByText("#1");

        fireEvent.change(screen.getByLabelText(pl.billing.payments.columns.status), {target: {value: "PAID"}});
        await waitFor(() => expect(billingService.findPayments).toHaveBeenLastCalledWith({status: "PAID", priceQuoteId: ""}, 0, 20));

        fireEvent.click(await screen.findByText("#1"));
        expect(onOpenTab).toHaveBeenCalledWith({label: `${pl.billing.paymentDetails.tabTitle} #1`, path: "/billing/payments/1"});
    });

    it("shows a load error", async () => {
        billingService.findPayments.mockRejectedValue({status: 500, message: ""});
        render(<PaymentList />);

        expect(await screen.findByText(pl.billing.payments.loadError)).toBeInTheDocument();
    });
});
