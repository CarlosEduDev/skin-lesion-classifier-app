import type { DiagnosticoResponse, EspacoCor } from "../types/diagnostico";

const API_URL = "http://127.0.0.1:8000/api/diagnosticar";

export async function enviarParaDiagnostico(
  arquivo: File,
  espacoCor: EspacoCor,
  aplicarMascara: boolean
): Promise<DiagnosticoResponse> {
  const formData = new FormData();
  formData.append("file", arquivo);
  formData.append("espaco_cor", espacoCor);
  formData.append("aplicar_mascara", String(aplicarMascara));

  const response = await fetch(API_URL, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const erro = await response.json().catch(() => ({}));
    throw new Error(erro.detail || "Erro ao processar a imagem no servidor.");
  }

  return (await response.json()) as DiagnosticoResponse;
}