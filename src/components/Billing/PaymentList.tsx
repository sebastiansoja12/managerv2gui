import React, {useCallback, useEffect, useState} from "react";
import {Alert, Button, Chip, IconButton, MenuItem, TextField, Typography} from "components/ui";
import {AccountBalance, Refresh} from "components/ui/icons";
import BillingService from "../../hooks/BillingService";
import pl from "../../i18n/translate";
import {AppTabDefinition} from "../AppShell/types";
import {
    billingErrorMessage,
    formatBillingDateTime,
    formatMoney,
    identifierValue,
    paymentDetailsTab,
    paymentStatusColor,
} from "./billingPresentation";
import {PAYMENT_STATUSES, PaymentDto, PaymentFilters, PaymentStatus} from "./model/Billing";
import "../Pallets/styles/pallets.css";
import "./styles/billing.css";

type PaymentListProps = {
    onOpenTab?: (tab: AppTabDefinition) => void;
};

const PAGE_SIZE = 20;

const INITIAL_FILTERS: PaymentFilters = {status: "", priceQuoteId: ""};

function PaymentList({onOpenTab}: PaymentListProps) {
    const translations = pl.billing;
    const [payments, setPayments] = useState<PaymentDto[]>([]);
    const [totalElements, setTotalElements] = useState(0);
    const [filters, setFilters] = useState<PaymentFilters>(INITIAL_FILTERS);
    const [page, setPage] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await BillingService.findPayments(filters, page, PAGE_SIZE);
            setPayments(response.data.payments);
            setTotalElements(response.data.totalElements);
        } catch (loadError) {
            setPayments([]);
            setTotalElements(0);
            setError(billingErrorMessage(loadError, translations.payments.loadError));
        } finally {
            setLoading(false);
        }
    }, [filters, page, translations.payments.loadError]);

    useEffect(() => {
        load();
    }, [load]);

    const changeFilter = <K extends keyof PaymentFilters>(key: K, value: PaymentFilters[K]) => {
        setPage(0);
        setFilters((current) => ({...current, [key]: value}));
    };

    const openPayment = (payment: PaymentDto) => onOpenTab?.(paymentDetailsTab(identifierValue(payment.paymentId)));

    const lastPage = Math.max(0, Math.ceil(totalElements / PAGE_SIZE) - 1);
    const columns = [
        translations.payments.columns.payment,
        translations.payments.columns.priceQuote,
        translations.payments.columns.amount,
        translations.payments.columns.channel,
        translations.payments.columns.method,
        translations.payments.columns.status,
        translations.payments.columns.createdAt,
        translations.payments.columns.deadline,
        translations.payments.columns.paidAt,
    ];
    const filtersActive = Boolean(filters.status || filters.priceQuoteId.trim());

    return (
        <main className="pallet-page billing-page">
            <div className="pallet-shell pallet-shell-wide">
                <section className="pallet-header">
                    <div className="pallet-title">
                        <span className="pallet-title-icon"><AccountBalance /></span>
                        <div>
                            <Typography variant="h4">{translations.payments.title}</Typography>
                            <p>{translations.payments.subtitle}</p>
                        </div>
                    </div>
                    <div className="pallet-actions">
                        <IconButton aria-label={pl.common.refresh} title={pl.common.refresh} onClick={load}>
                            <Refresh fontSize="small" />
                        </IconButton>
                    </div>
                </section>

                {error ? <Alert severity="error">{error}</Alert> : null}

                <section className="pallet-panel">
                    <div className="pallet-filters">
                        <TextField select label={translations.payments.columns.status} size="small" value={filters.status}
                                   onChange={(event: React.ChangeEvent<HTMLSelectElement>) => changeFilter("status", event.target.value as PaymentStatus | "")}>
                            <MenuItem value="">{pl.common.all}</MenuItem>
                            {PAYMENT_STATUSES.map((status) => (
                                <MenuItem key={status} value={status}>{translations.paymentStatuses[status]}</MenuItem>
                            ))}
                        </TextField>
                        <TextField label={translations.payments.columns.priceQuote} size="small" value={filters.priceQuoteId}
                                   inputProps={{inputMode: "numeric"}}
                                   onChange={(event: React.ChangeEvent<HTMLInputElement>) => changeFilter("priceQuoteId", event.target.value.replace(/\D/g, ""))} />
                    </div>
                    <div className="pallet-table-wrap">
                        <table className="pallet-table billing-table">
                            <thead>
                                <tr>{columns.map((column) => <th key={column}>{column}</th>)}</tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr><td className="pallet-empty" colSpan={columns.length}>{pl.common.loading}</td></tr>
                                ) : payments.length ? payments.map((payment) => {
                                    const paymentId = identifierValue(payment.paymentId);
                                    return (
                                        <tr className="pallet-row" key={paymentId} tabIndex={0}
                                            aria-label={translations.payments.open.replace("{paymentId}", paymentId)}
                                            onClick={() => openPayment(payment)}
                                            onKeyDown={(event) => event.target === event.currentTarget
                                                && (event.key === "Enter" || event.key === " ") && openPayment(payment)}>
                                            <td className="pallet-code">#{paymentId}</td>
                                            <td className="pallet-code">{identifierValue(payment.priceQuoteId) || pl.common.dash}</td>
                                            <td className="billing-amount">{formatMoney(payment.amount, payment.currency)}</td>
                                            <td>{translations.channels[payment.channel]}</td>
                                            <td>{payment.method ? translations.methods[payment.method] : pl.common.dash}</td>
                                            <td><Chip color={paymentStatusColor(payment.status)} label={translations.paymentStatuses[payment.status]} size="small" /></td>
                                            <td className="billing-nowrap">{formatBillingDateTime(payment.createdAt)}</td>
                                            <td className="billing-nowrap">{formatBillingDateTime(payment.deadline)}</td>
                                            <td className="billing-nowrap">{formatBillingDateTime(payment.paidAt)}</td>
                                        </tr>
                                    );
                                }) : (
                                    <tr><td className="pallet-empty" colSpan={columns.length}>{filtersActive ? translations.common.noMatches : translations.payments.empty}</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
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
        </main>
    );
}

export default PaymentList;
