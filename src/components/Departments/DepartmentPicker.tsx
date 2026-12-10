import React, {useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState} from "react";
import {createPortal} from "react-dom";
import {TextField} from "components/ui";
import Department from "../../class/depots/Department";
import pl from "../../i18n/translate";
import "./styles/department-picker.css";

type DepartmentPickerProps = {
    label: string;
    departments: Department[];
    value: string;
    onChange: (departmentId: string) => void;
    disabledDepartmentIds?: Set<string>;
    disabled?: boolean;
    valueBy?: "id" | "code";
    clearable?: boolean;
    floating?: boolean;
    required?: boolean;
    placeholder?: string;
    className?: string;
};

const MAX_VISIBLE_OPTIONS = 50;
const FLOATING_GAP = 4;
const FLOATING_MIN_WIDTH = 260;
const FLOATING_MAX_HEIGHT = 240;
const VIEWPORT_MARGIN = 8;

const departmentId = (department: Department) => String(department.departmentId);

const departmentCode = (department: Department) => department.departmentCode?.value || departmentId(department);

const departmentTypeLabel = (department: Department) => (
    pl.departments.type[department.departmentType as keyof typeof pl.departments.type] || department.departmentType
);

const departmentLabel = (department: Department) => (
    `${departmentCode(department)} · ${department.address?.city || pl.common.dash}`
);

const normalize = (value: string) => value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ł/g, "l")
    .replace(/Ł/g, "L")
    .toLowerCase()
    .trim();

const searchableText = (department: Department) => normalize([
    departmentCode(department),
    department.address?.city,
    department.address?.street,
    department.address?.postalCode,
    departmentTypeLabel(department),
].filter(Boolean).join(" "));

const matchRank = (department: Department, query: string) => {
    const code = normalize(departmentCode(department));
    if (code === query) {
        return 0;
    }
    if (code.startsWith(query)) {
        return 1;
    }
    return normalize(department.address?.city || "").startsWith(query) ? 2 : 3;
};

