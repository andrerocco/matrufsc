import { createSignal, Show } from "solid-js";
import Toast from "~/components/toast/Toast";

const NOTICE_MS = 2000;

const [notice, setNotice] = createSignal<string>();
let timeoutId: number | undefined;

// The search sheet covers the grid, so a tap on a matéria tells what it did.
export function announcePick(id: string, added: boolean) {
    window.clearTimeout(timeoutId);
    setNotice(`${id} ${added ? "adicionada" : "removida"}`);
    timeoutId = window.setTimeout(() => setNotice(undefined), NOTICE_MS);
}

export default function PickToast() {
    return (
        <Show when={notice()}>
            <Toast overKeyboard>
                <span class="py-1.5 pr-3">{notice()}</span>
            </Toast>
        </Show>
    );
}
