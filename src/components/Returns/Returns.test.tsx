import React from "react";
import {fireEvent, render, screen, waitFor, within} from "@testing-library/react";
import {MemoryRouter, Route, Routes} from "react-router-dom";
import DepartmentService from "../../hooks/DepartmentService";
import ReturnService from "../../hooks/ReturnService";
import UserManagementService from "../../hooks/UserManagementService";
import pl from "../../i18n/translate";
import Returns from "./Returns";
import {ReturnPackageDto} from "./model/ReturnPackage";

const mockAuthUser: {departmentCode: string; role?: string} = {departmentCode: "WAW01"};

jest.mock("../../auth/AuthState", () => ({
    useAuthState: () => ({user: {...mockAuthUser}}),
}));

jest.mock("../../hooks/ReturnService", () => ({
    __esModule: true,
    default: {
        assign: jest.fn(),
        cancel: jest.fn(),
        changeReasonCode: jest.fn(),
        complete: jest.fn(),
        create: jest.fn(),
        get: jest.fn(),
        getAllByDepartment: jest.fn(),
        process: jest.fn(),
        validateToken: jest.fn(),
    },
}));

jest.mock("../../hooks/DepartmentService", () => ({
    __esModule: true,
    default: {
        getAll: jest.fn(),
    },
}));

jest.mock("../../hooks/UserManagementService", () => ({
    __esModule: true,
    default: {
        getAll: jest.fn(),
    },
}));

const mockedReturnService = ReturnService as jest.Mocked<typeof ReturnService>;
const mockedUserManagementService = UserManagementService as jest.Mocked<typeof UserManagementService>;
const mockedDepartmentService = DepartmentService as jest.Mocked<typeof DepartmentService>;

const returnPackage: ReturnPackageDto = {
    returnPackageId: {value: "9223372036854775001"},
    shipmentId: {value: "582104"},
    trackingNumber: {value: "PL582104TRK"},
    returnShipmentId: {value: "582200"},
    returnTrackingNumber: {value: "PL582200RET"},
    reason: "Damaged parcel corner",
    returnStatus: "CREATED" as const,
    returnToken: {value: "RETURN-ABC-123"},
    assignedDepartmentId: {value: "1"},
    returnedDepartmentId: {value: "3"},
    assignedDepartmentCode: {value: "WAW01"},
    returnedDepartmentCode: {value: "KRK02"},
    assignedTo: {value: "41"},
    processedBy: {value: "12"},
    reasonCode: {value: "DAMAGED"},
    createdAt: "2026-08-14T08:00:00Z",
    updatedAt: "2026-08-14T09:00:00Z",
};

const renderReturns = (
    props: React.ComponentProps<typeof Returns> = {},
    initialPath = "/returns",
) => render(
    <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
            <Route path="/returns" element={<Returns {...props}/>} />
            <Route path="/returns/:returnId" element={<Returns {...props}/>} />
        </Routes>
    </MemoryRouter>,
);

