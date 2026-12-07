import React, {ChangeEvent, useEffect, useMemo, useRef, useState} from "react";
import {
    Alert,
    Button,
    Chip,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    MenuItem,
    Snackbar,
    TextField,
    Typography,
} from "components/ui";
import {
    Add,
    BookmarkAdd,
    FilterList,
    InfoOutlined,
    Inventory2,
    Print,
    QrCode2,
    Refresh,
    TableView,
} from "components/ui/icons";
import {Link, useNavigate} from "react-router-dom";
import Department from "../../class/depots/Department";
import DepartmentService from "../../hooks/DepartmentService";
import ShipmentService from "../../hooks/ShipmentService";
import DocumentService from "../../hooks/DocumentService";
import TrackingService from "../../hooks/TrackingService";
import {isFeatureDisabled, useOperatorCapabilities} from "../AppShell/OperatorCapabilitiesContext";
import PalletService from "../../hooks/PalletService";
import {useAuthState} from "../../auth/AuthState";
import {ApiErrorResponse} from "../../api/ApiResult";
import {
    ExternalTrackingResult,
    TrackingProvider,
    TrackingProviderId,
} from "../GlobalConfiguration/model/TrackingIntegration";
import {
    DepartmentIdDto,
    shipmentPriorities,
    ShipmentDto,
    ShipmentPriorityDto,
    ShipmentSearchRequestApi,
    ShipmentStatusDto,
} from "./dto/ShipmentDto";
import pl from "../../i18n/translate";
import {AppTabDefinition} from "../AppShell/types";
import {departmentCodeLabel, formatDeliveryDateTime} from "../Deliveries/deliveryLabels";
import {exportShipmentExcel, exportShipmentsExcel} from "./shipmentExcelExport";
import {
    createShipmentSavedView,
    loadShipmentSavedViews,
    ShipmentListFilters,
    ShipmentListStatusFilter,
    ShipmentSavedView,
    storeShipmentSavedViews,
} from "./shipmentSavedViews";
import {palletDetailsPath, palletDetailsTab} from "../Pallets/palletNavigation";
import "./styles/shipments.css";
import {getBackendErrorMessage} from "../../api/errorMessage";

type Notice = {
    severity: "success" | "error" | "info";
    message: string;
};

type ShipmentRow = {
    id: string;
    dimensions: string;
    sender: string;
    recipient: string;
    createdDate: string;
    deliveryDate: string;
    origin: string;
    currentDepartment: string;
    price: string;
    user: string;
    destination: string;
    relatedTrackingNumber: string | null;
    palletTrackingNumber: string | null;
    status: ShipmentStatusDto;
};

const shipmentTranslations = pl.shipments;
const trackingProviderCache: {loaded: boolean; providers: TrackingProvider[]} = {
    loaded: false,
    providers: [],
};
const SHIPMENT_PAGE_SIZE = 25;

type ShipmentPageRequest = Parameters<typeof ShipmentService.search>[0];
let pendingShipmentPage: {key: string; promise: ReturnType<typeof ShipmentService.search>} | null = null;

const searchShipmentPage = (request: ShipmentPageRequest) => {
    const key = JSON.stringify(request);
    if (pendingShipmentPage?.key === key) {
        return pendingShipmentPage.promise;
    }
    const promise = ShipmentService.search(request).finally(() => {
        if (pendingShipmentPage?.promise === promise) {
            pendingShipmentPage = null;
        }
    });
    pendingShipmentPage = {key, promise};
    return promise;
};
const PAGE_WINDOW = 5;

const visiblePageNumbers = (page: number, totalPages: number) => {
    const count = Math.min(PAGE_WINDOW, totalPages);
    const first = Math.max(0, Math.min(page - Math.floor(PAGE_WINDOW / 2), totalPages - count));
    return Array.from({length: count}, (_, index) => first + index);
};

const formatPersonName = (firstName?: string, lastName?: string, fallback = "-") => {
    const fullName = `${firstName || ""} ${lastName || ""}`.trim();
    return fullName || fallback;
};

