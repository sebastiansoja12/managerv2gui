import React, {useEffect, useState} from "react";
import {createPortal} from "react-dom";
import {
    Alert,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    IconButton,
    MenuItem,
    TextField,
    Typography,
} from "components/ui";
import {Add, DeleteOutline} from "components/ui/icons";
import BillingService from "../../hooks/BillingService";
import pl from "../../i18n/translate";
import {billingErrorMessage, formatMoney, identifierValue} from "./billingPresentation";
import {
    emptyInvoiceForm,
    emptyInvoiceLine,
    fillBuyerFromCustomer,
    formTotals,
    lineTotals,
    toInvoiceForm,
    toInvoiceRequest,
    validateInvoiceForm,
} from "./manualInvoiceForm";
import {BillingCustomerDto, InvoiceDto, ManualInvoiceForm, ManualInvoiceLineForm} from "./model/Billing";

const CURRENCIES = ["PLN", "EUR", "USD", "GBP", "CZK"];

type InvoiceEditorDialogProps = {
    open: boolean;
    invoice: InvoiceDto | null;
    onClose: () => void;
    onSaved: (invoice: InvoiceDto) => void;
};

type BuyerField = "buyerName" | "buyerTaxId" | "buyerStreet" | "buyerPostalCode" | "buyerCity" | "buyerCountryCode" | "buyerEmail";

