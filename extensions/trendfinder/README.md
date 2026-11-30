# TrendFinder — Chrome Side Panel Extension

Extensão Chrome (Manifest V3) com painel lateral para pesquisa de palavras-chave e tendências. Interface construída com React 19 + Vite + Tailwind CSS 4.

> Status atual: interface completa com **dados de demonstração (mock)**. A conexão com o Google Trends será uma etapa futura.

## Requisitos

- Node.js 20+
- Chrome 114+

## Build

```bash
npm install
npm run build
```

O build é gerado em `dist/`.

## Instalar no Chrome (modo desenvolvedor)

1. Abra `chrome://extensions`
2. Ative o **Modo do desenvolvedor** (canto superior direito)
3. Clique em **Carregar descompactada**
4. Selecione a pasta `dist`
5. Clique no ícone TrendFinder na toolbar para abrir o painel lateral

## Scripts

| Script            | Descrição                                        |
| ----------------- | ------------------------------------------------ |
| `npm run dev`     | Servidor de desenvolvimento (Vite, porta 3000)   |
| `npm run build`   | Type-check (`tsc`) + build de produção em `dist/`|
| `npm run lint`    | Só o type-check                                  |
| `npm run icons`   | Regenera os ícones PNG em `public/icons/`        |

## Estrutura

```
public/            manifest.json, background.js, ícones (copiados para dist/)
src/               App React (componentes em src/components/)
scripts/           gerador de ícones
dist/              build da extensão (carregável no Chrome)
```

## Licença

MIT
