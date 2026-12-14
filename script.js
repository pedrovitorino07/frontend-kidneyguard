const API_BASE_URL = "http://127.0.0.1:8000";
const EXEMPLOS = {
  baixo: {
    Age: 28,
    BMI: 22.5,
    SystolicBP: 112,
    DiastolicBP: 72,
    FastingBloodSugar: 88,
    HbA1c: 5.1,
    FatigueLevels: 1,
    NSAIDsUse: 0,
    Smoking: 0,
    Edema: 0,
    FamilyHistoryKidneyDisease: 0,
    FamilyHistoryHypertension: 0,
    FamilyHistoryDiabetes: 0,
  },
  moderado: {
    Age: 52,
    BMI: 29.4,
    SystolicBP: 138,
    DiastolicBP: 88,
    FastingBloodSugar: 112,
    HbA1c: 6.0,
    FatigueLevels: 5,
    NSAIDsUse: 3,
    Smoking: 1,
    Edema: 0,
    FamilyHistoryKidneyDisease: 0,
    FamilyHistoryHypertension: 1,
    FamilyHistoryDiabetes: 0,
  },
  alto: {
    Age: 67,
    BMI: 34.8,
    SystolicBP: 168,
    DiastolicBP: 102,
    FastingBloodSugar: 185,
    HbA1c: 8.9,
    FatigueLevels: 8,
    NSAIDsUse: 7,
    Smoking: 1,
    Edema: 1,
    FamilyHistoryKidneyDisease: 1,
    FamilyHistoryHypertension: 1,
    FamilyHistoryDiabetes: 1,
  },
};

const EXAMES_POR_PERFIL = {
  baixo: {
    GFR: 95.0,
    SerumCreatinine: 0.9,
    ProteinInUrine: 0.0,
    BUNLevels: 14.0,
  },
  moderado: {
    GFR: 61.0,
    SerumCreatinine: 1.25,
    ProteinInUrine: 0.5,
    BUNLevels: 21.0,
    SerumElectrolytesSodium: 140.0,
  },
  alto: {
    GFR: 42.0,
    SerumCreatinine: 2.8,
    ProteinInUrine: 2.6,
    BUNLevels: 35.0,
    SerumElectrolytesSodium: 140.0,
    MuscleCramps: 7.0,
    Itching: 7.0,
  },
};

const CAMPOS_NUMERICOS = [
  "Age",
  "BMI",
  "SystolicBP",
  "DiastolicBP",
  "FastingBloodSugar",
  "HbA1c",
  "FatigueLevels",
  "NSAIDsUse",
];
const CAMPOS_BINARIOS = [
  "Smoking",
  "FamilyHistoryKidneyDisease",
  "FamilyHistoryHypertension",
  "FamilyHistoryDiabetes",
  "Edema",
];

let ultimaAvaliacao = null;
let perfilAtivo = null;

const $ = (id) => document.getElementById(id);
const form = $("form");
const els = {
  vazio: $("vazio"),
  carregando: $("carregando"),
  erro: $("erro"),
  resultado: $("resultado"),
  badge: $("badge"),
  detectado: $("detectado"),
  score: $("score"),
  prob: $("prob"),
  bruta: $("bruta"),
  orientacoes: $("orientacoes"),
  aviso: $("aviso"),
  btn: $("btn-avaliar"),
  btnPdf: $("btn-baixar-pdf"),
};

function preencher(dados) {
  CAMPOS_NUMERICOS.forEach((n) => {
    form.elements[n].value = dados[n] ?? "";
  });
  CAMPOS_BINARIOS.forEach((n) => {
    form.elements[n].checked = dados[n] === 1;
  });
}

function montarPayload() {
  const payload = {};
  CAMPOS_NUMERICOS.forEach((n) => {
    const bruto = form.elements[n].value.trim();
    const num = bruto === "" ? null : Number(bruto);
    payload[n] = Number.isFinite(num) ? num : null;
  });
  CAMPOS_BINARIOS.forEach((n) => {
    payload[n] = form.elements[n].checked ? 1 : 0;
  });

  if (perfilAtivo && EXAMES_POR_PERFIL[perfilAtivo]) {
    Object.assign(payload, EXAMES_POR_PERFIL[perfilAtivo]);
  }

  return payload;
}

function validar() {
  let ok = true;
  CAMPOS_NUMERICOS.forEach((n) => {
    const campo = form.elements[n];
    const vazioObrigatorio = campo.required && campo.value.trim() === "";
    const invalido = vazioObrigatorio || !campo.checkValidity();
    campo.classList.toggle("invalido", invalido);
    if (invalido) ok = false;
  });
  return ok;
}

function mostrar(estado) {
  els.vazio.hidden = estado !== "vazio";
  els.carregando.hidden = estado !== "carregando";
  els.erro.hidden = estado !== "erro";
  els.resultado.hidden = estado !== "resultado";
}

function mostrarErro(msg) {
  els.erro.textContent = msg;
  mostrar("erro");
}

function resetarAvaliacaoSalva() {
  ultimaAvaliacao = null;
  if (els.btnPdf) {
    els.btnPdf.disabled = true;
  }
}

