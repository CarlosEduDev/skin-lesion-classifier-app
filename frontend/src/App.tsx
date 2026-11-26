import { useState, useEffect, type ChangeEvent, type DragEvent } from "react";
import {
  Upload,
  Microscope,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  ShieldAlert,
  Image as ImageIcon,
} from "lucide-react";
import { enviarParaDiagnostico } from "./services/api";
import type {
  DiagnosticoResponse,
  EspacoCor,
  OpcaoEspacoCor,
} from "./types/diagnostico";

const ESPACOS_COR: OpcaoEspacoCor[] = [
  {
    id: "LAB",
    nome: "Canal B",
    desc: "Separa tons amarelados e marrons da lesão da pele clara.",
  },
  {
    id: "YIQ",
    nome: "Canal I",
    desc: "Realça o contraste cromático entre pigmento e derme.",
  },
  {
    id: "HSV",
    nome: "Canal S",
    desc: "Isola regiões com alta concentração de saturação.",
  },
  {
    id: "YUV",
    nome: "Canal U",
    desc: "Desacopla luminância de crominância para reduzir sombras.",
  },
  {
    id: "RGB",
    nome: "Cinza",
    desc: "Abordagem tradicional sem conversão de espaço de cor.",
  },
];

export default function App() {
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [previewLocal, setPreviewLocal] = useState<string | null>(null);
  const [arrastando, setArrastando] = useState<boolean>(false);
  const [espacoCor, setEspacoCor] = useState<EspacoCor>("LAB");
  const [aplicarMascara, setAplicarMascara] = useState<boolean>(true);
  const [resultado, setResultado] = useState<DiagnosticoResponse | null>(null);
  const [carregando, setCarregando] = useState<boolean>(false);
  const [erro, setErro] = useState<string | null>(null);
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);

  // Verifica se o servidor FastAPI está rodando ao abrir a página
  useEffect(() => {
    fetch("http://127.0.0.1:8000/")
      .then((res) => setApiOnline(res.ok))
      .catch(() => setApiOnline(false));
  }, []);

  // Processa automaticamente quando imagem, espaço de cor ou máscara mudam
  useEffect(() => {
    if (!arquivo) return;

    let cancelado = false;

    async function processar() {
      if (!arquivo) return;
      setCarregando(true);
      setErro(null);

      try {
        const dados = await enviarParaDiagnostico(
          arquivo,
          espacoCor,
          aplicarMascara
        );
        if (!cancelado) {
          setResultado(dados);
          setApiOnline(true);
        }
      } catch (err) {
        if (!cancelado) {
          const msg =
            err instanceof Error
              ? err.message
              : "Não foi possível conectar ao servidor FastAPI.";
          setErro(msg);
          setApiOnline(false);
        }
      } finally {
        if (!cancelado) setCarregando(false);
      }
    }

    processar();

    return () => {
      cancelado = true;
    };
  }, [arquivo, espacoCor, aplicarMascara]);

  const carregarArquivo = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setErro("Por favor, envie um arquivo de imagem válido (JPG, PNG ou JPEG).");
      return;
    }
    setArquivo(file);
    setPreviewLocal(URL.createObjectURL(file));
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) carregarArquivo(file);
  };

  const handleDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setArrastando(false);
    const file = e.dataTransfer.files?.[0];
    if (file) carregarArquivo(file);
  };

  const ehMelanoma = resultado?.classe_predita.includes("Melanoma") ?? false;

  return (
    <div>
      {/* Cabeçalho Superior */}
      <header className="top-bar">
        <div className="brand">
          <div className="brand-icon">
            <Microscope size={26} />
          </div>
          <div>
            <h1>Skin Lesion Classifier AI</h1>
            <p>Triagem Dermatoscópica Híbrida • PDI + MobileNetV2</p>
          </div>
        </div>

        <div className="status-pill">
          <span
            className={`status-dot ${apiOnline ? "online" : "offline"}`}
          />
          {apiOnline === null
            ? "Verificando servidor..."
            : apiOnline
            ? "API FastAPI Online"
            : "Servidor Offline (porta 8000)"}
        </div>
      </header>

      {/* Painel de Entrada e Configuração */}
      <section className="workspace-grid">
        {/* Passo 1: Upload */}
        <div className="panel-card">
          <div className="step-header">
            <span className="step-number">1</span>
            <h2>Imagem da Lesão</h2>
          </div>

          <label
            htmlFor="file-upload"
            className={`dropzone ${arrastando ? "dragging" : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              setArrastando(true);
            }}
            onDragLeave={() => setArrastando(false)}
            onDrop={handleDrop}
          >
            {previewLocal ? (
              <div className="preview-wrapper">
                <img
                  src={previewLocal}
                  alt="Preview"
                  className="preview-thumb"
                />
                <span className="change-file-badge">
                  Clique ou arraste outra foto para trocar
                </span>
              </div>
            ) : (
              <>
                <div className="upload-icon-circle">
                  <Upload size={24} />
                </div>
                <span className="dropzone-title">
                  Arraste uma imagem ou clique aqui
                </span>
                <span className="dropzone-sub">
                  Suporta imagens dermatoscópicas (JPG, PNG)
                </span>
              </>
            )}
          </label>
          <input
            id="file-upload"
            type="file"
            accept="image/*"
            onChange={handleInputChange}
            hidden
          />
        </div>

        {/* Passo 2: Parâmetros do Pipeline */}
        <div className="panel-card">
          <div className="step-header">
            <span className="step-number">2</span>
            <h2>Configuração do Pipeline Híbrido</h2>
          </div>

          <div className="color-spaces-grid">
            {ESPACOS_COR.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`space-card ${
                  espacoCor === item.id ? "selected" : ""
                }`}
                onClick={() => setEspacoCor(item.id)}
              >
                <div className="space-card-top">
                  <span className="space-tag">{item.id}</span>
                  <span className="space-channel">{item.nome}</span>
                </div>
                <span className="space-desc">{item.desc}</span>
              </button>
            ))}
          </div>

          <div
            className="toggle-container"
            onClick={() => setAplicarMascara(!aplicarMascara)}
            role="switch"
            aria-checked={aplicarMascara}
          >
            <div className="toggle-info">
              <strong>Isolar lesão com máscara PDI antes da IA</strong>
              <span>
                Remove a pele saudável ao redor para a rede neural focar apenas
                na morfologia da pinta
              </span>
            </div>
            <div className={`toggle-switch ${aplicarMascara ? "on" : ""}`}>
              <div className="toggle-knob" />
            </div>
          </div>
        </div>
      </section>

      {/* Alertas de Erro ou Processamento */}
      {erro && (
        <div className="banner-error">
          <AlertTriangle size={20} />
          <div>
            <strong>Falha na análise:</strong> {erro}. Certifique-se de que o
            backend FastAPI está rodando no terminal (`uvicorn app.main:app
            --reload`).
          </div>
        </div>
      )}

      {carregando && (
        <div className="banner-loading">
          <RefreshCw className="spin" size={20} />
          <span>
            Segmentando no espaço {espacoCor} e executando MobileNetV2...
          </span>
        </div>
      )}

      {/* Estado Inicial (antes de enviar imagem) */}
      {!resultado && !carregando && (
        <div className="empty-state">
          <ImageIcon size={40} strokeWidth={1.5} />
          <h3>Nenhuma imagem analisada ainda</h3>
          <p>
            Faça o upload de uma imagem no quadro 1 para visualizar a
            segmentação morfológica e a classificação em tempo real.
          </p>
        </div>
      )}

      {/* Passo 3: Resultados */}
      {resultado && (
        <main>
          <div
            className={`result-banner ${
              ehMelanoma ? "is-melanoma" : "is-nevo"
            }`}
          >
            <div className="verdict-box">
              <div className="verdict-icon">
                {ehMelanoma ? (
                  <AlertTriangle size={32} />
                ) : (
                  <CheckCircle2 size={32} />
                )}
              </div>
              <div>
                <span className="verdict-label">
                  Resultado da Classificação ({resultado.espaco_cor})
                </span>
                <h2 className="verdict-title">{resultado.classe_predita}</h2>
                <p className="verdict-desc">
                  {ehMelanoma
                    ? "Padrão visual compatível com lesão melanocítica atípica/maligna. Recomenda-se avaliação dermatológica prioritária."
                    : "Padrão visual compatível com nevo melanocítico benigno segundo os pesos treinados."}
                </p>
              </div>
            </div>

            <div className="bars-group">
              <div>
                <div className="bar-header">
                  <span>Probabilidade de Melanoma (MEL)</span>
                  <strong>{resultado.probabilidade_melanoma.toFixed(2)}%</strong>
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill mel"
                    style={{ width: `${resultado.probabilidade_melanoma}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="bar-header">
                  <span>Probabilidade de Nevo (NV)</span>
                  <strong>{resultado.probabilidade_nevo.toFixed(2)}%</strong>
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill nv"
                    style={{ width: `${resultado.probabilidade_nevo}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Etapas Visuais do Pipeline */}
          <div className="pipeline-cards">
            <div className="stage-card">
              <span className="stage-badge">Etapa 1 • Entrada</span>
              <h3>Imagem Original</h3>
              <div className="stage-img-box">
                <img src={resultado.imagem_original_base64} alt="Original" />
              </div>
              <p className="stage-caption">
                Imagem dermatoscópica original enviada para análise antes do
                pré-processamento.
              </p>
            </div>

            <div className="stage-card">
              <span className="stage-badge">
                Etapa 2 • Segmentação ({resultado.espaco_cor})
              </span>
              <h3>Máscara Binária PDI</h3>
              <div className="stage-img-box">
                <img src={resultado.mascara_pdi_base64} alt="Máscara PDI" />
              </div>
              <p className="stage-caption">
                Região de interesse detectada via limiarização automática de
                Otsu e refinamento morfológico.
              </p>
            </div>

            <div className="stage-card">
              <span className="stage-badge">Etapa 3 • Entrada CNN</span>
              <h3>Região Isolada para IA</h3>
              <div className="stage-img-box">
                <img
                  src={resultado.imagem_segmentada_base64}
                  alt="Segmentada"
                />
              </div>
              <p className="stage-caption">
                {resultado.mascara_aplicada
                  ? "Fundo removido (bitwise_and) para que a MobileNetV2 avalie exclusivamente a textura e bordas da lesão."
                  : "Modo sem máscara ativo: a imagem completa foi enviada para a MobileNetV2."}
              </p>
            </div>
          </div>

          <footer className="medical-disclaimer">
            <ShieldAlert size={20} />
            <span>
              <strong>Aviso de Uso Acadêmico:</strong> Este sistema é um
              trabalho final da disciplina de Processamento de Imagens da UNIR. Os percentuais exibidos representam
              inferências estatísticas do modelo e não constituem diagnóstico
              médico definitivo.
            </span>
          </footer>
        </main>
      )}
    </div>
  );
}