import BackendClient from "../api/BackendClient";
import {CreateShipmentNote, ShipmentDocument, ShipmentNote} from "../components/Shipment/dto/ShipmentContentDto";
import http from "../http-common";

const client = new BackendClient(http);

const contentPath = (trackingNumber: string) => `/shipments/tracking-numbers/${encodeURIComponent(trackingNumber)}`;

const listNotes = (trackingNumber: string) => client.get<ShipmentNote[]>(`${contentPath(trackingNumber)}/notes`);

const addNote = (trackingNumber: string, note: CreateShipmentNote) =>
    client.post<CreateShipmentNote, ShipmentNote>(`${contentPath(trackingNumber)}/notes`, note);

const listDocuments = (trackingNumber: string) => client.get<ShipmentDocument[]>(`${contentPath(trackingNumber)}/documents`);

const addDocument = (trackingNumber: string, file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return client.post<FormData, ShipmentDocument>(`${contentPath(trackingNumber)}/documents`, formData, {
        headers: {"Content-Type": "multipart/form-data"},
    });
};

const downloadDocument = async (trackingNumber: string, document: ShipmentDocument) => {
    const response = await http.get<Blob>(
        `${contentPath(trackingNumber)}/documents/${document.documentId}/download`,
        {responseType: "blob"},
    );
    const objectUrl = URL.createObjectURL(response.data);
    const link = window.document.createElement("a");
    link.href = objectUrl;
    link.download = document.filename;
    link.style.display = "none";
    window.document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
};

const ShipmentContentService = {listNotes, addNote, listDocuments, addDocument, downloadDocument};

export default ShipmentContentService;
