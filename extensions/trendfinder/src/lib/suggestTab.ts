// Sugestão de termos via aba real do Google Trends.
// O endpoint fXqlme exige um token de atestation interno (prefixo 0cAFcWeA)
// que NÃO é reproduzível com grecaptcha.enterprise.execute — o backend rejeita
// qualquer token externo com erro de código 3, independente da action.
//
// Estratégia: abrimos a aba já com o termo na URL (q=&geo=&date=), enganchamos
// window.fetch/XHR na página (MAIN world), clicamos no botão real "Sugerir
// termos de pesquisa" (ícone lightbulb) e interceptamos a resposta do fXqlme
// que a própria página gera — com o token interno dela. O corpo interceptado é
// conferido depois (geo/período realmente enviados vs. pedidos).

const TRENDS_TAB_URL = 'https://trends.google.com/explore';
const TAB_LOAD_TIMEOUT_MS = 30000;

export interface SuggestTabPayload {
  rising: unknown[];
  frequent: unknown[];
}

// O que a página REALMENTE enviou no fXqlme (lido do corpo interceptado).
// Serve de verificação: se geo/período divergirem do pedido, a UI avisa em vez
// de entregar dado de outro país/período sem avisar.
export interface SuggestSent {
  geo: string;
  keyword: string;
  /** Enum de período do Google Trends (1=1h, 2=4h, 3=1d, 4=7d, 5=1m, 6=3m, 7=12m, 8=5a, 9=tudo, 10=custom) */
  time: number;
}

export type SuggestTabResult =
  | { ok: true; payload: SuggestTabPayload; sent?: SuggestSent }
  | { ok: false; error: string; detail?: string; sent?: SuggestSent };

