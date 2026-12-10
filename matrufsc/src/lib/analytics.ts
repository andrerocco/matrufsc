/// Eventos customizados do Google Analytics (GA4).

declare global {
    interface Window {
        gtag?: {
            (command: "event", eventName: string, params?: Record<string, unknown>): void;
            (command: "set", target: "user_properties", params: Record<string, unknown>): void;
        };
    }
}

/**
 * O `gtag` é carregado por um script no index.html. Bloqueadores de anúncio impedem esse carregamento
 * para boa parte dos usuários, então `window.gtag` pode simplesmente não existir — medir nunca pode
 * quebrar a página, daí o encadeamento opcional.
 */
export function track(eventName: string, params?: Record<string, unknown>): void {
    window.gtag?.("event", eventName, params);
}

/** Anexadas a todos os eventos enviados depois, inclusive os automáticos do GA. */
export function setUserProperties(params: Record<string, unknown>): void {
    window.gtag?.("set", "user_properties", params);
}
