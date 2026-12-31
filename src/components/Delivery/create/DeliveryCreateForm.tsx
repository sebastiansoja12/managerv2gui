import React, {useState} from "react";
import {Alert, Button, Checkbox, DialogActions, DialogContent, FormControlLabel} from "components/ui";
import {Add, ArrowBack} from "components/ui/icons";
import {getBackendErrorMessage} from "../../../api/errorMessage";
import pl from "../../../i18n/translate";
import {pickupMethodLabel} from "../../Deliveries/deliveryLabels";
import DepartmentPicker from "../../Departments/DepartmentPicker";
import {deliveryMethodLabel} from "../deliveryLabels";
import {DeliveryKind, deliveryMethods, pickupMethods} from "../model/Delivery";
import {useDepartments} from "../useDepartments";
import {createDelivery, DeliveryForm, emptyDeliveryForm, isDeliveryFormComplete} from "./deliveryCreateModel";
import DeliveryEndpointFields from "./DeliveryEndpointFields";
import DeliveryTargetFields from "./DeliveryTargetFields";

type DeliveryCreateFormProps = {
    kind: DeliveryKind;
    onBack: () => void;
    onCreated: (deliveryId: string) => void;
};

function DeliveryCreateForm({kind, onBack, onCreated}: DeliveryCreateFormProps) {
    const departments = useDepartments();
    const [form, setForm] = useState<DeliveryForm>({...emptyDeliveryForm, kind});
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const overviewLabels = pl.deliveryOverview;
    const labels = overviewLabels.create;

    const change = (patch: Partial<DeliveryForm>) => {
        setForm((current) => ({...current, ...patch}));
        setError(null);
    };

    const submit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!isDeliveryFormComplete(form)) {
            setError(labels.required);
            return;
        }
        setError(null);
        setSubmitting(true);
        try {
            onCreated(await createDelivery(form));
        } catch (createError) {
            setError(getBackendErrorMessage(createError, labels.error));
            setSubmitting(false);
        }
    };

    return (
        <form noValidate aria-label={labels.title} onSubmit={submit}>
            <fieldset className="delivery-create-fields" disabled={submitting}>
                <DialogContent>
                    <DeliveryTargetFields value={form.target} typeLabel={labels.targetType}
                                          numberLabels={labels.trackingNumber}
                                          onChange={(target) => change({target})}/>
                    {kind === "NEW" ? <>
                        <DeliveryEndpointFields value={form.origin} departments={departments}
                                                methods={pickupMethods} methodLabel={pickupMethodLabel}
                                                labels={{
                                                    department: overviewLabels.originDepartment,
                                                    method: overviewLabels.originMethod,
                                                    pickupPoint: overviewLabels.originPickupPoint,
                                                }} onChange={(origin) => change({origin})}/>
                        <DeliveryEndpointFields value={form.destination} departments={departments}
                                                methods={deliveryMethods} methodLabel={deliveryMethodLabel}
                                                labels={{
                                                    department: overviewLabels.destinationDepartment,
                                                    method: overviewLabels.destinationMethod,
                                                    pickupPoint: overviewLabels.destinationPickupPoint,
                                                }} onChange={(destination) => change({destination})}/>
                    </> : <>
                        <DeliveryTargetFields value={form.source} typeLabel={labels.sourceType}
                                              numberLabels={labels.sourceNumber}
                                              onChange={(source) => change({source})}/>
                        <div className="delivery-create-grid">
                            <DepartmentPicker floating departments={departments}
                                              label={overviewLabels.destinationDepartment}
                                              placeholder={labels.destinationPlaceholder}
                                              value={form.destination.departmentId}
                                              onChange={(departmentId) => change({
                                                  destination: {...form.destination, departmentId}})}/>
                        </div>
                    </>}
                    <FormControlLabel label={labels.signatureRequired} control={
                        <Checkbox checked={form.signatureRequired}
                                  onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                                      change({signatureRequired: event.target.checked})}/>
                    }/>
                    {error && <Alert severity="error">{error}</Alert>}
                </DialogContent>
                <DialogActions>
                    <Button variant="text" startIcon={<ArrowBack/>} disabled={submitting} onClick={onBack}>
                        {labels.back}</Button>
                    <Button type="submit" variant="contained" startIcon={<Add/>} disabled={submitting}>
                        {submitting ? labels.submitting : labels.submit}</Button>
                </DialogActions>
            </fieldset>
        </form>
    );
}

export default DeliveryCreateForm;
