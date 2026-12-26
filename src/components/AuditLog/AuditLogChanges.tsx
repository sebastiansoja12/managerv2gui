import React, {useState} from "react";
import {Button} from "components/ui";
import pl from "../../i18n/translate";
import {auditLogFieldLabel, auditLogValueLabel} from "./auditLogLabels";
import {AuditLogEntryDto} from "./model/AuditLogEntry";
import "./styles/audit-log.css";

type AuditLogChangesProps = {
    entry: AuditLogEntryDto;
    limit?: number;
};

function AuditLogChanges({entry, limit}: AuditLogChangesProps) {
    const [expanded, setExpanded] = useState(false);
    const changes = entry.changes
        .map((change) => ({
            field: change.field,
            previousValue: auditLogValueLabel(entry.resourceType, change.field, change.previousValue),
            currentValue: auditLogValueLabel(entry.resourceType, change.field, change.currentValue),
        }))
        .filter((change) => change.previousValue !== null || change.currentValue !== null);

    if (!changes.length) {
        return null;
    }

    const hiddenCount = limit === undefined ? 0 : Math.max(0, changes.length - limit);
    const visibleChanges = hiddenCount && !expanded ? changes.slice(0, limit) : changes;

    return (
        <>
            <dl className="audit-log-changes" aria-label={pl.auditLog.changes}>
                {visibleChanges.map((change, index) => (
                    <div className="audit-log-change" key={`${change.field}-${index}`}>
                        <dt>{auditLogFieldLabel(change.field, entry.resourceType)}</dt>
                        <dd>
                            {change.previousValue !== null ? (
                                <>
                                    <del aria-label={pl.auditLog.previousValue}>{change.previousValue}</del>
                                    <span aria-hidden="true" className="audit-log-arrow">→</span>
                                </>
                            ) : null}
                            <ins aria-label={pl.auditLog.currentValue}>{change.currentValue ?? pl.auditLog.removed}</ins>
                        </dd>
                    </div>
                ))}
            </dl>
            {hiddenCount ? (
                <Button aria-expanded={expanded} size="small" variant="text" onClick={() => setExpanded((current) => !current)}>
                    {expanded
                        ? pl.auditLog.page.showFewerChanges
                        : pl.auditLog.page.showAllChanges.replace("{count}", String(hiddenCount))}
                </Button>
            ) : null}
        </>
    );
}

export default AuditLogChanges;
