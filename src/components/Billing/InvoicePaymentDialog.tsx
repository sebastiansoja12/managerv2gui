import React, {useEffect, useState} from "react";
import {createPortal} from "react-dom";
import {
    Alert,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogContentText,
    DialogTitle,
    MenuItem,
    TextField,
} from "components/ui";
import pl from "../../i18n/translate";
import {formatMoney} from "./billingPresentation";
import {fromDateTimeLocal, toDateTimeLocal} from "./manualInvoiceForm";
import {
    Amount,
    InvoicePaymentRequest,
    MANUAL_PAYMENT_METHODS,
    ManualPaymentMethod,
    PaymentMethod,
} from "./model/Billing";

type InvoicePaymentDialogProps = {
    open: boolean;
    editing: boolean;
    amount: Amount | null;
    currency: string | null;
    initialMethod: PaymentMethod | null;
    initialPaidAt: string | null;
    submitting: boolean;
    error: string | null;
    onClose: () => void;
    onSubmit: (request: InvoicePaymentRequest) => void;
};

const isManualMethod = (method: PaymentMethod | null): method is ManualPaymentMethod => (
    MANUAL_PAYMENT_METHODS as readonly string[]
).includes(method || "");

function InvoicePaymentDialog({
    open, editing, amount, currency, initialMethod, initialPaidAt, submitting, error, onClose, onSubmit,
}: InvoicePaymentDialogProps) {
    const translations = pl.billing.invoicePayment;
    const [method, setMethod] = useState<ManualPaymentMethod>("BANK_TRANSFER");
    const [paidAt, setPaidAt] = useState(toDateTimeLocal(null));
    const [validationError, setValidationError] = useState<string | null>(null);

    useEffect(() => {
        if (open) {
            setMethod(isManualMethod(initialMethod) ? initialMethod : "BANK_TRANSFER");
            setPaidAt(toDateTimeLocal(initialPaidAt));
            setValidationError(null);
        }
    }, [initialMethod, initialPaidAt, open]);

    const submit = () => {
        if (!paidAt || new Date(paidAt).getTime() > Date.now()) {
            setValidationError(translations.paidAtInvalid);
            return;
        }
        onSubmit({method, paidAt: fromDateTimeLocal(paidAt)});
    };

    return createPortal(
        <Dialog open={open} onClose={() => !submitting && onClose()} fullWidth>
            <DialogTitle>{editing ? translations.editTitle : translations.recordTitle}</DialogTitle>
            <DialogContent>
                <DialogContentText>{translations.amount.replace("{amount}", formatMoney(amount, currency))}</DialogContentText>
                {validationError || error ? <Alert severity="error">{validationError || error}</Alert> : null}
                <div className="billing-dialog-form">
                    <TextField select label={pl.billing.counterPayment.method} size="small" fullWidth value={method} disabled={submitting}
                               onChange={(event: React.ChangeEvent<HTMLSelectElement>) => setMethod(event.target.value as ManualPaymentMethod)}>
                        {MANUAL_PAYMENT_METHODS.map((manualMethod) => (
                            <MenuItem key={manualMethod} value={manualMethod}>{pl.billing.methods[manualMethod]}</MenuItem>
                        ))}
                    </TextField>
                    <TextField label={translations.paidAt} type="datetime-local" size="small" fullWidth disabled={submitting}
                               value={paidAt}
                               onChange={(event: React.ChangeEvent<HTMLInputElement>) => setPaidAt(event.target.value)} />
                </div>
            </DialogContent>
            <DialogActions>
                <Button variant="outlined" disabled={submitting} onClick={onClose}>{pl.common.cancel}</Button>
                <Button disabled={submitting} onClick={submit}>{pl.common.saveChanges}</Button>
            </DialogActions>
        </Dialog>,
        document.body,
    );
}

export default InvoicePaymentDialog;
