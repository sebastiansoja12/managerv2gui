import {PROBLEM_CODES, problemLabel} from "../api/problemCode";
import {translations} from "./index";
import {setLanguage} from "./languageStore";

describe("problems translations", () => {
    afterEach(() => setLanguage("pl"));

    it.each(["pl", "en", "de"] as const)("defines a message for every problem code in %s", (language) => {
        expect(Object.keys(translations[language].problems).sort()).toEqual([...PROBLEM_CODES].sort());
    });

    it.each(["en", "de"] as const)("does not reuse polish problem messages in %s", (language) => {
        const copied = PROBLEM_CODES.filter((code) => translations[language].problems[code] === translations.pl.problems[code]);
        expect(copied).toEqual([]);
    });

    it("resolves labels in the current language", () => {
        setLanguage("en");
        expect(problemLabel("OPERATOR_NOT_FOUND")).toBe(translations.en.problems.OPERATOR_NOT_FOUND);
    });

    it("puts the backend detail into labels that carry it", () => {
        setLanguage("pl");
        expect(problemLabel("INVALID_ARGUMENT", "Platform owner already exists"))
            .toBe("Nieprawidłowe dane. Platform owner already exists");
        expect(problemLabel("INVALID_ARGUMENT")).toBe("Nieprawidłowe dane.");
    });

    it("keeps the specific reason of a user access rejection in every language", () => {
        for (const language of ["pl", "en", "de"] as const) {
            setLanguage(language);
            expect(problemLabel("USER_ACCESS_DENIED", "You cannot delete yourself")).toContain("You cannot delete yourself");
        }
        setLanguage("pl");
    });
});
