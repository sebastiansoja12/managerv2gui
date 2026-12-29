import React, {useEffect, useState} from "react";
import {Button, Checkbox, FormControlLabel, MenuItem, TextField} from "components/ui";
import {Close, Search} from "components/ui/icons";
import Department from "../../../class/depots/Department";
import pl from "../../../i18n/translate";
import DepartmentPicker from "../../Departments/DepartmentPicker";
import {deliveryAttemptResultLabel, deliveryMethodLabel, deliveryStatusLabel, deliveryStepStatusLabel,
    deliveryTargetTypeLabel} from "../deliveryLabels";
import {deliveryAttemptResults, DeliveryFilter, deliveryMethods, deliveryStatuses, deliveryStepStatuses,
    deliveryTargetTypes} from "../model/Delivery";
import {activeFilterCount, defaultDeliveryFilter} from "./deliveryListModel";

type DeliveryFiltersProps = {
    filter: DeliveryFilter;
    departments: Department[];
    onChange: (filter: DeliveryFilter) => void;
};

type FilterSelectProps<T extends string> = {
    label: string;
    value?: T;
    options: readonly T[];
    optionLabel: (value: T) => string;
    onSelect: (value?: T) => void;
};

const SEARCH_DELAY = 300;

function FilterSelect<T extends string>({label, value, options, optionLabel, onSelect}: FilterSelectProps<T>) {
    return (
        <TextField select size="small" label={label} value={value || ""}
                   onChange={(event: React.ChangeEvent<HTMLSelectElement>) =>
                       onSelect(options.find((option) => option === event.target.value))}>
            <MenuItem value="">{pl.deliveries.filters.all}</MenuItem>
            {options.map((option) => <MenuItem key={option} value={option}>{optionLabel(option)}</MenuItem>)}
        </TextField>
    );
}

function DeliveryFilters({filter, departments, onChange}: DeliveryFiltersProps) {
    const [text, setText] = useState(filter.text || "");
    const labels = pl.deliveries.filters;
    const ownLabels = pl.deliveryOverview.filters;
    const activeCount = activeFilterCount(filter);

    useEffect(() => {
        setText(filter.text || "");
    }, [filter.text]);

    useEffect(() => {
        if ((filter.text || "") === text.trim()) {
            return undefined;
        }
        const timer = window.setTimeout(() => onChange({...filter, text: text.trim() || undefined}), SEARCH_DELAY);
        return () => window.clearTimeout(timer);
    }, [filter, onChange, text]);

    const set = (patch: Partial<DeliveryFilter>) => onChange({...filter, ...patch});

    const toggle = (label: string, name: "hideCanceled" | "hideClosed" | "missingDestination") => (
        <FormControlLabel label={label} control={
            <Checkbox checked={Boolean(filter[name])}
                      onChange={(event: React.ChangeEvent<HTMLInputElement>) => set({[name]: event.target.checked})}/>
        }/>
    );

    return (
        <section className="deliveries-filters" aria-label={labels.title}>
            <div className="deliveries-filters-grid">
                <div className="deliveries-filters-search">
                    <Search/>
                    <TextField size="small" label={labels.text} value={text} placeholder={labels.textPlaceholder}
                               onChange={(event: React.ChangeEvent<HTMLInputElement>) => setText(event.target.value)}/>
                </div>
                <FilterSelect label={labels.deliveryStatus} value={filter.statuses?.[0]} options={deliveryStatuses}
                              optionLabel={deliveryStatusLabel}
                              onSelect={(value) => set({statuses: value && [value]})}/>
                <FilterSelect label={ownLabels.lastStep} value={filter.lastStepStatuses?.[0]}
                              options={deliveryStepStatuses} optionLabel={deliveryStepStatusLabel}
                              onSelect={(value) => set({lastStepStatuses: value && [value]})}/>
                <FilterSelect label={ownLabels.attemptResult} value={filter.attemptResults?.[0]}
                              options={deliveryAttemptResults} optionLabel={deliveryAttemptResultLabel}
                              onSelect={(value) => set({attemptResults: value && [value]})}/>
                <FilterSelect label={labels.targetType} value={filter.targetType} options={deliveryTargetTypes}
                              optionLabel={deliveryTargetTypeLabel} onSelect={(value) => set({targetType: value})}/>
                <FilterSelect label={labels.method} value={filter.method} options={deliveryMethods}
                              optionLabel={deliveryMethodLabel} onSelect={(value) => set({method: value})}/>
                <DepartmentPicker floating departments={departments} label={labels.department}
                                  placeholder={labels.all} value={filter.departmentId || ""}
                                  onChange={(value) => set({departmentId: value || undefined})}/>
                <DepartmentPicker floating departments={departments} label={ownLabels.currentDepartment}
                                  placeholder={labels.all} value={filter.currentDepartmentId || ""}
                                  onChange={(value) => set({currentDepartmentId: value || undefined})}/>
                <TextField size="small" type="date" label={labels.createdFrom} value={filter.createdFrom || ""}
                           onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                               set({createdFrom: event.target.value || undefined})}/>
                <TextField size="small" type="date" label={labels.createdTo} value={filter.createdTo || ""}
                           onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                               set({createdTo: event.target.value || undefined})}/>
            </div>
            <div className="deliveries-filters-footer">
                {toggle(labels.hideCanceled, "hideCanceled")}
                {toggle(labels.hideCompleted, "hideClosed")}
                {toggle(ownLabels.missingDestination, "missingDestination")}
                <span className="deliveries-filters-count">
                    {labels.active.replace("{count}", String(activeCount))}</span>
                <Button variant="outlined" size="small" startIcon={<Close/>} disabled={activeCount === 0}
                        onClick={() => {
                            setText("");
                            onChange(defaultDeliveryFilter);
                        }}>{labels.reset}</Button>
            </div>
        </section>
    );
}

export default DeliveryFilters;