function formatarProbabilidade(p) {
  if (p === null || p === undefined || Number.isNaN(Number(p))) return "N/D";
  const v = Number(p);
  const pct = v <= 1 ? v * 100 : v;
  return pct.toFixed(2).replace(".", ",") + "%";
}

function classeDoNivel(nivel, detectado) {
  const n = (nivel || "").toLowerCase();
  if (n.includes("elevado") || n.includes("alto")) return "alto";
  if (n.includes("moderado")) return "moderado";
  if (n.includes("baixo")) return "baixo";
  return detectado ? "alto" : "neutro";
}

function extrairMensagemErro(corpo) {
  if (!corpo || !corpo.detail) return "";
  if (typeof corpo.detail === "string") return corpo.detail;
  if (Array.isArray(corpo.detail)) {
    return corpo.detail
      .map((d) => `${(d.loc || []).slice(1).join(".")}: ${d.msg}`)
      .join("; ");
  }
  return "";
}

function renderizar(r) {
  const classe = classeDoNivel(r.nivel_risco, r.risco_detectado);
  els.badge.textContent = r.nivel_risco || "Nível não informado";
  els.badge.className = "badge " + classe;
  els.detectado.textContent = r.risco_detectado
    ? "Risco detectado pelo modelo"
    : "Nenhum risco relevante detectado pelo modelo";

  els.score.textContent = r.score_fatores_risco ?? "N/D";
  els.prob.textContent = formatarProbabilidade(r.probabilidade_risco);
  els.bruta.textContent = r.predicao_bruta ?? "N/D";

  els.orientacoes.replaceChildren(
    ...(r.orientacoes || []).map((texto) => {
      const li = document.createElement("li");
      li.textContent = texto;
      return li;
    }),
  );
  els.aviso.textContent = r.aviso_medico || "";
  els.aviso.hidden = !r.aviso_medico;
  if (els.btnPdf) {
    els.btnPdf.disabled = false;
  }
  mostrar("resultado");
}

async function avaliar(payload) {
  const resp = await fetch(`${API_BASE_URL}/avaliar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!resp.ok) {
    let detalhe = "";
    try {
      detalhe = extrairMensagemErro(await resp.json());
    } catch (_) {}
    throw new Error(
      `A API retornou erro ${resp.status}${detalhe ? `: ${detalhe}` : "."}`,
    );
  }
  return resp.json();
}

async function baixarRelatorioPdf(avaliacao) {
  const resp = await fetch(`${API_BASE_URL}/relatorio-pdf`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(avaliacao),
  });
  if (!resp.ok) {
    let detalhe = "";
    try {
      detalhe = extrairMensagemErro(await resp.json());
    } catch (_) {}
    throw new Error(
      `Falha ao gerar PDF (${resp.status})${detalhe ? `: ${detalhe}` : "."}`,
    );
  }
  return resp.blob();
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  resetarAvaliacaoSalva();
  if (!validar()) {
    mostrarErro(
      "Revise os campos destacados. A idade é obrigatória e todos os valores devem estar dentro dos limites indicados.",
    );
    return;
  }
  const payload = montarPayload();
  els.btn.disabled = true;
  els.btn.textContent = "Avaliando...";
  mostrar("carregando");
  try {
    const respostaApi = await avaliar(payload);
    ultimaAvaliacao = {
      questionario: payload,
      resultado: respostaApi,
    };
    renderizar(respostaApi);
  } catch (err) {
    if (err instanceof TypeError) {
      mostrarErro(
        `Não foi possível conectar à API em ${API_BASE_URL}. Verifique se o servidor (uvicorn) está em execução.`,
      );
    } else {
      mostrarErro(err.message);
    }
  } finally {
    els.btn.disabled = false;
    els.btn.textContent = "Avaliar risco";
  }
});

if (els.btnPdf) {
  els.btnPdf.addEventListener("click", async () => {
    if (!ultimaAvaliacao || els.btnPdf.disabled) return;

    const textoOriginal = els.btnPdf.textContent;
    els.btnPdf.disabled = true;
    els.btnPdf.textContent = "Gerando PDF...";

    try {
      const blob = await baixarRelatorioPdf(ultimaAvaliacao);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "relatorio-kidneyguard.pdf";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      mostrarErro(err.message);
    } finally {
      els.btnPdf.disabled = !ultimaAvaliacao;
      els.btnPdf.textContent = textoOriginal;
    }
  });
}

document.querySelectorAll("[data-exemplo]").forEach((b) =>
  b.addEventListener("click", () => {
    perfilAtivo = b.dataset.exemplo;
    resetarAvaliacaoSalva();
    preencher(EXEMPLOS[perfilAtivo]);
    validar();
    mostrar("vazio");
  }),
);

$("btn-limpar").addEventListener("click", () => {
  perfilAtivo = null;
  resetarAvaliacaoSalva();
  form.reset();
  CAMPOS_NUMERICOS.forEach((n) =>
    form.elements[n].classList.remove("invalido"),
  );
  mostrar("vazio");
});
