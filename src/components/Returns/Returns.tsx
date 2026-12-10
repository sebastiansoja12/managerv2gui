import React, {FormEvent, useEffect, useMemo, useState} from "react";
import {
    Alert,
    Button,
    Chip,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogContentText,
    DialogTitle,
    IconButton,
    MenuItem,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TextField,
    Typography,
} from "components/ui";
import {
    ArrowBack,
    Block,
    ChatBubbleOutline,
    CheckCircle,
    CheckCircleOutline,
    ChevronRight,
    ContentCopy,
    DeleteOutline,
    EditOutlined,
    History,
    Inventory2Outlined,
    LocalShipping,
    Loop,
    PeopleAlt,
    PersonAdd,
    Refresh,
    Route,
    Search,
    Shield,
    TaskAlt,
    VpnKey,
} from "components/ui/icons";
import {useNavigate, useParams} from "react-router-dom";
import {getBackendErrorMessage} from "../../api/errorMessage";
import {useAuthState} from "../../auth/AuthState";
import Department from "../../class/depots/Department";
import DepartmentService from "../../hooks/DepartmentService";
import ReturnService from "../../hooks/ReturnService";
import UserManagementService from "../../hooks/UserManagementService";
import {User} from "../Users/model/User";
import {canAccessDepartment} from "../Users/model/UserRoleAccess";
import pl from "../../i18n/translate";
import {copyText} from "../../utils/copyText";
import {
    ReturnPackageDto,
    ReturnReasonCode,
    returnReasonCodes,
    StringValue,
} from "./model/ReturnPackage";
import {AppTabDefinition} from "../AppShell/types";
import "./styles/returns.css";
import DepartmentPicker from "../Departments/DepartmentPicker";
import {isSystemUser} from "../../utils/systemUser";

type Notice = {
    severity: "success" | "error" | "info";
    message: string;
};

type CreateForm = {
    trackingNumber: string;
    departmentCode: string;
    reasonCode: ReturnReasonCode;
    reason: string;
};

const emptyCreateForm = (departmentCode = ""): CreateForm => ({
    trackingNumber: "",
    departmentCode,
    reasonCode: "DAMAGED",
    reason: "",
});

const valueOrDash = (value?: string | null) => value || pl.common.dash;

