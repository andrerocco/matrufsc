import { before, describe, test, type TestContext } from "node:test";
import assert from "node:assert";
import { campusDataQuery, loadCampusData } from "./campusDataQuery";
import { makeCacheStorage } from "./makeCacheStorage";
import type { JSONCampus, JSONTurma } from "~/data/schema";

const TURMA: JSONTurma = ["01208", 72, 50, 10, 0, 40, 0, ["2.1330-2 / CTC-CTC102"], ["Professor Um"], 208, null];

const CURRENT: JSONCampus = {
    campus: "JOI",
    data_extracao: "15/11/26 - 03:00",
    cursos: { "208": "ENGENHARIA MECÂNICA" },
    disciplinas: [["EMB5001", "Cálculo I", [TURMA]]],
};

const BEFORE_THE_FORMAT_CHANGE = {
    campus: "JOI",
    data_extracao: "15/11/26 - 03:00",
    disciplinas: [["EMB5001", "CALCULO I", "Cálculo I", [TURMA.slice(0, 9)]]],
};

function fakeCacheStorage(): CacheStorage {
    const entries = new Map<string, string>();
    const cache = {
        match: async (url: string) => (entries.has(url) ? new Response(entries.get(url)) : undefined),
        put: async (url: string, response: Response) => void entries.set(url, await response.text()),
        delete: async (url: string) => entries.delete(url),
    };
    return { open: async () => cache } as unknown as CacheStorage;
}

describe("campusDataQuery cache", () => {
    const stored = makeCacheStorage({ cacheName: "test" });

    before(() => {
        globalThis.caches = fakeCacheStorage();
    });

    test("a cached file the parser cannot read counts as no cache", async () => {
        const source = { campus: "JOI", semester: "20262" } as const;
        const key = campusDataQuery.key(source);
        await stored.setItem(key, JSON.stringify(BEFORE_THE_FORMAT_CHANGE));

        assert.deepStrictEqual(await campusDataQuery.read(source), { hit: false, key });
    });

    test("a cached file in the current format is served", async () => {
        const source = { campus: "JOI", semester: "20271" } as const;
        const key = campusDataQuery.key(source);
        await stored.setItem(key, JSON.stringify(CURRENT));

        assert.deepStrictEqual(await campusDataQuery.read(source), { hit: true, key, value: CURRENT });
    });
});

describe("loadCampusData", () => {
    function serve(t: TestContext, ...files: object[]) {
        const asked: string[] = [];
        t.mock.method(console, "error", () => {});
        t.mock.method(globalThis, "fetch", async (url: string, init?: RequestInit) => {
            asked.push(`${init?.cache} ${url.replace(/\d+$/, "N")}`);
            return new Response(JSON.stringify(files[asked.length - 1]));
        });
        return asked;
    }

    test("a file the parser cannot read is asked for again at an address the browser has not cached", async (t) => {
        const asked = serve(t, BEFORE_THE_FORMAT_CHANGE, CURRENT, CURRENT);
        globalThis.document = { readyState: "complete" } as Document;
        t.after(() => Reflect.deleteProperty(globalThis, "document"));

        assert.deepStrictEqual(await loadCampusData("/data.json"), CURRENT);
        assert.deepStrictEqual(asked, ["no-cache /data.json", "no-store /data.json?retry=N"]);

        // With the page loaded, the old copy the browser kept gives way to the current file.
        await new Promise((resolve) => setTimeout(resolve));
        assert.deepStrictEqual(asked.at(-1), "reload /data.json");
    });

    test("a file still unreadable when asked for again is refused", async (t) => {
        serve(t, BEFORE_THE_FORMAT_CHANGE, BEFORE_THE_FORMAT_CHANGE);

        await assert.rejects(loadCampusData("/data.json"), {
            message: "Disciplina EMB5001 has 4 fields, expected 3.",
        });
    });
});