const DepartmentPicker: React.FC<DepartmentPickerProps> = ({
    label,
    departments,
    value,
    onChange,
    disabledDepartmentIds,
    disabled,
    valueBy = "id",
    clearable = true,
    floating = false,
    required,
    placeholder,
    className,
}) => {
    const departmentValue = valueBy === "code" ? departmentCode : departmentId;
    const listboxId = `department-picker-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
    const selectedDepartment = departments.find((department) => departmentValue(department) === value);
    const selectedLabel = selectedDepartment ? departmentLabel(selectedDepartment) : value;
    const [query, setQuery] = useState(selectedLabel);
    const [open, setOpen] = useState(false);
    const [highlightedIndex, setHighlightedIndex] = useState(0);
    const clearedByTypingRef = useRef(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const [floatingStyle, setFloatingStyle] = useState<React.CSSProperties>({});

    const updateFloatingPosition = useCallback(() => {
        const rect = rootRef.current?.getBoundingClientRect();
        if (!rect) {
            return;
        }
        const width = Math.max(rect.width, FLOATING_MIN_WIDTH);
        const left = Math.max(VIEWPORT_MARGIN, Math.min(rect.left, window.innerWidth - width - VIEWPORT_MARGIN));
        const spaceBelow = window.innerHeight - rect.bottom - FLOATING_GAP - VIEWPORT_MARGIN;
        const spaceAbove = rect.top - FLOATING_GAP - VIEWPORT_MARGIN;
        const placeAbove = spaceBelow < 160 && spaceAbove > spaceBelow;
        setFloatingStyle({
            position: "fixed",
            left,
            width,
            maxHeight: Math.min(FLOATING_MAX_HEIGHT, Math.max(placeAbove ? spaceAbove : spaceBelow, 120)),
            ...(placeAbove
                ? {bottom: window.innerHeight - rect.top + FLOATING_GAP}
                : {top: rect.bottom + FLOATING_GAP}),
        });
    }, []);

    useLayoutEffect(() => {
        if (!floating || !open) {
            return undefined;
        }
        updateFloatingPosition();
        window.addEventListener("resize", updateFloatingPosition);
        window.addEventListener("scroll", updateFloatingPosition, true);
        return () => {
            window.removeEventListener("resize", updateFloatingPosition);
            window.removeEventListener("scroll", updateFloatingPosition, true);
        };
    }, [floating, open, updateFloatingPosition]);

    useEffect(() => {
        if (clearedByTypingRef.current) {
            clearedByTypingRef.current = false;
            return;
        }
        setQuery(selectedLabel);
    }, [selectedLabel]);

    const options = useMemo(() => {
        const normalizedQuery = normalize(query);
        const showAll = !normalizedQuery || query === selectedLabel;
        return departments
            .filter((department) => showAll || searchableText(department).includes(normalizedQuery))
            .sort((first, second) => showAll
                ? departmentCode(first).localeCompare(departmentCode(second))
                : matchRank(first, normalizedQuery) - matchRank(second, normalizedQuery)
                    || departmentCode(first).localeCompare(departmentCode(second)))
            .slice(0, MAX_VISIBLE_OPTIONS);
    }, [departments, query, selectedLabel]);

    const isDisabledOption = (department: Department) => Boolean(disabledDepartmentIds?.has(departmentId(department)));

    const choose = (department: Department) => {
        if (isDisabledOption(department)) {
            return;
        }
        onChange(departmentValue(department));
        setQuery(departmentLabel(department));
        setOpen(false);
    };

    const moveHighlight = (direction: 1 | -1) => {
        if (!options.length) {
            return;
        }
        setOpen(true);
        setHighlightedIndex((current) => (current + direction + options.length) % options.length);
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === "ArrowDown") {
            event.preventDefault();
            moveHighlight(1);
        } else if (event.key === "ArrowUp") {
            event.preventDefault();
            moveHighlight(-1);
        } else if (event.key === "Enter" && open && options[highlightedIndex]) {
            event.preventDefault();
            choose(options[highlightedIndex]);
        } else if (event.key === "Escape") {
            setOpen(false);
        }
    };

    const optionList = (
        <ul
            aria-label={label}
            className={["department-picker-options", floating ? "is-floating" : ""].filter(Boolean).join(" ")}
            id={listboxId}
            role="listbox"
            style={floating ? floatingStyle : undefined}
        >
            {options.length ? options.map((department, index) => (
                <li
                    aria-disabled={isDisabledOption(department)}
                    aria-selected={departmentValue(department) === value}
                    className={[
                        "department-picker-option",
                        index === highlightedIndex ? "is-highlighted" : "",
                        isDisabledOption(department) ? "is-disabled" : "",
                    ].filter(Boolean).join(" ")}
                    id={`${listboxId}-${departmentId(department)}`}
                    key={departmentId(department)}
                    role="option"
                    onMouseDown={(event) => {
                        event.preventDefault();
                        choose(department);
                    }}
                    onMouseEnter={() => setHighlightedIndex(index)}
                >
                    <strong>{departmentCode(department)}</strong>
                    <span>{department.address?.city || pl.common.dash}</span>
                    <small className={department.departmentType === "SORTING_FACILITY" ? "is-sorting" : ""}>
                        {departmentTypeLabel(department)}
                    </small>
                </li>
            )) : (
                <li className="department-picker-empty" role="presentation">{pl.departments.picker.noResults}</li>
            )}
        </ul>
    );

    return (
        <div className={["department-picker", floating ? "is-floating" : "", className || ""].filter(Boolean).join(" ")} ref={rootRef}>
            <TextField
                aria-activedescendant={open && options[highlightedIndex]
                    ? `${listboxId}-${departmentId(options[highlightedIndex])}`
                    : undefined}
                aria-autocomplete="list"
                aria-controls={listboxId}
                aria-expanded={open}
                autoComplete="off"
                disabled={disabled}
                label={label}
                placeholder={placeholder || pl.departments.picker.placeholder}
                required={required}
                role="combobox"
                size="small"
                value={query}
                onBlur={() => {
                    setOpen(false);
                    setQuery(selectedLabel);
                }}
                onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
                    setQuery(event.target.value);
                    setHighlightedIndex(0);
                    setOpen(true);
                    if (value && clearable) {
                        clearedByTypingRef.current = true;
                        onChange("");
                    }
                }}
                onFocus={(event: React.FocusEvent<HTMLInputElement>) => {
                    event.target.select();
                    setOpen(true);
                }}
                onKeyDown={handleKeyDown}
            />
            {open && !floating ? optionList : null}
            {open && floating ? createPortal(optionList, document.body) : null}

        </div>
    );
};

export default DepartmentPicker;
