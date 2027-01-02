import React from "react";
import {MenuItem, TextField} from "components/ui";
import pl from "../../../i18n/translate";

type FilterSelectProps<T extends string> = {
    label: string;
    value?: T;
    options: readonly T[];
    optionLabel: (value: T) => string;
    onSelect: (value?: T) => void;
};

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

export default FilterSelect;
