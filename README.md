# Skin Lesion Classifier AI — Pipeline Híbrido de PDI e Deep Learning para Análise de Lesões Cutâneas

Aplicação **Fullstack** voltada para a segmentação e classificação binária assistida de lesões dermatoscópicas entre **Melanoma (MEL)** e **Nevo (NV)**. O sistema combina técnicas clássicas de **Processamento Digital de Imagens (PDI)** para isolamento da região de interesse com uma rede neural convolucional (**MobileNetV2**) para inferência, disponibilizados por meio de uma API em **Python** e interface web interativa em **React**, totalmente orquestrados com **Docker**.

---

## Arquitetura e Estrutura do Projeto

O repositório está organizado no formato de monorepo para facilitar a visualização, o desenvolvimento e a execução integrada dos serviços:

```text
├── backend/                  # API REST em Python (PDI + Inferência PyTorch/MobileNetV2)
│   ├── Dockerfile            # Configuração da imagem do servidor Python
│   ├── requirements.txt      # Dependências do backend
│   └── ...                   # Rotas, pipeline OpenCV e carregamento dos pesos (.pth)
├── frontend/                 # Aplicação Web em React
│   ├── Dockerfile            # Build estático e servidor Nginx
│   └── ...                   # Componentes de upload e visualização diagnóstica
├── docker-compose.yml        # Orquestração dos containers (Backend + Frontend)
└── README.md                 # Documentação principal do projeto
```

---

## Como Funciona o Pipeline de Visão Computacional

O núcleo analítico executado no backend processa cada imagem enviada em quatro etapas principais:

1. **Pré-processamento e Filtragem de Ruído:**
   * Aplicação de filtro da mediana (`cv2.medianBlur` com kernel $5 \times 5$) para atenuação de pelos e ruídos impulsivos na imagem dermatoscópica.
2. **Segmentação via PDI:**
   * Conversão de espaço de cor (com suporte a **LAB**, **HSV**, **YUV**, **YIQ** e **RGB**) para destacar o contraste entre a lesão pigmentada e a pele saudável.
   * Binarização automática utilizando o método de **Otsu** (`cv2.THRESH_OTSU`).
   * Refinamento da máscara binária por **Morfologia Matemática** com elemento estruturante elíptico ($11 \times 11$), aplicando operações de **Abertura** (remoção de artefatos externos) e **Fechamento** (preenchimento de falhas internas).
3. **Classificação com Deep Learning (`MobileNetV2`):**
   * Recorte/isolamento da lesão com a máscara gerada (`cv2.bitwise_and`), redimensionamento para $224 \times 224$ pixels e normalização padrão ImageNet.
   * Inferência utilizando a arquitetura **MobileNetV2** pré-treinada e ajustada no dataset *ISIC 2019* (17.397 imagens filtradas entre `MEL` e `NV`), retornando a classe predita e o grau de confiança (%).
4. **Visualização Interativa (Frontend):**
   * Exibição comparativa na interface web contendo a **imagem original**, a **máscara segmentada via PDI** e o **resultado da classificação**.

---

## Tecnologias Utilizadas

### Backend & Visão Computacional
* **Linguagem:** Python 3.11
* **API Web:** Flask / FastAPI
* **Deep Learning:** PyTorch, Torchvision (`MobileNetV2`)
* **Processamento de Imagens:** OpenCV (`cv2`), NumPy, Pillow (`PIL`)

### Frontend
* **Framework:** React
* **Servidor Web (Produção):** Nginx

### Infraestrutura & DevOps
* **Containerização:** Docker & Docker Compose

---

## Como Executar o Projeto

### Pré-requisitos
* [Docker](https://docs.docker.com/get-docker/) e [Docker Compose](https://docs.docker.com/compose/install/) instalados na máquina.
* Arquivo de pesos treinados do modelo (`mobilenet_lab_com_pdi.pth`) devidamente posicionado no diretório esperado pelo backend.

### Passo a Passo com Docker (Recomendado)

1. **Clone o repositório:**
   ```bash
   git clone https://github.com/seu-usuario/seu-repositorio.git
   cd seu-repositorio
   ```

2. **Suba os containers do backend e frontend:**
   ```bash
   docker compose up --build
   ```

3. **Acesse a aplicação:**
   * **Frontend (Interface Web):** `http://localhost:3000` *(ou a porta configurada no seu `docker-compose.yml`)*
   * **Backend (API):** `http://localhost:8000`

4. **Para encerrar os serviços:**
   Pressione `Ctrl + C` no terminal e execute:
   ```bash
   docker compose down
   ```

---

## Execução Local (Sem Docker)

Caso prefira rodar cada serviço manualmente durante o desenvolvimento:

### 1. Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate  # No Windows: venv\Scripts\activate
pip install -r requirements.txt
# Inicie o servidor (ex: flask run --port=8000 ou uvicorn main:app --port 8000)
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```

---

## Aviso Legal (Disclaimer)

> Este projeto tem caráter estritamente **acadêmico e experimental**, desenvolvido para fins de estudo em Processamento de Imagens, Deep Learning e Engenharia de Software. Os resultados gerados pela ferramenta não substituem avaliação, diagnóstico ou parecer médico profissional.