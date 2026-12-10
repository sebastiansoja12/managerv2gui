import React, {useEffect, useMemo, useState} from "react";
import {Alert, Button, Chip, CircularProgress, Typography} from "components/ui";
import {AccessTime, ChatBubbleOutline, MailOutline, Phone} from "components/ui/icons";
import {ApiErrorResponse} from "../../api/ApiResult";
import {useAuthState} from "../../auth/AuthState";
import Department from "../../class/depots/Department";
import DeliveryNetworkService from "../../hooks/DeliveryNetworkService";
import OrganizationChatService from "../../hooks/OrganizationChatService";
import pl from "../../i18n/translate";
import {useOptionalOrganizationChatDock} from "../Chat/ChatDockContext";
import {OrganizationChatGateway, OrganizationChatUser} from "../Chat/model/OrganizationChat";
import {ShipmentRoute} from "../ShipmentRoute/model/ShipmentRoute";
import {buildDepartmentRouteProgress} from "./model/shipmentDepartmentRoute";
import "./styles/shipment-department-route.css";

type ShipmentDepartmentRouteProps = {
    trackingNumber: string;
    currentDepartmentId: string | null;
    originDepartmentId: string | null;
    visitedDepartmentCodes: string[];
    departments: Department[];
    chatService?: OrganizationChatGateway;
};

type RouteState = {
    loading: boolean;
    route: ShipmentRoute | null;
    errorMessage: string | null;
};

const routeErrorMessage = (error: unknown) => {
    const status = (error as ApiErrorResponse)?.status;
    return status === 404 || status === 422
        ? pl.shipments.departmentRoute.unavailable
        : pl.shipments.departmentRoute.loadError;
};

