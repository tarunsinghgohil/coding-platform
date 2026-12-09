import 'server-only';

/** Parsing helpers for the OpenAI-style Responses API (used by OpenAI and xAI). */
export interface ResponsesBody {
  status?: string;
  model?: string;
  incomplete_details?: { reason?: string } | null;
  output?: Array<{
    type: string;
    content?: Array<{
      type: string;
      text?: string;
      refusal?: string;
      annotations?: Array<{ type: string; url?: string; title?: string }>;
    }>;
    action?: { query?: string; queries?: string[]; url?: string; sources?: Array<{ url?: string; title?: string }> };
  }>;
  citations?: Array<string | { url?: string; title?: string }>;
}

export function responsesText(body: ResponsesBody): { text: string; refusal?: string } {
  let text = '';
  let refusal: string | undefined;
  for (const item of body.output ?? []) {
    if (item.type !== 'message') continue;
    for (const part of item.content ?? []) {
      if (part.type === 'output_text' && part.text) text += part.text;
      if (part.type === 'refusal' && part.refusal) refusal = part.refusal;
    }
  }
  return { text, refusal };
}

export function responsesSources(body: ResponsesBody): Array<{ url?: string; title?: string }> {
  const out: Array<{ url?: string; title?: string }> = [];
  for (const item of body.output ?? []) {
    if (item.type === 'message') {
      for (const part of item.content ?? []) {
        for (const a of part.annotations ?? []) if (a.type === 'url_citation') out.push({ url: a.url, title: a.title });
      }
    }
    if (item.type === 'web_search_call') {
      for (const s of item.action?.sources ?? []) out.push({ url: s.url, title: s.title });
      if (item.action?.url) out.push({ url: item.action.url });
    }
  }
  for (const c of body.citations ?? []) out.push(typeof c === 'string' ? { url: c } : c);
  return out;
}

export function responsesQueries(body: ResponsesBody): string[] {
  const out: string[] = [];
  for (const item of body.output ?? []) {
    if (item.type !== 'web_search_call') continue;
    if (item.action?.query) out.push(item.action.query);
    for (const q of item.action?.queries ?? []) out.push(q);
  }
  return Array.from(new Set(out)).slice(0, 20);
}

export function isTruncated(body: ResponsesBody): boolean {
  return body.status === 'incomplete' && body.incomplete_details?.reason === 'max_output_tokens';
}
