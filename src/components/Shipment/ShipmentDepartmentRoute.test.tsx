import React from "react";
import {fireEvent, render, screen} from "@testing-library/react";
import {setAuthenticated, setUnauthenticated} from "../../auth/AuthState";
import {CurrentUserDto} from "../../auth/UserProfileDto";
import Department from "../../class/depots/Department";
import DeliveryNetworkService from "../../hooks/DeliveryNetworkService";
import pl from "../../i18n/translate";
import {OrganizationChatDockProvider, useOrganizationChatDock} from "../Chat/ChatDockContext";
import {OrganizationChatGateway, OrganizationChatUser} from "../Chat/model/OrganizationChat";
import ShipmentDepartmentRoute from "./ShipmentDepartmentRoute";

jest.mock("../../hooks/DeliveryNetworkService", () => ({
    __esModule: true,
    default: {getShipmentRoute: jest.fn()},
}));
jest.mock("../Chat/useChatPresence", () => ({useChatPresence: () => new Set(["user-1"])}));

const department = (departmentId: number, code: string, telephoneNumber = "", email = ""): Department => ({
    departmentId,
    departmentCode: {value: code},
    address: {city: `${code} city`, street: "Main 1", postalCode: "00-001", countryCode: "PL"},
    taxId: "",
    telephoneNumber,
    openingHours: "8-16",
    email,
    departmentType: "BRANCH",
    status: "ACTIVE",
    createdAt: "",
    updatedAt: "",
});

const departments = [
    department(1, "KT1"),
    department(2, "SRT", "+48 111 222 333", "srt@example.com"),
    department(3, "WAW"),
];

const chatUser = (id: string, departmentCode: string): OrganizationChatUser => ({
    id,
    username: `user.${id}`,
    firstName: "Anna",
    lastName: id,
    departmentCode,
    departmentName: departmentCode,
    role: "MANAGER",
    active: true,
    availability: "ONLINE",
    unreadCount: 0,
});

const signInAt = (departmentCode: string) => setAuthenticated({
    userId: {value: 1},
    username: "viewer",
    firstName: "View",
    lastName: "Er",
    email: "",
    role: "MANAGER",
    departmentCode,
    language: "pl",
    hasApiKey: false,
    rolePermissions: [],
    deleted: false,
    createdAt: "",
    updatedAt: "",
} as CurrentUserDto);

function OpenChatsProbe() {
    const {openChats} = useOrganizationChatDock();
    return <output data-testid="open-chats">{openChats.map((chat) => chat.user.id).join(",")}</output>;
}

beforeEach(() => {
    (DeliveryNetworkService.getShipmentRoute as jest.Mock).mockResolvedValue({
        status: 200,
        data: {
            shipmentId: "10",
            trackingNumber: "TRK1",
            distanceInKilometers: 300,
            departments: [
                {departmentId: "1", departmentCode: "KT1", departmentType: "BRANCH"},
                {departmentId: "2", departmentCode: "SRT", departmentType: "SORTING_FACILITY"},
                {departmentId: "3", departmentCode: "WAW", departmentType: "BRANCH"},
            ],
        },
    });
});

afterEach(() => setUnauthenticated());

test("warns a later department that the shipment has not arrived and lets it contact the sending department", async () => {
    signInAt("WAW");
    const service: OrganizationChatGateway = {
        listActiveUsers: jest.fn().mockResolvedValue([chatUser("user-1", "SRT"), chatUser("user-2", "KT1")]),
        getConversation: jest.fn(),
        sendMessage: jest.fn(),
    };

    render(
        <OrganizationChatDockProvider service={service}>
            <ShipmentDepartmentRoute
                chatService={service}
                currentDepartmentId="1"
                originDepartmentId="1"
                departments={departments}
                trackingNumber="TRK1"
                visitedDepartmentCodes={["KT1"]}
            />
            <OpenChatsProbe/>
        </OrganizationChatDockProvider>,
    );

    expect(await screen.findByText(/oczekiwana w oddziale WAW/)).toBeInTheDocument();
    expect(screen.getByText(pl.shipments.departmentRoute.contactExpectedFrom)).toBeInTheDocument();
    expect(screen.getByRole("link", {name: "+48 111 222 333"})).toHaveAttribute("href", "tel:+48 111 222 333");
    expect(screen.getByRole("link", {name: "srt@example.com"}))
        .toHaveAttribute("href", "mailto:srt@example.com?subject=Przesy%C5%82ka%20TRK1");

    fireEvent.click(screen.getByRole("button", {name: pl.shipments.departmentRoute.chat}));
    fireEvent.click(await screen.findByRole("button", {name: "Anna user-1"}));

    expect(screen.queryByRole("button", {name: "Anna user-2"})).not.toBeInTheDocument();
    expect(screen.getByTestId("open-chats")).toHaveTextContent("user-1");
});

test("shows where the shipment came from in its current department without a chat outside the dock", async () => {
    signInAt("SRT");

    render(
        <ShipmentDepartmentRoute
            currentDepartmentId="2"
            originDepartmentId="1"
            departments={departments}
            trackingNumber="TRK1"
            visitedDepartmentCodes={["KT1", "SRT"]}
        />,
    );

    expect(await screen.findByText(pl.shipments.departmentRoute.contactOrigin)).toBeInTheDocument();
    expect(screen.queryByText(/oczekiwana w oddziale/)).not.toBeInTheDocument();
    expect(screen.getAllByText("KT1").length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", {name: pl.shipments.departmentRoute.chat})).not.toBeInTheDocument();
});

test("explains when no planned route exists", async () => {
    (DeliveryNetworkService.getShipmentRoute as jest.Mock).mockRejectedValue({status: 422});

    render(
        <ShipmentDepartmentRoute currentDepartmentId={null} originDepartmentId={null} departments={[]} trackingNumber="TRK1" visitedDepartmentCodes={[]}/>,
    );

    expect(await screen.findByText(pl.shipments.departmentRoute.unavailable)).toBeInTheDocument();
});
