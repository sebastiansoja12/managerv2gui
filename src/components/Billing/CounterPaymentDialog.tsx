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
import {Amount, COUNTER_PAYMENT_METHODS, CounterPaymentMethod, CounterPaymentRequest} from "./model/Billing";

type CounterPaymentDialogProps = {
    open: boolean;
    amount: Amount | null;
    currency: string | null;
    submitting: boolean;
    error: string | null;
    onClose: () => void;
    onSubmit: (request: CounterPaymentRequest) => void;
};

function CounterPaymentDialog({open, amount, currency, submitting, error, onClose, onSubmit}: CounterPaymentDialogProps) {
    const translations = pl.billing.counterPayment;
    const [method, setMethod] = useState<CounterPaymentMethod>("CASH");

    useEffect(() => {
        if (open) {
            setMethod("CASH");
        }
    }, [open]);

    const submit = () => onSubmit({method, buyerTaxId: null});

    return createPortal(
        <Dialog open={open} onClose={() => !submitting && onClose()} fullWidth>
            <DialogTitle>{translations.title}</DialogTitle>
            <DialogContent>
                <DialogContentText>{translations.amount.replace("{amount}", formatMoney(amount, currency))}</DialogContentText>
                {error ? <Alert severity="error">{error}</Alert> : null}
                <div className="billing-dialog-form">
                    <TextField select label={translations.method} size="small" fullWidth value={method} disabled={submitting}
                               onChange={(event: React.ChangeEvent<HTMLSelectElement>) => setMethod(event.target.value as CounterPaymentMethod)}>
                        {COUNTER_PAYMENT_METHODS.map((counterMethod) => (
                            <MenuItem key={counterMethod} value={counterMethod}>{pl.billing.methods[counterMethod]}</MenuItem>
                        ))}
                    </TextField>
                </div>
            </DialogContent>
            <DialogActions>
                <Button variant="outlined" disabled={submitting} onClick={onClose}>{pl.common.cancel}</Button>
                <Button disabled={submitting} onClick={submit}>{translations.submit}</Button>
            </DialogActions>
        </Dialog>,
        document.body,
    );
}

export default CounterPaymentDialog;
