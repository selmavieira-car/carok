# CarOK – seu imóvel rural regularizado em um clique

O CarOK explica ao produtor rural, em linguagem simples, as notificações do **Cadastro Ambiental Rural (CAR)** e repete o aviso até ele tocar em **"Clique no SIM, recebi e entendi"**. Proposta para o **InovaCAR – Desafio 1** (apoiar produtores rurais na retificação do CAR).

O CarOK **não substitui** o SICAR nem o aplicativo Meu Imóvel Rural. Ele aproxima o produtor da notificação e o orienta a procurar a CATI ou um técnico.

## O que faz (Fase 1)

- Cadastro de um ou mais imóveis pelo número do CAR, com um apelido.
- Leitura do **PDF da notificação** no próprio celular (pdf.js). O aplicativo encontra o número do CAR, o prazo e os assuntos da notificação (11 tipos), e o produtor ou o técnico confere.
- Aviso em linguagem simples: o que aconteceu, por que é importante, prazo, o que fazer e onde buscar ajuda.
- **Botão "Ouvir este aviso"** (leitura em voz do navegador, pt-BR).
- O aviso **volta a aparecer** sempre que o aplicativo é aberto, até a confirmação (2º aviso, 3º aviso…).
- Depois que a CATI ou o técnico resolve, o produtor marca a pendência como resolvida.
- **Funciona sem internet** depois de instalado (PWA) e pode ser **instalado na tela inicial** do celular.
- **Privacidade:** nada sai do celular. Não há servidor, cadastro de usuário nem coleta de dados.
- Acessibilidade (eMAG / WCAG 2.2 AA): fonte Atkinson Hyperlegible, alto contraste, botões grandes, rótulos, navegação por teclado e leitor de tela, opção "Letra maior". Testado com axe-core sem violações.

## Fase 2 (aceleração)

Integração com o SICAR e com o Meu Imóvel Rural, para a notificação chegar sozinha ao celular, sem baixar o PDF, com aviso do sistema (push). Depende de acesso às interfaces do governo.

## Como publicar no GitHub Pages (gratuito)

1. Crie um repositório público chamado `carok` e envie **todos** os arquivos desta pasta.
2. No repositório: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `(root)` → Save**.
3. Em alguns minutos o aplicativo fica no ar em `https://SEU-USUARIO.github.io/carok/`.
4. No celular (Chrome), abra o endereço e toque em **⋮ → Instalar aplicativo** (ou "Adicionar à tela inicial").

Para testar no computador: `python3 -m http.server 8000` dentro da pasta e abra `http://localhost:8000`.
(Abrir o `index.html` direto do disco não funciona, por causa dos módulos JavaScript.)

## Arquivos

| Arquivo | O que é |
|---|---|
| `index.html` | Página única do aplicativo |
| `app.js` | Telas, cadastro, avisos, voz e dados no celular |
| `leitor.js` | Leitura do PDF e busca do número do CAR, do prazo e dos assuntos |
| `avisos.json` | **Todos os textos dos avisos** e as palavras procuradas no PDF |
| `estilo.css` | Aparência |
| `sw.js`, `manifest.webmanifest` | Funcionamento sem internet e instalação |
| `notificacao_exemplo.pdf` | Notificação **fictícia** para teste e para o vídeo |
| `pdf.min.mjs`, `pdf.worker.min.mjs` | pdf.js (Mozilla, licença Apache 2.0 – `LICENSE-pdfjs.txt`) |
| `*.woff2` | Fonte Atkinson Hyperlegible (licença SIL OFL – `LICENSE-fonte-OFL.txt`) |

## Ajustar os textos e a leitura

Os textos ficam em `avisos.json`. Para cada tipo de pendência há `palavras` (procuradas no PDF, **sem acento e em minúsculas**), `frase`, `aconteceu`, `importante`, `fazer` e `segundo` (texto do 2º aviso).
**Antes de usar com produtores, teste com notificações reais (sem nome e CPF) e ajuste as `palavras`** para o texto que o SICAR usa.
Ao mudar qualquer arquivo, altere também a `VERSAO` em `sw.js` (ex.: `carok-1.0.1`) para os celulares receberem a atualização.

## Licença

Código aberto sob a licença MIT (ver `LICENSE`).
