import React, {useCallback, useEffect, useState} from "react";
import {useNavigate, useParams} from "react-router-dom";
import {Alert, Button, Chip, IconButton, Typography} from "components/ui";
import {FileDownload, Refresh} from "components/ui/icons";
import {ApiErrorResponse} from "../../api/ApiResult";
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
import {InvoiceDto, InvoicePartyDto} from "./model/Billing";
import "../Pallets/styles/pallets.css";
import "./styles/billing.css";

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
            await BillingService.downloadInvoicePdf(invoiceId, loadedInvoice.number);
        } catch (error) {
            setDownloadError(billingErrorMessage(error, translations.invoices.downloadError));
        } finally {
            setDownloading(false);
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
                            <Typography variant="h4">{invoice.number}</Typography>
                            <p className="billing-chip-row">
                                <Chip size="small" color={invoice.type === "CORRECTION" ? "warning" : "default"}
                                      label={translations.invoiceTypes[invoice.type]} />
                                <Chip size="small" color={invoiceStatusColor(invoice.status)}
                                      label={translations.invoiceStatuses[invoice.status]} />
                            </p>
                        </div>
                    </div>
                    <div className="pallet-actions">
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
        </main>
    );
}

export default InvoiceDetails;
