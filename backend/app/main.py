from contextlib import asynccontextmanager
from pathlib import Path
import cv2
import numpy as np
from fastapi import FastAPI, File, Form, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.schemas import DiagnosticoResponse
from app.pdi_service import segmentar_lesao_pdi, array_para_base64
from app.ml_service import ClassificadorLesao

# Resolve o caminho absoluto para backend/weights/mobilenet_lab_com_pdi.pth
BASE_DIR = Path(__file__).resolve().parent.parent
CAMINHO_PESOS = BASE_DIR / "weights" / "mobilenet_lab_com_pdi.pth"

ml_models = {}

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Carrega o modelo apenas uma vez ao iniciar o servidor
    if not CAMINHO_PESOS.exists():
        raise RuntimeError(f"Arquivo de pesos não encontrado em: {CAMINHO_PESOS}")
    ml_models["classificador"] = ClassificadorLesao(str(CAMINHO_PESOS))
    print(f"Modelo carregado com sucesso no dispositivo: {ml_models['classificador'].device}")
    yield
    ml_models.clear()

app = FastAPI(
    title="ColorSeg Skin API",
    description="Pipeline Híbrido de PDI e Deep Learning para Segmentação e Classificação de Lesões Cutâneas",
    version="1.0.0",
    lifespan=lifespan
)

# Libera requisições do frontend (React/Angular/Vite)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def health_check():
    return {"status": "online", "modelo_carregado": "classificador" in ml_models}

@app.post("/api/diagnosticar", response_model=DiagnosticoResponse)
async def diagnosticar_lesao(
    file: UploadFile = File(...),
    espaco_cor: str = Form("LAB"),
    aplicar_mascara: bool = Form(True)
):
    # Lê os bytes enviados e decodifica com OpenCV
    conteudo = await file.read()
    nparr = np.frombuffer(conteudo, np.uint8)
    img_bgr = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

    if img_bgr is None:
        raise HTTPException(status_code=400, detail="Arquivo inválido ou não é uma imagem suportada.")

    img_rgb = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2RGB)

    # 1. Pipeline PDI
    mascara = segmentar_lesao_pdi(img_rgb, espaco=espaco_cor)
    img_segmentada = cv2.bitwise_and(img_rgb, img_rgb, mask=mascara)

    # 2. Inferência CNN
    imagem_para_rede = img_segmentada if aplicar_mascara else img_rgb
    resultado_ml = ml_models["classificador"].prever(imagem_para_rede)

    # 3. Retorno estruturado
    return DiagnosticoResponse(
        classe_predita=resultado_ml["classe_predita"],
        probabilidade_melanoma=resultado_ml["probabilidade_melanoma"],
        probabilidade_nevo=resultado_ml["probabilidade_nevo"],
        espaco_cor=espaco_cor.upper(),
        mascara_aplicada=aplicar_mascara,
        imagem_original_base64=array_para_base64(img_rgb, is_mask=False),
        mascara_pdi_base64=array_para_base64(mascara, is_mask=True),
        imagem_segmentada_base64=array_para_base64(img_segmentada, is_mask=False),
    )