import cv2
import base64
import numpy as np

def segmentar_lesao_pdi(img_rgb: np.ndarray, espaco: str = "LAB") -> np.ndarray:
    espaco = espaco.upper()

    if espaco == "LAB":
        img_conv = cv2.cvtColor(img_rgb, cv2.COLOR_RGB2LAB)
        canal = img_conv[:, :, 2]  # Canal B (destaca pigmentação marrom/amarelada)
    elif espaco == "HSV":
        img_conv = cv2.cvtColor(img_rgb, cv2.COLOR_RGB2HSV)
        canal = img_conv[:, :, 1]  # Canal S (Saturação)
    elif espaco == "YUV":
        img_conv = cv2.cvtColor(img_rgb, cv2.COLOR_RGB2YUV)
        canal = img_conv[:, :, 1]  # Canal U
    elif espaco == "YIQ":
        # Conversão matricial RGB -> YIQ (canal I destaca tons de pele/lesão)
        img_float = img_rgb.astype(np.float32) / 255.0
        r, g, b = img_float[:, :, 0], img_float[:, :, 1], img_float[:, :, 2]
        canal_i = 0.596 * r - 0.274 * g - 0.322 * b
        canal = cv2.normalize(canal_i, None, 0, 255, cv2.NORM_MINMAX).astype(np.uint8)
    else:  # RGB (fallback para escala de cinza)
        canal = cv2.cvtColor(img_rgb, cv2.COLOR_RGB2GRAY)

    # Suavização Gaussiana + Limiarização Automática de Otsu
    blur = cv2.GaussianBlur(canal, (5, 5), 0)
    _, mascara = cv2.threshold(blur, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)

    # Garante que a lesão central seja branca (255) e o fundo preto (0)
    if np.mean(mascara) > 127:
        mascara = cv2.bitwise_not(mascara)

    # Refinamento Morfológico (Fechamento + Abertura)
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
    mascara = cv2.morphologyEx(mascara, cv2.MORPH_CLOSE, kernel)
    mascara = cv2.morphologyEx(mascara, cv2.MORPH_OPEN, kernel)

    return mascara

def array_para_base64(img_array: np.ndarray, is_mask: bool = False) -> str:
    """Converte um array NumPy (RGB ou máscara 2D) em string Base64 PNG para o frontend."""
    if is_mask:
        img_bgr = img_array
    else:
        img_bgr = cv2.cvtColor(img_array, cv2.COLOR_RGB2BGR)

    sucesso, buffer = cv2.imencode(".png", img_bgr)
    if not sucesso:
        raise ValueError("Falha ao codificar imagem para PNG.")
    
    b64_str = base64.b64encode(buffer).decode("utf-8")
    return f"data:image/png;base64,{b64_str}"