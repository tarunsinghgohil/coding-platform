/**
 * Minimal DOM testing helpers available to React and DOM test calls inside the
 * sandboxed runner. Semantics follow Testing Library closely (see content/problems/AUTHORING.md).
 */

export type TextMatcher = string | RegExp;

const normalize = (s: string) => s.replace(/\s+/g, ' ').trim();

function matches(text: string | null | undefined, matcher: TextMatcher): boolean {
  if (text == null) return false;
  const value = normalize(text);
  return typeof matcher === 'string' ? value === normalize(matcher) : matcher.test(value);
}

function describeMatcher(m: TextMatcher): string {
  return typeof m === 'string' ? `"${m}"` : m.toString();
}

function isHidden(el: Element): boolean {
  for (let node: Element | null = el; node; node = node.parentElement) {
    if (node.hasAttribute('hidden') || node.getAttribute('aria-hidden') === 'true') return true;
    const style = getComputedStyle(node);
    if (style.display === 'none' || style.visibility === 'hidden') return true;
  }
  return false;
}

function ownText(el: Element): string {
  return Array.from(el.childNodes)
    .filter((n) => n.nodeType === Node.TEXT_NODE)
    .map((n) => n.textContent ?? '')
    .join('');
}

const TEXTBOX_TYPES = new Set(['text', 'email', 'tel', 'url', '']);

export function implicitRole(el: Element): string | null {
  const explicit = el.getAttribute('role');
  if (explicit) return explicit.trim().split(/\s+/)[0] ?? null;
  const tag = el.tagName.toLowerCase();
  switch (tag) {
    case 'button':
      return 'button';
    case 'a':
    case 'area':
      return el.hasAttribute('href') ? 'link' : null;
    case 'input': {
      const type = (el.getAttribute('type') ?? '').toLowerCase();
      if (['button', 'submit', 'reset', 'image'].includes(type)) return 'button';
      if (type === 'checkbox') return 'checkbox';
      if (type === 'radio') return 'radio';
      if (type === 'number') return 'spinbutton';
      if (type === 'range') return 'slider';
      if (type === 'search') return 'searchbox';
      if (TEXTBOX_TYPES.has(type)) return 'textbox';
      return null;
    }
    case 'textarea':
      return 'textbox';
    case 'select':
      return (el as HTMLSelectElement).multiple || (el as HTMLSelectElement).size > 1 ? 'listbox' : 'combobox';
    case 'option':
      return 'option';
    case 'h1':
    case 'h2':
    case 'h3':
    case 'h4':
    case 'h5':
    case 'h6':
      return 'heading';
    case 'ul':
    case 'ol':
    case 'menu':
      return 'list';
    case 'li':
      return 'listitem';
    case 'img':
      return el.getAttribute('alt') === '' ? 'presentation' : 'img';
    case 'nav':
      return 'navigation';
    case 'main':
      return 'main';
    case 'header':
      return el.closest('article, aside, main, nav, section') ? null : 'banner';
    case 'footer':
      return el.closest('article, aside, main, nav, section') ? null : 'contentinfo';
    case 'aside':
      return 'complementary';
    case 'article':
      return 'article';
    case 'section':
      return el.hasAttribute('aria-label') || el.hasAttribute('aria-labelledby') ? 'region' : null;
    case 'form':
      return 'form';
    case 'table':
      return 'table';
    case 'thead':
    case 'tbody':
    case 'tfoot':
      return 'rowgroup';
    case 'tr':
      return 'row';
    case 'td':
      return 'cell';
    case 'th':
      return el.getAttribute('scope') === 'row' ? 'rowheader' : 'columnheader';
    case 'dialog':
      return 'dialog';
    case 'fieldset':
      return 'group';
    case 'hr':
      return 'separator';
    case 'progress':
      return 'progressbar';
    default:
      return null;
  }
}

function labelText(label: Element, control: Element): string {
  const clone = label.cloneNode(true) as Element;
  clone.querySelectorAll('input, select, textarea').forEach((n) => {
    if (n.isEqualNode(control)) n.remove();
  });
  return clone.textContent ?? '';
}

