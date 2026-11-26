from pydantic import BaseModel

class DiagnosticoResponse(BaseModel):
    classe_predita: str
    probabilidade_melanoma: float
    probabilidade_nevo: float
    espaco_cor: str
    mascara_aplicada: bool
    imagem_original_base64: str
    mascara_pdi_base64: str
    imagem_segmentada_base64: str