const formatDateTime = (value?: string | null) => {
    if (!value) {
        return pl.common.dash;
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        return value;
    }

    return date.toLocaleString(pl.common.locale, {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

const returnProgressSteps: ReturnPackageDto["returnStatus"][] = ["CREATED", "PROCESSING", "COMPLETED"];

const userHandle = (username: string) => username.includes("@") ? username : `@${username}`;

const initials = (label: string) => {
    const letters = label.split("@").filter(Boolean)[0]?.replace(/[^\p{L}\p{N}]/gu, "") || "";
    return letters ? letters.slice(0, 2).toUpperCase() : "?";
};

const returnStatusLabel = (status: ReturnPackageDto["returnStatus"]) =>
    pl.returns.status[status] || status;

const returnReasonLabel = (reasonCode?: string | null) => reasonCode
    ? pl.returns.reasonCodes[reasonCode as ReturnReasonCode] || reasonCode
    : pl.common.dash;

const departmentCode = (department?: Department) => department?.departmentCode?.value || "";

type ReturnsProps = {
    onOpenTab?: (tab: AppTabDefinition) => void;
};

function Returns({onOpenTab}: ReturnsProps) {
    const navigate = useNavigate();
    const {returnId = ""} = useParams();
    const {user} = useAuthState();
    const detailMode = Boolean(returnId);
    const [lookupId, setLookupId] = useState(returnId);
    const [returnPackage, setReturnPackage] = useState<ReturnPackageDto | null>(null);
    const [returnPackages, setReturnPackages] = useState<ReturnPackageDto[]>([]);
    const [departmentFilter, setDepartmentFilter] = useState("");
    const [loading, setLoading] = useState(false);
    const [listLoading, setListLoading] = useState(false);
    const [listError, setListError] = useState<string | null>(null);
    const [listReloadKey, setListReloadKey] = useState(0);
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState<Notice | null>(null);
    const [createDialogOpen, setCreateDialogOpen] = useState(false);
    const [createForm, setCreateForm] = useState<CreateForm>(emptyCreateForm(user?.departmentCode));
    const [departments, setDepartments] = useState<Department[]>([]);
    const [departmentsLoading, setDepartmentsLoading] = useState(false);
    const [departmentsError, setDepartmentsError] = useState<string | null>(null);
    const [departmentsReloadKey, setDepartmentsReloadKey] = useState(0);
    const [reasonDialogOpen, setReasonDialogOpen] = useState(false);
    const [selectedReasonCode, setSelectedReasonCode] = useState<ReturnReasonCode>("DAMAGED");
    const [confirmation, setConfirmation] = useState<"process" | "complete" | "cancel" | null>(null);
    const [tokenShipmentId, setTokenShipmentId] = useState("");
    const [token, setToken] = useState("");
    const [tokenResult, setTokenResult] = useState<boolean | null>(null);
    const [users, setUsers] = useState<User[]>([]);
    const [assignDialogOpen, setAssignDialogOpen] = useState(false);
    const [selectedAssignee, setSelectedAssignee] = useState("");

    const usernamesById = useMemo(
        () => new Map(users.map((operatorUser) => [String(operatorUser.userId?.value), operatorUser.username])),
        [users],
    );

    const userLabel = (userId?: StringValue | null, username?: StringValue | null) => {
        if (isSystemUser(userId?.value)) {
            return pl.common.systemUser;
        }
        if (!userId?.value) {
            return pl.common.dash;
        }
        const resolvedUsername = username?.value || usernamesById.get(String(userId.value));
        if (!resolvedUsername) {
            return `#${userId.value}`;
        }
        return userHandle(resolvedUsername);
    };

    const assignableUsers = useMemo(() => {
        const departmentCodes = [
            returnPackage?.assignedDepartmentCode?.value,
            returnPackage?.returnedDepartmentCode?.value,
        ].filter(Boolean);
        return users.filter((operatorUser) => !operatorUser.deleted
            && departmentCodes.includes(operatorUser.departmentCode));
    }, [users, returnPackage]);

    useEffect(() => {
        UserManagementService.getAll()
            .then((response) => setUsers(Array.isArray(response.data) ? response.data : []))
            .catch(() => setUsers([]));
    }, []);

    const availableDepartments = useMemo(() => departments
        .filter((department) => department.status === "ACTIVE")
        .filter((department) => canAccessDepartment(user?.role, user?.departmentCode, departmentCode(department)))
        .sort((left, right) => departmentCode(left).localeCompare(departmentCode(right), pl.common.locale)), [departments, user?.role, user?.departmentCode]);
    const availableDepartmentCodes = useMemo(
        () => new Set(availableDepartments.map(departmentCode)),
        [availableDepartments],
    );
    const terminal = returnPackage?.returnStatus === "COMPLETED" || returnPackage?.returnStatus === "CANCELLED";
    const validLookupId = /^\d+$/.test(lookupId.trim());
    const validCreateForm = Boolean(createForm.trackingNumber.trim())
        && availableDepartmentCodes.has(createForm.departmentCode)
        && Boolean(createForm.reason.trim());
    const validTokenForm = /^\d+$/.test(tokenShipmentId.trim()) && Boolean(token.trim());

    const selectReturnPackage = (selectedReturnPackage: ReturnPackageDto) => {
        setReturnPackage(selectedReturnPackage);
        setLookupId(selectedReturnPackage.returnPackageId.value);
        setSelectedReasonCode(selectedReturnPackage.reasonCode.value as ReturnReasonCode);
        setTokenShipmentId(selectedReturnPackage.shipmentId.value);
        setToken(selectedReturnPackage.returnToken?.value || "");
        setTokenResult(null);
    };

    const openReturnDetails = (requestedId: string) => {
        const normalizedId = requestedId.trim();
        if (!/^\d+$/.test(normalizedId)) {
            setNotice({severity: "error", message: pl.returns.messages.invalidReturnId});
            return;
        }

        const path = `/returns/${encodeURIComponent(normalizedId)}`;
        const tab = {
            label: `${pl.returns.details.title} #${normalizedId}`,
            path,
        };

        if (onOpenTab) {
            onOpenTab(tab);
            return;
        }

        navigate(path);
    };

    useEffect(() => {
        if (detailMode) {
            return;
        }

        let ignore = false;
        setDepartmentsLoading(true);
        setDepartmentsError(null);

        DepartmentService.getAll()
            .then((response) => {
                if (ignore) {
                    return;
                }

                const activeDepartments = response.data
                    .filter((department) => department.status === "ACTIVE")
                    .sort((left, right) => departmentCode(left).localeCompare(departmentCode(right), pl.common.locale));
                const preferredDepartmentCode = user?.departmentCode;
                const selectedDepartmentCode = activeDepartments.some(
                    (department) => departmentCode(department) === preferredDepartmentCode,
                )
                    ? preferredDepartmentCode || ""
                    : departmentCode(activeDepartments[0]);

                setDepartments(activeDepartments);
                setCreateForm((currentForm) => ({
                    ...currentForm,
                    departmentCode: selectedDepartmentCode,
                }));
                setDepartmentFilter(selectedDepartmentCode);
            })
            .catch((error) => {
                if (!ignore) {
                    setDepartments([]);
                    setCreateForm((currentForm) => ({...currentForm, departmentCode: ""}));
                    setDepartmentsError(getBackendErrorMessage(error, pl.returns.messages.departmentsLoadError));
                }
            })
            .finally(() => {
                if (!ignore) {
                    setDepartmentsLoading(false);
                }
            });

        return () => {
            ignore = true;
        };
    }, [departmentsReloadKey, detailMode, user?.departmentCode]);

    useEffect(() => {
        const selectedDepartment = availableDepartments.find((department) => departmentCode(department) === departmentFilter);
        if (detailMode || !selectedDepartment) {
            setReturnPackages([]);
            return;
        }

        let ignore = false;
        setListLoading(true);
        setListError(null);

        ReturnService.getAllByDepartment(String(selectedDepartment.departmentId))
            .then((packages) => {
                if (!ignore) {
                    setReturnPackages(packages);
                }
            })
            .catch((error) => {
                if (!ignore) {
                    setReturnPackages([]);
                    setListError(getBackendErrorMessage(error, pl.returns.messages.listLoadError));
                }
            })
            .finally(() => {
                if (!ignore) {
                    setListLoading(false);
                }
            });

        return () => {
            ignore = true;
        };
    }, [availableDepartments, departmentFilter, detailMode, listReloadKey]);

    const loadReturn = async (requestedId = lookupId) => {
        const normalizedId = requestedId.trim();
        if (!/^\d+$/.test(normalizedId)) {
            setNotice({severity: "error", message: pl.returns.messages.invalidReturnId});
            return;
        }

        setLoading(true);
        setNotice(null);
        try {
            const response = await ReturnService.get(normalizedId);
            if (response.data.assignedDepartmentCode?.value === departmentFilter) {
                setReturnPackages((currentReturnPackages) => [
                    response.data,
                    ...currentReturnPackages.filter(
                        (item) => item.returnPackageId.value !== response.data.returnPackageId.value,
                    ),
                ]);
            }
            selectReturnPackage(response.data);
        } catch (error) {
            setReturnPackage(null);
            setNotice({
                severity: "error",
                message: getBackendErrorMessage(error, pl.returns.messages.loadError),
            });
        } finally {
            setLoading(false);
        }
    };

    const searchReturn = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        openReturnDetails(lookupId);
    };

    useEffect(() => {
        if (!detailMode) {
            setReturnPackage(null);
            return;
        }

        setLookupId(returnId);
        void loadReturn(returnId);
        // The route ID is the source of truth for the separately opened details tab.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [detailMode, returnId]);

    const openCreateDialog = () => {
        const preferredDepartmentCode = availableDepartmentCodes.has(user?.departmentCode || "")
            ? user?.departmentCode || ""
            : departmentCode(availableDepartments[0]);
        setCreateForm(emptyCreateForm(preferredDepartmentCode));
        setNotice(null);
        setCreateDialogOpen(true);
    };

    const createReturn = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const selectedDepartment = availableDepartments.find(
            (department) => departmentCode(department) === createForm.departmentCode,
        );
        if (!validCreateForm || !selectedDepartment) {
            setNotice({severity: "error", message: pl.returns.messages.requiredFields});
            return;
        }

        setSaving(true);
        setNotice(null);
        try {
            await ReturnService.create({
                trackingNumber: {value: createForm.trackingNumber.trim()},
                reason: createForm.reason.trim(),
                reasonCode: {value: createForm.reasonCode},
                departmentId: {value: String(selectedDepartment.departmentId)},
                returnStatus: "CREATED",
            });
            setCreateDialogOpen(false);
            setDepartmentFilter(createForm.departmentCode);
            setListReloadKey((key) => key + 1);
            setNotice({severity: "success", message: pl.returns.messages.createSuccess});
        } catch (error) {
            setNotice({
                severity: "error",
                message: getBackendErrorMessage(error, pl.returns.messages.createError),
            });
        } finally {
            setSaving(false);
        }
    };

    const changeReasonCode = async () => {
        if (!returnPackage) {
            return;
        }

        setSaving(true);
        setNotice(null);
        try {
            await ReturnService.changeReasonCode(returnPackage.returnPackageId.value, selectedReasonCode);
            setReasonDialogOpen(false);
            await loadReturn(returnPackage.returnPackageId.value);
            setNotice({severity: "success", message: pl.returns.messages.reasonUpdated});
        } catch (error) {
            setNotice({
                severity: "error",
                message: getBackendErrorMessage(error, pl.returns.messages.reasonUpdateError),
            });
        } finally {
            setSaving(false);
        }
    };

    const openShipment = (trackingNumber: string) => {
        const path = `/shipments/tracking/${encodeURIComponent(trackingNumber)}/edit`;
        const tab = {
            label: pl.home.trackingLookup.detailsTabLabel.replace("{trackingNumber}", trackingNumber),
            path,
        };

        if (onOpenTab) {
            onOpenTab(tab);
            return;
        }

        navigate(path);
    };

    const openAssignDialog = () => {
        setSelectedAssignee(returnPackage?.assignedTo?.value ? String(returnPackage.assignedTo.value) : "");
        setAssignDialogOpen(true);
    };

    const assignReturn = async () => {
        if (!returnPackage || !selectedAssignee) {
            return;
        }

        setSaving(true);
        setNotice(null);
        try {
            await ReturnService.assign(returnPackage.returnPackageId.value, selectedAssignee);
            const {data: updatedReturnPackage} = await ReturnService.get(returnPackage.returnPackageId.value);
            setAssignDialogOpen(false);
            setReturnPackages((currentReturnPackages) => currentReturnPackages.map((item) => (
                item.returnPackageId.value === updatedReturnPackage.returnPackageId.value
                    ? updatedReturnPackage
                    : item
            )));
            selectReturnPackage(updatedReturnPackage);
            setNotice({severity: "success", message: pl.returns.messages.assignSuccess});
        } catch (error) {
            setNotice({
                severity: "error",
                message: getBackendErrorMessage(error, pl.returns.messages.assignError),
            });
        } finally {
            setSaving(false);
        }
    };

    const applyStatusAction = async () => {
        if (!returnPackage || !confirmation) {
            return;
        }

        setSaving(true);
        setNotice(null);
        try {
            if (confirmation === "process") {
                await ReturnService.process(returnPackage.returnPackageId.value);
            } else if (confirmation === "complete") {
                await ReturnService.complete(returnPackage.returnPackageId.value);
            } else {
                await ReturnService.cancel(returnPackage.returnPackageId.value);
            }
            const successMessage = confirmation === "process"
                ? pl.returns.messages.processSuccess
                : confirmation === "complete"
                    ? pl.returns.messages.completeSuccess
                    : pl.returns.messages.cancelSuccess;
            const {data: updatedReturnPackage} = await ReturnService.get(returnPackage.returnPackageId.value);
            setConfirmation(null);
            setReturnPackages((currentReturnPackages) => currentReturnPackages.map((item) => (
                item.returnPackageId.value === updatedReturnPackage.returnPackageId.value
                    ? updatedReturnPackage
                    : item
            )));
            selectReturnPackage(updatedReturnPackage);
            setNotice({severity: "success", message: successMessage});
        } catch (error) {
            setNotice({
                severity: "error",
                message: getBackendErrorMessage(error, pl.returns.messages.statusUpdateError),
            });
        } finally {
            setSaving(false);
        }
    };

    const validateToken = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!validTokenForm) {
            return;
        }

        setSaving(true);
        setTokenResult(null);
        try {
            const response = await ReturnService.validateToken({
                shipmentId: tokenShipmentId.trim(),
                returnToken: token.trim(),
            });
            setTokenResult(response.data.valid);
        } catch (error) {
            setNotice({
                severity: "error",
                message: getBackendErrorMessage(error, pl.returns.messages.tokenValidationError),
            });
        } finally {
            setSaving(false);
        }
    };

    const copyToken = async () => {
        if (!returnPackage?.returnToken?.value) {
            return;
        }

        try {
            await copyText(returnPackage.returnToken.value);
            setNotice({severity: "success", message: pl.returns.messages.tokenCopied});
        } catch (error) {
            setNotice({severity: "error", message: pl.returns.messages.tokenCopyError});
        }
    };

    return (
        <main className={detailMode ? "returns-page returns-details-page" : "returns-page"}>
            <div className="returns-shell">
                <header className="returns-header">
                    <div className="returns-title">
                        <span className="returns-title-icon"><Loop /></span>
                        <div>
                            <Typography variant="h4">
                                {detailMode ? pl.returns.details.title : pl.returns.page.title}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                {detailMode ? `#${returnId}` : pl.returns.page.subtitle}
                            </Typography>
                        </div>
                    </div>
                    {detailMode ? (
                        <Button startIcon={<ArrowBack />} variant="outlined" onClick={() => navigate("/returns")}>
                            {pl.returns.actions.backToList}
                        </Button>
                    ) : (
                        <Button startIcon={<Inventory2Outlined />} onClick={openCreateDialog}>
                            {pl.returns.actions.create}
                        </Button>
                    )}
                </header>

                {notice ? <Alert severity={notice.severity} onClose={() => setNotice(null)}>{notice.message}</Alert> : null}

                {!detailMode ? <>
                <section className="returns-lookup-panel" aria-labelledby="returns-lookup-title">
                    <div>
                        <span className="returns-section-kicker">{pl.returns.lookup.kicker}</span>
                        <Typography id="returns-lookup-title" variant="h6">{pl.returns.lookup.title}</Typography>
                        <p>{pl.returns.lookup.description}</p>
                    </div>
                    <form className="returns-lookup-form" onSubmit={searchReturn}>
                        <TextField
                            label={pl.returns.fields.returnId}
                            inputMode="numeric"
                            placeholder={pl.returns.lookup.placeholder}
                            value={lookupId}
                            onChange={(event) => setLookupId(event.target.value)}
                        />
                        <Button disabled={!validLookupId || loading} startIcon={loading ? <CircularProgress size={18} /> : <Search />} type="submit">
                            {pl.returns.actions.search}
                        </Button>
                    </form>
                </section>

                <section className="returns-list-card" aria-labelledby="returns-list-title">
                    <div className="returns-list-header">
                        <div>
                            <span className="returns-section-kicker">{pl.returns.list.kicker}</span>
                            <Typography id="returns-list-title" variant="h6">{pl.returns.list.title}</Typography>
                            <p>{pl.returns.list.description}</p>
                        </div>
                        <DepartmentPicker
                            floating
                            className="returns-department-filter"
                            clearable={false}
                            departments={availableDepartments}
                            label={pl.returns.list.departmentFilter}
                            value={departmentFilter}
                            valueBy="code"
                            onChange={(nextDepartmentCode) => {
                                setDepartmentFilter(nextDepartmentCode);
                                setReturnPackage(null);
                            }}
                        />
                    </div>

                    <TableContainer className="returns-table-container">
                            <Table className="returns-table" aria-label={pl.returns.list.tableLabel}>
                                <TableHead>
                                    <TableRow>
                                        <TableCell component="th">{pl.returns.fields.returnId}</TableCell>
                                        <TableCell component="th">{pl.returns.fields.trackingNumber}</TableCell>
                                        <TableCell component="th">{pl.returns.fields.returnTrackingNumber}</TableCell>
                                        <TableCell component="th">{pl.returns.list.status}</TableCell>
                                        <TableCell component="th">{pl.returns.fields.assignedDepartment}</TableCell>
                                        <TableCell component="th">{pl.returns.fields.reasonCode}</TableCell>
                                        <TableCell component="th">{pl.returns.list.updatedAt}</TableCell>
                                        <TableCell align="right" component="th">{pl.returns.list.actions}</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {listLoading ? (
                                        <TableRow>
                                            <TableCell colSpan={8}>
                                                <div className="returns-table-state" role="status">
                                                    <CircularProgress size={20} />
                                                    {pl.returns.list.loading}
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ) : listError ? (
                                        <TableRow>
                                            <TableCell colSpan={8}>
                                                <div className="returns-table-state returns-table-error" role="alert">
                                                    <span>{listError}</span>
                                                    <Button variant="outlined" onClick={() => setListReloadKey((key) => key + 1)}>
                                                        {pl.returns.actions.retry}
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ) : returnPackages.length ? returnPackages.map((item) => (
                                        <TableRow
                                            key={item.returnPackageId.value}
                                            selected={item.returnPackageId.value === returnPackage?.returnPackageId.value}
                                        >
                                            <TableCell component="th" scope="row">{item.returnPackageId.value}</TableCell>
                                            <TableCell>{item.trackingNumber?.value || item.shipmentId.value}</TableCell>
                                            <TableCell>{valueOrDash(item.returnTrackingNumber?.value || item.returnShipmentId?.value)}</TableCell>
                                            <TableCell>
                                                <Chip
                                                    className={`return-status return-status-${item.returnStatus.toLowerCase()}`}
                                                    label={returnStatusLabel(item.returnStatus)}
                                                    size="small"
                                                />
                                            </TableCell>
                                            <TableCell>{valueOrDash(item.assignedDepartmentCode?.value)}</TableCell>
                                            <TableCell>{returnReasonLabel(item.reasonCode?.value)}</TableCell>
                                            <TableCell>{formatDateTime(item.updatedAt)}</TableCell>
                                            <TableCell align="right">
                                                <Button variant="text" onClick={() => openReturnDetails(item.returnPackageId.value)}>
                                                    {pl.returns.actions.open}
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    )) : (
                                        <TableRow>
                                            <TableCell colSpan={8}>
                                                <div className="returns-table-empty">{pl.returns.list.noDepartmentResults}</div>
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </TableContainer>
                </section>
                </> : null}

                {detailMode && loading ? (
                    <section className="returns-detail-card">
                        <div className="returns-table-state" role="status">
                            <CircularProgress size={24} />
                            {pl.common.loading}
                        </div>
                    </section>
                ) : null}

                {detailMode && returnPackage && !loading ? (
                    <div className="return-details">
                        <section className={`return-hero return-hero-${returnPackage.returnStatus.toLowerCase()}`}>
                            <div className="return-hero-main">
                                <span className="return-hero-icon">
                                    {returnPackage.returnStatus === "COMPLETED" ? <TaskAlt /> : returnPackage.returnStatus === "CANCELLED" ? <Block /> : <Loop />}
                                </span>
                                <div>
                                    <div className="return-hero-heading">
                                        <Typography variant="h5">{pl.returns.details.headline[returnPackage.returnStatus]}</Typography>
                                        <Chip
                                            className={`return-status return-status-${returnPackage.returnStatus.toLowerCase()}`}
                                            label={returnStatusLabel(returnPackage.returnStatus)}
                                            size="small"
                                        />
                                    </div>
                                    <p>{pl.returns.details.hint[returnPackage.returnStatus]}</p>
                                </div>
                            </div>
                            <div className="return-hero-actions">
                                {returnPackage.returnStatus === "CREATED" ? (
                                    <Button startIcon={<Loop />} onClick={() => setConfirmation("process")}>
                                        {pl.returns.actions.process}
                                    </Button>
                                ) : null}
                                {returnPackage.returnStatus === "PROCESSING" ? (
                                    <Button startIcon={<CheckCircleOutline />} onClick={() => setConfirmation("complete")}>
                                        {pl.returns.actions.complete}
                                    </Button>
                                ) : null}
                                {!terminal ? (
                                    <Button className="return-cancel-button" color="error" startIcon={<DeleteOutline />} variant="text" onClick={() => setConfirmation("cancel")}>
                                        {pl.returns.actions.cancelReturn}
                                    </Button>
                                ) : null}
                                <IconButton aria-label={pl.common.refresh} disabled={loading} onClick={() => loadReturn(returnId)}>
                                    <Refresh />
                                </IconButton>
                            </div>
                        </section>

                        {returnPackage.returnStatus !== "CANCELLED" ? (
                            <section className="return-progress" aria-label={pl.returns.details.progress}>
                                {returnProgressSteps.map((step, index) => {
                                    const currentIndex = returnProgressSteps.indexOf(returnPackage.returnStatus);
                                    const state = index < currentIndex || returnPackage.returnStatus === "COMPLETED"
                                        ? "done"
                                        : index === currentIndex ? "current" : "upcoming";
                                    return (
                                        <div key={step} className={`return-progress-step return-progress-${state}`}>
                                            <span>{state === "done" ? <CheckCircle /> : index + 1}</span>
                                            <strong>{returnStatusLabel(step)}</strong>
                                        </div>
                                    );
                                })}
                            </section>
                        ) : null}

                        <div className="return-details-grid">
                            <section className="return-panel return-area-reason">
                                <header className="return-panel-header">
                                    <span className="return-panel-icon"><ChatBubbleOutline /></span>
                                    <Typography variant="h6">{pl.returns.details.reasonTitle}</Typography>
                                    {!terminal ? (
                                        <Button startIcon={<EditOutlined />} variant="text" onClick={() => setReasonDialogOpen(true)}>
                                            {pl.common.edit}
                                        </Button>
                                    ) : null}
                                </header>
                                <Chip className="return-reason-chip" label={returnReasonLabel(returnPackage.reasonCode.value)} size="small" />
                                <blockquote className="return-reason-text">{valueOrDash(returnPackage.reason)}</blockquote>
                            </section>

                            <section className="return-panel return-area-people">
                                <header className="return-panel-header">
                                    <span className="return-panel-icon"><PeopleAlt /></span>
                                    <Typography variant="h6">{pl.returns.details.peopleTitle}</Typography>
                                    {!terminal ? (
                                        <Button startIcon={<PersonAdd />} variant="text" onClick={openAssignDialog}>
                                            {pl.returns.actions.assign}
                                        </Button>
                                    ) : null}
                                </header>
                                <div className="return-person">
                                    <span className="return-avatar">{initials(userLabel(returnPackage.assignedTo, returnPackage.assignedToUsername))}</span>
                                    <div>
                                        <small>{pl.returns.fields.assignedTo}</small>
                                        <strong>{userLabel(returnPackage.assignedTo, returnPackage.assignedToUsername)}</strong>
                                    </div>
                                </div>
                                <p className="return-panel-text">
                                    {pl.returns.fields.processedBy}: {userLabel(returnPackage.processedBy, returnPackage.processedByUsername)}
                                </p>
                            </section>

                            <section className="return-panel return-area-shipments">
                                <header className="return-panel-header">
                                    <span className="return-panel-icon"><LocalShipping /></span>
                                    <Typography variant="h6">{pl.returns.details.shipmentsTitle}</Typography>
                                </header>
                                <div className="return-shipment">
                                    <small>{pl.returns.fields.trackingNumber}</small>
                                    <strong>{returnPackage.trackingNumber?.value || `#${returnPackage.shipmentId.value}`}</strong>
                                    {returnPackage.trackingNumber?.value ? (
                                        <Button
                                            endIcon={<ChevronRight />}
                                            variant="outlined"
                                            onClick={() => openShipment(returnPackage.trackingNumber!.value)}
                                        >
                                            {pl.returns.actions.openShipment}
                                        </Button>
                                    ) : null}
                                </div>
                                <div className="return-shipment">
                                    <small>{pl.returns.fields.returnTrackingNumber}</small>
                                    <strong>
                                        {returnPackage.returnShipmentId
                                            ? returnPackage.returnTrackingNumber?.value || `#${returnPackage.returnShipmentId.value}`
                                            : pl.returns.details.noReturnShipment}
                                    </strong>
                                    {returnPackage.returnTrackingNumber?.value ? (
                                        <Button
                                            endIcon={<ChevronRight />}
                                            variant="outlined"
                                            onClick={() => openShipment(returnPackage.returnTrackingNumber!.value)}
                                        >
                                            {pl.returns.actions.openReturnShipment}
                                        </Button>
                                    ) : null}
                                </div>
                            </section>

                            <section className="return-panel return-area-route">
                                <header className="return-panel-header">
                                    <span className="return-panel-icon"><Route /></span>
                                    <Typography variant="h6">{pl.returns.details.routeTitle}</Typography>
                                </header>
                                <div className="return-route">
                                    <div>
                                        <small>{pl.returns.fields.returnedDepartment}</small>
                                        <strong>{valueOrDash(returnPackage.returnedDepartmentCode?.value)}</strong>
                                    </div>
                                    <ChevronRight />
                                    <div>
                                        <small>{pl.returns.fields.assignedDepartment}</small>
                                        <strong>{valueOrDash(returnPackage.assignedDepartmentCode?.value)}</strong>
                                    </div>
                                </div>
                            </section>

                            <section className="return-panel return-token-panel return-area-token">
                                <header className="return-panel-header">
                                    <span className="return-panel-icon"><VpnKey /></span>
                                    <Typography variant="h6">{pl.returns.fields.returnToken}</Typography>
                                </header>
                                {returnPackage.returnToken?.value ? (
                                    <>
                                        <div className="return-token-value">
                                            <code>{returnPackage.returnToken.value}</code>
                                            <Button startIcon={<ContentCopy />} variant="outlined" onClick={copyToken}>
                                                {pl.returns.actions.copyToken}
                                            </Button>
                                        </div>
                                        <p className="return-panel-text">{pl.returns.details.tokenHint}</p>
                                    </>
                                ) : (
                                    <p className="return-panel-text">{pl.returns.details.tokenMissing}</p>
                                )}
                            </section>

                            <section className="return-panel return-area-verify">
                                <header className="return-panel-header">
                                    <span className="return-panel-icon"><Shield /></span>
                                    <Typography variant="h6">{pl.returns.tokenValidation.title}</Typography>
                                </header>
                                <p className="return-panel-text">{pl.returns.tokenValidation.description}</p>
                                <form className="return-token-form" onSubmit={validateToken}>
                                    <TextField
                                        label={pl.returns.fields.shipmentId}
                                        inputMode="numeric"
                                        value={tokenShipmentId}
                                        onChange={(event) => {
                                            setTokenShipmentId(event.target.value);
                                            setTokenResult(null);
                                        }}
                                    />
                                    <TextField
                                        label={pl.returns.fields.returnToken}
                                        value={token}
                                        onChange={(event) => {
                                            setToken(event.target.value);
                                            setTokenResult(null);
                                        }}
                                    />
                                    <Button disabled={!validTokenForm || saving} type="submit" variant="outlined">
                                        {pl.returns.actions.validateToken}
                                    </Button>
                                </form>
                                {tokenResult !== null ? (
                                    <Alert severity={tokenResult ? "success" : "error"}>
                                        {tokenResult ? pl.returns.messages.tokenValid : pl.returns.messages.tokenInvalid}
                                    </Alert>
                                ) : null}
                            </section>

                            <section className="return-panel return-area-history">
                                <header className="return-panel-header">
                                    <span className="return-panel-icon"><History /></span>
                                    <Typography variant="h6">{pl.returns.timeline.title}</Typography>
                                </header>
                                <ol className="returns-timeline">
                                    <li>
                                        <span />
                                        <div><strong>{pl.returns.timeline.created}</strong><small>{formatDateTime(returnPackage.createdAt)}</small></div>
                                    </li>
                                    <li>
                                        <span />
                                        <div><strong>{pl.returns.timeline.updated}</strong><small>{formatDateTime(returnPackage.updatedAt)}</small></div>
                                    </li>
                                </ol>
                            </section>
                        </div>
                    </div>
                ) : null}
            </div>

            <Dialog className="returns-dialog" fullWidth maxWidth="sm" open={createDialogOpen} onClose={() => !saving && setCreateDialogOpen(false)}>
                <form onSubmit={createReturn}>
                    <DialogTitle>{pl.returns.create.title}</DialogTitle>
                    <DialogContent className="returns-dialog-content">
                        <DialogContentText>{pl.returns.create.description}</DialogContentText>
                        <div className="returns-form-grid">
                            <TextField
                                required
                                label={pl.returns.fields.trackingNumber}
                                value={createForm.trackingNumber}
                                onChange={(event) => setCreateForm({...createForm, trackingNumber: event.target.value})}
                            />
                            <DepartmentPicker
                                floating
                                required
                                clearable={false}
                                departments={availableDepartments}
                                disabled={departmentsLoading || !availableDepartments.length}
                                label={pl.returns.fields.assignedDepartment}
                                placeholder={availableDepartments.length ? undefined : departmentsLoading
                                    ? pl.returns.create.departmentsLoading
                                    : pl.returns.create.noAvailableDepartments}
                                value={createForm.departmentCode}
                                valueBy="code"
                                onChange={(nextDepartmentCode) => setCreateForm({...createForm, departmentCode: nextDepartmentCode})}
                            />
                            <TextField
                                select
                                required
                                label={pl.returns.fields.reasonCode}
                                value={createForm.reasonCode}
                                onChange={(event) => setCreateForm({...createForm, reasonCode: event.target.value as ReturnReasonCode})}
                            >
                                {returnReasonCodes.map((reasonCode) => (
                                    <MenuItem key={reasonCode} value={reasonCode}>{pl.returns.reasonCodes[reasonCode]}</MenuItem>
                                ))}
                            </TextField>
                            <TextField
                                required
                                className="returns-form-wide"
                                label={pl.returns.fields.reason}
                                multiline
                                rows={4}
                                value={createForm.reason}
                                onChange={(event) => setCreateForm({...createForm, reason: event.target.value})}
                            />
                        </div>
                        {departmentsError ? (
                            <Alert
                                action={(
                                    <Button size="small" variant="text" onClick={() => setDepartmentsReloadKey((key) => key + 1)}>
                                        {pl.returns.actions.retry}
                                    </Button>
                                )}
                                severity="error"
                            >
                                {departmentsError}
                            </Alert>
                        ) : null}
                    </DialogContent>
                    <DialogActions>
                        <Button disabled={saving} variant="text" onClick={() => setCreateDialogOpen(false)}>{pl.common.cancel}</Button>
                        <Button disabled={!validCreateForm || saving} startIcon={saving ? <CircularProgress size={18} /> : <Loop />} type="submit">
                            {pl.returns.actions.create}
                        </Button>
                    </DialogActions>
                </form>
            </Dialog>

            <Dialog className="returns-dialog" fullWidth maxWidth="xs" open={reasonDialogOpen} onClose={() => !saving && setReasonDialogOpen(false)}>
                <DialogTitle>{pl.returns.reasonDialog.title}</DialogTitle>
                <DialogContent className="returns-dialog-content">
                    <DialogContentText>{pl.returns.reasonDialog.description}</DialogContentText>
                    <TextField
                        select
                        label={pl.returns.fields.reasonCode}
                        value={selectedReasonCode}
                        onChange={(event) => setSelectedReasonCode(event.target.value as ReturnReasonCode)}
                    >
                        {returnReasonCodes.map((reasonCode) => (
                            <MenuItem key={reasonCode} value={reasonCode}>{pl.returns.reasonCodes[reasonCode]}</MenuItem>
                        ))}
                    </TextField>
                </DialogContent>
                <DialogActions>
                    <Button disabled={saving} variant="text" onClick={() => setReasonDialogOpen(false)}>{pl.common.cancel}</Button>
                    <Button disabled={saving} onClick={changeReasonCode}>{pl.common.saveChanges}</Button>
                </DialogActions>
            </Dialog>

            <Dialog className="returns-dialog" fullWidth maxWidth="xs" open={assignDialogOpen} onClose={() => !saving && setAssignDialogOpen(false)}>
                <DialogTitle>{pl.returns.assignDialog.title}</DialogTitle>
                <DialogContent className="returns-dialog-content">
                    <DialogContentText>{pl.returns.assignDialog.description}</DialogContentText>
                    <TextField
                        select
                        label={pl.returns.assignDialog.assignee}
                        value={selectedAssignee}
                        onChange={(event) => setSelectedAssignee(event.target.value)}
                    >
                        {assignableUsers.map((operatorUser) => (
                            <MenuItem key={String(operatorUser.userId.value)} value={String(operatorUser.userId.value)}>
                                {userHandle(operatorUser.username)} · {operatorUser.firstName} {operatorUser.lastName}
                            </MenuItem>
                        ))}
                    </TextField>
                </DialogContent>
                <DialogActions>
                    <Button disabled={saving} variant="text" onClick={() => setAssignDialogOpen(false)}>{pl.common.cancel}</Button>
                    <Button disabled={saving || !selectedAssignee} onClick={assignReturn}>{pl.common.saveChanges}</Button>
                </DialogActions>
            </Dialog>

            <Dialog className="returns-dialog returns-confirmation-dialog" maxWidth="xs" open={Boolean(confirmation)} onClose={() => !saving && setConfirmation(null)}>
                <DialogTitle>
                    {confirmation === "process"
                        ? pl.returns.confirmation.processTitle
                        : confirmation === "complete"
                            ? pl.returns.confirmation.completeTitle
                            : pl.returns.confirmation.cancelTitle}
                </DialogTitle>
                <DialogContent>
                    <DialogContentText>
                        {confirmation === "process"
                            ? pl.returns.confirmation.processDescription
                            : confirmation === "complete"
                                ? pl.returns.confirmation.completeDescription
                                : pl.returns.confirmation.cancelDescription}
                    </DialogContentText>
                </DialogContent>
                <DialogActions>
                    <Button disabled={saving} variant="text" onClick={() => setConfirmation(null)}>{pl.common.cancel}</Button>
                    <Button color={confirmation === "cancel" ? "error" : "primary"} disabled={saving} onClick={applyStatusAction}>
                        {confirmation === "process"
                            ? pl.returns.actions.process
                            : confirmation === "complete"
                                ? pl.returns.actions.complete
                                : pl.returns.actions.cancelReturn}
                    </Button>
                </DialogActions>
            </Dialog>
        </main>
    );
}

export default Returns;
