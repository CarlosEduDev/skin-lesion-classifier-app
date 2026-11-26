export type EspacoCor = "LAB" | "RGB" | "HSV" | "YUV" | "YIQ";

export interface OpcaoEspacoCor {
    id: EspacoCor;
    nome: string;
    desc: string;
}

export interface DiagnosticoResponse {
    classe_predita: string;
    probabilidade_melanoma: number;
    probabilidade_nevo: number;
    espaco_cor: EspacoCor;
    mascara_aplicada: boolean;
    imagem_original_base64: string;
    mascara_pdi_base64: string;
    imagem_segmentada_base64: string;
}