// Função serializada pelo chrome.scripting.executeScript e executada DENTRO da
// página (MAIN world). Precisa ser autocontida: sem imports nem referências
// externas — tudo que usa está declarado aqui dentro.
async function injectedSuggest(term: string): Promise<SuggestTabResult> {
  const BUTTON_TIMEOUT_MS = 15000;
  const INTERCEPT_TIMEOUT_MS = 45000;
  const SETTLE_MS = 1200;

  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  const visible = (el: Element): boolean => {
    const html = el as HTMLElement;
    return Boolean(html.offsetWidth || html.offsetHeight || html.getClientRects().length);
  };

  const findButton = (): HTMLButtonElement | null => {
    for (const btn of Array.from(document.querySelectorAll('button'))) {
      const icon = btn.querySelector('i.google-symbols, .google-symbols');
      if (icon && /lightbulb/i.test(icon.textContent || '')) {
        return btn as HTMLButtonElement;
      }
    }
    return null;
  };

  // Input principal de busca do Trends (jsname estável do boq). O jsname
  // "YPqjbf" nos inputs de resultado é a AÇÃO de jsaction, não o input real.
  const findInput = (): HTMLInputElement | null => {
    const candidates = Array.from(
      document.querySelectorAll('input[type="text"], input:not([type]), input[type="search"]'),
    ) as HTMLInputElement[];
    const enabled = candidates.filter(
      (input) => !input.disabled && !input.readOnly && visible(input),
    );
    const main = enabled.find((input) => input.getAttribute('jsname') === 'dSO9oc');
    if (main) return main;
    const combobox = enabled.find((input) => input.getAttribute('role') === 'combobox');
    if (combobox) return combobox;
    const inMain = enabled.filter((input) => input.closest('main'));
    inMain.sort((a, b) => b.offsetWidth - a.offsetWidth);
    return inMain[0] || enabled[0] || null;
  };

  const setValue = (el: HTMLInputElement, value: string): void => {
    const proto =
      el instanceof HTMLTextAreaElement
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;
    const desc = Object.getOwnPropertyDescriptor(proto, 'value');
    if (desc && desc.set) desc.set.call(el, value);
    else el.value = value;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  };

  // Extrai geo/termo/período do corpo enviado (f.req=urlencoded) para
  // verificação e diagnóstico. Layout do payload do fXqlme:
  // [[["<geo>","<termo>",<enum período>,null,<tipo>]],...]
  const parseSent = (reqBody: string | undefined): SuggestSent | null => {
    if (!reqBody) return null;
    try {
      const eq = reqBody.indexOf('f.req=');
      const decoded = decodeURIComponent(eq >= 0 ? reqBody.slice(eq + 6) : reqBody);
      // 1º: payload JSON-escaped (\" dentro da string do batchexecute);
      // 2º: fallback caso o corpo chegue sem escape de aspas.
      const m =
        decoded.match(/\[\[\[\\"([^\\"]*)\\",\\"([^\\"]*)\\",(\d+)/) ??
        decoded.match(/\[\[\["([^"]*)","([^"]*)",(\d+)/);
      if (!m) return null;
      return { geo: m[1], keyword: m[2], time: Number(m[3]) };
    } catch {
      return null;
    }
  };

  const describeSent = (sent: SuggestSent | null): string => {
    if (!sent) return 'corpo do request não interpretável';
    return `enviou geo='${sent.geo || 'mundial'}' termo='${sent.keyword}' período=#${sent.time}`;
  };

  // Interceptores de rede — instalados antes do clique
  let resolveIntercept: ((info: { res: string; req?: string }) => void) | null = null;
  let settled = false;
  // Resposta que chegou antes de existir quem esperasse por ela. A UI nova do
  // Trends dispara o fXqlme sozinha quando o painel de sugestões monta (antes
  // do clique do botão); sem este buffer essa primeira resposta se perdia e, se
  // a página não refizesse o request no clique, estourava o timeout de 45s.
  let buffered: { res: string; req?: string } | null = null;
  const deliver = (info: { res: string; req?: string }) => {
    if (settled) return;
    settled = true;
    if (resolveIntercept) resolveIntercept(info);
    else buffered = info;
  };

  const origFetch = window.fetch;
  const hookedFetch: typeof fetch = (input, init) => {
    const promise = origFetch(input, init);
    try {
      const url =
        typeof input === 'string' ? input : input instanceof Request ? input.url : String(input);
      if (url.includes('fXqlme')) {
        const reqBody = typeof init?.body === 'string' ? init.body : undefined;
        promise
          .then((response) => response.clone().text())
          .then((res) => deliver({ res, req: reqBody }))
          .catch(() => {});
      }
    } catch {
      /* ignora */
    }
    return promise;
  };

  // Instala o interceptor de fetch (o de XHR vem logo abaixo). Sem esta linha o
  // hookedFetch era CÓDIGO MORTO: a página do Trends dispara o fXqlme via fetch
  // (padrão do gaxios/googleapis nos apps modernos do boq), então a resposta
  // nunca era interceptada e a extensão caía sempre no timeout de 45s
  // ("página não disparou fXqlme") mesmo com o request acontecendo na aba.
  window.fetch = hookedFetch;

  type XhrWithUrl = XMLHttpRequest & { __tfUrl?: string };
  const origOpen = XMLHttpRequest.prototype.open;
  const origSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (
    this: XhrWithUrl,
    method: string,
    url: string | URL,
    ...rest: unknown[]
  ) {
    this.__tfUrl = String(url);
    return (origOpen as (...args: unknown[]) => void).call(this, method, url, ...rest);
  };
  XMLHttpRequest.prototype.send = function (
    this: XhrWithUrl,
    ...args: unknown[]
  ) {
    if (this.__tfUrl && this.__tfUrl.includes('fXqlme')) {
      const reqBody = typeof args[0] === 'string' ? (args[0] as string) : undefined;
      this.addEventListener('load', () => {
        try {
          deliver({ res: this.responseText, req: reqBody });
        } catch {
          /* ignora */
        }
      });
    }
    return (origSend as (...args: unknown[]) => void).apply(this, args);
  };

  const restore = () => {
    window.fetch = origFetch;
    XMLHttpRequest.prototype.open = origOpen;
    XMLHttpRequest.prototype.send = origSend;
  };

  try {
    // Espera o SPA montar o botão (a página continua bootstrapping após load)
    const buttonDeadline = Date.now() + BUTTON_TIMEOUT_MS;
    let button = findButton();
    while (!button && Date.now() < buttonDeadline) {
      await sleep(250);
      button = findButton();
    }
    if (!button) {
      return {
        ok: false,
        error: 'blocked',
        detail: 'botão "Sugerir termos" (lightbulb) não apareceu na página',
      };
    }

    await sleep(SETTLE_MS);

    // Garante que o input principal tenha o termo (a URL q= pode ser ignorada
    // pela UI nova; o input dSO9oc é a fonte de verdade do app)
    let inputNote = 'sem input';
    const input = findInput();
    if (input) {
      if (input.value.trim() !== term.trim()) {
        setValue(input, term);
        await sleep(500);
      }
      inputNote = `input=${input.getAttribute('jsname') || '?'} valor='${input.value}'`;
      button = findButton() || button;
    }

    const interceptPromise = new Promise<{ res: string; req?: string }>((resolve) => {
      resolveIntercept = resolve;
      // Se o fXqlme já disparou sozinho antes do clique, resolvemos na hora.
      if (buffered) resolve(buffered);
    });
    const timeoutPromise = new Promise<{ res: string; req?: string }>((resolve) => {
      setTimeout(() => resolve({ res: '__timeout__' }), INTERCEPT_TIMEOUT_MS);
    });

    button.click();

    const { res: body, req: reqBody } = await Promise.race([interceptPromise, timeoutPromise]);
    restore();

    const sent = parseSent(reqBody);

    if (body === '__timeout__') {
      return {
        ok: false,
        error: 'blocked',
        detail: `página não disparou fXqlme em 45s após o clique (${inputNote})`,
        sent: sent ?? undefined,
      };
    }

    // parse do batchexecute interceptado
    let payload: unknown = null;
    let note = 'sem linha fXqlme';
    for (const line of body.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('[[')) continue;
      try {
        const rows = JSON.parse(trimmed) as unknown[][];
        const row = rows.find((item) => Array.isArray(item) && item[1] === 'fXqlme');
        if (row && typeof row[2] === 'string') {
          payload = JSON.parse(row[2] as string);
          note = 'ok';
          break;
        }
        if (row && Array.isArray(row[2])) {
          payload = row[2];
          note = 'ok';
          break;
        }
        if (row) {
          const code = Array.isArray(row[5]) ? String((row[5] as unknown[])[0]) : '?';
          note = `rejeitado pela página (código ${code})`;
        }
      } catch {
        /* linha não é JSON — segue */
      }
    }
    if (!payload) {
      return {
        ok: false,
        error: 'blocked',
        detail: `${note}; ${describeSent(sent)}; corpo: ${body.slice(0, 180).replace(/\s+/g, ' ')}`,
        sent: sent ?? undefined,
      };
    }

    // payload real = [[[seed, rising, frequent]]] — três níveis de array
    const outer = Array.isArray(payload) ? (payload as unknown[]) : [];
    const level1 = Array.isArray(outer[0]) ? (outer[0] as unknown[]) : [];
    const entry = Array.isArray(level1[0]) ? (level1[0] as unknown[]) : level1;
    const seed = typeof entry[0] === 'string' ? entry[0] : '?';
    const rising = Array.isArray(entry[1]) ? (entry[1] as unknown[]) : [];
    const frequent = Array.isArray(entry[2]) ? (entry[2] as unknown[]) : [];
    if (rising.length === 0 && frequent.length === 0) {
      return {
        ok: false,
        error: 'empty',
        detail: `resposta sem consultas (seed na resposta='${seed}'; ${describeSent(sent)}; ${inputNote})`,
        sent: sent ?? undefined,
      };
    }
    return { ok: true, payload: { rising, frequent }, sent: sent ?? undefined };
  } finally {
    restore();
  }
}

export async function openSuggestTab(
  term: string,
  geo: string,
  timeframe: string,
  signal?: AbortSignal,
): Promise<SuggestTabResult> {
  if (typeof chrome === 'undefined' || !chrome.tabs?.create || !chrome.scripting?.executeScript) {
    throw new Error('APIs de aba indisponíveis — recarregue a extensão após a atualização');
  }

  const throwIfAborted = () => {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  };

  // A rota /explore da UI nova lê estes params do querystring (confirmado no
  // bundle do TrendsUi): q (aceita várias palavras separadas por vírgula),
  // date (período), geo (país), cat (categoria) e gprop (tipo de pesquisa).
  // date aceita os presets "now 1-d"/"today 3-m"/"today 1-y"/"all" ou um
  // intervalo "YYYY-MM-DD YYYY-DD"; vazio cai no default de 12 meses.
  // Montamos na mão (em vez de URLSearchParams) para o espaço viajar como
  // %20 e não como '+', que parsers ingênuos não decodificam.
  const seed = term.trim();
  const params = [`hl=${encodeURIComponent('pt-BR')}`];
  if (seed) params.push(`q=${encodeURIComponent(seed)}`);
  if (geo) params.push(`geo=${encodeURIComponent(geo)}`);
  if (timeframe) params.push(`date=${encodeURIComponent(timeframe)}`);

  const tab = await chrome.tabs.create({
    url: `${TRENDS_TAB_URL}?${params.join('&')}`,
    active: false,
  });
  const tabId = tab.id;
  if (tabId === undefined) throw new Error('aba do Trends criada sem id');

  const closeTab = () => {
    chrome.tabs.remove(tabId).catch(() => {});
  };
  const onAbort = () => closeTab();
  signal?.addEventListener('abort', onAbort, { once: true });

  try {
    const started = Date.now();
    for (;;) {
      throwIfAborted();
      if (Date.now() - started > TAB_LOAD_TIMEOUT_MS) {
        throw new Error('timeout ao carregar a aba do Google Trends');
      }
      const current = await chrome.tabs.get(tabId).catch(() => null);
      if (!current) throw new Error('aba do Google Trends fechada prematuramente');
      if (current.status === 'complete') break;
      await new Promise((resolve) => setTimeout(resolve, 250));
    }

    throwIfAborted();

    const [injection] = await chrome.scripting.executeScript({
      target: { tabId },
      world: 'MAIN',
      func: injectedSuggest,
      args: [seed],
    });

    const result = injection?.result as SuggestTabResult | undefined;
    if (!result || typeof result.ok !== 'boolean') {
      throw new Error('sem retorno da página do Google Trends');
    }
    return result;
  } finally {
    signal?.removeEventListener('abort', onAbort);
    closeTab();
  }
}
