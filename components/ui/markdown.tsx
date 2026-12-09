import { Fragment, type ReactNode } from 'react';
import { cn } from '@/lib/client/cn';

/**
 * Strict, dependency-free Markdown subset renderer for model/fixture text.
 * It builds React elements only — no dangerouslySetInnerHTML — so any HTML in the
 * input is rendered as literal text (docs/09-SECURITY.md, XSS).
 * Supported: paragraphs, fenced code blocks, inline code, **bold**, *italic*,
 * "- " / "1. " lists, "### " headings, and https links.
 */
function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const out: ReactNode[] = [];
  const pattern = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*\s][^*]*\*)|(\[[^\]]+\]\((https?:\/\/[^\s)]+)\))/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let i = 0;
  while ((match = pattern.exec(text))) {
    if (match.index > last) out.push(text.slice(last, match.index));
    const token = match[0];
    const key = `${keyPrefix}-${i++}`;
    if (match[1]) out.push(<code key={key}>{token.slice(1, -1)}</code>);
    else if (match[2]) out.push(<strong key={key}>{token.slice(2, -2)}</strong>);
    else if (match[3]) out.push(<em key={key}>{token.slice(1, -1)}</em>);
    else if (match[4] && match[5]) {
      const label = token.slice(1, token.indexOf(']('));
      out.push(
        <a key={key} href={match[5]} target="_blank" rel="noopener noreferrer nofollow" className="text-accent-strong underline underline-offset-2">
          {label}
        </a>,
      );
    }
    last = match.index + token.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

type Block =
  | { type: 'code'; lang: string; content: string }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'heading'; content: string }
  | { type: 'paragraph'; content: string };

function parse(source: string): Block[] {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i] ?? '';
    const fence = line.match(/^\s*```\s*([\w+#-]*)\s*$/);
    if (fence) {
      const content: string[] = [];
      i++;
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i] ?? '')) content.push(lines[i++] ?? '');
      i++;
      blocks.push({ type: 'code', lang: fence[1] ?? '', content: content.join('\n') });
      continue;
    }
    if (/^\s*$/.test(line)) {
      i++;
      continue;
    }
    const heading = line.match(/^#{1,6}\s+(.*)$/);
    if (heading) {
      blocks.push({ type: 'heading', content: heading[1] ?? '' });
      i++;
      continue;
    }
    const listMatch = line.match(/^\s*([-*]|\d+[.)])\s+/);
    if (listMatch) {
      const ordered = /\d/.test(listMatch[1] ?? '');
      const items: string[] = [];
      while (i < lines.length && /^\s*([-*]|\d+[.)])\s+/.test(lines[i] ?? '')) {
        let item = (lines[i] ?? '').replace(/^\s*([-*]|\d+[.)])\s+/, '');
        i++;
        while (i < lines.length && /^\s{2,}\S/.test(lines[i] ?? '') && !/^\s*([-*]|\d+[.)])\s+/.test(lines[i] ?? '')) {
          item += ` ${(lines[i] ?? '').trim()}`;
          i++;
        }
        items.push(item);
      }
      blocks.push({ type: 'list', ordered, items });
      continue;
    }
    const para: string[] = [];
    while (
      i < lines.length &&
      !/^\s*$/.test(lines[i] ?? '') &&
      !/^\s*```/.test(lines[i] ?? '') &&
      !/^#{1,6}\s/.test(lines[i] ?? '') &&
      !/^\s*([-*]|\d+[.)])\s+/.test(lines[i] ?? '')
    ) {
      para.push((lines[i] ?? '').trim());
      i++;
    }
    blocks.push({ type: 'paragraph', content: para.join(' ') });
  }
  return blocks;
}

export function Markdown({ source, className }: { source: string; className?: string }) {
  const blocks = parse(source);
  return (
    <div className={cn('prose-cf text-[14.5px] leading-relaxed text-text', className)}>
      {blocks.map((block, i) => {
        const key = `b${i}`;
        switch (block.type) {
          case 'code':
            return (
              <pre key={key} className="scrollbar-thin">
                <code>{block.content}</code>
              </pre>
            );
          case 'heading':
            return <h4 key={key}>{renderInline(block.content, key)}</h4>;
          case 'list': {
            const items = block.items.map((item, j) => <li key={`${key}-${j}`}>{renderInline(item, `${key}-${j}`)}</li>);
            return block.ordered ? <ol key={key}>{items}</ol> : <ul key={key}>{items}</ul>;
          }
          default:
            return <p key={key}>{renderInline(block.content, key)}</p>;
        }
      })}
    </div>
  );
}

export function InlineMarkdown({ text }: { text: string }) {
  return <Fragment>{renderInline(text, 'i')}</Fragment>;
}
