import { track } from "~/lib/analytics";

// Removed this soon after the tap that added it, a matéria was likely tapped again by someone who saw nothing happen.
const UNDONE_MS = 3000;

let session: { addedAt: Map<string, number>; removidas: number; desfeitas: number } | undefined;

export function startSearchSession() {
    session = { addedAt: new Map(), removidas: 0, desfeitas: 0 };
}

export function countPick(id: string, added: boolean) {
    if (!session) return;
    if (added) {
        session.addedAt.set(id, Date.now());
        return;
    }
    session.removidas++;
    const addedAt = session.addedAt.get(id);
    if (addedAt !== undefined && Date.now() - addedAt <= UNDONE_MS) session.desfeitas++;
    session.addedAt.delete(id);
}

export function endSearchSession() {
    if (!session) return;
    const { addedAt, removidas, desfeitas } = session;
    session = undefined;
    // `adicionadas` counts the matérias the opening left in the plano.
    track("busca_fechada", { adicionadas: addedAt.size, removidas, desfeitas });
}

window.addEventListener("pagehide", endSearchSession);
