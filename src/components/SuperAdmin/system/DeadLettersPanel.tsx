import React, {useCallback, useEffect, useState} from "react";
import {Alert} from "components/ui";
import {DeleteOutline, ErrorOutline, Refresh, Undo} from "components/ui/icons";
import {getBackendErrorMessage} from "../../../api/errorMessage";
import PlatformSystemService from "../../../hooks/PlatformSystemService";
import pl from "../../../i18n/translate";
import {DeadLetter, DeadLetterStatus} from "./model/SystemStatus";

const STATUSES: DeadLetterStatus[] = ["NEW", "RETRIED", "DISCARDED"];

const formatDateTime = (value?: string | null) => {
    if (!value) {
        return "";
    }
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleString(pl.common.locale);
};

function DeadLettersPanel() {
    const texts = pl.superAdmin.deadLetters;
    const [status, setStatus] = useState<DeadLetterStatus>("NEW");
    const [deadLetters, setDeadLetters] = useState<DeadLetter[]>([]);
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState<string | null>(null);
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const load = useCallback((nextStatus: DeadLetterStatus) => {
        setLoading(true);
        setError("");
        PlatformSystemService.getDeadLetters(nextStatus)
            .then(setDeadLetters)
            .catch((requestError) => setError(getBackendErrorMessage(requestError, texts.loadError)))
            .finally(() => setLoading(false));
    }, [texts.loadError]);

    useEffect(() => {
        load(status);
    }, [load, status]);

    const resolve = (deadLetter: DeadLetter, action: "retry" | "discard") => {
        const id = deadLetter.id.value;
        setBusyId(id);
        setError("");
        setNotice("");
        const request = action === "retry"
            ? PlatformSystemService.retryDeadLetter(id)
            : PlatformSystemService.discardDeadLetter(id);
        request
            .then(() => {
                setDeadLetters((current) => current.filter((item) => item.id.value !== id));
                setNotice(action === "retry" ? texts.retried.replace("{group}", deadLetter.consumerGroup) : texts.discarded);
            })
            .catch((requestError) => setError(getBackendErrorMessage(requestError, texts.actionError)))
            .finally(() => setBusyId(null));
    };

    return (
        <section className="super-admin-module-section">
            <div className="super-admin-module-heading super-admin-module-heading-actions">
                <div>
                    <span className="super-admin-kicker">{pl.superAdmin.layout.kicker}</span>
                    <h2>{texts.title}</h2>
                    <p>{texts.subtitle}</p>
                </div>
                <button className="super-admin-secondary-button" disabled={loading} onClick={() => load(status)} type="button">
                    <Refresh fontSize="small" />{texts.refresh}
                </button>
            </div>

            <div className="super-admin-workspace-tabs" role="tablist" aria-label={texts.title}>
                {STATUSES.map((value) => (
                    <button aria-selected={status === value} className={status === value ? "super-admin-workspace-tab-active" : ""} key={value} onClick={() => setStatus(value)} role="tab" type="button">
                        <span>{texts.statuses[value]}</span>
                    </button>
                ))}
            </div>

            {error ? <Alert severity="error">{error}</Alert> : null}
            {notice ? <Alert severity="success">{notice}</Alert> : null}
            {!loading && !deadLetters.length && !error ? <p className="super-admin-form-hint">{texts.empty}</p> : null}

            {deadLetters.map((deadLetter) => {
                const id = deadLetter.id.value;
                const busy = busyId === id;
                const expanded = expandedId === id;
                return (
                    <article className="super-admin-maintenance-card super-admin-dead-letter" key={id}>
                        <span className="super-admin-maintenance-icon"><ErrorOutline /></span>
                        <div>
                            <span className="super-admin-access-card-label">{texts.event}: {deadLetter.originalTopic}</span>
                            <strong>{deadLetter.eventType || deadLetter.originalTopic}</strong>
                            <p>{texts.error}: {deadLetter.errorMessage || deadLetter.errorClass || pl.common.dash}</p>
                            <small>
                                {texts.group}: {deadLetter.consumerGroup} · {texts.attempts}: {deadLetter.attempts}
                                {" · "}{texts.failedAt}: {formatDateTime(deadLetter.failedAt)}
                                {deadLetter.messageKey ? ` · ${deadLetter.messageKey}` : ""}
                            </small>
                            {deadLetter.resolvedBy ? (
                                <small>{texts.resolved.replace("{status}", texts.statuses[deadLetter.status]).replace("{user}", `@${deadLetter.resolvedBy}`).replace("{time}", formatDateTime(deadLetter.resolvedAt))}</small>
                            ) : null}
                            {expanded ? (
                                <div className="super-admin-dead-letter-details">
                                    <span>{texts.payload}</span>
                                    <pre>{deadLetter.payload || ""}</pre>
                                    <span>{texts.headers}</span>
                                    <pre>{Object.entries(deadLetter.headers).map(([name, value]) => `${name}: ${value}`).join("\n")}</pre>
                                </div>
                            ) : null}
                        </div>
                        <div className="super-admin-system-variable-actions">
                            <button className="super-admin-secondary-button" onClick={() => setExpandedId(expanded ? null : id)} type="button">
                                {expanded ? texts.hideDetails : texts.details}
                            </button>
                            {deadLetter.status === "NEW" ? (
                                <>
                                    <button className="super-admin-secondary-button" disabled={busy} onClick={() => resolve(deadLetter, "discard")} type="button">
                                        <DeleteOutline fontSize="small" />{texts.discard}
                                    </button>
                                    <button className="super-admin-primary-button" disabled={busy} onClick={() => resolve(deadLetter, "retry")} type="button">
                                        <Undo fontSize="small" />{texts.retry}
                                    </button>
                                </>
                            ) : null}
                        </div>
                    </article>
                );
            })}
        </section>
    );
}

export default DeadLettersPanel;
