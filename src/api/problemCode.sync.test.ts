import fs from "fs";
import path from "path";
import {PROBLEM_CODES} from "./problemCode";

const BACKEND_CATALOGUE = path.resolve(
    __dirname,
    "../../../managerv2/Common/src/main/java/com/warehouse/commonassets/exception/ProblemCode.java",
);

const backendCodes = (): string[] => {
    const source = fs.readFileSync(BACKEND_CATALOGUE, "utf8");
    const start = source.indexOf("{", source.indexOf("enum ProblemCode")) + 1;
    const body = source.slice(start, source.indexOf(";", start));
    return Array.from(body.matchAll(/^\s+([A-Z][A-Z0-9_]+)[,;(]?\s*$/gm), (match) => match[1]);
};

const syncTest = fs.existsSync(BACKEND_CATALOGUE) ? it : it.skip;

describe("problem code catalogue", () => {
    syncTest("matches the backend ProblemCode enum (skipped when the backend repository is not checked out next to the GUI)", () => {
        expect([...PROBLEM_CODES].sort()).toEqual(backendCodes().sort());
    });
});