describe("Returns", () => {
    beforeEach(() => {
        mockAuthUser.role = undefined;
        jest.clearAllMocks();
        mockedReturnService.getAllByDepartment.mockResolvedValue([returnPackage]);
        mockedUserManagementService.getAll.mockResolvedValue({
            data: [
                {userId: {value: 41}, username: "jkowalski", firstName: "Jan", lastName: "Kowalski", departmentCode: "WAW01", deleted: false},
                {userId: {value: 12}, username: "anowak", firstName: "Anna", lastName: "Nowak", departmentCode: "KRK02", deleted: false},
                {userId: {value: 77}, username: "pzielinski", firstName: "Piotr", lastName: "Zieliński", departmentCode: "KT1", deleted: false},
                {userId: {value: 78}, username: "usuniety", firstName: "Ewa", lastName: "Usunięta", departmentCode: "WAW01", deleted: true},
            ],
        } as Awaited<ReturnType<typeof UserManagementService.getAll>>);
        mockedDepartmentService.getAll.mockResolvedValue({
            data: [
                {
                    departmentId: 1,
                    departmentCode: {value: "WAW01"},
                    address: {city: "Warszawa", street: "Prosta 1", postalCode: "00-001", countryCode: "PL"},
                    taxId: "",
                    telephoneNumber: "",
                    openingHours: "",
                    email: "",
                    departmentType: "BRANCH",
                    status: "ACTIVE",
                    createdAt: "",
                    updatedAt: "",
                },
                {
                    departmentId: 2,
                    departmentCode: {value: "KT1"},
                    address: {city: "Katowice", street: "Leśna 2", postalCode: "40-001", countryCode: "PL"},
                    taxId: "",
                    telephoneNumber: "",
                    openingHours: "",
                    email: "",
                    departmentType: "BRANCH",
                    status: "INACTIVE",
                    createdAt: "",
                    updatedAt: "",
                },
                {
                    departmentId: 3,
                    departmentCode: {value: "KRK02"},
                    address: {city: "Kraków", street: "Długa 3", postalCode: "30-001", countryCode: "PL"},
                    taxId: "",
                    telephoneNumber: "",
                    openingHours: "",
                    email: "",
                    departmentType: "BRANCH",
                    status: "ACTIVE",
                    createdAt: "",
                    updatedAt: "",
                },
            ],
        } as any);
    });

    it("loads the returns table immediately for the default department", async () => {
        renderReturns();

        await waitFor(() => expect(mockedReturnService.getAllByDepartment).toHaveBeenCalledWith("1"));
        expect(await screen.findByRole("rowheader", {name: returnPackage.returnPackageId.value})).toBeInTheDocument();
        await waitFor(() => expect(screen.queryByRole("progressbar")).not.toBeInTheDocument());
        expect(screen.queryByText(pl.returns.empty.description)).not.toBeInTheDocument();
        expect(screen.queryByText(`#${returnPackage.returnPackageId.value}`)).not.toBeInTheDocument();
    });

    it("opens a searched return in a separate application tab", async () => {
        const onOpenTab = jest.fn();

        renderReturns({onOpenTab});

        await screen.findByRole("rowheader", {name: returnPackage.returnPackageId.value});

        fireEvent.change(screen.getByLabelText(pl.returns.fields.returnId), {
            target: {value: "9223372036854775001"},
        });
        fireEvent.click(screen.getByRole("button", {name: pl.returns.actions.search}));

        expect(onOpenTab).toHaveBeenCalledWith({
            label: `${pl.returns.details.title} #9223372036854775001`,
            path: "/returns/9223372036854775001",
        });
        expect(mockedReturnService.get).not.toHaveBeenCalled();
        expect(screen.queryByRole("button", {name: pl.returns.actions.complete})).not.toBeInTheDocument();
    });

    it("opens a table row in a separate application tab", async () => {
        const onOpenTab = jest.fn();

        renderReturns({onOpenTab});

        await screen.findByRole("rowheader", {name: returnPackage.returnPackageId.value});
        fireEvent.click(screen.getByRole("button", {name: pl.returns.actions.open}));

        expect(onOpenTab).toHaveBeenCalledWith({
            label: `${pl.returns.details.title} #${returnPackage.returnPackageId.value}`,
            path: `/returns/${returnPackage.returnPackageId.value}`,
        });
        expect(screen.queryByText(`#${returnPackage.returnPackageId.value}`)).not.toBeInTheDocument();
    });

    it("loads details and backend-supported actions on the dedicated route", async () => {
        mockedReturnService.get.mockResolvedValue({data: returnPackage, status: 200});

        renderReturns({}, `/returns/${returnPackage.returnPackageId.value}`);

        await waitFor(() => expect(mockedReturnService.get).toHaveBeenCalledWith(returnPackage.returnPackageId.value));
        expect(await screen.findByRole("button", {name: pl.returns.actions.process})).toBeInTheDocument();
        expect(screen.queryByRole("button", {name: pl.returns.actions.complete})).not.toBeInTheDocument();
        expect(screen.queryByRole("table", {name: pl.returns.list.tableLabel})).not.toBeInTheDocument();
        expect(screen.getByRole("button", {name: pl.returns.actions.cancelReturn})).toBeInTheDocument();
    });

    it("shows usernames of the assigned and processing users instead of their ids", async () => {
        mockedReturnService.get.mockResolvedValue({data: returnPackage, status: 200});

        renderReturns({}, `/returns/${returnPackage.returnPackageId.value}`);

        expect(await screen.findByText("@jkowalski")).toBeInTheDocument();
        expect(screen.getByText(`${pl.returns.fields.processedBy}: @anowak`)).toBeInTheDocument();
        expect(screen.queryByText("#41")).not.toBeInTheDocument();
    });

    it("falls back to the user id when the user list is unavailable", async () => {
        mockedUserManagementService.getAll.mockRejectedValue(new Error("Forbidden"));
        mockedReturnService.get.mockResolvedValue({data: returnPackage, status: 200});

        renderReturns({}, `/returns/${returnPackage.returnPackageId.value}`);

        expect(await screen.findByText("#41")).toBeInTheDocument();
    });

    it("shows the system instead of user id 0", async () => {
        mockedReturnService.get.mockResolvedValue({
            data: {...returnPackage, assignedTo: {value: "0"}, processedBy: {value: "0"}},
            status: 200,
        });

        renderReturns({}, `/returns/${returnPackage.returnPackageId.value}`);

        expect(await screen.findByText(`${pl.returns.fields.processedBy}: ${pl.common.systemUser}`)).toBeInTheDocument();
        expect(screen.queryByText("#0")).not.toBeInTheDocument();
    });

    it("prefers usernames resolved by the backend", async () => {
        mockedUserManagementService.getAll.mockRejectedValue(new Error("Forbidden"));
        mockedReturnService.get.mockResolvedValue({
            data: {...returnPackage, assignedToUsername: {value: "kierownik"}, processedByUsername: {value: "magazyn"}},
            status: 200,
        });

        renderReturns({}, `/returns/${returnPackage.returnPackageId.value}`);

        expect(await screen.findByText("@kierownik")).toBeInTheDocument();
        expect(screen.getByText(`${pl.returns.fields.processedBy}: @magazyn`)).toBeInTheDocument();
    });

    it("reassigns the return to an active user of its departments", async () => {
        mockedReturnService.get
            .mockResolvedValueOnce({data: returnPackage, status: 200})
            .mockResolvedValueOnce({
                data: {...returnPackage, assignedTo: {value: "12"}, assignedToUsername: {value: "anowak"}},
                status: 200,
            });
        mockedReturnService.assign.mockResolvedValue({data: undefined, status: 204});

        renderReturns({}, `/returns/${returnPackage.returnPackageId.value}`);

        fireEvent.click(await screen.findByRole("button", {name: pl.returns.actions.assign}));
        const dialog = await screen.findByRole("dialog");
        fireEvent.mouseDown(within(dialog).getByRole("combobox"));
        const options = await screen.findAllByRole("option");
        expect(options.map((option) => option.firstChild?.textContent)).toEqual([
            "@jkowalski · Jan Kowalski",
            "@anowak · Anna Nowak",
        ]);
        fireEvent.click(screen.getByRole("option", {name: "@anowak · Anna Nowak"}));
        fireEvent.click(within(dialog).getByRole("button", {name: pl.common.saveChanges}));

        await waitFor(() => expect(mockedReturnService.assign)
            .toHaveBeenCalledWith(returnPackage.returnPackageId.value, "12"));
        expect(await screen.findByText(pl.returns.messages.assignSuccess)).toBeInTheDocument();
        expect(screen.getByText("@anowak")).toBeInTheDocument();
    });

    it("starts processing a created return and then exposes completion", async () => {
        mockedReturnService.get
            .mockResolvedValueOnce({data: returnPackage, status: 200})
            .mockResolvedValueOnce({data: {...returnPackage, returnStatus: "PROCESSING"}, status: 200});
        mockedReturnService.process.mockResolvedValue({data: undefined, status: 204});

        renderReturns({}, `/returns/${returnPackage.returnPackageId.value}`);

        fireEvent.click(await screen.findByRole("button", {name: pl.returns.actions.process}));
        fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", {
            name: pl.returns.actions.process,
        }));

        await waitFor(() => expect(mockedReturnService.process).toHaveBeenCalledWith(returnPackage.returnPackageId.value));
        await waitFor(() => expect(mockedReturnService.get).toHaveBeenCalledTimes(2));
        expect(await screen.findByText(pl.returns.messages.processSuccess)).toBeInTheDocument();
        expect(screen.getByRole("button", {name: pl.returns.actions.complete})).toBeInTheDocument();
        expect(screen.queryByRole("button", {name: pl.returns.actions.process})).not.toBeInTheDocument();
    });

    it("reloads the table when the handling department changes", async () => {
        const krakowReturn = {
            ...returnPackage,
            returnPackageId: {value: "9223372036854775002"},
            shipmentId: {value: "582105"},
            assignedDepartmentId: {value: "3"},
            assignedDepartmentCode: {value: "KRK02"},
        };
        mockedReturnService.getAllByDepartment.mockImplementation(async (departmentId) => (
            departmentId === "3" ? [krakowReturn] : [returnPackage]
        ));

        mockAuthUser.role = "SUPERADMIN";
        renderReturns();

        await screen.findByRole("rowheader", {name: returnPackage.returnPackageId.value});

        const departmentFilter = screen.getByRole("combobox", {name: pl.returns.list.departmentFilter});
        fireEvent.focus(departmentFilter);
        fireEvent.change(departmentFilter, {target: {value: "KRK02"}});
        fireEvent.mouseDown(await screen.findByRole("option", {name: /KRK02/}));

        expect(await screen.findByRole("rowheader", {name: krakowReturn.returnPackageId.value})).toBeInTheDocument();
        expect(screen.queryByRole("rowheader", {name: returnPackage.returnPackageId.value})).not.toBeInTheDocument();
        expect(mockedReturnService.getAllByDepartment).toHaveBeenLastCalledWith("3");
        await waitFor(() => expect(screen.queryByRole("progressbar")).not.toBeInTheDocument());
    });

    it("submits a new return using the manager return creation contract", async () => {
        mockedReturnService.create.mockResolvedValue({data: [], status: 201});

        renderReturns();

        await screen.findByRole("rowheader", {name: returnPackage.returnPackageId.value});
        await waitFor(() => expect(screen.queryByRole("progressbar")).not.toBeInTheDocument());
        expect(screen.getByRole("cell", {name: "PL582104TRK"})).toBeInTheDocument();
        expect(screen.getByRole("cell", {name: "PL582200RET"})).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", {name: pl.returns.actions.create}));
        const dialog = screen.getByRole("dialog");
        fireEvent.change(within(dialog).getByRole("textbox", {name: /Numer przesyłki/}), {target: {value: "PL582104TRK"}});
        fireEvent.focus(within(dialog).getByRole("combobox", {name: /Oddział obsługujący/}));
        const warsawOption = await screen.findByRole("option", {name: /WAW01/});
        expect(screen.queryByRole("option", {name: /KT1/})).not.toBeInTheDocument();
        fireEvent.mouseDown(warsawOption);
        fireEvent.mouseDown(within(dialog).getByRole("combobox", {name: pl.returns.fields.reasonCode}));
        fireEvent.click(await screen.findByRole("option", {name: pl.returns.reasonCodes.RECIPIENT_REFUSED}));
        fireEvent.change(within(dialog).getByRole("textbox", {name: /Opis powodu/}), {target: {value: "Recipient refused delivery"}});
        fireEvent.click(within(dialog).getByRole("button", {name: pl.returns.actions.create}));

        await waitFor(() => expect(mockedReturnService.create).toHaveBeenCalledWith({
            trackingNumber: {value: "PL582104TRK"},
            reason: "Recipient refused delivery",
            reasonCode: {value: "RECIPIENT_REFUSED"},
            departmentId: {value: "1"},
            returnStatus: "CREATED",
        }));
        expect(await screen.findByText(pl.returns.messages.createSuccess)).toBeInTheDocument();
        await waitFor(() => expect(screen.queryByRole("progressbar")).not.toBeInTheDocument());
    });

    it("cancels a return and reloads its state from the backend", async () => {
        mockedReturnService.cancel.mockResolvedValue({data: undefined, status: 204});
        mockedReturnService.get
            .mockResolvedValueOnce({data: returnPackage, status: 200})
            .mockResolvedValueOnce({data: {...returnPackage, returnStatus: "CANCELLED"}, status: 200});

        renderReturns({}, `/returns/${returnPackage.returnPackageId.value}`);

        fireEvent.click(await screen.findByRole("button", {name: pl.returns.actions.cancelReturn}));
        fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", {
            name: pl.returns.actions.cancelReturn,
        }));

        await waitFor(() => expect(mockedReturnService.cancel).toHaveBeenCalledWith(
            returnPackage.returnPackageId.value,
        ));
        await waitFor(() => expect(mockedReturnService.get).toHaveBeenCalledTimes(2));
        expect(await screen.findByText(pl.returns.messages.cancelSuccess)).toBeInTheDocument();
        expect(screen.getByText(pl.returns.status.CANCELLED)).toBeInTheDocument();
    });
});
