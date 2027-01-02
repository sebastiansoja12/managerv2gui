import React from "react";
import {Button, TextField} from "components/ui";
import {Close} from "components/ui/icons";
import Department from "../../../class/depots/Department";
import pl from "../../../i18n/translate";
import {CourierDto} from "../../Couriers/dto/CourierDto";
import DepartmentPicker from "../../Departments/DepartmentPicker";
import {deliveryTargetTypeLabel} from "../deliveryLabels";
import {courierName, courierSupplierId, findCourier} from "../deliveryPeople";
import FilterSelect from "../list/FilterSelect";
import {CourierIntakeFilter} from "../model/CourierIntake";
import {deliveryTargetTypes} from "../model/Delivery";

type CourierIntakeFiltersProps = {
    filter: CourierIntakeFilter;
    couriers: CourierDto[];
    departments: Department[];
    onChange: (filter: CourierIntakeFilter) => void;
};

function CourierIntakeFilters({filter, couriers, departments, onChange}: CourierIntakeFiltersProps) {
    const labels = pl.deliveries.filters;
    const supplierIds = couriers.map(courierSupplierId).filter((id): id is string => id !== null);

    const courierLabel = (supplierId: string) => {
        const courier = findCourier(couriers, supplierId);
        return courier ? courierName(courier) : supplierId;
    };

    const set = (patch: Partial<CourierIntakeFilter>) => onChange({...filter, ...patch});

    return (
        <section className="delivery-filters" aria-label={labels.title}>
            <div className="delivery-filters-grid">
                <FilterSelect label={pl.deliveries.courierLabel} value={filter.supplierId} options={supplierIds}
                              optionLabel={courierLabel} onSelect={(value) => set({supplierId: value})}/>
                <DepartmentPicker floating departments={departments} label={labels.department}
                                  placeholder={labels.all} value={filter.departmentId || ""}
                                  onChange={(value) => set({departmentId: value || undefined})}/>
                <FilterSelect label={pl.deliveries.intakes.type} value={filter.targetType}
                              options={deliveryTargetTypes} optionLabel={deliveryTargetTypeLabel}
                              onSelect={(value) => set({targetType: value})}/>
                <TextField size="small" type="date" label={pl.deliveries.intakes.broughtFrom}
                           value={filter.broughtFrom || ""} max={filter.broughtTo}
                           onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                               set({broughtFrom: event.target.value || undefined})}/>
                <TextField size="small" type="date" label={pl.deliveries.intakes.broughtTo}
                           value={filter.broughtTo || ""} min={filter.broughtFrom}
                           onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                               set({broughtTo: event.target.value || undefined})}/>
            </div>
            <div className="delivery-filters-footer">
                <Button variant="outlined" size="small" startIcon={<Close/>}
                        disabled={Object.values(filter).every((value) => !value)}
                        onClick={() => onChange({})}>{labels.reset}</Button>
            </div>
        </section>
    );
}

export default CourierIntakeFilters;
