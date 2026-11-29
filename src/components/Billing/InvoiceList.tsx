import React, {useCallback, useEffect, useState} from "react";
import {useNavigate} from "react-router-dom";
import {Alert, Button, IconButton, TextField, Typography} from "components/ui";
import {Add, FileDownload, Refresh} from "components/ui/icons";
import {useAuthState} from "../../auth/AuthState";
import {canManageBilling} from "../../config/roleAccess";
import BillingService from "../../hooks/BillingService";
import pl from "../../i18n/translate";
import InvoiceEditorDialog from "./InvoiceEditorDialog";
import InvoiceTable from "./InvoiceTable";
import {billingErrorMessage, identifierValue, invoiceDetailsPath} from "./billingPresentation";
import {InvoiceDto} from "./model/Billing";
import "../Pallets/styles/pallets.css";
import "./styles/billing.css";

const PAGE_SIZE = 20;

function InvoiceList() {
    const translations = pl.billing;
    const [invoices, setInvoices] = useState<InvoiceDto[]>([]);
    const [totalElements, setTotalElements] = useState(0);
    const [priceQuoteId, setPriceQuoteId] = useState("");
    const [page, setPage] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [editorOpen, setEditorOpen] = useState(false);
    const {user} = useAuthState();
    const navigate = useNavigate();

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await BillingService.findInvoices(priceQuoteId, page, PAGE_SIZE);
            setInvoices(response.data.invoices);
            setTotalElements(response.data.totalElements);
        } catch (loadError) {
            setInvoices([]);
            setTotalElements(0);
            setError(billingErrorMessage(loadError, translations.invoices.loadError));
        } finally {
            setLoading(false);
        }
    }, [page, priceQuoteId, translations.invoices.loadError]);

    useEffect(() => {
        load();
    }, [load]);

    const lastPage = Math.max(0, Math.ceil(totalElements / PAGE_SIZE) - 1);

    return (
        <main className="pallet-page billing-page">
            <div className="pallet-shell pallet-shell-wide">
                <section className="pallet-header">
                    <div className="pallet-title">
                        <span className="pallet-title-icon"><FileDownload /></span>
                        <div>
                            <Typography variant="h4">{translations.invoices.title}</Typography>
                            <p>{translations.invoices.subtitle}</p>
                        </div>
                    </div>
                    <div className="pallet-actions">
                        {canManageBilling(user?.role) ? (
                            <Button startIcon={<Add fontSize="small" />} onClick={() => setEditorOpen(true)}>
                                {translations.invoices.create}
                            </Button>
                        ) : null}
                        <IconButton aria-label={pl.common.refresh} title={pl.common.refresh} onClick={load}>
                            <Refresh fontSize="small" />
                        </IconButton>
                    </div>
                </section>

                {error ? <Alert severity="error">{error}</Alert> : null}

                <section className="pallet-panel">
                    <div className="pallet-filters">
                        <TextField label={translations.payments.columns.priceQuote} size="small" value={priceQuoteId}
                                   inputProps={{inputMode: "numeric"}}
                                   onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
                                       setPage(0);
                                       setPriceQuoteId(event.target.value.replace(/\D/g, ""));
                                   }} />
                    </div>
                    <InvoiceTable invoices={invoices} loading={loading}
                                  emptyText={priceQuoteId ? translations.common.noMatches : translations.invoices.empty} />
                    <div className="pallet-pagination">
                        <span>{translations.common.pageInfo.replace("{page}", String(page + 1)).replace("{pages}", String(lastPage + 1))}</span>
                        <Button disabled={page === 0 || loading} variant="outlined" onClick={() => setPage((current) => Math.max(0, current - 1))}>
                            {translations.common.previous}
                        </Button>
                        <Button disabled={page >= lastPage || loading} variant="outlined" onClick={() => setPage((current) => current + 1)}>
                            {translations.common.next}
                        </Button>
                    </div>
                </section>
            </div>

            <InvoiceEditorDialog open={editorOpen} invoice={null} onClose={() => setEditorOpen(false)}
                                 onSaved={(invoice) => {
                                     setEditorOpen(false);
                                     navigate(invoiceDetailsPath(identifierValue(invoice.invoiceId)));
                                 }} />
        </main>
    );
}

export default InvoiceList;
