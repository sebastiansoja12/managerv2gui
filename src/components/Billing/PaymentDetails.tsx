import React, {useCallback, useEffect, useState} from "react";
import {useNavigate, useParams} from "react-router-dom";
import {
    Alert,
    Button,
    Chip,
    Dialog,
    DialogActions,
    DialogContent,
    DialogContentText,
    DialogTitle,
    IconButton,
    Typography,
} from "components/ui";
import {AccountBalance, Refresh} from "components/ui/icons";
import {ApiErrorResponse} from "../../api/ApiResult";
import {useAuthState} from "../../auth/AuthState";
import {canManageBilling} from "../../config/roleAccess";
import BillingService from "../../hooks/BillingService";
import pl from "../../i18n/translate";
import InvoiceTable from "./InvoiceTable";
import {
    billingErrorMessage,
    formatBillingDateTime,
    formatMoney,
    identifierValue,
    invoiceDetailsPath,
    paymentStatusColor,
} from "./billingPresentation";
import InvoicePaymentDialog from "./InvoicePaymentDialog";
import {InvoiceDto, InvoicePaymentRequest, PaymentDto} from "./model/Billing";
import "../Pallets/styles/pallets.css";
import "./styles/billing.css";

type RefundAction = "refund" | "counterRefund";

function PaymentDetails() {
    const translations = pl.billing;
    const {paymentId = ""} = useParams<{paymentId: string}>();
    const {user} = useAuthState();
    const [payment, setPayment] = useState<PaymentDto | null>(null);
    const [invoices, setInvoices] = useState<InvoiceDto[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);
    const [pendingAction, setPendingAction] = useState<RefundAction | null>(null);
    const [running, setRunning] = useState(false);
    const [editOpen, setEditOpen] = useState(false);
    const [editError, setEditError] = useState<string | null>(null);
    const navigate = useNavigate();

    const load = useCallback(async () => {
        setLoading(true);
        setLoadError(null);
        try {
            const loadedPayment = (await BillingService.getPayment(paymentId)).data;
            setPayment(loadedPayment);
            const priceQuoteId = identifierValue(loadedPayment.priceQuoteId);
            const invoiceId = identifierValue(loadedPayment.invoiceId);
            setInvoices(priceQuoteId
                ? (await BillingService.findInvoices(priceQuoteId, 0, 50)).data.invoices
                : invoiceId ? [(await BillingService.getInvoice(invoiceId)).data] : []);
        } catch (error) {
            setPayment(null);
            setInvoices([]);
            setLoadError((error as ApiErrorResponse | undefined)?.status === 404
                ? translations.paymentDetails.notFound
                : billingErrorMessage(error, translations.paymentDetails.loadError));
        } finally {
            setLoading(false);
        }
    }, [paymentId, translations.paymentDetails.loadError, translations.paymentDetails.notFound]);

    useEffect(() => {
        load();
    }, [load]);

    const confirmAction = async () => {
        if (!payment || !pendingAction) {
            return;
        }
        setRunning(true);
        setActionError(null);
        try {
            const updatedPayment = pendingAction === "refund"
                ? (await BillingService.requestRefund(paymentId)).data
                : (await BillingService.confirmCounterRefund(paymentId)).data;
            setPayment(updatedPayment);
            setPendingAction(null);
            await load();
        } catch (error) {
            setActionError(billingErrorMessage(error, translations.paymentDetails.actionError));
            setPendingAction(null);
        } finally {
            setRunning(false);
        }
    };

    const saveManualPayment = async (request: InvoicePaymentRequest) => {
        const invoiceId = identifierValue(payment?.invoiceId);
        if (!invoiceId) {
            return;
        }
        setRunning(true);
        setEditError(null);
        try {
            await BillingService.changeInvoicePayment(invoiceId, request);
            setEditOpen(false);
            await load();
        } catch (error) {
            setEditError(billingErrorMessage(error, translations.invoicePayment.saveError));
        } finally {
            setRunning(false);
        }
    };

    if (loading && !payment) {
        return <main className="pallet-page billing-page"><p className="pallet-empty">{pl.common.loading}</p></main>;
    }

    if (!payment) {
        return (
            <main className="pallet-page billing-page">
                <Alert severity="error" action={<Button variant="outlined" onClick={load}>{pl.common.refresh}</Button>}>
                    {loadError || translations.paymentDetails.loadError}
                </Alert>
            </main>
        );
    }

    const manualPayment = payment.channel === "MANUAL";
    const invoiceId = identifierValue(payment.invoiceId);
    const canRefund = payment.status === "PAID" && !manualPayment && canManageBilling(user?.role);
    const canEdit = manualPayment && payment.status === "PAID" && Boolean(invoiceId) && canManageBilling(user?.role);
    const canConfirmCounterRefund = payment.status === "REFUND_PENDING" && payment.channel === "COUNTER";
    const fields: Array<[string, React.ReactNode]> = [
        [translations.payments.columns.priceQuote, identifierValue(payment.priceQuoteId) || pl.common.dash],
        [translations.paymentDetails.fields.invoice, invoiceId ? (
            <button className="billing-link-button" type="button" onClick={() => navigate(invoiceDetailsPath(invoiceId))}>
                {invoices[0]?.number || `#${invoiceId}`}
            </button>
        ) : pl.common.dash],
        [translations.payments.columns.amount, formatMoney(payment.amount, payment.currency)],
        [translations.payments.columns.channel, translations.channels[payment.channel]],
        [translations.payments.columns.method, payment.method ? translations.methods[payment.method] : pl.common.dash],
        [translations.payments.columns.createdAt, formatBillingDateTime(payment.createdAt)],
        [translations.payments.columns.deadline, formatBillingDateTime(payment.deadline)],
        [translations.payments.columns.paidAt, formatBillingDateTime(payment.paidAt)],
        [translations.paymentDetails.fields.recordedBy, identifierValue(payment.recordedBy) || pl.common.dash],
        [translations.paymentDetails.fields.department, identifierValue(payment.departmentId) || pl.common.dash],
        [translations.paymentDetails.fields.buyerTaxId, payment.buyerTaxId || pl.common.dash],
        [translations.paymentDetails.fields.refundRequestedAt, formatBillingDateTime(payment.refundRequestedAt)],
        [translations.paymentDetails.fields.refundedAt, formatBillingDateTime(payment.refundedAt)],
    ];

    return (
        <main className="pallet-page billing-page">
            <div className="pallet-shell pallet-shell-wide">
                <section className="pallet-header">
                    <div className="pallet-title">
                        <span className="pallet-title-icon"><AccountBalance /></span>
                        <div>
                            <Typography variant="h4">{`${translations.paymentDetails.tabTitle} #${paymentId}`}</Typography>
                            <p><Chip color={paymentStatusColor(payment.status)} label={translations.paymentStatuses[payment.status]} size="small" /></p>
                        </div>
                    </div>
                    <div className="pallet-actions">
                        {canEdit ? (
                            <Button variant="outlined" disabled={running} onClick={() => {
                                setEditError(null);
                                setEditOpen(true);
                            }}>
                                {translations.invoicePayment.editTitle}
                            </Button>
                        ) : null}
                        {canRefund ? (
                            <Button variant="outlined" disabled={running} onClick={() => setPendingAction("refund")}>
                                {translations.paymentDetails.refund}
                            </Button>
                        ) : null}
                        {canConfirmCounterRefund ? (
                            <Button disabled={running} onClick={() => setPendingAction("counterRefund")}>
                                {translations.paymentDetails.confirmCounterRefund}
                            </Button>
                        ) : null}
                        <IconButton aria-label={pl.common.refresh} title={pl.common.refresh} onClick={load}>
                            <Refresh fontSize="small" />
                        </IconButton>
                    </div>
                </section>

                {actionError ? <Alert severity="error">{actionError}</Alert> : null}
                {payment.status === "REFUND_PENDING" && payment.channel === "ONLINE"
                    ? <Alert severity="info">{translations.paymentDetails.onlineRefundPending}</Alert>
                    : null}

                <section className="pallet-panel">
                    <dl className="billing-details">
                        {fields.map(([label, value]) => (
                            <div key={label} className="billing-details-row">
                                <dt>{label}</dt>
                                <dd>{value}</dd>
                            </div>
                        ))}
                    </dl>
                </section>

                <section className="pallet-panel">
                    <Typography variant="h6">{translations.invoices.title}</Typography>
                    <InvoiceTable invoices={invoices} loading={loading} emptyText={translations.paymentDetails.noInvoices} />
                </section>
            </div>

            <InvoicePaymentDialog open={editOpen} editing amount={payment.amount} currency={payment.currency}
                                  initialMethod={payment.method} initialPaidAt={payment.paidAt} submitting={running}
                                  error={editError} onClose={() => setEditOpen(false)} onSubmit={saveManualPayment} />

            <Dialog open={pendingAction !== null} onClose={() => setPendingAction(null)}>
                <DialogTitle>
                    {pendingAction === "refund" ? translations.paymentDetails.refund : translations.paymentDetails.confirmCounterRefund}
                </DialogTitle>
                <DialogContent>
                    <DialogContentText>
                        {(pendingAction === "refund"
                            ? translations.paymentDetails.refundQuestion
                            : translations.paymentDetails.counterRefundQuestion)
                            .replace("{amount}", formatMoney(payment.amount, payment.currency))}
                    </DialogContentText>
                </DialogContent>
                <DialogActions>
                    <Button variant="outlined" disabled={running} onClick={() => setPendingAction(null)}>{pl.common.cancel}</Button>
                    <Button disabled={running} onClick={confirmAction}>{translations.common.confirm}</Button>
                </DialogActions>
            </Dialog>
        </main>
    );
}

export default PaymentDetails;