const formatShipmentDate = (date?: string | null) => {
    if (!date) {
        return "-";
    }

    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) {
        return date;
    }

    return parsedDate.toLocaleDateString(pl.common.locale, {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const formatPrice = (shipment: ShipmentDto) => {
    if (!shipment.price) {
        return "-";
    }

    return `${shipment.price.amount.toLocaleString(pl.common.locale)} ${shipment.price.currency}`;
};

const deliveryDateLabel = (shipment: ShipmentDto) => {
    if (shipment.delivery?.deliveredAt) {
        return formatShipmentDate(shipment.delivery.deliveredAt);
    }
    return shipment.delivery?.plannedDeliveryAt
        ? `${shipmentTranslations.table.planned} ${formatShipmentDate(shipment.delivery.plannedDeliveryAt)}`
        : pl.common.dash;
};

const mapShipmentToRow = (shipment: ShipmentDto, origin: string, currentDepartment: string,
                          destination: string): ShipmentRow => ({
    id: shipment.trackingNumber?.value || `#${shipment.shipmentId.value}`,
    dimensions: shipment.dimensions
        ? `${shipment.dimensions.length} × ${shipment.dimensions.width} × ${shipment.dimensions.height} ${shipment.dimensions.unit}`
        : pl.common.dash,
    sender: formatPersonName(shipment.sender?.firstName, shipment.sender?.lastName, shipmentTranslations.table.fallbackSender),
    recipient: formatPersonName(shipment.recipient?.firstName, shipment.recipient?.lastName, shipmentTranslations.table.fallbackRecipient),
    createdDate: formatDeliveryDateTime(shipment.createdAt),
    deliveryDate: deliveryDateLabel(shipment),
    origin,
    currentDepartment,
    price: formatPrice(shipment),
    user: shipment.delivery?.courierName || shipmentTranslations.table.unassigned,
    destination,
    relatedTrackingNumber: shipment.relatedTrackingNumber?.value || null,
    palletTrackingNumber: shipment.palletTrackingNumber?.value || null,
    status: shipment.shipmentStatus,
});

const statusClassName = (status: ShipmentStatusDto) => `tm-status tm-status-${status.toLowerCase()}`;

const shipmentRowClassName = (shipment: ShipmentDto) => {
    if (shipment.shipmentStatus === "LOST") {
        return "tm-clickable-row tm-row-lost";
    }
    return shipment.incidentReported ? "tm-clickable-row tm-row-incident" : "tm-clickable-row";
};

const avatarFor = (name: string) => name.trim().slice(0, 1).toUpperCase() || "?";

type ShipmentStatusFilter = ShipmentListStatusFilter;

const DEFAULT_STATUS_FILTER: ShipmentStatusFilter = "ALL";

type ShipmentListProps = {
    onOpenTab?: (tab: AppTabDefinition) => void;
    variant?: "list" | "details";
};

const ShipmentList: React.FC<ShipmentListProps> = ({onOpenTab, variant = "list"}) => {
    const navigate = useNavigate();
    const [lookupTrackingNumber, setLookupTrackingNumber] = useState<string>("");
    const [lookupId, setLookupId] = useState<string>("");
    const [appliedLookupTrackingNumber, setAppliedLookupTrackingNumber] = useState<string>("");
    const [appliedLookupId, setAppliedLookupId] = useState<string>("");
    const [activeStatus, setActiveStatus] = useState<ShipmentStatusFilter>(DEFAULT_STATUS_FILTER);
    const [filtersExpanded, setFiltersExpanded] = useState<boolean>(false);
    const [shipmentPriorityFilter, setShipmentPriorityFilter] = useState<ShipmentPriorityDto | "">("");
    const [senderNameFilter, setSenderNameFilter] = useState<string>("");
    const [recipientNameFilter, setRecipientNameFilter] = useState<string>("");
    const [minPriceFilter, setMinPriceFilter] = useState<string>("");
    const [maxPriceFilter, setMaxPriceFilter] = useState<string>("");
    const [currencyFilter, setCurrencyFilter] = useState<string>("");
    const [lockedFilter, setLockedFilter] = useState<"ALL" | "YES" | "NO">("ALL");
    const [createdFromFilter, setCreatedFromFilter] = useState<string>("");
    const [createdToFilter, setCreatedToFilter] = useState<string>("");
    const [shipments, setShipments] = useState<ShipmentDto[]>([]);
    const [appliedCriteria, setAppliedCriteria] = useState<ShipmentSearchRequestApi>({});
    const [page, setPage] = useState<number>(0);
    const [totalPages, setTotalPages] = useState<number>(0);
    const [totalElements, setTotalElements] = useState<number>(0);
    const [reloadKey, setReloadKey] = useState<number>(0);
    const [notice, setNotice] = useState<Notice | null>(null);
    const [loading, setLoading] = useState<boolean>(false);
    const [searchSource, setSearchSource] = useState<"SYSTEM" | "EXTERNAL">("SYSTEM");
    const {features: operatorFeatures} = useOperatorCapabilities();
    const externalTrackingEnabled = !isFeatureDisabled(operatorFeatures, "TRACKING");
    const [trackingProviders, setTrackingProviders] = useState<TrackingProvider[]>(trackingProviderCache.providers);
    const [trackingProvider, setTrackingProvider] = useState<TrackingProviderId | "">("");
    const [externalLoading, setExternalLoading] = useState(false);
    const [externalResult, setExternalResult] = useState<ExternalTrackingResult | null>(null);
    const [selectedShipmentId, setSelectedShipmentId] = useState<string | null>(null);
    const [documentLoading, setDocumentLoading] = useState<"excel" | "label" | null>(null);
    const [qrPreviewUrl, setQrPreviewUrl] = useState<string | null>(null);
    const qrPreviewRef = useRef<HTMLIFrameElement | null>(null);
    const {user} = useAuthState();
    const [checkedShipments, setCheckedShipments] = useState<Record<string, ShipmentDto>>({});
    const [bulkLoading, setBulkLoading] = useState<"excel" | "pallet" | null>(null);
    const [savedViews, setSavedViews] = useState<ShipmentSavedView[]>(() => loadShipmentSavedViews(user?.username));
    const [saveViewOpen, setSaveViewOpen] = useState(false);
    const [newViewName, setNewViewName] = useState("");
    const [viewNameError, setViewNameError] = useState<string | null>(null);

    const [departments, setDepartments] = useState<Department[]>([]);
    const shipmentRows = useMemo(() => {
        const departmentLabel = (departmentId?: DepartmentIdDto | null) =>
            departmentCodeLabel(departments, departmentId ? String(departmentId.value) : null);
        return shipments.map((shipment) => mapShipmentToRow(shipment,
            departmentLabel(shipment.delivery?.originDepartmentId),
            departmentLabel(shipment.delivery?.currentDepartmentId),
            departmentLabel(shipment.delivery?.destinationDepartmentId)));
    }, [shipments, departments]);
    const selectedShipment = shipments.find((shipment) => shipment.shipmentId.value === selectedShipmentId) || null;

    const changeStatus = (status: ShipmentStatusFilter) => {
        setActiveStatus(status);
        setPage(0);
    };

    const normalizeShipmentId = (value: string): string => {
        const trimmedValue = value.trim();
        if (!/^\d+$/.test(trimmedValue) || /^0+$/.test(trimmedValue)) {
            throw new Error(shipmentTranslations.table.invalidShipmentId);
        }

        return trimmedValue;
    };

    const showError = (error: unknown) => {
        const apiError = error as ApiErrorResponse;
        const message = apiError.message || (error as Error).message || shipmentTranslations.messages.operationFailed;
        setNotice({severity: "error", message});
    };

    const findByTrackingNumber = () => {
        const trackingNumber = lookupTrackingNumber.trim();
        if (searchSource === "EXTERNAL") {
            if (!trackingProvider) {
                setNotice({severity: "error", message: shipmentTranslations.externalSearch.noProviders});
                return;
            }

            setExternalLoading(true);
            setExternalResult(null);
            TrackingService.search(trackingProvider, [trackingNumber])
                .then((response) => {
                    const result = response.data[0];
                    if (!result) {
                        setNotice({severity: "error", message: shipmentTranslations.table.localFilterNotFound});
                        return;
                    }
                    setExternalResult(result);
                })
                .catch(showError)
                .finally(() => setExternalLoading(false));
            return;
        }

        setAppliedLookupId("");
        setAppliedLookupTrackingNumber(trackingNumber);
        setActiveStatus(DEFAULT_STATUS_FILTER);
        setAppliedCriteria((current) => ({...current, shipmentId: null, trackingNumber}));
        setPage(0);
        setNotice({severity: "success", message: shipmentTranslations.table.localFilterApplied});
    };

    const findById = () => {
        let shipmentId: string;
        try {
            shipmentId = normalizeShipmentId(lookupId);
        } catch (error) {
            setNotice({severity: "error", message: (error as Error).message});
            return;
        }

        setAppliedLookupTrackingNumber("");
        setAppliedLookupId(shipmentId);
        setActiveStatus(DEFAULT_STATUS_FILTER);
        setAppliedCriteria((current) => ({...current, shipmentId, trackingNumber: null}));
        setPage(0);
        setNotice({severity: "success", message: shipmentTranslations.table.localFilterApplied});
    };

    const clearLookups = () => {
        setLookupId("");
        setLookupTrackingNumber("");
        setAppliedLookupId("");
        setAppliedLookupTrackingNumber("");
        setExternalResult(null);
    };

    const clearLocalFilters = () => {
        clearLookups();
        setAppliedCriteria((current) => ({...current, shipmentId: null, trackingNumber: null}));
        setPage(0);
    };

    const priceFilterValue = (value: string): number | null => {
        if (!value.trim()) {
            return null;
        }

        const price = Number(value.replace(",", "."));
        if (!Number.isFinite(price) || price < 0) {
            throw new Error(shipmentTranslations.filters.invalidPrice);
        }

        return price;
    };

    const dateFilterValue = (value: string, endOfDay = false): string | null => {
        if (!value) {
            return null;
        }

        return `${value}T${endOfDay ? "23:59:59" : "00:00:00"}`;
    };

    const currentFilters = (): ShipmentListFilters => ({
        status: activeStatus,
        priority: shipmentPriorityFilter,
        senderName: senderNameFilter,
        recipientName: recipientNameFilter,
        minPrice: minPriceFilter,
        maxPrice: maxPriceFilter,
        currency: currencyFilter,
        locked: lockedFilter,
        createdFrom: createdFromFilter,
        createdTo: createdToFilter,
    });

    const criteriaFromFilters = (filters: ShipmentListFilters): ShipmentSearchRequestApi => {
        const minPrice = priceFilterValue(filters.minPrice);
        const maxPrice = priceFilterValue(filters.maxPrice);
        if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
            throw new Error(shipmentTranslations.filters.invalidPriceRange);
        }

        return {
            shipmentPriorities: filters.priority ? [filters.priority] : [],
            senderName: filters.senderName.trim() || null,
            recipientName: filters.recipientName.trim() || null,
            minPrice,
            maxPrice,
            currency: filters.currency.trim().toUpperCase() || null,
            locked: filters.locked === "ALL" ? null : filters.locked === "YES",
            createdFrom: dateFilterValue(filters.createdFrom),
            createdTo: dateFilterValue(filters.createdTo, true),
        };
    };

    const applyAdvancedFilters = () => {
        let criteria: ShipmentSearchRequestApi;
        try {
            criteria = criteriaFromFilters(currentFilters());
        } catch (error) {
            setNotice({severity: "error", message: (error as Error).message});
            return;
        }

        clearLookups();
        setAppliedCriteria(criteria);
        setPage(0);
        setNotice({severity: "success", message: shipmentTranslations.filters.applied});
    };

    const applySavedView = (view: ShipmentSavedView) => {
        let criteria: ShipmentSearchRequestApi;
        try {
            criteria = criteriaFromFilters(view.filters);
        } catch (error) {
            setNotice({severity: "error", message: (error as Error).message});
            return;
        }

        setShipmentPriorityFilter(view.filters.priority);
        setSenderNameFilter(view.filters.senderName);
        setRecipientNameFilter(view.filters.recipientName);
        setMinPriceFilter(view.filters.minPrice);
        setMaxPriceFilter(view.filters.maxPrice);
        setCurrencyFilter(view.filters.currency);
        setLockedFilter(view.filters.locked);
        setCreatedFromFilter(view.filters.createdFrom);
        setCreatedToFilter(view.filters.createdTo);
        clearLookups();
        setActiveStatus(view.filters.status);
        setAppliedCriteria(criteria);
        setPage(0);
        setNotice({severity: "info", message: shipmentTranslations.table.savedViews.applied.replace("{value}", view.name)});
    };

    const updateSavedViews = (views: ShipmentSavedView[]) => {
        setSavedViews(views);
        storeShipmentSavedViews(views, user?.username);
    };

    const openSaveViewDialog = () => {
        setNewViewName("");
        setViewNameError(null);
        setSaveViewOpen(true);
    };

    const saveCurrentView = () => {
        if (!newViewName.trim()) {
            setViewNameError(shipmentTranslations.table.savedViews.nameRequired);
            return;
        }

        const view = createShipmentSavedView(newViewName, currentFilters());
        updateSavedViews([...savedViews, view]);
        setSaveViewOpen(false);
        setNotice({severity: "success", message: shipmentTranslations.table.savedViews.saved.replace("{value}", view.name)});
    };

    const checkedShipmentList = Object.values(checkedShipments);
    const allOnPageChecked = shipments.length > 0
        && shipments.every((shipment) => Boolean(checkedShipments[shipment.shipmentId.value]));

    const toggleShipmentChecked = (shipment: ShipmentDto) => {
        setCheckedShipments((current) => {
            const next = {...current};
            if (next[shipment.shipmentId.value]) {
                delete next[shipment.shipmentId.value];
            } else {
                next[shipment.shipmentId.value] = shipment;
            }
            return next;
        });
    };

    const togglePageChecked = () => {
        setCheckedShipments((current) => {
            const next = {...current};
            shipments.forEach((shipment) => {
                if (allOnPageChecked) {
                    delete next[shipment.shipmentId.value];
                } else {
                    next[shipment.shipmentId.value] = shipment;
                }
            });
            return next;
        });
    };

    const exportCheckedShipments = async () => {
        setBulkLoading("excel");
        try {
            await exportShipmentsExcel(checkedShipmentList);
            setNotice({
                severity: "success",
                message: shipmentTranslations.table.bulk.exported.replace("{count}", String(checkedShipmentList.length)),
            });
        } catch (error) {
            setNotice({severity: "error", message: shipmentTranslations.messages.excelExportError});
        } finally {
            setBulkLoading(null);
        }
    };

    const createPalletFromChecked = async () => {
        setBulkLoading("pallet");
        try {
            const response = await PalletService.createFromShipments(checkedShipmentList.map((shipment) => shipment.trackingNumber.value));
            const trackingNumber = response.data.trackingNumber;
            setCheckedShipments({});
            setReloadKey((current) => current + 1);
            setNotice({severity: "success", message: shipmentTranslations.table.bulk.palletCreated.replace("{value}", trackingNumber)});
            const tab = palletDetailsTab(trackingNumber);
            if (onOpenTab) {
                onOpenTab(tab);
            } else {
                navigate(tab.path);
            }
        } catch (error) {
            setNotice({severity: "error", message: getBackendErrorMessage(error, shipmentTranslations.table.bulk.palletCreateError)});
        } finally {
            setBulkLoading(null);
        }
    };

    const refreshShipments = () => {
        setReloadKey((current) => current + 1);
    };

    const resetAdvancedFilters = () => {
        setShipmentPriorityFilter("");
        setSenderNameFilter("");
        setRecipientNameFilter("");
        setMinPriceFilter("");
        setMaxPriceFilter("");
        setCurrencyFilter("");
        setLockedFilter("ALL");
        setCreatedFromFilter("");
        setCreatedToFilter("");
        clearLookups();
        setAppliedCriteria({});
        setPage(0);
    };

    useEffect(() => {
        setSavedViews(loadShipmentSavedViews(user?.username));
    }, [user?.username]);

    useEffect(() => {
        if (!externalTrackingEnabled && searchSource === "EXTERNAL") {
            setSearchSource("SYSTEM");
        }
    }, [externalTrackingEnabled, searchSource]);

    useEffect(() => {
        if (searchSource !== "EXTERNAL") {
            setExternalResult(null);
            return;
        }

        if (trackingProviderCache.loaded) {
            setTrackingProviders([...trackingProviderCache.providers]);
            setTrackingProvider((current) => current || trackingProviderCache.providers[0]?.id || "");
            return;
        }

        TrackingService.getAvailableProviders()
            .then((response) => {
                trackingProviderCache.loaded = true;
                trackingProviderCache.providers = response.data;
                setTrackingProviders([...response.data]);
                setTrackingProvider(response.data[0]?.id || "");
            })
            .catch(() => setNotice({
                severity: "error",
                message: shipmentTranslations.externalSearch.providerLoadError,
            }));
    }, [searchSource]);

    const openShipmentDetails = (shipment: ShipmentDto) => {
        const trackingNumber = shipment.trackingNumber.value;
        const label = `${pl.home.tiles.shipmentDetails.title} ${trackingNumber}`;
        const path = `/shipments/tracking/${encodeURIComponent(trackingNumber)}/edit`;
        const tab = {
            label,
            path,
        };

        if (onOpenTab) {
            onOpenTab(tab);
            return;
        }

        navigate(tab.path);
    };

    const openPallet = (palletTrackingNumber: string) => {
        const tab = palletDetailsTab(palletTrackingNumber);
        if (onOpenTab) {
            onOpenTab(tab);
        } else {
            navigate(tab.path);
        }
    };

    const openRelatedShipment = (trackingNumber: string) => {
        const tab = {
            label: `${pl.home.tiles.shipmentDetails.title} ${trackingNumber}`,
            path: `/shipments/tracking/${encodeURIComponent(trackingNumber)}/edit`,
        };
        if (onOpenTab) {
            onOpenTab(tab);
        } else {
            navigate(tab.path);
        }
    };

    const exportSelectedShipment = async () => {
        if (!selectedShipment) {
            return;
        }
        setDocumentLoading("excel");
        try {
            await exportShipmentExcel(selectedShipment);
            setNotice({severity: "success", message: shipmentTranslations.messages.documentDownloadSuccess});
        } catch (error) {
            setNotice({severity: "error", message: shipmentTranslations.messages.excelExportError});
        } finally {
            setDocumentLoading(null);
        }
    };

    const showSelectedLabel = async () => {
        if (!selectedShipment) {
            return;
        }
        setDocumentLoading("label");
        try {
            const label = await DocumentService.getQrLabel(selectedShipment.trackingNumber.value);
            setQrPreviewUrl(URL.createObjectURL(label.blob));
        } catch (error) {
            setNotice({severity: "error", message: shipmentTranslations.messages.qrCodeDownloadError});
        } finally {
            setDocumentLoading(null);
        }
    };

    useEffect(() => () => {
        if (qrPreviewUrl) {
            URL.revokeObjectURL(qrPreviewUrl);
        }
    }, [qrPreviewUrl]);

    useEffect(() => {
        let active = true;
        DepartmentService.getAll()
            .then((response) => {
                if (active) {
                    setDepartments(Array.isArray(response.data) ? response.data : []);
                }
            })
            .catch(() => {
                if (active) {
                    setDepartments([]);
                }
            });
        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        let active = true;
        setLoading(true);
        searchShipmentPage({
            ...appliedCriteria,
            shipmentStatuses: activeStatus === "ALL" ? [] : [activeStatus],
            page,
            size: SHIPMENT_PAGE_SIZE,
        })
            .then((response) => {
                if (active) {
                    setShipments(response.data.content);
                    setTotalPages(response.data.totalPages);
                    setTotalElements(response.data.totalElements);
                }
            })
            .catch((error) => {
                if (active) {
                    showError(error);
                }
            })
            .finally(() => {
                if (active) {
                    setLoading(false);
                }
            });

        return () => {
            active = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [appliedCriteria, activeStatus, page, reloadKey]);

    return (
        <div className="tm-page tm-page-shipment-catalog tm-page-shipment-list">
            <div className="tm-content">
                <section className="tm-card tm-orders-card">
                    <div className="tm-orders-header">
                        <div className="tm-orders-title">
                            <Typography variant="h5">
                                {variant === "details" ? pl.shipments.page.detailsTitle : shipmentTranslations.table.title}
                            </Typography>
                            <span className="tm-orders-count">{totalElements}</span>
                        </div>
                        <div className="tm-toolbar-actions">
                            <Button
                                aria-expanded={filtersExpanded}
                                startIcon={<FilterList />}
                                variant="outlined"
                                onClick={() => setFiltersExpanded((expanded) => !expanded)}
                            >
                                {shipmentTranslations.actions.filters}
                            </Button>
                            <Button
                                disabled={loading}
                                startIcon={<Refresh />}
                                variant="outlined"
                                onClick={refreshShipments}
                            >
                                {pl.common.refresh}
                            </Button>
                        </div>
                        <Button
                            className="tm-add-new"
                            startIcon={<Add />}
                            variant="contained"
                            onClick={() => navigate("/shipments/create")}
                        >
                            {shipmentTranslations.actions.create}
                        </Button>
                    </div>

                    <div className="tm-orders-controls">
                        <div className="tm-tabs">
                            {(["ALL", ...shipmentTranslations.statusTabs] as ShipmentStatusFilter[]).map((status) => {
                                const label = status === "ALL" ? pl.common.all : shipmentTranslations.status[status];
                                const count = status === activeStatus ? totalElements : null;
                                return (
                                    <button
                                        aria-label={label}
                                        aria-pressed={status === activeStatus}
                                        className={status === activeStatus ? "tm-tab-active" : ""}
                                        data-status={status.toLowerCase()}
                                        disabled={loading && status === activeStatus}
                                        key={status}
                                        onClick={() => changeStatus(status)}
                                        title={label}
                                        type="button"
                                    >
                                        <span>{label}</span>
                                        {count === null ? null : <strong>{count}</strong>}
                                    </button>
                                );
                            })}
                        </div>
                        <div className="tm-saved-views" aria-label={shipmentTranslations.table.savedViews.label} role="group">
                            {savedViews.map((view) => (
                                <span className="tm-saved-view" key={view.id}>
                                    <button type="button" onClick={() => applySavedView(view)}>{view.name}</button>
                                    <button
                                        aria-label={shipmentTranslations.table.savedViews.remove.replace("{value}", view.name)}
                                        className="tm-saved-view-remove"
                                        onClick={() => updateSavedViews(savedViews.filter((saved) => saved.id !== view.id))}
                                        title={shipmentTranslations.table.savedViews.remove.replace("{value}", view.name)}
                                        type="button"
                                    >×</button>
                                </span>
                            ))}
                            <button className="tm-saved-view-add" type="button" onClick={openSaveViewDialog}>
                                <BookmarkAdd fontSize="small" />
                                {shipmentTranslations.table.savedViews.save}
                            </button>
                        </div>
                    </div>

                    <div className="tm-manual-load">
                        <TextField
                            label={shipmentTranslations.externalSearch.source}
                            select
                            size="small"
                            value={searchSource}
                            onChange={(event) => setSearchSource(event.target.value as "SYSTEM" | "EXTERNAL")}
                        >
                            <MenuItem value="SYSTEM">{shipmentTranslations.externalSearch.system}</MenuItem>
                            {externalTrackingEnabled
                                ? <MenuItem value="EXTERNAL">{shipmentTranslations.externalSearch.external}</MenuItem>
                                : null}
                        </TextField>
                        {searchSource === "SYSTEM" ? (
                            <div className="tm-filter-cluster">
                                <TextField
                                    label={shipmentTranslations.table.shipmentId}
                                    size="small"
                                    inputProps={{inputMode: "numeric", pattern: "[0-9]*"}}
                                    value={lookupId}
                                    onChange={(event: ChangeEvent<HTMLInputElement>) => setLookupId(event.target.value)}
                                />
                                <Button disabled={loading || !lookupId} variant="outlined" onClick={findById}>
                                    {shipmentTranslations.table.filterById}
                                </Button>
                            </div>
                        ) : (
                            <TextField
                                label={shipmentTranslations.externalSearch.provider}
                                select
                                size="small"
                                value={trackingProvider}
                                onChange={(event) => setTrackingProvider(event.target.value as TrackingProviderId)}
                            >
                                {trackingProviders.map((provider) => (
                                    <MenuItem key={provider.id} value={provider.id}>{provider.displayName}</MenuItem>
                                ))}
                            </TextField>
                        )}
                        <div className="tm-filter-cluster tm-filter-cluster-wide">
                            <TextField
                                label={shipmentTranslations.table.trackingNumber}
                                size="small"
                                value={lookupTrackingNumber}
                                onChange={(event: ChangeEvent<HTMLInputElement>) => setLookupTrackingNumber(event.target.value)}
                            />
                            <Button disabled={loading || externalLoading || !lookupTrackingNumber || (searchSource === "EXTERNAL" && !trackingProvider)} variant="outlined" onClick={findByTrackingNumber}>
                                {externalLoading ? <CircularProgress size={18}/> : searchSource === "EXTERNAL"
                                    ? shipmentTranslations.externalSearch.search
                                    : shipmentTranslations.table.filterByTracking}
                            </Button>
                        </div>
                        <Button disabled={!appliedLookupId && !appliedLookupTrackingNumber && !externalResult} variant="text" onClick={clearLocalFilters}>
                            {shipmentTranslations.table.clearFilters}
                        </Button>
                    </div>

                    {filtersExpanded ? (
                        <section className="tm-advanced-filters" aria-label={shipmentTranslations.filters.title}>
                            <TextField
                                label={shipmentTranslations.form.fields.priority}
                                select
                                size="small"
                                value={shipmentPriorityFilter}
                                onChange={(event) => setShipmentPriorityFilter(event.target.value as ShipmentPriorityDto | "")}
                            >
                                <MenuItem value="">{pl.common.all}</MenuItem>
                                {shipmentPriorities.map((priority) => (
                                    <MenuItem key={priority} value={priority}>{shipmentTranslations.priority[priority]}</MenuItem>
                                ))}
                            </TextField>
                            <TextField
                                label={shipmentTranslations.table.columns.sender}
                                size="small"
                                value={senderNameFilter}
                                onChange={(event) => setSenderNameFilter(event.target.value)}
                            />
                            <TextField
                                label={shipmentTranslations.table.columns.recipient}
                                size="small"
                                value={recipientNameFilter}
                                onChange={(event) => setRecipientNameFilter(event.target.value)}
                            />
                            <TextField
                                inputProps={{min: 0, step: "0.01"}}
                                label={shipmentTranslations.filters.minPrice}
                                size="small"
                                type="number"
                                value={minPriceFilter}
                                onChange={(event) => setMinPriceFilter(event.target.value)}
                            />
                            <TextField
                                inputProps={{min: 0, step: "0.01"}}
                                label={shipmentTranslations.filters.maxPrice}
                                size="small"
                                type="number"
                                value={maxPriceFilter}
                                onChange={(event) => setMaxPriceFilter(event.target.value)}
                            />
                            <TextField
                                label={shipmentTranslations.form.fields.currency}
                                size="small"
                                value={currencyFilter}
                                onChange={(event) => setCurrencyFilter(event.target.value)}
                            />
                            <TextField
                                label={shipmentTranslations.filters.locked}
                                select
                                size="small"
                                value={lockedFilter}
                                onChange={(event) => setLockedFilter(event.target.value as "ALL" | "YES" | "NO")}
                            >
                                <MenuItem value="ALL">{pl.common.all}</MenuItem>
                                <MenuItem value="YES">{shipmentTranslations.filters.yes}</MenuItem>
                                <MenuItem value="NO">{shipmentTranslations.filters.no}</MenuItem>
                            </TextField>
                            <TextField
                                label={shipmentTranslations.filters.createdFrom}
                                size="small"
                                type="date"
                                value={createdFromFilter}
                                onChange={(event) => setCreatedFromFilter(event.target.value)}
                            />
                            <TextField
                                label={shipmentTranslations.filters.createdTo}
                                size="small"
                                type="date"
                                value={createdToFilter}
                                onChange={(event) => setCreatedToFilter(event.target.value)}
                            />
                            <div className="tm-filter-actions">
                                <Button disabled={loading} variant="contained" onClick={applyAdvancedFilters}>
                                    {loading ? <CircularProgress size={18}/> : shipmentTranslations.filters.apply}
                                </Button>
                                <Button disabled={loading} variant="text" onClick={resetAdvancedFilters}>
                                    {shipmentTranslations.filters.reset}
                                </Button>
                            </div>
                        </section>
                    ) : undefined}

                    {searchSource === "EXTERNAL" && !trackingProviders.length ? (
                        <Alert severity="info" className="tm-external-empty">
                            {shipmentTranslations.externalSearch.noProviders}
                        </Alert>
                    ) : undefined}

                    {externalResult ? (
                        <section className="tm-external-result" aria-label={shipmentTranslations.externalSearch.resultTitle}>
                            <div className="tm-external-result-header">
                                <div>
                                    <span>{externalResult.provider}</span>
                                    <Typography variant="h6">{externalResult.trackingNumber}</Typography>
                                </div>
                                <Chip label={externalResult.currentStatus || pl.common.dash} color="primary"/>
                            </div>
                            <dl className="tm-external-summary">
                                <div><dt>{shipmentTranslations.externalSearch.currentStatus}</dt><dd>{externalResult.currentStatus || pl.common.dash}</dd></div>
                                <div><dt>{shipmentTranslations.externalSearch.updatedAt}</dt><dd>{externalResult.updatedAt ? new Date(externalResult.updatedAt).toLocaleString(pl.common.locale) : pl.common.dash}</dd></div>
                            </dl>
                            <Typography variant="subtitle1">{shipmentTranslations.externalSearch.events}</Typography>
                            <ol className="tm-external-events">
                                {externalResult.events.map((event, index) => (
                                    <li key={`${event.eventCode || "event"}-${event.timestamp || index}`}>
                                        <time>{event.timestamp ? new Date(event.timestamp).toLocaleString(pl.common.locale) : pl.common.dash}</time>
                                        <strong>{event.name || event.eventCode || pl.common.dash}</strong>
                                        {event.description ? <p>{event.description}</p> : undefined}
                                        {event.location?.name || event.location?.city ? (
                                            <small>{[event.location.name, event.location.city, event.location.country].filter(Boolean).join(", ")}</small>
                                        ) : undefined}
                                    </li>
                                ))}
                                {!externalResult.events.length ? <li>{shipmentTranslations.externalSearch.noEvents}</li> : undefined}
                            </ol>
                        </section>
                    ) : undefined}

                    {checkedShipmentList.length ? (
                        <div aria-label={shipmentTranslations.table.bulk.selected.replace("{count}", String(checkedShipmentList.length))} className="tm-bulk-bar" role="region">
                            <strong>{shipmentTranslations.table.bulk.selected.replace("{count}", String(checkedShipmentList.length))}</strong>
                            <Button
                                disabled={Boolean(bulkLoading)}
                                startIcon={bulkLoading === "excel" ? <CircularProgress size={16} /> : <TableView />}
                                variant="outlined"
                                onClick={exportCheckedShipments}
                            >
                                {shipmentTranslations.table.bulk.exportExcel}
                            </Button>
                            <Button
                                disabled={Boolean(bulkLoading)}
                                startIcon={bulkLoading === "pallet" ? <CircularProgress size={16} /> : <Inventory2 />}
                                variant="outlined"
                                onClick={createPalletFromChecked}
                            >
                                {shipmentTranslations.table.bulk.createPallet}
                            </Button>
                            <Button disabled={Boolean(bulkLoading)} variant="text" onClick={() => setCheckedShipments({})}>
                                {shipmentTranslations.table.bulk.clear}
                            </Button>
                        </div>
                    ) : null}

                    <div className="tm-results-layout">
                        <div className="tm-table-wrap">
                            <table className="tm-orders-table">
                                <thead>
                                <tr>
                                    <th>
                                        <span className="tm-check-cell">
                                            <input
                                                aria-label={shipmentTranslations.table.bulk.selectPage}
                                                checked={allOnPageChecked}
                                                disabled={!shipments.length}
                                                onChange={togglePageChecked}
                                                type="checkbox"
                                            />
                                            {shipmentTranslations.table.columns.id}
                                        </span>
                                    </th>
                                    <th>{shipmentTranslations.summary.dimensions}</th>
                                    <th>{shipmentTranslations.table.columns.sender}</th>
                                    <th>{shipmentTranslations.table.columns.recipient}</th>
                                    <th>{shipmentTranslations.summary.createdAt}</th>
                                    <th>{shipmentTranslations.table.columns.deliveryDate}</th>
                                    <th>{shipmentTranslations.table.columns.price}</th>
                                    <th>{shipmentTranslations.table.columns.user}</th>
                                    <th>{shipmentTranslations.table.columns.origin}</th>
                                    <th>{shipmentTranslations.table.columns.currentDepartment}</th>
                                    <th className="tm-destination-heading">{shipmentTranslations.table.columns.destination}</th>
                                    <th>{shipmentTranslations.table.columns.status}</th>
                                    <th>{shipmentTranslations.table.columns.pallet}</th>
                                    <th>{shipmentTranslations.table.columns.relatedShipment}</th>
                                </tr>
                                </thead>
                                <tbody>
                                {shipments.map((shipment, index) => {
                                    const row = shipmentRows[index];
                                    return (
                                        <tr
                                            aria-selected={selectedShipmentId === shipment.shipmentId.value}
                                            className={shipmentRowClassName(shipment)}
                                            key={shipment.shipmentId.value}
                                            onClick={() => setSelectedShipmentId(shipment.shipmentId.value)}
                                            onKeyDown={(event) => {
                                                if (event.key === "Enter" || event.key === " ") {
                                                    event.preventDefault();
                                                    setSelectedShipmentId(shipment.shipmentId.value);
                                                }
                                            }}
                                            tabIndex={0}
                                        >
                                            <td className="tm-id-cell">
                                                <span className="tm-check-cell">
                                                    <input
                                                        aria-label={shipmentTranslations.table.bulk.selectRow.replace("{value}", row.id)}
                                                        checked={Boolean(checkedShipments[shipment.shipmentId.value])}
                                                        onChange={() => toggleShipmentChecked(shipment)}
                                                        onClick={(event) => event.stopPropagation()}
                                                        onKeyDown={(event) => event.stopPropagation()}
                                                        type="checkbox"
                                                    />
                                                    {row.id}
                                                </span>
                                            </td>
                                            <td className="tm-muted-cell">{row.dimensions}</td>
                                            <td>
                                                <span className="tm-entity">
                                                    <span className="tm-logo-avatar">{avatarFor(row.sender)}</span>
                                                    <span>{row.sender}</span>
                                                </span>
                                            </td>
                                            <td>
                                                <span className="tm-entity">
                                                    <span className="tm-user-avatar">{avatarFor(row.recipient)}</span>
                                                    <span>{row.recipient}</span>
                                                </span>
                                            </td>
                                            <td className="tm-muted-cell">{row.createdDate}</td>
                                            <td className="tm-muted-cell">{row.deliveryDate}</td>
                                            <td className="tm-num-cell">{row.price}</td>
                                            <td>
                                                <span className="tm-entity">
                                                    <span className="tm-user-avatar tm-driver-avatar">{avatarFor(row.user)}</span>
                                                    <span>{row.user}</span>
                                                </span>
                                            </td>
                                            <td>{row.origin}</td>
                                            <td>{row.currentDepartment}</td>
                                            <td className="tm-destination-cell">{row.destination}</td>
                                            <td>
                                                <Chip
                                                    className={statusClassName(row.status)}
                                                    label={shipmentTranslations.status[row.status]}
                                                    size="small"
                                                />
                                            </td>
                                            <td>
                                                {row.palletTrackingNumber ? (
                                                    <Link
                                                        className="tm-related-shipment-link"
                                                        onClick={(event) => {
                                                            event.preventDefault();
                                                            event.stopPropagation();
                                                            openPallet(row.palletTrackingNumber!);
                                                        }}
                                                        to={palletDetailsPath(row.palletTrackingNumber)}
                                                    >
                                                        {row.palletTrackingNumber}
                                                    </Link>
                                                ) : pl.common.dash}
                                            </td>
                                            <td>
                                                {row.relatedTrackingNumber ? (
                                                    <Link
                                                        className="tm-related-shipment-link"
                                                        onClick={(event) => {
                                                            event.preventDefault();
                                                            event.stopPropagation();
                                                            openRelatedShipment(row.relatedTrackingNumber!);
                                                        }}
                                                        to={`/shipments/tracking/${encodeURIComponent(row.relatedTrackingNumber)}/edit`}
                                                    >
                                                        {row.relatedTrackingNumber}
                                                    </Link>
                                                ) : pl.common.dash}
                                            </td>
                                        </tr>
                                    );
                                })}
                                {!loading && shipmentRows.length === 0 ? (
                                    <tr>
                                        <td className="tm-empty-row" colSpan={14}>{shipmentTranslations.table.empty}</td>
                                    </tr>
                                ) : undefined}
                                </tbody>
                            </table>
                        </div>
                        <aside className="tm-selection-actions" aria-label={shipmentTranslations.table.selectedActions}>
                            <strong>{shipmentTranslations.table.selectedActions}</strong>
                            <span className="tm-selection-id">
                                {selectedShipment ? `#${selectedShipment.shipmentId.value}` : shipmentTranslations.table.selectShipment}
                            </span>
                            <Button disabled={!selectedShipment} startIcon={<InfoOutlined />} variant="contained" onClick={() => selectedShipment && openShipmentDetails(selectedShipment)}>
                                {shipmentTranslations.actions.display}
                            </Button>
                            <Button disabled={!selectedShipment || Boolean(documentLoading)} startIcon={documentLoading === "excel" ? <CircularProgress size={18} /> : <TableView />} variant="outlined" onClick={exportSelectedShipment}>
                                {shipmentTranslations.actions.exportToExcel}
                            </Button>
                            <Button disabled={!selectedShipment || Boolean(documentLoading)} startIcon={documentLoading === "label" ? <CircularProgress size={18} /> : <QrCode2 />} variant="outlined" onClick={showSelectedLabel}>
                                {shipmentTranslations.actions.showLabel}
                            </Button>
                        </aside>
                    </div>

                    <div className="tm-table-footer">
                        <span>{shipmentTranslations.table.shown} {shipmentRows.length} {shipmentTranslations.table.of} {totalElements}</span>
                        <nav aria-label={shipmentTranslations.table.pagination} className="tm-pagination">
                            <button
                                aria-label={shipmentTranslations.table.previousPage}
                                disabled={loading || page === 0}
                                onClick={() => setPage(page - 1)}
                                type="button"
                            >‹</button>
                            {visiblePageNumbers(page, totalPages).map((pageNumber) => (
                                <button
                                    aria-current={pageNumber === page ? "page" : undefined}
                                    className={pageNumber === page ? "tm-page-active" : ""}
                                    disabled={loading}
                                    key={pageNumber}
                                    onClick={() => setPage(pageNumber)}
                                    type="button"
                                >{pageNumber + 1}</button>
                            ))}
                            <button
                                aria-label={shipmentTranslations.table.nextPage}
                                disabled={loading || page + 1 >= totalPages}
                                onClick={() => setPage(page + 1)}
                                type="button"
                            >›</button>
                        </nav>
                    </div>
                </section>
            </div>

            <Dialog fullWidth maxWidth="xs" open={saveViewOpen} onClose={() => setSaveViewOpen(false)}>
                <DialogTitle>{shipmentTranslations.table.savedViews.dialogTitle}</DialogTitle>
                <DialogContent>
                    <TextField
                        autoFocus
                        error={Boolean(viewNameError)}
                        fullWidth
                        helperText={viewNameError || undefined}
                        label={shipmentTranslations.table.savedViews.nameLabel}
                        placeholder={shipmentTranslations.table.savedViews.namePlaceholder}
                        size="small"
                        value={newViewName}
                        onChange={(event) => {
                            setNewViewName(event.target.value);
                            setViewNameError(null);
                        }}
                        onKeyDown={(event: React.KeyboardEvent<HTMLInputElement>) => {
                            if (event.key === "Enter") {
                                event.preventDefault();
                                saveCurrentView();
                            }
                        }}
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setSaveViewOpen(false)}>{pl.common.cancel}</Button>
                    <Button variant="contained" onClick={saveCurrentView}>{shipmentTranslations.table.savedViews.save}</Button>
                </DialogActions>
            </Dialog>

            <Dialog fullWidth maxWidth="md" open={Boolean(qrPreviewUrl)} onClose={() => setQrPreviewUrl(null)}>
                <DialogTitle>{shipmentTranslations.qrLabel.previewTitle}</DialogTitle>
                <DialogContent className="shipment-qr-preview-content">
                    {qrPreviewUrl ? <iframe className="shipment-qr-preview-frame" ref={qrPreviewRef} src={qrPreviewUrl} title={shipmentTranslations.qrLabel.previewTitle} /> : null}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setQrPreviewUrl(null)}>{pl.common.close}</Button>
                    <Button startIcon={<Print />} variant="contained" onClick={() => {
                        qrPreviewRef.current?.contentWindow?.focus();
                        qrPreviewRef.current?.contentWindow?.print();
                    }}>
                        {shipmentTranslations.actions.printLabel}
                    </Button>
                </DialogActions>
            </Dialog>

            <Snackbar open={Boolean(notice)} autoHideDuration={4500} onClose={() => setNotice(null)}>
                {notice ? <Alert severity={notice.severity} onClose={() => setNotice(null)}>{notice.message}</Alert> : undefined}
            </Snackbar>
        </div>
    );
};

export default ShipmentList;
