import cv2
import torch
import torch.nn as nn
import numpy as np
import torchvision.transforms as T
from torchvision import models

class ClassificadorLesao:
    def __init__(self, caminho_pesos: str):
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.classes = ["Melanoma (MEL)", "Nevo (NV)"]

        # Reconstrói a arquitetura exatamente como no treino
        self.modelo = models.mobilenet_v2()
        self.modelo.classifier[1] = nn.Linear(self.modelo.last_channel, 2)
        self.modelo.load_state_dict(torch.load(caminho_pesos, map_location=self.device))
        self.modelo.to(self.device)
        self.modelo.eval()

        self.transform = T.Compose([
            T.ToTensor(),
            T.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
        ])

    def prever(self, img_rgb: np.ndarray) -> dict:
        img_redim = cv2.resize(img_rgb, (224, 224))
        tensor_entrada = self.transform(img_redim).unsqueeze(0).to(self.device)

        with torch.no_grad():
            saida = self.modelo(tensor_entrada)
            probs = torch.softmax(saida, dim=1)[0]
            pred_idx = torch.argmax(probs).item()

        return {
            "classe_predita": self.classes[pred_idx],
            "probabilidade_melanoma": round(probs[0].item() * 100, 2),
            "probabilidade_nevo": round(probs[1].item() * 100, 2)
        }