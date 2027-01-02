import React, {FormEvent, useId} from "react";
import {Button, IconButton, TextField} from "components/ui";
import {Edit} from "components/ui/icons";
import pl from "../../i18n/translate";
import {IntakeSource} from "./model/ShipmentCollect";

const INTAKE_SOURCES: IntakeSource[] = ["COURIER", "DEPARTMENT"];

type IntakeSourceFieldProps = {
    source: IntakeSource;
    courierCode: string;
    courierConfirmed: boolean;
    disabled: boolean;
    onSourceChange: (source: IntakeSource) => void;
    onCourierCodeChange: (courierCode: string) => void;
    onCourierConfirmedChange: (confirmed: boolean) => void;
};

function IntakeSourceField({
    source,
    courierCode,
    courierConfirmed,
    disabled,
    onSourceChange,
    onCourierCodeChange,
    onCourierConfirmedChange,
}: IntakeSourceFieldProps) {
    const translations = pl.shipmentScanner.intake;
    const courierCodeId = useId();

    const confirmCourierCode = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (courierCode.trim()) {
            onCourierConfirmedChange(true);
        }
    };

    const renderCourier = () => courierConfirmed ? (
        <div className="shipment-intake-source-value">
            <span>{translations.courierCode}</span>
            <strong>{courierCode.trim()}</strong>
            <IconButton
                aria-label={translations.changeCourier}
                disabled={disabled}
                size="small"
                title={translations.changeCourier}
                onClick={() => onCourierConfirmedChange(false)}
            >
                <Edit fontSize="small" />
            </IconButton>
        </div>
    ) : (
        <form className="shipment-intake-source-value" onSubmit={confirmCourierCode}>
            <label htmlFor={courierCodeId}>{translations.courierCode}</label>
            <TextField
                autoComplete="off"
                disabled={disabled}
                id={courierCodeId}
                placeholder={translations.courierCodePlaceholder}
                required
                size="small"
                value={courierCode}
                onChange={(event: React.ChangeEvent<HTMLInputElement>) => onCourierCodeChange(event.target.value)}
            />
            <Button disabled={disabled || !courierCode.trim()} size="small" type="submit" variant="outlined">
                {translations.saveCourier}
            </Button>
        </form>
    );

    return (
        <div className="shipment-intake-source">
            {source === "COURIER" ? renderCourier() : (
                <div className="shipment-intake-source-value"><span>{translations.fromDepartment}</span></div>
            )}
            <div aria-label={translations.label} className="shipment-intake-source-options" role="group">
                {INTAKE_SOURCES.map((option) => (
                    <button
                        aria-pressed={source === option}
                        disabled={disabled}
                        key={option}
                        onClick={() => onSourceChange(option)}
                        type="button"
                    >
                        {translations.sources[option]}
                    </button>
                ))}
            </div>
        </div>
    );
}

export default IntakeSourceField;
