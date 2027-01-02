import React from "react";
import {Button, Checkbox, FormControlLabel, TextField} from "components/ui";
import {Close} from "components/ui/icons";
import Department from "../../../class/depots/Department";
import pl from "../../../i18n/translate";
import DepartmentPicker from "../../Departments/DepartmentPicker";
import {deliveryAttemptResultLabel, deliveryMethodLabel, deliveryStepStatusLabel,
    deliveryTargetTypeLabel} from "../deliveryLabels";
import {deliveryAttemptResults, DeliveryFilter, deliveryMethods, deliveryStepStatuses,
    deliveryTargetTypes} from "../model/Delivery";
import {activeFilterCount} from "./deliveryListModel";
import FilterSelect from "./FilterSelect";

type DeliveryFiltersProps = {
    filter: DeliveryFilter;
    defaultFilter: DeliveryFilter;
    departments: Department[];
    onChange: (filter: DeliveryFilter) => void;
};

function DeliveryFilters({filter, defaultFilter, departments, onChange}: DeliveryFiltersProps) {
    const labels = pl.deliveries.filters;
    const activeCount = activeFilterCount(filter, defaultFilter);

    const set = (patch: Partial<DeliveryFilter>) => onChange({...filter, ...patch});

    const toggle = (label: string, name: "hideCanceled" | "hideClosed" | "missingDestination") => (
        <FormControlLabel label={label} control={
            <Checkbox checked={Boolean(filter[name])}
                      onChange={(event: React.ChangeEvent<HTMLInputElement>) => set({[name]: event.target.checked})}/>
        }/>
    );

    return (
        <section className="delivery-filters" aria-label={labels.title}>
            <div className="delivery-filters-grid">
                <FilterSelect label={labels.lastStep} value={filter.lastStepStatuses?.[0]}
                              options={deliveryStepStatuses} optionLabel={deliveryStepStatusLabel}
                              onSelect={(value) => set({lastStepStatuses: value && [value]})}/>
                <FilterSelect label={labels.attemptResult} value={filter.attemptResults?.[0]}
                              options={deliveryAttemptResults} optionLabel={deliveryAttemptResultLabel}
                              onSelect={(value) => set({attemptResults: value && [value]})}/>
                <FilterSelect label={labels.targetType} value={filter.targetType} options={deliveryTargetTypes}
                              optionLabel={deliveryTargetTypeLabel} onSelect={(value) => set({targetType: value})}/>
                <FilterSelect label={labels.method} value={filter.method} options={deliveryMethods}
                              optionLabel={deliveryMethodLabel} onSelect={(value) => set({method: value})}/>
                <DepartmentPicker floating departments={departments} label={labels.department}
                                  placeholder={labels.all} value={filter.departmentId || ""}
                                  onChange={(value) => set({departmentId: value || undefined})}/>
                <DepartmentPicker floating departments={departments} label={labels.currentDepartment}
                                  placeholder={labels.all} value={filter.currentDepartmentId || ""}
                                  onChange={(value) => set({currentDepartmentId: value || undefined})}/>
                <TextField size="small" type="date" label={labels.createdFrom} value={filter.createdFrom || ""}
                           onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                               set({createdFrom: event.target.value || undefined})}/>
                <TextField size="small" type="date" label={labels.createdTo} value={filter.createdTo || ""}
                           onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                               set({createdTo: event.target.value || undefined})}/>
            </div>
            <div className="delivery-filters-footer">
                {toggle(labels.hideCanceled, "hideCanceled")}
                {toggle(labels.hideCompleted, "hideClosed")}
                {toggle(labels.missingDestination, "missingDestination")}
                <span>
                    {labels.active.replace("{count}", String(activeCount))}</span>
                <Button variant="outlined" size="small" startIcon={<Close/>} disabled={activeCount === 0}
                        onClick={() => onChange(defaultFilter)}>{labels.reset}</Button>
            </div>
        </section>
    );
}

export default DeliveryFilters;
