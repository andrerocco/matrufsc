import { createCachedQuery } from "~/lib/createCachedResource";
import { makeCacheStorage } from "~/lib/makeCacheStorage";

import { checkCampusJSON } from "~/data/parse";
import type { JSONCampus, JSONCampusCode } from "~/data/schema";

// Which copy of the file the CDN served: the deploy it belongs to, the node and how long it sat there.
const SERVED_COPY_HEADERS = ["last-modified", "etag", "age", "x-served-by", "x-cache"];

async function requestCampusData(url: string, cache: RequestCache) {
    const startedAt = performance.now();
    const resp = await fetch(url, { cache });
    if (!resp.ok) throw new Error(`Failed to load campus data: ${resp.status} ${resp.statusText}`);
    const json: JSONCampus = await resp.json();

    let unreadable: unknown;
    try {
        checkCampusJSON(json);
    } catch (error) {
        unreadable = error;
    }

    const describe = () => {
        const timing = performance
            .getEntriesByName(resp.url, "resource")
            .find((entry) => entry.startTime >= startedAt) as PerformanceResourceTiming | undefined;
        const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
        return {
            cache,
            // "back_forward" is how a restored tab shows up.
            navigation: navigation?.type,
            unreadable: unreadable === undefined ? undefined : String(unreadable),
            data_extracao: json?.data_extracao,
            transferSize: timing?.transferSize,
            ...Object.fromEntries(SERVED_COPY_HEADERS.map((name) => [name, resp.headers.get(name)])),
        };
    };

    return { json, unreadable, describe };
}

export async function loadCampusData(url: string): Promise<JSONCampus> {
    // GitHub Pages lets the browser reuse a file for 10 minutes, which would hand a new deploy the previous data.
    const first = await requestCampusData(url, "no-cache");
    if (first.unreadable === undefined) return first.json;

    // A tab that Chromium restores answers from the browser cache whatever cache mode is asked, however old the copy,
    // until the page finishes loading. An address the browser has never seen cannot be answered that way, and the
    // CDN serves the same file for it.
    let second: Awaited<ReturnType<typeof requestCampusData>> | undefined;
    try {
        second = await requestCampusData(`${url}?retry=${Date.now()}`, "no-store");
    } finally {
        console.error("Campus data arrived unreadable:", first.describe(), second?.describe() ?? "asking again failed");
    }
    if (second.unreadable !== undefined) throw second.unreadable;
    replaceBrowserCopy(url);
    return second.json;
}

// The old copy is still what the browser holds for the file's own address, and every restored tab would read it
// again. Once the page has loaded the browser obeys the cache mode, so asking then puts the current file in its place.
function replaceBrowserCopy(url: string) {
    const replace = () =>
        fetch(url, { cache: "reload" })
            .then((resp) => resp.arrayBuffer())
            .catch(() => {});
    // The load event has to finish, which is only after its listeners ran.
    if (document.readyState === "complete") setTimeout(replace);
    else addEventListener("load", () => setTimeout(replace), { once: true });
}

async function fetchCampusData(source: { semester: string; campus: JSONCampusCode }): Promise<JSONCampus> {
    const { semester, campus } = source;
    const year = semester.slice(0, 4);

    try {
        return await loadCampusData(`${import.meta.env.BASE_URL}data/${year}/${semester}-${campus}.json`);
    } catch (error) {
        console.error("Error fetching campus data:", error);
        throw error;
    }
}

export const campusDataQuery = createCachedQuery(fetchCampusData, {
    key: (source) => `matrufsc:campusData:${source.campus}_${source.semester}`,
    storage: makeCacheStorage({ cacheName: "matrufsc:campusData" }),
    // The cached file is shown before the network answers, and it may predate a
    // format change. Throwing here makes it count as no cache.
    deserialize: (raw) => checkCampusJSON(JSON.parse(raw)),
});

// TODO: Temporary, remove after 09/2026
function cleanupLegacyCampusDataLocalStorage(): void {
    if (typeof localStorage === "undefined") return;
    try {
        for (let index = localStorage.length - 1; index >= 0; index--) {
            const key = localStorage.key(index);
            if (!key?.startsWith("matrufsc:campusData")) continue;
            localStorage.removeItem(key);
        }
    } catch {}
}
cleanupLegacyCampusDataLocalStorage();
