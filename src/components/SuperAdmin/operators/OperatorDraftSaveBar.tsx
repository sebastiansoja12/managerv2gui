import React from "react";
import {Refresh, Save} from "components/ui/icons";
import pl from "../../../i18n/translate";

type OperatorDraftSaveBarProps = {
    dirty: boolean;
    saving: boolean;
    validationErrors: string[];
    onReset: () => void;
};

function OperatorDraftSaveBar({dirty, saving, validationErrors, onReset}: OperatorDraftSaveBarProps) {
    const texts = pl.superAdmin.operatorData;
    if (!dirty && !saving) {
        return null;
    }

    return (
        <div aria-live="polite" className="super-admin-save-bar" role="region" aria-label={texts.unsaved}>
            <span className="super-admin-save-bar-message">
                <strong>{texts.unsaved}</strong>
                {validationErrors.length ? <small>{validationErrors.join(" ")}</small> : null}
            </span>
            <button className="super-admin-secondary-button super-admin-compact-button" disabled={saving} onClick={onReset} type="button">
                <Refresh fontSize="small" /><span>{texts.reset}</span>
            </button>
            <button className="super-admin-primary-button super-admin-compact-button" disabled={saving || validationErrors.length > 0} type="submit">
                <Save fontSize="small" /><span>{saving ? texts.saving : texts.save}</span>
            </button>
        </div>
    );
}

export default OperatorDraftSaveBar;
