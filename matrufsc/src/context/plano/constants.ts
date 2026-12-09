// TEMP: comparação de paletas via ?paleta=. A ordem de uso começa no índice 1.
const PALETAS: Record<string, string[]> = {
    antiga: [
        "lightblue",
        "lightcyan",
        "lightgoldenrodyellow",
        "lightgray",
        "lightgreen",
        "lightpink",
        "lightsalmon",
        "lightseagreen",
        "lightskyblue",
        "lightsteelblue",
        "lightyellow",
    ],
    // A antiga, com só as cores problemáticas corrigidas.
    ajustada: [
        "lightblue",
        "#CBF7F7", // lightcyan: era quase igual ao branco da célula vazia
        "#F3F2BE", // lightgoldenrodyellow: idem
        "lightgray",
        "lightgreen",
        "lightpink",
        "#FFB597", // lightsalmon, um pouco mais clara
        "#67D3CB", // lightseagreen, bem mais clara: era a única escura
        "lightskyblue",
        "lightsteelblue",
        "#FFEEC7", // lightyellow virou creme: era indistinguível do branco e do goldenrod
    ],
    // A ajustada, com lightyellow trocada por lavender.
    lavanda: [
        "lightblue",
        "#CBF7F7",
        "#F3F2BE",
        "lightgray",
        "lightgreen",
        "lightpink",
        "#FFB597",
        "#67D3CB",
        "lightskyblue",
        "lightsteelblue",
        "lavender",
    ],
    // Otimizada: a menor mudança possível em relação à antiga que cumpre as regras.
    metodica: [
        "#ABDAED",
        "#D2F6FF",
        "#F3F4B0",
        "#D3D3D3",
        "#90EE90",
        "#FFB4B9",
        "#FEA47E",
        "#5BD6BC",
        "#87CEFA",
        "#B0C4DE",
        "#F2F0D8",
    ],
};

export const PALETA_NOMES = Object.keys(PALETAS);
const pedida = new URLSearchParams(location.search).get("paleta") ?? "";
export const PALETA_ATUAL = pedida in PALETAS ? pedida : "ajustada";
export const COLORS = PALETAS[PALETA_ATUAL];
