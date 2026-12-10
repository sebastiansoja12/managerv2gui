import {problemCodeOf} from "../../api/problemCode";
import pl from "../../i18n/translate";
import {PalletMovementDto} from "./model/DepartmentMap";

export const isStaleStateRejection = (error: unknown) => {
    const code = problemCodeOf(error);
    return Boolean(code) && code !== "DEPARTMENT_MAP_INVALID";
};

export const formatMapDate = (value?: string | null) => {
    if (!value) {
        return pl.common.dash;
    }
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleString(pl.common.locale);
};

export const movementDescription = (movement: PalletMovementDto) => {
    const template = pl.departmentMap.movements[movement.movementType] || movement.movementType;
    return template
        .replace("{from}", movement.fromLocationCode || pl.common.dash)
        .replace("{to}", movement.toLocationCode || pl.common.dash);
};
