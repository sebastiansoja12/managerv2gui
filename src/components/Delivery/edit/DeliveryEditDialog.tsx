import React, {useState} from "react";
import {createPortal} from "react-dom";
import {Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle} from "components/ui";
import {getBackendErrorMessage} from "../../../api/errorMessage";
import pl from "../../../i18n/translate";

type DeliveryEditDialogProps = {
    title: string;
    complete?: boolean;
    save: () => Promise<unknown>;
    onClose: () => void;
    onSaved: () => void;
    children: React.ReactNode;
};

function DeliveryEditDialog({title, complete = true, save, onClose, onSaved, children}: DeliveryEditDialogProps) {
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const submit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!complete) {
            setError(pl.deliveryOverview.create.required);
            return;
        }
        setError(null);
        setSaving(true);
        try {
            await save();
            onSaved();
        } catch (saveError) {
            setError(getBackendErrorMessage(saveError, pl.deliveries.saveError));
            setSaving(false);
        }
    };

    // Closed only with its buttons, so a click outside does not discard the changes.
    return createPortal(
        <Dialog open aria-label={title}>
            <DialogTitle>{title}</DialogTitle>
            <form noValidate aria-label={title} onSubmit={submit}>
                <fieldset className="delivery-create-fields" disabled={saving}>
                    <DialogContent>
                        {children}
                        {error && <Alert severity="error">{error}</Alert>}
                    </DialogContent>
                    <DialogActions>
                        <Button variant="outlined" disabled={saving} onClick={onClose}>{pl.common.cancel}</Button>
                        <Button type="submit" variant="contained" disabled={saving}>{pl.deliveries.save}</Button>
                    </DialogActions>
                </fieldset>
            </form>
        </Dialog>,
        document.body,
    );
}

export default DeliveryEditDialog;
