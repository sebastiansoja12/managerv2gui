import React, {useState} from "react";
import {useNavigate} from "react-router-dom";
import {Alert, Chip, IconButton} from "components/ui";
import {FileDownload} from "components/ui/icons";
import BillingService from "../../hooks/BillingService";
import pl from "../../i18n/translate";
import {
    billingErrorMessage,
    formatBillingDate,
    formatMoney,
    identifierValue,
    invoiceDetailsPath,
    invoiceStatusColor,
} from "./billingPresentation";
import {InvoiceDto} from "./model/Billing";

type InvoiceTableProps = {
    invoices: InvoiceDto[];
    loading: boolean;
    emptyText: string;
};

function InvoiceTable({invoices, loading, emptyText}: InvoiceTableProps) {
    const translations = pl.billing;
    const [downloadingInvoiceId, setDownloadingInvoiceId] = useState<string | null>(null);
    const [downloadError, setDownloadError] = useState<string | null>(null);
    const navigate = useNavigate();
    const openInvoice = (invoice: InvoiceDto) => navigate(invoiceDetailsPath(identifierValue(invoice.invoiceId)));

    const download = async (invoice: InvoiceDto) => {
        const invoiceId = identifierValue(invoice.invoiceId);
        setDownloadingInvoiceId(invoiceId);
        setDownloadError(null);
        try {
            await BillingService.downloadInvoicePdf(invoiceId, invoice.number || invoiceId);
        } catch (error) {
            setDownloadError(billingErrorMessage(error, translations.invoices.downloadError));
        } finally {
            setDownloadingInvoiceId(null);
        }
    };

    const columns = [
        translations.invoices.columns.number,
        translations.invoices.columns.type,
        translations.invoices.columns.status,
        translations.invoices.columns.issueDate,
        translations.invoices.columns.buyer,
        translations.invoices.columns.net,
        translations.invoices.columns.vat,
        translations.invoices.columns.gross,
        translations.invoices.columns.pdf,
    ];

    return (
        <>
            {downloadError ? <Alert severity="error">{downloadError}</Alert> : null}
            <div className="pallet-table-wrap">
                <table className="pallet-table billing-table">
                    <thead>
                        <tr>{columns.map((column) => <th key={column}>{column}</th>)}</tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td className="pallet-empty" colSpan={columns.length}>{pl.common.loading}</td></tr>
                        ) : invoices.length ? invoices.map((invoice) => {
                            const invoiceId = identifierValue(invoice.invoiceId);
                            const number = invoice.number || translations.invoices.draftNumber;
                            return (
                                <tr className="pallet-row" key={invoiceId} tabIndex={0}
                                    aria-label={translations.invoices.open.replace("{number}", number)}
                                    onClick={() => openInvoice(invoice)}
                                    onKeyDown={(event) => event.target === event.currentTarget
                                        && (event.key === "Enter" || event.key === " ") && openInvoice(invoice)}>
                                    <td className="pallet-code billing-nowrap">
                                        {number}
                                        {invoice.correctedInvoiceNumber ? (
                                            <small className="billing-muted">
                                                {translations.invoices.corrects.replace("{number}", invoice.correctedInvoiceNumber)}
                                            </small>
                                        ) : null}
                                    </td>
                                    <td>
                                        <Chip size="small" color={invoice.type === "CORRECTION" ? "warning" : "default"}
                                              label={translations.invoiceTypes[invoice.type]} />
                                    </td>
                                    <td>
                                        <Chip size="small" color={invoiceStatusColor(invoice.status)}
                                              label={translations.invoiceStatuses[invoice.status]} />
                                    </td>
                                    <td className="billing-nowrap">{formatBillingDate(invoice.issueDate)}</td>
                                    <td>{invoice.buyer?.name || pl.common.dash}</td>
                                    <td className="billing-amount">{formatMoney(invoice.net, invoice.currency)}</td>
                                    <td className="billing-amount">{formatMoney(invoice.vat, invoice.currency)}</td>
                                    <td className="billing-amount">{formatMoney(invoice.gross, invoice.currency)}</td>
                                    <td className="pallet-actions-cell">
                                        <IconButton
                                            aria-label={translations.invoices.download.replace("{number}", number)}
                                            title={translations.invoices.download.replace("{number}", number)}
                                            disabled={!invoice.documentAvailable || downloadingInvoiceId === invoiceId}
                                            onClick={(event: React.MouseEvent) => {
                                                event.stopPropagation();
                                                download(invoice);
                                            }}>
                                            <FileDownload fontSize="small" />
                                        </IconButton>
                                    </td>
                                </tr>
                            );
                        }) : (
                            <tr><td className="pallet-empty" colSpan={columns.length}>{emptyText}</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </>
    );
}

export default InvoiceTable;
