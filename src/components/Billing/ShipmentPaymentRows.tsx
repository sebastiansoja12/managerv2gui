import React, {useCallback, useEffect, useState} from "react";
import {Alert, Button, Chip, IconButton} from "components/ui";
import {FileDownload} from "components/ui/icons";
import BillingService from "../../hooks/BillingService";
import pl from "../../i18n/translate";
import {ShipmentDto} from "../Shipment/dto/ShipmentDto";
import CounterPaymentDialog from "./CounterPaymentDialog";
import {billingErrorMessage, identifierValue, paymentStatusColor, shipmentPaymentStateColor} from "./billingPresentation";
import {CounterPaymentRequest, InvoiceDto, PaymentDto} from "./model/Billing";

type ShipmentPaymentRowsProps = {
    shipment: ShipmentDto;
};

function ShipmentPaymentRows({shipment}: ShipmentPaymentRowsProps) {
    const translations = pl.billing.shipmentPayment;
    const priceQuoteId = identifierValue(shipment.priceQuoteId);
    const paymentState = shipment.paymentState || "NOT_REQUIRED";
    const [payment, setPayment] = useState<PaymentDto | null>(null);
    const [invoice, setInvoice] = useState<InvoiceDto | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [recording, setRecording] = useState(false);
    const [dialogError, setDialogError] = useState<string | null>(null);
    const [recorded, setRecorded] = useState(false);

    const load = useCallback(async () => {
        if (!priceQuoteId) {
            setPayment(null);
            setInvoice(null);
            return;
        }
        setLoading(true);
        setError(null);
        try {
            const [loadedPayment, invoicePage] = await Promise.all([
                BillingService.findPaymentByPriceQuote(priceQuoteId),
                BillingService.findInvoices(priceQuoteId, 0, 20),
            ]);
            setPayment(loadedPayment);
            setInvoice(invoicePage.data.invoices.find((candidate) => candidate.type === "INVOICE") ?? null);
        } catch (loadError) {
            setError(billingErrorMessage(loadError, translations.loadError));
        } finally {
            setLoading(false);
        }
    }, [priceQuoteId, translations.loadError]);

    useEffect(() => {
        load();
    }, [load]);

    const recordPayment = async (request: CounterPaymentRequest) => {
        setRecording(true);
        setDialogError(null);
        try {
            setPayment((await BillingService.recordCounterPayment(priceQuoteId, request)).data);
            setDialogOpen(false);
            setRecorded(true);
            await load();
        } catch (recordError) {
            setDialogError(billingErrorMessage(recordError, translations.recordError));
        } finally {
            setRecording(false);
        }
    };

    const downloadInvoice = async () => {
        if (!invoice) {
            return;
        }
        try {
            await BillingService.downloadInvoicePdf(identifierValue(invoice.invoiceId), invoice.number || identifierValue(invoice.invoiceId));
        } catch (downloadError) {
            setError(billingErrorMessage(downloadError, pl.billing.invoices.downloadError));
        }
    };

    const canRecordPayment = paymentState === "UNPAID" && Boolean(priceQuoteId)
        && (!payment || payment.status === "PENDING");

    return (
        <>
            <div>
                <dt>{pl.shipments.dashboard.paymentStatus}</dt>
                <dd className="billing-shipment-status">
                    <Chip size="small" color={shipmentPaymentStateColor(paymentState)} label={pl.billing.shipmentPaymentStates[paymentState]} />
                    {payment ? (
                        <Chip size="small" variant="outlined" color={paymentStatusColor(payment.status)}
                              label={pl.billing.paymentStatuses[payment.status]} />
                    ) : null}
                </dd>
            </div>
            <div>
                <dt>{pl.shipments.dashboard.paymentMethod}</dt>
                <dd>{payment?.method ? pl.billing.methods[payment.method] : pl.common.dash}</dd>
            </div>
            <div>
                <dt>{pl.shipments.dashboard.invoice}</dt>
                <dd>
                    {invoice ? (
                        <span className="billing-shipment-invoice">
                            <span className="pallet-code">{invoice.number || pl.billing.invoices.draftNumber}</span>
                            <IconButton aria-label={pl.billing.invoices.download.replace("{number}", invoice.number || pl.billing.invoices.draftNumber)}
                                        title={pl.billing.invoices.download.replace("{number}", invoice.number || pl.billing.invoices.draftNumber)}
                                        disabled={!invoice.documentAvailable} onClick={downloadInvoice}>
                                <FileDownload fontSize="small" />
                            </IconButton>
                        </span>
                    ) : pl.common.dash}
                </dd>
            </div>
            {canRecordPayment ? (
                <div className="billing-shipment-action">
                    <Button size="small" disabled={loading || recording} onClick={() => {
                        setDialogError(null);
                        setDialogOpen(true);
                    }}>
                        {translations.recordPayment}
                    </Button>
                </div>
            ) : null}
            {recorded && paymentState === "UNPAID" ? (
                <div className="billing-shipment-action"><Alert severity="info">{translations.confirming}</Alert></div>
            ) : null}
            {error ? <div className="billing-shipment-action"><Alert severity="error">{error}</Alert></div> : null}
            <CounterPaymentDialog
                open={dialogOpen}
                amount={payment?.amount ?? shipment.price?.amount ?? null}
                currency={payment?.currency ?? shipment.price?.currency ?? null}
                submitting={recording}
                error={dialogError}
                onClose={() => setDialogOpen(false)}
                onSubmit={recordPayment}
            />
        </>
    );
}

export default ShipmentPaymentRows;
