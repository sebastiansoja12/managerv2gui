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
import {Edit, FileDownload, Refresh} from "components/ui/icons";
import {ApiErrorResponse} from "../../api/ApiResult";
import {useAuthState} from "../../auth/AuthState";
import {canManageBilling} from "../../config/roleAccess";
import BillingService from "../../hooks/BillingService";
import pl from "../../i18n/translate";
import {
    billingErrorMessage,
    formatBillingDate,
    formatBillingDateTime,
    formatMoney,
    identifierValue,
    invoiceDetailsPath,
    invoiceStatusColor,
    paymentDetailsTab,
} from "./billingPresentation";
import InvoiceEditorDialog from "./InvoiceEditorDialog";
import InvoicePaymentDialog from "./InvoicePaymentDialog";
import {isManualInvoice} from "./manualInvoiceForm";
import {InvoiceDto, InvoicePartyDto, InvoicePaymentRequest} from "./model/Billing";
import "../Pallets/styles/pallets.css";
import "./styles/billing.css";

type DraftAction = "issue" | "discard";

const partyLines = (party: InvoicePartyDto | null) => [
    party?.name,
    party?.taxId ? `${pl.billing.invoiceDetails.taxId}: ${party.taxId}` : null,
    party?.street,
    [party?.postalCode, party?.city].filter(Boolean).join(" "),
    party?.countryCode,
].filter((line): line is string => Boolean(line));

