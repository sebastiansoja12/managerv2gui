import React, {useCallback, useEffect, useState} from "react";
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
    TextField,
    Typography,
} from "components/ui";
import {Add, Block, ContentCopy, Edit, LockOpen, Refresh, Storefront, VpnKey} from "components/ui/icons";
import BillingService from "../../hooks/BillingService";
import pl from "../../i18n/translate";
import {billingErrorMessage, customerStatusColor, formatBillingDate, identifierValue} from "./billingPresentation";
import {
    EMPTY_CUSTOMER_FORM,
    toCreateCustomerRequest,
    toCustomerForm,
    toUpdateCustomerRequest,
    validateCustomerForm,
} from "./billingCustomerForm";
import {BillingCustomerDto, BillingCustomerForm} from "./model/Billing";
import "../Pallets/styles/pallets.css";
import "./styles/billing.css";

type CustomerConfirmation = {
    customer: BillingCustomerDto;
    action: "block" | "unblock" | "apiKey";
};

function BillingCustomers() {
    const translations = pl.billing.customers;
    const [customers, setCustomers] = useState<BillingCustomerDto[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [editedCustomer, setEditedCustomer] = useState<BillingCustomerDto | null>(null);
    const [formOpen, setFormOpen] = useState(false);
    const [form, setForm] = useState<BillingCustomerForm>(EMPTY_CUSTOMER_FORM);
    const [formErrors, setFormErrors] = useState<string[]>([]);
    const [saving, setSaving] = useState(false);
    const [confirmation, setConfirmation] = useState<CustomerConfirmation | null>(null);
    const [generatedApiKey, setGeneratedApiKey] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            setCustomers((await BillingService.findCustomers()).data);
        } catch (loadError) {
            setCustomers([]);
            setError(billingErrorMessage(loadError, translations.loadError));
        } finally {
            setLoading(false);
        }
    }, [translations.loadError]);

    useEffect(() => {
        load();
    }, [load]);

    const openForm = (customer: BillingCustomerDto | null) => {
        setEditedCustomer(customer);
        setForm(customer ? toCustomerForm(customer) : EMPTY_CUSTOMER_FORM);
        setFormErrors([]);
        setFormOpen(true);
    };

    const changeForm = (field: keyof BillingCustomerForm, value: string) => setForm((current) => ({...current, [field]: value}));

    const saveCustomer = async () => {
        const errors = validateCustomerForm(form, editedCustomer === null);
        setFormErrors(errors);
        if (errors.length) {
            return;
        }
        setSaving(true);
        try {
            if (editedCustomer) {
                await BillingService.updateCustomer(identifierValue(editedCustomer.billingCustomerId), toUpdateCustomerRequest(form));
            } else {
                await BillingService.createCustomer(toCreateCustomerRequest(form));
            }
            setFormOpen(false);
            await load();
        } catch (saveError) {
            setFormErrors([billingErrorMessage(saveError, translations.saveError)]);
        } finally {
            setSaving(false);
        }
    };

    const confirm = async () => {
        if (!confirmation) {
            return;
        }
        const billingCustomerId = identifierValue(confirmation.customer.billingCustomerId);
        setSaving(true);
        setError(null);
        try {
            if (confirmation.action === "apiKey") {
                setGeneratedApiKey((await BillingService.regenerateCustomerApiKey(billingCustomerId)).data.apiKey);
                setCopied(false);
            } else if (confirmation.action === "block") {
                await BillingService.blockCustomer(billingCustomerId);
            } else {
                await BillingService.unblockCustomer(billingCustomerId);
            }
            setConfirmation(null);
            await load();
        } catch (actionError) {
            setConfirmation(null);
            setError(billingErrorMessage(actionError, translations.actionError));
        } finally {
            setSaving(false);
        }
    };

    const copyApiKey = async () => {
        if (!generatedApiKey) {
            return;
        }
        try {
            await navigator.clipboard.writeText(generatedApiKey);
            setCopied(true);
        } catch {
            setError(pl.common.copyError);
        }
    };

    const columns = [
        translations.columns.companyName,
        translations.columns.taxId,
        translations.columns.invoiceEmail,
        translations.columns.address,
        translations.columns.status,
        translations.columns.createdAt,
        pl.common.actions,
    ];
    const textField = (field: keyof BillingCustomerForm, label: string, disabled = false) => (
        <TextField label={label} size="small" fullWidth value={form[field]} disabled={disabled || saving}
                   onChange={(event: React.ChangeEvent<HTMLInputElement>) => changeForm(field, event.target.value)} />
    );
    const confirmationText = confirmation ? translations.confirmations[confirmation.action]
        .replace("{companyName}", confirmation.customer.companyName) : "";

    return (
        <main className="pallet-page billing-page">
            <div className="pallet-shell pallet-shell-wide">
                <section className="pallet-header">
                    <div className="pallet-title">
                        <span className="pallet-title-icon"><Storefront /></span>
                        <div>
                            <Typography variant="h4">{translations.title}</Typography>
                            <p>{translations.subtitle}</p>
                        </div>
                    </div>
                    <div className="pallet-actions">
                        <Button startIcon={<Add fontSize="small" />} onClick={() => openForm(null)}>{translations.add}</Button>
                        <IconButton aria-label={pl.common.refresh} title={pl.common.refresh} onClick={load}>
                            <Refresh fontSize="small" />
                        </IconButton>
                    </div>
                </section>

                {error ? <Alert severity="error">{error}</Alert> : null}

                <section className="pallet-panel">
                    <div className="pallet-table-wrap">
                        <table className="pallet-table billing-table">
                            <thead>
                                <tr>{columns.map((column) => <th key={column}>{column}</th>)}</tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr><td className="pallet-empty" colSpan={columns.length}>{pl.common.loading}</td></tr>
                                ) : customers.length ? customers.map((customer) => {
                                    const billingCustomerId = identifierValue(customer.billingCustomerId);
                                    const blocked = customer.status === "BLOCKED";
                                    return (
                                        <tr key={billingCustomerId}>
                                            <td>{customer.companyName}</td>
                                            <td className="pallet-code">{customer.taxId}</td>
                                            <td>{customer.invoiceEmail}</td>
                                            <td>{[customer.street, customer.postalCode, customer.city, customer.countryCode].filter(Boolean).join(", ") || pl.common.dash}</td>
                                            <td><Chip size="small" color={customerStatusColor(customer.status)} label={pl.billing.customerStatuses[customer.status]} /></td>
                                            <td className="billing-nowrap">{formatBillingDate(customer.createdAt)}</td>
                                            <td className="pallet-actions-cell">
                                                <span className="billing-actions">
                                                    <IconButton aria-label={translations.edit.replace("{companyName}", customer.companyName)}
                                                                title={pl.common.edit} onClick={() => openForm(customer)}>
                                                        <Edit fontSize="small" />
                                                    </IconButton>
                                                    <IconButton aria-label={translations.regenerateApiKey.replace("{companyName}", customer.companyName)}
                                                                title={translations.regenerateApiKeyShort} disabled={blocked}
                                                                onClick={() => setConfirmation({customer, action: "apiKey"})}>
                                                        <VpnKey fontSize="small" />
                                                    </IconButton>
                                                    <IconButton aria-label={(blocked ? translations.unblock : translations.block).replace("{companyName}", customer.companyName)}
                                                                title={blocked ? translations.unblockShort : translations.blockShort}
                                                                onClick={() => setConfirmation({customer, action: blocked ? "unblock" : "block"})}>
                                                        {blocked ? <LockOpen fontSize="small" /> : <Block fontSize="small" />}
                                                    </IconButton>
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                }) : (
                                    <tr><td className="pallet-empty" colSpan={columns.length}>{translations.empty}</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>

            <Dialog open={formOpen} onClose={() => !saving && setFormOpen(false)} fullWidth>
                <DialogTitle>{editedCustomer ? translations.editTitle : translations.addTitle}</DialogTitle>
                <DialogContent>
                    {formErrors.length ? (
                        <Alert severity="error">
                            <ul className="billing-validation">{formErrors.map((formError) => <li key={formError}>{formError}</li>)}</ul>
                        </Alert>
                    ) : null}
                    <div className="billing-dialog-form">
                        {textField("companyName", translations.columns.companyName)}
                        {textField("taxId", translations.columns.taxId, editedCustomer !== null)}
                        {textField("invoiceEmail", translations.columns.invoiceEmail)}
                        {textField("street", translations.fields.street)}
                        {textField("postalCode", translations.fields.postalCode)}
                        {textField("city", translations.fields.city)}
                        {textField("countryCode", translations.fields.countryCode)}
                    </div>
                </DialogContent>
                <DialogActions>
                    <Button variant="outlined" disabled={saving} onClick={() => setFormOpen(false)}>{pl.common.cancel}</Button>
                    <Button disabled={saving} onClick={saveCustomer}>{pl.common.saveChanges}</Button>
                </DialogActions>
            </Dialog>

            <Dialog open={confirmation !== null} onClose={() => !saving && setConfirmation(null)}>
                <DialogTitle>{pl.billing.common.confirm}</DialogTitle>
                <DialogContent><DialogContentText>{confirmationText}</DialogContentText></DialogContent>
                <DialogActions>
                    <Button variant="outlined" disabled={saving} onClick={() => setConfirmation(null)}>{pl.common.cancel}</Button>
                    <Button disabled={saving} onClick={confirm}>{pl.billing.common.confirm}</Button>
                </DialogActions>
            </Dialog>

            <Dialog open={generatedApiKey !== null} onClose={() => setGeneratedApiKey(null)} fullWidth>
                <DialogTitle>{translations.apiKeyTitle}</DialogTitle>
                <DialogContent>
                    <Alert severity="warning">{translations.apiKeyOnce}</Alert>
                    <code className="billing-api-key">{generatedApiKey}</code>
                    {copied ? <Alert severity="success">{translations.apiKeyCopied}</Alert> : null}
                </DialogContent>
                <DialogActions>
                    <Button variant="outlined" startIcon={<ContentCopy fontSize="small" />} onClick={copyApiKey}>{translations.copyApiKey}</Button>
                    <Button onClick={() => setGeneratedApiKey(null)}>{pl.common.close}</Button>
                </DialogActions>
            </Dialog>
        </main>
    );
}

export default BillingCustomers;