function DepartmentChatContacts({departmentCode, service}: {departmentCode: string; service: OrganizationChatGateway}) {
    const translations = pl.shipments.departmentRoute;
    const chatDock = useOptionalOrganizationChatDock();
    const [users, setUsers] = useState<OrganizationChatUser[] | null>(null);
    const [loading, setLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    useEffect(() => {
        setUsers(null);
        setErrorMessage(null);
    }, [departmentCode]);

    if (!chatDock) {
        return null;
    }

    const loadUsers = async () => {
        setLoading(true);
        setErrorMessage(null);
        try {
            const activeUsers = await service.listActiveUsers();
            setUsers(activeUsers.filter((user) => user.active && user.departmentCode === departmentCode));
        } catch {
            setErrorMessage(translations.chatError);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="shipment-department-route-chat">
            {users === null ? (
                <Button
                    disabled={loading}
                    onClick={loadUsers}
                    startIcon={loading ? <CircularProgress size={16}/> : <ChatBubbleOutline fontSize="small"/>}
                    variant="outlined"
                >
                    {translations.chat}
                </Button>
            ) : users.length ? (
                <ul className="shipment-department-route-chat-users">
                    {users.map((user) => (
                        <li key={user.id}>
                            <Button onClick={() => chatDock.openChat(user)} startIcon={<ChatBubbleOutline fontSize="small"/>} variant="text">
                                {`${user.firstName} ${user.lastName}`.trim() || user.username}
                            </Button>
                            <span className={chatDock.onlineUserIds.has(user.id) ? "is-online" : ""}>
                                {pl.chat.availability[chatDock.onlineUserIds.has(user.id) ? "ONLINE" : "OFFLINE"]}
                            </span>
                        </li>
                    ))}
                </ul>
            ) : <p>{translations.chatEmpty}</p>}
            {errorMessage ? <Alert severity="error">{errorMessage}</Alert> : null}
        </div>
    );
}

function ShipmentDepartmentRoute({
    trackingNumber,
    currentDepartmentId,
    originDepartmentId,
    visitedDepartmentCodes,
    departments,
    chatService = OrganizationChatService,
}: ShipmentDepartmentRouteProps) {
    const translations = pl.shipments.departmentRoute;
    const {user} = useAuthState();
    const viewerDepartmentCode = user?.departmentCode || null;
    const [state, setState] = useState<RouteState>({loading: true, route: null, errorMessage: null});

    useEffect(() => {
        if (!trackingNumber) {
            return undefined;
        }
        let active = true;
        setState({loading: true, route: null, errorMessage: null});
        DeliveryNetworkService.getShipmentRoute(trackingNumber)
            .then((response) => active && setState({loading: false, route: response.data, errorMessage: null}))
            .catch((error) => active && setState({loading: false, route: null, errorMessage: routeErrorMessage(error)}));
        return () => {
            active = false;
        };
    }, [trackingNumber]);

    const progress = useMemo(() => state.route ? buildDepartmentRouteProgress({
        plannedDepartments: state.route.departments,
        departments,
        currentDepartmentId,
        originDepartmentId,
        visitedDepartmentCodes,
        viewerDepartmentCode,
    }) : null, [currentDepartmentId, departments, originDepartmentId, state.route, viewerDepartmentCode, visitedDepartmentCodes]);

    const contactDepartment = progress?.contactDepartmentCode
        ? departments.find((department) => department.departmentCode?.value === progress.contactDepartmentCode) || null
        : null;
    const mailSubject = encodeURIComponent(translations.mailSubject.replace("{trackingNumber}", trackingNumber));

    return (
        <section className="shipment-edit-section shipment-details-segment shipment-department-route" id="shipment-department-route">
            <div className="shipment-edit-section-header">
                <Typography variant="h6">{translations.title}</Typography>
            </div>
            {state.loading ? (
                <div className="shipment-department-route-status">
                    <CircularProgress size={24}/>
                    <span>{translations.loading}</span>
                </div>
            ) : null}
            {state.errorMessage ? <Alert severity="info">{state.errorMessage}</Alert> : null}
            {progress ? (
                <>
                    {progress.awaitingInViewerDepartment ? (
                        <Alert severity="warning">
                            {translations.awaiting
                                .replace("{viewer}", viewerDepartmentCode || pl.common.dash)
                                .replace("{expected}", progress.expectedFromCode || pl.common.dash)
                                .replace("{current}", progress.currentDepartmentCode || pl.common.dash)}
                        </Alert>
                    ) : null}
                    {progress.offRoute ? (
                        <Alert severity="warning">
                            {translations.offRoute.replace("{current}", progress.currentDepartmentCode || pl.common.dash)}
                        </Alert>
                    ) : null}
                    <div className="shipment-department-route-facts">
                        <div><span>{translations.arrivedFrom}</span><strong>{progress.arrivedFromCode || pl.common.dash}</strong></div>
                        <div><span>{translations.current}</span><strong>{progress.currentDepartmentCode || pl.common.dash}</strong></div>
                        <div><span>{translations.next}</span><strong>{progress.nextDepartmentCode || pl.common.dash}</strong></div>
                    </div>
                    <ol className="shipment-department-route-stops" aria-label={translations.title}>
                        {progress.stops.map((stop, index) => (
                            <li className={`shipment-department-route-stop is-${stop.state}`} key={`${stop.departmentCode}-${index}`}>
                                <span className="shipment-department-route-marker" aria-hidden="true"/>
                                <div>
                                    <strong>{stop.departmentCode}</strong>
                                    {stop.department ? <small>{stop.department.address.postalCode} {stop.department.address.city}</small> : null}
                                </div>
                                <Chip label={translations.states[stop.state]} size="small"/>
                            </li>
                        ))}
                    </ol>
                    {progress.contactDepartmentCode ? (
                        <div className="shipment-department-route-contact">
                            <span className="shipment-department-route-contact-label">
                                {progress.awaitingInViewerDepartment ? translations.contactExpectedFrom : translations.contactOrigin}
                            </span>
                            <strong>{progress.contactDepartmentCode}</strong>
                            {contactDepartment ? (
                                <>
                                    <small>{contactDepartment.address.street}, {contactDepartment.address.postalCode} {contactDepartment.address.city}</small>
                                    <ul className="shipment-department-route-contact-channels">
                                        {contactDepartment.telephoneNumber ? (
                                            <li><Phone fontSize="small"/><a href={`tel:${contactDepartment.telephoneNumber}`}>{contactDepartment.telephoneNumber}</a></li>
                                        ) : null}
                                        {contactDepartment.email ? (
                                            <li><MailOutline fontSize="small"/><a href={`mailto:${contactDepartment.email}?subject=${mailSubject}`}>{contactDepartment.email}</a></li>
                                        ) : null}
                                        {contactDepartment.openingHours ? (
                                            <li><AccessTime fontSize="small"/><span>{contactDepartment.openingHours}</span></li>
                                        ) : null}
                                    </ul>
                                </>
                            ) : null}
                            <DepartmentChatContacts departmentCode={progress.contactDepartmentCode} service={chatService}/>
                        </div>
                    ) : null}
                </>
            ) : null}
        </section>
    );
}

export default ShipmentDepartmentRoute;