function InvoiceEditorDialog({open, invoice, onClose, onSaved}: InvoiceEditorDialogProps) {
    const translations = pl.billing.invoiceEditor;
    const [form, setForm] = useState<ManualInvoiceForm>(emptyInvoiceForm);
    const [customers, setCustomers] = useState<BillingCustomerDto[]>([]);
    const [customerId, setCustomerId] = useState("");
    const [errors, setErrors] = useState<string[]>([]);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!open) {
            return;
        }
        setForm(invoice ? toInvoiceForm(invoice) : emptyInvoiceForm());
        setCustomerId("");
        setErrors([]);
        BillingService.findCustomers()
            .then((response) => setCustomers(response.data.filter((customer) => customer.status === "ACTIVE")))
            .catch(() => setCustomers([]));
    }, [invoice, open]);

    const update = (changes: Partial<ManualInvoiceForm>) => setForm((current) => ({...current, ...changes}));

    const updateLine = (index: number, changes: Partial<ManualInvoiceLineForm>) => setForm((current) => ({
        ...current,
        lines: current.lines.map((line, lineIndex) => (lineIndex === index ? {...line, ...changes} : line)),
    }));

    const selectCustomer = (selectedId: string) => {
        setCustomerId(selectedId);
        const customer = customers.find((candidate) => identifierValue(candidate.billingCustomerId) === selectedId);
        if (customer) {
            setForm((current) => fillBuyerFromCustomer(current, customer));
        }
    };

    const save = async () => {
        const validationErrors = validateInvoiceForm(form);
        setErrors(validationErrors);
        if (validationErrors.length) {
            return;
        }
        setSaving(true);
        try {
            const request = toInvoiceRequest(form);
            const response = invoice
                ? await BillingService.updateInvoiceDraft(identifierValue(invoice.invoiceId), request)
                : await BillingService.createInvoiceDraft(request);
            onSaved(response.data);
        } catch (error) {
            setErrors([billingErrorMessage(error, translations.saveError)]);
        } finally {
            setSaving(false);
        }
    };

    const buyerField = (field: BuyerField, label: string, required = false) => (
        <TextField label={label} size="small" fullWidth required={required} disabled={saving} value={form[field]}
                   onChange={(event: React.ChangeEvent<HTMLInputElement>) => update({[field]: event.target.value})} />
    );

    const totals = formTotals(form);

    return createPortal(
        <Dialog open={open} onClose={() => !saving && onClose()} fullWidth maxWidth="lg">
            <DialogTitle>{invoice ? translations.editTitle : translations.createTitle}</DialogTitle>
            <DialogContent>
                {errors.length ? (
                    <Alert severity="error">
                        <ul className="billing-validation">{errors.map((error) => <li key={error}>{error}</li>)}</ul>
                    </Alert>
                ) : null}

                <Typography variant="h6">{translations.buyer}</Typography>
                {customers.length ? (
                    <div className="billing-form-grid">
                        <TextField select label={translations.customer} size="small" fullWidth value={customerId} disabled={saving}
                                   onChange={(event: React.ChangeEvent<HTMLSelectElement>) => selectCustomer(event.target.value)}>
                            <MenuItem value="">{translations.manualBuyer}</MenuItem>
                            {customers.map((customer) => (
                                <MenuItem key={identifierValue(customer.billingCustomerId)} value={identifierValue(customer.billingCustomerId)}>
                                    {`${customer.companyName} (${customer.taxId})`}
                                </MenuItem>
                            ))}
                        </TextField>
                    </div>
                ) : null}
                <div className="billing-form-grid">
                    {buyerField("buyerName", translations.fields.buyerName, true)}
                    {buyerField("buyerTaxId", translations.fields.buyerTaxId)}
                    {buyerField("buyerEmail", translations.fields.buyerEmail)}
                    {buyerField("buyerStreet", pl.billing.customers.fields.street)}
                    {buyerField("buyerPostalCode", pl.billing.customers.fields.postalCode)}
                    {buyerField("buyerCity", pl.billing.customers.fields.city)}
                    {buyerField("buyerCountryCode", pl.billing.customers.fields.countryCode)}
                </div>

                <Typography variant="h6">{translations.terms}</Typography>
                <div className="billing-form-grid">
                    <TextField label={translations.fields.saleDate} type="date" size="small" required disabled={saving}
                               value={form.saleDate}
                               onChange={(event: React.ChangeEvent<HTMLInputElement>) => update({saleDate: event.target.value})} />
                    <TextField label={translations.fields.paymentDueDate} type="date" size="small" disabled={saving}
                               value={form.paymentDueDate}
                               helperText={translations.paymentDueDateHint}
                               onChange={(event: React.ChangeEvent<HTMLInputElement>) => update({paymentDueDate: event.target.value})} />
                    <TextField select label={translations.fields.currency} size="small" disabled={saving} value={form.currency}
                               onChange={(event: React.ChangeEvent<HTMLSelectElement>) => update({currency: event.target.value})}>
                        {(CURRENCIES.includes(form.currency) ? CURRENCIES : [form.currency, ...CURRENCIES]).map((currency) => (
                            <MenuItem key={currency} value={currency}>{currency}</MenuItem>
                        ))}
                    </TextField>
                </div>

                <div className="billing-section-header">
                    <Typography variant="h6">{pl.billing.invoiceDetails.lines}</Typography>
                    <Button variant="outlined" startIcon={<Add fontSize="small" />} disabled={saving}
                            onClick={() => update({lines: [...form.lines, emptyInvoiceLine()]})}>
                        {translations.addLine}
                    </Button>
                </div>
                <div className="pallet-table-wrap">
                    <table className="pallet-table billing-table">
                        <thead>
                            <tr>
                                <th>{pl.billing.invoiceDetails.description}</th>
                                <th>{pl.billing.invoices.columns.net}</th>
                                <th>{pl.billing.invoiceDetails.vatRate}</th>
                                <th>{pl.billing.invoices.columns.vat}</th>
                                <th>{pl.billing.invoices.columns.gross}</th>
                                <th aria-label={translations.removeLine} />
                            </tr>
                        </thead>
                        <tbody>
                            {form.lines.map((line, index) => {
                                const lineTotal = lineTotals(line);
                                const row = String(index + 1);
                                return (
                                    <tr key={index}>
                                        <td>
                                            <TextField size="small" fullWidth disabled={saving} value={line.description}
                                                       inputProps={{"aria-label": translations.lineDescription.replace("{row}", row)}}
                                                       onChange={(event: React.ChangeEvent<HTMLInputElement>) => updateLine(index, {description: event.target.value})} />
                                        </td>
                                        <td>
                                            <TextField size="small" disabled={saving} value={line.net}
                                                       inputProps={{inputMode: "decimal", "aria-label": translations.lineNet.replace("{row}", row)}}
                                                       onChange={(event: React.ChangeEvent<HTMLInputElement>) => updateLine(index, {net: event.target.value})} />
                                        </td>
                                        <td>
                                            <TextField size="small" disabled={saving} value={line.vatPercent}
                                                       inputProps={{inputMode: "decimal", "aria-label": translations.lineVat.replace("{row}", row)}}
                                                       onChange={(event: React.ChangeEvent<HTMLInputElement>) => updateLine(index, {vatPercent: event.target.value})} />
                                        </td>
                                        <td className="billing-amount">{formatMoney(lineTotal.vat, form.currency)}</td>
                                        <td className="billing-amount">{formatMoney(lineTotal.gross, form.currency)}</td>
                                        <td className="pallet-actions-cell">
                                            <IconButton aria-label={`${translations.removeLine} ${row}`} title={translations.removeLine}
                                                        disabled={saving || form.lines.length === 1}
                                                        onClick={() => update({lines: form.lines.filter((_, lineIndex) => lineIndex !== index)})}>
                                                <DeleteOutline fontSize="small" />
                                            </IconButton>
                                        </td>
                                    </tr>
                                );
                            })}
                            <tr className="billing-total-row">
                                <td>{pl.billing.invoiceDetails.total}</td>
                                <td className="billing-amount">{formatMoney(totals.net, form.currency)}</td>
                                <td />
                                <td className="billing-amount">{formatMoney(totals.vat, form.currency)}</td>
                                <td className="billing-amount">{formatMoney(totals.gross, form.currency)}</td>
                                <td />
                            </tr>
                        </tbody>
                    </table>
                </div>
            </DialogContent>
            <DialogActions>
                <Button variant="outlined" disabled={saving} onClick={onClose}>{pl.common.cancel}</Button>
                <Button disabled={saving} onClick={save}>{translations.saveDraft}</Button>
            </DialogActions>
        </Dialog>,
        document.body,
    );
}

export default InvoiceEditorDialog;
