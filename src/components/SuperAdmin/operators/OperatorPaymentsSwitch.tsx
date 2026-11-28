import React, {useEffect, useState} from "react";
import {Alert, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, Switch} from "components/ui";
import {getBackendErrorMessage} from "../../../api/errorMessage";
import OperatorAdministrationService from "../../../hooks/OperatorAdministrationService";
import pl from "../../../i18n/translate";
import OperatorSectionHeader from "./OperatorSectionHeader";
import "../styles/operator-payments.css";

type OperatorPaymentsSwitchProps = {
    operatorId: string;
};

function OperatorPaymentsSwitch({operatorId}: OperatorPaymentsSwitchProps) {
    const texts = pl.billing.operatorPayments;
    const [paymentsEnabled, setPaymentsEnabled] = useState<boolean | null>(null);
    const [requestedState, setRequestedState] = useState<boolean | null>(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    useEffect(() => {
        let active = true;
        setPaymentsEnabled(null);
        setError(null);
        setNotice(null);
        OperatorAdministrationService.getShipmentSettings(operatorId)
            .then((configuration) => {
                if (active) {
                    setPaymentsEnabled(Boolean(configuration.paymentConfiguration?.paymentsEnabled));
                }
            })
            .catch((loadError) => {
                if (active) {
                    setError(getBackendErrorMessage(loadError, texts.loadError));
                }
            });
        return () => {
            active = false;
        };
    }, [operatorId, texts.loadError]);

    const confirm = async () => {
        if (requestedState === null) {
            return;
        }
        setSaving(true);
        setError(null);
        setNotice(null);
        try {
            const configuration = await OperatorAdministrationService.changePayments(operatorId, requestedState);
            setPaymentsEnabled(Boolean(configuration.paymentConfiguration?.paymentsEnabled));
            setNotice(requestedState ? texts.enabledNotice : texts.disabledNotice);
            setRequestedState(null);
        } catch (saveError) {
            setError(getBackendErrorMessage(saveError, texts.saveError));
            setRequestedState(null);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="super-admin-configuration-workspace super-admin-operator-payments">
            <OperatorSectionHeader subtitle={texts.description} title={texts.title} />
            {error ? <Alert severity="error">{error}</Alert> : null}
            {notice ? <Alert severity="success">{notice}</Alert> : null}
            <label className="super-admin-operator-payments-toggle">
                <Switch
                    aria-label={texts.toggle}
                    checked={Boolean(paymentsEnabled)}
                    disabled={paymentsEnabled === null || saving}
                    onChange={(event: React.ChangeEvent<HTMLInputElement>) => setRequestedState(event.target.checked)}
                />
                <span>{paymentsEnabled === null ? pl.common.loading : paymentsEnabled ? texts.enabled : texts.disabled}</span>
            </label>
            <Dialog open={requestedState !== null} onClose={() => !saving && setRequestedState(null)}>
                <DialogTitle>{requestedState ? texts.enableTitle : texts.disableTitle}</DialogTitle>
                <DialogContent>
                    <DialogContentText>{requestedState ? texts.enableQuestion : texts.disableQuestion}</DialogContentText>
                </DialogContent>
                <DialogActions>
                    <button className="super-admin-secondary-button" type="button" disabled={saving} onClick={() => setRequestedState(null)}>
                        {pl.common.cancel}
                    </button>
                    <button className="super-admin-primary-button" type="button" disabled={saving} onClick={confirm}>
                        {pl.billing.common.confirm}
                    </button>
                </DialogActions>
            </Dialog>
        </div>
    );
}

export default OperatorPaymentsSwitch;