export function accessibleName(el: Element): string {
  const labelledBy = el.getAttribute('aria-labelledby');
  if (labelledBy) {
    const text = labelledBy
      .split(/\s+/)
      .map((id) => el.ownerDocument.getElementById(id)?.textContent ?? '')
      .join(' ');
    if (normalize(text)) return normalize(text);
  }
  const ariaLabel = el.getAttribute('aria-label');
  if (ariaLabel && normalize(ariaLabel)) return normalize(ariaLabel);

  const tag = el.tagName.toLowerCase();
  if (['input', 'select', 'textarea'].includes(tag)) {
    const id = el.getAttribute('id');
    const parts: string[] = [];
    if (id) {
      el.ownerDocument.querySelectorAll(`label[for="${CSS.escape(id)}"]`).forEach((l) => parts.push(labelText(l, el)));
    }
    const wrapping = el.closest('label');
    if (wrapping) parts.push(labelText(wrapping, el));
    const fromLabels = normalize(parts.join(' '));
    if (fromLabels) return fromLabels;
    const type = (el.getAttribute('type') ?? '').toLowerCase();
    if (['button', 'submit', 'reset'].includes(type)) {
      return normalize((el as HTMLInputElement).value || (type === 'submit' ? 'Submit' : type === 'reset' ? 'Reset' : ''));
    }
    if (type === 'image') return normalize(el.getAttribute('alt') ?? '');
    return normalize(el.getAttribute('title') ?? el.getAttribute('placeholder') ?? '');
  }
  if (tag === 'img' || tag === 'area') return normalize(el.getAttribute('alt') ?? el.getAttribute('title') ?? '');
  if (tag === 'fieldset') {
    const legend = el.querySelector(':scope > legend');
    if (legend) return normalize(legend.textContent ?? '');
  }
  if (tag === 'table') {
    const caption = el.querySelector(':scope > caption');
    if (caption) return normalize(caption.textContent ?? '');
  }
  const role = implicitRole(el);
  const nameFromContent = [
    'button',
    'link',
    'heading',
    'cell',
    'columnheader',
    'rowheader',
    'option',
    'listitem',
    'tab',
    'menuitem',
    'checkbox',
    'radio',
    'switch',
    'row',
  ];
  if (role && nameFromContent.includes(role)) {
    return normalize(textWithAlt(el));
  }
  return normalize(el.getAttribute('title') ?? '');
}

function textWithAlt(el: Element): string {
  let out = '';
  el.childNodes.forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) out += node.textContent ?? '';
    else if (node instanceof Element) {
      if (node.getAttribute('aria-hidden') === 'true') return;
      if (node.tagName === 'IMG') out += ` ${node.getAttribute('alt') ?? ''} `;
      else out += ` ${node.getAttribute('aria-label') ?? textWithAlt(node)} `;
    }
  });
  return out;
}

function allElements(root: ParentNode): Element[] {
  return Array.from(root.querySelectorAll('*')).filter((el) => !['SCRIPT', 'STYLE', 'TEMPLATE'].includes(el.tagName));
}

type Finder = () => Element[];

function single(found: Element[], what: string): Element {
  if (found.length === 0) throw new Error(`Unable to find an element ${what}`);
  if (found.length > 1) throw new Error(`Found ${found.length} elements ${what}; use getAllBy* or a more specific query`);
  return found[0] as Element;
}

function maybe(found: Element[], what: string): Element | null {
  if (found.length > 1) throw new Error(`Found ${found.length} elements ${what}`);
  return found[0] ?? null;
}

function some(found: Element[], what: string): Element[] {
  if (found.length === 0) throw new Error(`Unable to find any elements ${what}`);
  return found;
}

function queries(root: () => ParentNode) {
  const byText = (m: TextMatcher): Finder => () =>
    allElements(root()).filter((el) => !isHidden(el) && matches(ownText(el), m));
  const byRole = (role: string, opts?: { name?: TextMatcher }): Finder => () =>
    allElements(root()).filter(
      (el) => implicitRole(el) === role && !isHidden(el) && (opts?.name === undefined || matches(accessibleName(el), opts.name)),
    );
  const byLabel = (m: TextMatcher): Finder => () => {
    const doc = (root() as Node).ownerDocument ?? document;
    const out = new Set<Element>();
    allElements(root()).forEach((el) => {
      if (el.tagName === 'LABEL' && matches(el.textContent, m)) {
        const forId = el.getAttribute('for');
        const control = forId ? doc.getElementById(forId) : el.querySelector('input, select, textarea, button');
        if (control) out.add(control);
      } else if (el.hasAttribute('aria-label') && matches(el.getAttribute('aria-label'), m)) {
        out.add(el);
      } else if (el.hasAttribute('aria-labelledby') && matches(accessibleName(el), m)) {
        out.add(el);
      }
    });
    return Array.from(out);
  };
  const byPlaceholder = (m: TextMatcher): Finder => () =>
    allElements(root()).filter((el) => matches(el.getAttribute('placeholder'), m));
  const byTestId = (id: string): Finder => () =>
    allElements(root()).filter((el) => el.getAttribute('data-testid') === id);

  const roleDesc = (role: string, opts?: { name?: TextMatcher }) =>
    `with role "${role}"${opts?.name !== undefined ? ` and name ${describeMatcher(opts.name)}` : ''}`;

  return {
    getByText: (m: TextMatcher) => single(byText(m)(), `with text ${describeMatcher(m)}`),
    queryByText: (m: TextMatcher) => maybe(byText(m)(), `with text ${describeMatcher(m)}`),
    getAllByText: (m: TextMatcher) => some(byText(m)(), `with text ${describeMatcher(m)}`),
    queryAllByText: (m: TextMatcher) => byText(m)(),
    getByRole: (role: string, opts?: { name?: TextMatcher }) => single(byRole(role, opts)(), roleDesc(role, opts)),
    queryByRole: (role: string, opts?: { name?: TextMatcher }) => maybe(byRole(role, opts)(), roleDesc(role, opts)),
    getAllByRole: (role: string, opts?: { name?: TextMatcher }) => some(byRole(role, opts)(), roleDesc(role, opts)),
    queryAllByRole: (role: string, opts?: { name?: TextMatcher }) => byRole(role, opts)(),
    getByLabelText: (m: TextMatcher) => single(byLabel(m)(), `with label ${describeMatcher(m)}`),
    queryByLabelText: (m: TextMatcher) => maybe(byLabel(m)(), `with label ${describeMatcher(m)}`),
    getByPlaceholderText: (m: TextMatcher) => single(byPlaceholder(m)(), `with placeholder ${describeMatcher(m)}`),
    queryByPlaceholderText: (m: TextMatcher) => maybe(byPlaceholder(m)(), `with placeholder ${describeMatcher(m)}`),
    getByTestId: (id: string) => single(byTestId(id)(), `with data-testid "${id}"`),
    queryByTestId: (id: string) => maybe(byTestId(id)(), `with data-testid "${id}"`),
    getAllByTestId: (id: string) => some(byTestId(id)(), `with data-testid "${id}"`),
  };
}

