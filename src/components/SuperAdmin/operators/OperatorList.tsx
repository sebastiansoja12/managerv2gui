import React from "react";
import {Add, Business, Search} from "components/ui/icons";
import {Alert} from "components/ui";
import pl from "../../../i18n/translate";
import {Operator} from "../../Operators/model/Operator";
import {getOperatorIdValue} from "./operatorPanelUtils";

type OperatorListProps = {
    error: string;
    filteredOperators: Operator[];
    loading: boolean;
    query: string;
    selectedOperatorId: string;
    onCreate: () => void;
    onQueryChange: (query: string) => void;
    onSelect: (operator: Operator) => void;
};

function OperatorList({
    error,
    filteredOperators,
    loading,
    query,
    selectedOperatorId,
    onCreate,
    onQueryChange,
    onSelect,
}: OperatorListProps) {
    return (
        <article className="super-admin-panel super-admin-operator-list">
            <div className="super-admin-panel-header">
                <div>
                    <h2>{pl.superAdmin.list.title}</h2>
                    <span>{loading ? pl.superAdmin.list.loading : `${filteredOperators.length} ${pl.superAdmin.list.records}`}</span>
                </div>
                <div className="super-admin-search">
                    <Search fontSize="small"/>
                    <input
                        aria-label={pl.superAdmin.list.searchPlaceholder}
                        value={query}
                        onChange={(event) => onQueryChange(event.target.value)}
                        placeholder={pl.superAdmin.list.searchPlaceholder}
                        type="search"
                    />
                </div>
            </div>

            {error ? <Alert severity="error" sx={{mb: 2}}>{error}</Alert> : null}

            <div className="super-admin-operator-items">
                {filteredOperators.map((operator) => {
                    const operatorId = getOperatorIdValue(operator);
                    const active = operatorId === selectedOperatorId;
                    const operatorActive = operator.status === "ACTIVE";
                    const statusLabel = operatorActive ? pl.superAdmin.editor.active : pl.superAdmin.editor.inactive;

                    return (
                        <button
                            aria-current={active ? "true" : undefined}
                            className={`super-admin-operator-item${active ? " is-selected" : ""}`}
                            key={operatorId}
                            onClick={() => onSelect(operator)}
                            title={operator.contactEmail}
                            type="button"
                        >
                            <span className="super-admin-avatar">{operator.companyName.slice(0, 2).toUpperCase()}</span>
                            <span className="super-admin-operator-item-text">
                                <strong>{operator.companyName}</strong>
                                <small>#{operatorId}</small>
                            </span>
                            <span
                                aria-label={statusLabel}
                                className={`super-admin-status-dot ${operatorActive ? "is-active" : "is-inactive"}`}
                                role="img"
                                title={statusLabel}
                            />
                        </button>
                    );
                })}

                {!loading && !filteredOperators.length ? (
                    <div className="super-admin-empty-state">
                        <Business fontSize="large"/>
                        <strong>{pl.superAdmin.list.emptyTitle}</strong>
                        <span>{pl.superAdmin.list.emptyDescription}</span>
                        <button className="super-admin-primary-button" onClick={onCreate} type="button">
                            <Add fontSize="small"/>
                            <span>{pl.superAdmin.list.addOperator}</span>
                        </button>
                    </div>
                ) : null}
            </div>
        </article>
    );
}

export default OperatorList;