function InvoiceDetails() {
    const translations = pl.billing;
    const texts = translations.invoiceDetails;
    const {invoiceId = ""} = useParams<{invoiceId: string}>();
    const navigate = useNavigate();
    const [invoice, setInvoice] = useState<InvoiceDto | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [downloading, setDownloading] = useState(false);
    const [downloadError, setDownloadError] = useState<string | null>(null);
    const {user} = useAuthState();
    const [editorOpen, setEditorOpen] = useState(false);
    const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
    const [paymentError, setPaymentError] = useState<string | null>(null);
    const [pendingAction, setPendingAction] = useState<DraftAction | null>(null);
    const [running, setRunning] = useState(false);
    const [actionError, setActionError] = useState<string | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        setLoadError(null);
        try {
            setInvoice((await BillingService.getInvoice(invoiceId)).data);
        } catch (error) {
            setInvoice(null);
            setLoadError((error as ApiErrorResponse | undefined)?.status === 404
                ? texts.notFound
                : billingErrorMessage(error, texts.loadError));
        } finally {
            setLoading(false);
        }
    }, [invoiceId, texts.loadError, texts.notFound]);

    useEffect(() => {
        load();
    }, [load]);

    const download = async (loadedInvoice: InvoiceDto) => {
        setDownloading(true);
        setDownloadError(null);
        try {
            await BillingService.downloadInvoicePdf(invoiceId, loadedInvoice.number || invoiceId);
        } catch (error) {
            setDownloadError(billingErrorMessage(error, translations.invoices.downloadError));
        } finally {
            setDownloading(false);
        }
    };

    const confirmDraftAction = async () => {
        if (!pendingAction) {
            return;
        }
        setRunning(true);
        setActionError(null);
        try {
            if (pendingAction === "issue") {
                setInvoice((await BillingService.issueInvoiceDraft(invoiceId)).data);
            } else {
                await BillingService.discardInvoiceDraft(invoiceId);
                navigate("/billing/invoices");
            }
        } catch (error) {
            setActionError(billingErrorMessage(error, texts.actionError));
        } finally {
            setPendingAction(null);
            setRunning(false);
        }
    };

    const savePayment = async (request: InvoicePaymentRequest, editing: boolean) => {
        setRunning(true);
        setPaymentError(null);
        try {
            const response = editing
                ? await BillingService.changeInvoicePayment(invoiceId, request)
                : await BillingService.recordInvoicePayment(invoiceId, request);
            setInvoice(response.data);
            setPaymentDialogOpen(false);
        } catch (error) {
            setPaymentError(billingErrorMessage(error, translations.invoicePayment.saveError));
        } finally {
            setRunning(false);
        }
    };

    if (loading && !invoice) {
        return <main className="pallet-page billing-page"><p className="pallet-empty">{pl.common.loading}</p></main>;
    }

    if (!invoice) {
        return (
            <main className="pallet-page billing-page">
                <Alert severity="error" action={<Button variant="outlined" onClick={load}>{pl.common.refresh}</Button>}>
                    {loadError || texts.loadError}
                </Alert>
            </main>
        );
    }

    const paymentId = identifierValue(invoice.paymentId);
    const manager = canManageBilling(user?.role);
    const draft = invoice.status === "DRAFT";
    const manual = isManualInvoice(invoice);
    const canRecordPayment = manager && manual && invoice.status === "UNPAID";
    const canChangePayment = manager && manual && invoice.status === "PAID" && Boolean(paymentId);
    const correctedInvoiceId = identifierValue(invoice.correctedInvoiceId);
    const fields: Array<[string, React.ReactNode]> = [
        [translations.invoices.columns.issueDate, formatBillingDate(invoice.issueDate)],
        [texts.saleDate, formatBillingDate(invoice.saleDate)],
        [texts.paymentDeadline, formatBillingDateTime(invoice.paymentDeadline)],
        [texts.paidAt, formatBillingDateTime(invoice.paidAt)],
        [texts.paymentMethod, invoice.paymentMethod ? translations.methods[invoice.paymentMethod] : pl.common.dash],
        [texts.bankAccount, invoice.sellerBankAccount || pl.common.dash],
        [translations.payments.columns.priceQuote, identifierValue(invoice.priceQuoteId) || pl.common.dash],
        [texts.payment, paymentId ? (
            <button className="billing-link-button" type="button"
                    onClick={() => navigate(paymentDetailsTab(paymentId).path)}>#{paymentId}</button>
        ) : pl.common.dash],
        [texts.corrects, correctedInvoiceId ? (
            <button className="billing-link-button" type="button"
                    onClick={() => navigate(invoiceDetailsPath(correctedInvoiceId))}>
                {invoice.correctedInvoiceNumber}
            </button>
        ) : pl.common.dash],
    ];

    return (
        <main className="pallet-page billing-page">
            <div className="pallet-shell pallet-shell-wide">
                <section className="pallet-header">
                    <div className="pallet-title">
                        <span className="pallet-title-icon"><FileDownload /></span>
                        <div>
                            <Typography variant="h4">{invoice.number || texts.draftTitle}</Typography>
                            <p className="billing-chip-row">
                                <Chip size="small" color={invoice.type === "CORRECTION" ? "warning" : "default"}
                                      label={translations.invoiceTypes[invoice.type]} />
                                <Chip size="small" color={invoiceStatusColor(invoice.status)}
                                      label={translations.invoiceStatuses[invoice.status]} />
                            </p>
                        </div>
                    </div>
                    <div className="pallet-actions">
                        {manager && draft ? (
                            <>
                                <Button variant="outlined" startIcon={<Edit fontSize="small" />} disabled={running}
                                        onClick={() => setEditorOpen(true)}>
                                    {pl.common.edit}
                                </Button>
                                <Button variant="outlined" color="error" disabled={running}
                                        onClick={() => setPendingAction("discard")}>
                                    {texts.discard}
                                </Button>
                                <Button disabled={running} onClick={() => setPendingAction("issue")}>{texts.issue}</Button>
                            </>
                        ) : null}
                        {canRecordPayment || canChangePayment ? (
                            <Button disabled={running} variant={canChangePayment ? "outlined" : "contained"}
                                    onClick={() => {
                                        setPaymentError(null);
                                        setPaymentDialogOpen(true);
                                    }}>
                                {canChangePayment ? translations.invoicePayment.editTitle : translations.invoicePayment.recordTitle}
                            </Button>
                        ) : null}
                        <Button variant="outlined" startIcon={<FileDownload fontSize="small" />}
                                disabled={!invoice.documentAvailable || downloading}
                                onClick={() => download(invoice)}>
                            {texts.download}
                        </Button>
                        <IconButton aria-label={pl.common.refresh} title={pl.common.refresh} onClick={load}>
                            <Refresh fontSize="small" />
                        </IconButton>
                    </div>
                </section>

                {downloadError ? <Alert severity="error">{downloadError}</Alert> : null}
                {actionError ? <Alert severity="error">{actionError}</Alert> : null}
                {draft ? <Alert severity="info">{texts.draftNotice}</Alert> : null}

                <section className="billing-party-grid">
                    {([[texts.seller, invoice.seller], [texts.buyer, invoice.buyer]] as Array<[string, InvoicePartyDto]>)
                        .map(([label, party]) => (
                            <article key={label} className="pallet-panel billing-party">
                                <Typography variant="h6">{label}</Typography>
                                {partyLines(party).length
                                    ? partyLines(party).map((line) => <p key={line}>{line}</p>)
                                    : <p>{pl.common.dash}</p>}
                            </article>
                        ))}
                </section>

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
                    <Typography variant="h6">{texts.lines}</Typography>
                    <div className="pallet-table-wrap">
                        <table className="pallet-table billing-table">
                            <thead>
                                <tr>
                                    <th>{texts.description}</th>
                                    <th>{translations.invoices.columns.net}</th>
                                    <th>{texts.vatRate}</th>
                                    <th>{translations.invoices.columns.vat}</th>
                                    <th>{translations.invoices.columns.gross}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {invoice.lines.map((line, index) => (
                                    <tr key={`${line.description}-${index}`}>
                                        <td>{line.description}</td>
                                        <td className="billing-amount">{formatMoney(line.net, invoice.currency)}</td>
                                        <td className="billing-amount">{`${Number(line.vatPercent)}%`}</td>
                                        <td className="billing-amount">{formatMoney(line.vat, invoice.currency)}</td>
                                        <td className="billing-amount">{formatMoney(line.gross, invoice.currency)}</td>
                                    </tr>
                                ))}
                                <tr className="billing-total-row">
                                    <td>{texts.total}</td>
                                    <td className="billing-amount">{formatMoney(invoice.net, invoice.currency)}</td>
                                    <td />
                                    <td className="billing-amount">{formatMoney(invoice.vat, invoice.currency)}</td>
                                    <td className="billing-amount">{formatMoney(invoice.gross, invoice.currency)}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>

            <InvoiceEditorDialog open={editorOpen} invoice={invoice} onClose={() => setEditorOpen(false)}
                                 onSaved={(savedInvoice) => {
                                     setInvoice(savedInvoice);
                                     setEditorOpen(false);
                                 }} />

            <InvoicePaymentDialog open={paymentDialogOpen} editing={canChangePayment} amount={invoice.gross}
                                  currency={invoice.currency} initialMethod={invoice.paymentMethod}
                                  initialPaidAt={invoice.paidAt} submitting={running} error={paymentError}
                                  onClose={() => setPaymentDialogOpen(false)}
                                  onSubmit={(request) => savePayment(request, canChangePayment)} />

            <Dialog open={pendingAction !== null} onClose={() => !running && setPendingAction(null)}>
                <DialogTitle>{pendingAction === "issue" ? texts.issue : texts.discard}</DialogTitle>
                <DialogContent>
                    <DialogContentText>
                        {pendingAction === "issue"
                            ? texts.issueQuestion.replace("{amount}", formatMoney(invoice.gross, invoice.currency))
                            : texts.discardQuestion}
                    </DialogContentText>
                </DialogContent>
                <DialogActions>
                    <Button variant="outlined" disabled={running} onClick={() => setPendingAction(null)}>{pl.common.cancel}</Button>
                    <Button disabled={running} onClick={confirmDraftAction}>{translations.common.confirm}</Button>
                </DialogActions>
            </Dialog>
        </main>
    );
}

export default InvoiceDetails;