export const screen = queries(() => document.body);

type ActFn = (cb: () => void | Promise<void>) => unknown;

function setNativeValue(el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, value: string) {
  const proto = Object.getPrototypeOf(el) as object;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  if (setter) setter.call(el, value);
  else el.value = value;
}

export function createFireEvent(act: ActFn) {
  const wrap = (fn: () => void) => {
    act(fn);
  };
  const assertElement = (el: unknown, name: string): Element => {
    if (!(el instanceof Element)) throw new TypeError(`fireEvent.${name} expects an element`);
    return el;
  };
  return {
    click(target: Element) {
      const el = assertElement(target, 'click');
      wrap(() => {
        if ((el as HTMLButtonElement).disabled) return;
        const notCancelled = el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
        // Native form submission is blocked inside the sandbox, so emulate it for submit buttons.
        const button = el.closest('button, input[type="submit"]') as HTMLButtonElement | HTMLInputElement | null;
        const isSubmit = button && (button.type === 'submit') && button.form;
        if (notCancelled && isSubmit && button.form) {
          button.form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true, submitter: button }));
        }
      });
    },
    change(target: Element, value: string | boolean) {
      const el = assertElement(target, 'change') as HTMLInputElement;
      wrap(() => {
        if (el.type === 'checkbox' || el.type === 'radio') {
          if (el.checked !== Boolean(value)) el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
          return;
        }
        setNativeValue(el, String(value));
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      });
    },
    input(target: Element, value: string) {
      const el = assertElement(target, 'input') as HTMLInputElement;
      wrap(() => {
        setNativeValue(el, value);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      });
    },
    submit(target: Element) {
      const el = assertElement(target, 'submit');
      wrap(() => {
        el.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }));
      });
    },
    keyDown(target: Element, key: string) {
      const el = assertElement(target, 'keyDown');
      wrap(() => {
        el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      });
    },
    keyUp(target: Element, key: string) {
      const el = assertElement(target, 'keyUp');
      wrap(() => {
        el.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true, cancelable: true }));
      });
    },
    focus(target: Element) {
      const el = assertElement(target, 'focus') as HTMLElement;
      wrap(() => el.focus());
    },
    blur(target: Element) {
      const el = assertElement(target, 'blur') as HTMLElement;
      wrap(() => el.blur());
    },
  };
}

export const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, Math.max(0, Math.min(ms, 5_000))));

export function createWaitFor(act: (cb: () => Promise<void>) => Promise<unknown>) {
  return async function waitFor<T>(callback: () => T | Promise<T>, options?: { timeout?: number; interval?: number }): Promise<T> {
    const timeout = Math.min(options?.timeout ?? 1_000, 5_000);
    const interval = options?.interval ?? 20;
    const started = Date.now();
    let lastError: unknown;
    for (;;) {
      try {
        return await callback();
      } catch (error) {
        lastError = error;
      }
      if (Date.now() - started > timeout) {
        throw lastError instanceof Error ? lastError : new Error('waitFor timed out');
      }
      await act(() => sleep(interval));
    }
  };
}

export const $ = (selector: string) => document.querySelector(selector);
export const $$ = (selector: string) => Array.from(document.querySelectorAll(selector));
export const style = (selector: string, property: string) => {
  const el = document.querySelector(selector);
  return el ? getComputedStyle(el).getPropertyValue(property).trim() : null;
};
export const rect = (selector: string) => {
  const el = document.querySelector(selector);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height) };
};
