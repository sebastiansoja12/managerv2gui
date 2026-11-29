import React, {useEffect, useState} from "react";
import {Alert, Select} from "components/ui";
import {Save, TuneOutlined} from "components/ui/icons";
import {getBackendErrorMessage} from "../../../api/errorMessage";
import PlatformSystemService from "../../../hooks/PlatformSystemService";
import pl from "../../../i18n/translate";
import {SystemVariable} from "./model/SystemStatus";

const formatDateTime = (value?: string | null) => {
    if (!value) {
        return "";
    }
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleString(pl.common.locale);
};

function SystemVariablesPanel() {
    const texts = pl.superAdmin.systemVariables;
    const [variables, setVariables] = useState<SystemVariable[]>([]);
    const [drafts, setDrafts] = useState<Record<string, string>>({});
    const [loading, setLoading] = useState(true);
    const [savingKey, setSavingKey] = useState<string | null>(null);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    useEffect(() => {
        PlatformSystemService.getVariables()
            .then(setVariables)
            .catch((requestError) => setError(getBackendErrorMessage(requestError, texts.loadError)))
            .finally(() => setLoading(false));
    }, [texts.loadError]);

    const valueLabel = (value: string) => texts.values[value] || value;

    const changeDraft = (key: string, value: string) => {
        setDrafts((current) => ({...current, [key]: value}));
        setNotice("");
    };

    const save = (variable: SystemVariable) => {
        const value = drafts[variable.key] ?? variable.value;
        setSavingKey(variable.key);
        setError("");
        setNotice("");
        PlatformSystemService.updateVariable(variable.key, {value})
            .then((saved) => {
                setVariables((current) => current.map((item) => (item.key === saved.key ? saved : item)));
                setDrafts(({[saved.key]: _ignored, ...rest}) => rest);
                setNotice(texts.saved.replace("{key}", saved.key).replace("{value}", valueLabel(saved.value)));
            })
            .catch((requestError) => setError(getBackendErrorMessage(requestError, texts.saveError)))
            .finally(() => setSavingKey(null));
    };

    return (
        <section className="super-admin-module-section">
            <div className="super-admin-module-heading">
                <span className="super-admin-kicker">{pl.superAdmin.layout.kicker}</span>
                <h2>{texts.title}</h2>
                <p>{texts.subtitle}</p>
            </div>

            {error ? <Alert severity="error">{error}</Alert> : null}
            {notice ? <Alert severity="success">{notice}</Alert> : null}
            {!loading && !variables.length && !error ? <p className="super-admin-form-hint">{texts.empty}</p> : null}

            {variables.map((variable) => {
                const draft = drafts[variable.key] ?? variable.value;
                const saving = savingKey === variable.key;
                return (
                    <article className="super-admin-maintenance-card super-admin-system-variable" key={variable.key}>
                        <span className="super-admin-maintenance-icon"><TuneOutlined /></span>
                        <div>
                            <span className="super-admin-access-card-label">{variable.key}</span>
                            <strong>{valueLabel(variable.value)}</strong>
                            <p>{texts.descriptions[variable.key] || variable.description}</p>
                            <small>
                                {variable.overridden && variable.updatedBy
                                    ? texts.updatedBy.replace("{user}", `@${variable.updatedBy}`).replace("{time}", formatDateTime(variable.updatedAt))
                                    : texts.usingDefault}
                                {" · "}
                                {texts.defaultValue.replace("{value}", valueLabel(variable.defaultValue))}
                            </small>
                        </div>
                        <div className="super-admin-system-variable-actions">
                            <label className="super-admin-job-field">
                                <span>{texts.current}</span>
                                {variable.allowedValues.length ? (
                                    <Select
                                        aria-label={`${texts.current} ${variable.key}`}
                                        disabled={saving}
                                        onChange={(event) => changeDraft(variable.key, event.target.value)}
                                        value={draft}
                                    >
                                        {variable.allowedValues.map((value) => <option key={value} value={value}>{valueLabel(value)}</option>)}
                                    </Select>
                                ) : (
                                    <input
                                        aria-label={`${texts.current} ${variable.key}`}
                                        className="super-admin-system-variable-input"
                                        disabled={saving}
                                        inputMode={variable.type === "INTEGER" ? "numeric" : undefined}
                                        onChange={(event) => changeDraft(variable.key, event.target.value)}
                                        placeholder={texts.placeholders[variable.type] || ""}
                                        value={draft}
                                    />
                                )}
                            </label>
                            <button
                                className="super-admin-primary-button"
                                disabled={saving || draft === variable.value || !draft.trim()}
                                onClick={() => save(variable)}
                                type="button"
                            >
                                <Save fontSize="small" />{saving ? texts.saving : texts.save}
                            </button>
                        </div>
                    </article>
                );
            })}
        </section>
    );
}

export default SystemVariablesPanel;
