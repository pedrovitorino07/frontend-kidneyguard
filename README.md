# KidneyGuard — Front-end

Interface web do **KidneyGuard**, MVP de triagem inicial de risco de Doença Renal Crônica (DRC). O usuário preenche um questionário, o front-end envia os dados para a API e exibe o resultado da predição do modelo de machine learning.

> **Aviso importante:** Esta aplicação tem finalidade exclusivamente acadêmica, informativa e de triagem inicial. Não substitui avaliação clínica, exames laboratoriais nem diagnóstico médico.

## Links do Projeto

- **Back-end (API FastAPI, modelo, testes e notebook):** https://github.com/pedrovitorino07/backend-kidneyguard
- **Notebook de Machine Learning (Google Colab):** https://colab.research.google.com/drive/1vGVvVcwqTSFj05nwpeWS97BuFR7zHRSk?usp=sharing

## Tecnologias

HTML5, CSS3 e JavaScript puro (sem frameworks), consumindo a API REST do back-end via `fetch`.

## Estrutura

```text
frontend-kidneyguard/
├── index.html    # Formulário e área de resultado
├── script.js     # Chamadas à API (POST /avaliar e POST /relatorio-pdf)
├── styles.css    # Estilos
└── logo.png
```

## Como executar

1. **Suba o back-end primeiro**, seguindo o README do repositório `backend-kidneyguard`:

   ```powershell
   uvicorn app.main:app --reload
   ```

   A API deve ficar disponível em `http://127.0.0.1:8000`.

2. **Abra o front-end** de uma destas formas:
   - Abra o arquivo `index.html` direto no navegador; ou
   - Sirva a pasta com um servidor local, dentro dela:

   ```powershell
   python -m http.server 5500
   ```

   e acesse `http://127.0.0.1:5500`.

> A API aceita requisições (CORS) das origens `localhost` e `127.0.0.1` nas portas `5500` e `3000`, e de arquivos abertos diretamente. Se usar outra porta, é preciso liberá-la em `allow_origins`, no arquivo `app/main.py` do back-end.

## Como funciona

1. O usuário preenche o questionário (idade, IMC, pressão arterial, glicemia, HbA1c, tabagismo, histórico familiar, edema, fadiga e uso de anti-inflamatórios).
2. O `script.js` envia os dados em JSON para `POST /avaliar`.
3. O back-end carrega o modelo de ML (SVM) e devolve o nível de risco, o score de fatores de risco, a predição bruta do modelo e orientações.
4. A tela exibe o resultado e permite baixar um relatório em PDF (`POST /relatorio-pdf`).

## Limitações

- O questionário coleta poucas variáveis, e as demais são preenchidas com valores padrão no back-end.
- O modelo foi treinado com um dataset sintético e fortemente desbalanceado.
- O endereço da API (`http://127.0.0.1:8000`) está fixo no `script.js` (`API_BASE_URL`), pois o projeto roda apenas localmente.
