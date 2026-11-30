import React from "react";
import {CheckCircle, ExpandMore, Search, Undo, WarehouseRounded} from "components/ui/icons";
import {switchActingDepartment} from "../../auth/AuthSession";
import Department from "../../class/depots/Department";
import DepartmentService from "../../hooks/DepartmentService";
import pl from "../../i18n/translate";

type NavbarDepartmentSwitcherProps = {
    departmentCode: string;
    homeDepartmentCode: string;
};

function NavbarDepartmentSwitcher({departmentCode, homeDepartmentCode}: NavbarDepartmentSwitcherProps) {
    const [open, setOpen] = React.useState(false);
    const [departments, setDepartments] = React.useState<Department[] | null>(null);
    const [query, setQuery] = React.useState("");
    const [switching, setSwitching] = React.useState(false);
    const [error, setError] = React.useState("");
    const containerRef = React.useRef<HTMLDivElement>(null);
    const translations = pl.navigation.departmentSwitcher;
    const actingOnBehalf = departmentCode !== homeDepartmentCode;

    React.useEffect(() => {
        if (!open || departments) {
            return;
        }
        DepartmentService.getAll()
            .then((response) => setDepartments(response.data))
            .catch(() => {
                setDepartments([]);
                setError(translations.loadError);
            });
    }, [open, departments, translations]);

    React.useEffect(() => {
        if (!open) {
            return undefined;
        }
        const closeOnOutsideInteraction = (event: PointerEvent) => {
            if (event.target instanceof Node && !containerRef.current?.contains(event.target)) {
                setOpen(false);
            }
        };
        const closeOnEscape = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setOpen(false);
            }
        };
        document.addEventListener("pointerdown", closeOnOutsideInteraction);
        document.addEventListener("keydown", closeOnEscape);
        return () => {
            document.removeEventListener("pointerdown", closeOnOutsideInteraction);
            document.removeEventListener("keydown", closeOnEscape);
        };
    }, [open]);

    const normalizedQuery = query.trim().toLowerCase();
    const options = (departments || [])
        .filter((department) => department.departmentCode?.value)
        .filter((department) => !normalizedQuery
            || department.departmentCode.value.toLowerCase().includes(normalizedQuery)
            || department.address?.city?.toLowerCase().includes(normalizedQuery))
        .sort((first, second) => first.departmentCode.value.localeCompare(second.departmentCode.value));

    const changeDepartment = (nextDepartmentCode: string) => {
        if (nextDepartmentCode === departmentCode) {
            setOpen(false);
            return;
        }
        setSwitching(true);
        setError("");
        switchActingDepartment(nextDepartmentCode === homeDepartmentCode ? null : nextDepartmentCode)
            .then(() => {
                setOpen(false);
                setQuery("");
            })
            .catch(() => setError(translations.error))
            .finally(() => setSwitching(false));
    };

    return (
        <div className="top-nav-department-control" ref={containerRef}>
            <button
                aria-controls="top-nav-department-menu"
                aria-expanded={open}
                aria-label={`${actingOnBehalf ? pl.navigation.actingDepartment : pl.navigation.currentDepartment}: ${departmentCode}`}
                className={`top-nav-department top-nav-department-trigger${actingOnBehalf ? " top-nav-department-acting" : ""}`}
                onClick={() => setOpen((isOpen) => !isOpen)}
                title={translations.label}
                type="button"
            >
                <WarehouseRounded aria-hidden="true" fontSize="small" />
                <span>{departmentCode}</span>
                <ExpandMore aria-hidden="true" className="top-nav-department-chevron" fontSize="small" />
            </button>
            {open ? (
                <div aria-label={translations.label} className="top-nav-create-menu top-nav-department-menu" id="top-nav-department-menu" role="dialog">
                    <span className="top-nav-create-title">{translations.label}</span>
                    <label className="top-nav-department-search">
                        <Search aria-hidden="true" fontSize="small" />
                        <input
                            aria-label={translations.search}
                            autoFocus
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder={translations.search}
                            type="search"
                            value={query}
                        />
                    </label>
                    {actingOnBehalf ? (
                        <button
                            className="top-nav-dropdown-item top-nav-department-reset"
                            disabled={switching}
                            onClick={() => changeDepartment(homeDepartmentCode)}
                            type="button"
                        >
                            <Undo fontSize="small" />
                            <span>{translations.reset} ({homeDepartmentCode})</span>
                        </button>
                    ) : null}
                    <div className="top-nav-department-list">
                        {departments === null ? (
                            <span className="top-nav-department-hint">{translations.loading}</span>
                        ) : options.length === 0 ? (
                            <span className="top-nav-department-hint">{translations.empty}</span>
                        ) : options.map((department) => {
                            const code = department.departmentCode.value;
                            const selected = code === departmentCode;
                            return (
                                <button
                                    aria-current={selected ? "true" : undefined}
                                    className={`top-nav-dropdown-item top-nav-department-option${selected ? " is-selected" : ""}`}
                                    disabled={switching}
                                    key={code}
                                    onClick={() => changeDepartment(code)}
                                    type="button"
                                >
                                    <strong>{code}</strong>
                                    <small>{code === homeDepartmentCode ? translations.home : department.address?.city}</small>
                                    {selected ? <CheckCircle aria-hidden="true" fontSize="small" /> : null}
                                </button>
                            );
                        })}
                    </div>
                    {error ? <small className="top-nav-department-error" role="alert">{error}</small> : null}
                </div>
            ) : null}
        </div>
    );
}

export default NavbarDepartmentSwitcher;
