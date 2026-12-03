import { createSignal } from "solid-js";

// Shared, so that Back updates every parameter at once.
const [search, setSearch] = createSignal(window.location.search);
window.addEventListener("popstate", () => setSearch(window.location.search));

export function createSearchParam(key: string) {
    const value = () => new URLSearchParams(search()).get(key) ?? "";

    const update = (next: string, options: { replace?: boolean } = {}) => {
        const url = new URL(window.location.href);

        if (next) url.searchParams.set(key, next);
        else url.searchParams.delete(key);

        // Replacing keeps the entry's state, which marks an open sheet (see layerHistory).
        if (options.replace) history.replaceState(history.state, "", url);
        else history.pushState(null, "", url);

        setSearch(window.location.search);
    };

    return [value, update] as const;
}
