import {setLanguage} from "../../i18n/languageStore";
import {handoverPlaceLabel} from "./deliveryLabels";

describe("handoverPlaceLabel", () => {
    afterEach(() => setLanguage("pl"));

    it.each([
        ["pl", "Sąsiad", "Bezpieczne miejsce"],
        ["en", "Neighbour", "Safe place"],
        ["de", "Nachbar", "Sicherer Ablageort"],
    ] as const)("translates the place of handover in %s", (language, neighbour, safePlace) => {
        setLanguage(language);

        expect(handoverPlaceLabel("NEIGHBOUR")).toBe(neighbour);
        expect(handoverPlaceLabel("SAFE_PLACE")).toBe(safePlace);
    });
});
