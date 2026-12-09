'use client';

import Editor, { loader, type BeforeMount, type OnMount } from '@monaco-editor/react';
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Button, Spinner } from '@/components/ui/primitives';
import { getLanguage } from '@/lib/languages';
import { resolveTheme, usePreferences } from '@/features/settings/store';

// Self-hosted Monaco (copied to /public/monaco at install) — no CDN, CSP-friendly.
loader.config({ paths: { vs: '/monaco/vs' } });

type MonacoInstance = Parameters<BeforeMount>[0];
type EditorInstance = Parameters<OnMount>[0];

export interface CodeEditorHandle {
  setValue(value: string): void;
  focus(): void;
}

export interface CodeEditorValue {
  language: string;
  files: { path: string; content: string }[];
}

interface Props {
  problemId: string;
  language: string;
  defaultValue: string;
  onChange(value: string): void;
  onRun(): void;
  onSubmit(): void;
  onReset(): void;
}

interface TsDefaults {
  setCompilerOptions(options: Record<string, unknown>): void;
  setDiagnosticsOptions(options: Record<string, unknown>): void;
}

let configured = false;

const configureMonaco: BeforeMount = (monaco) => {
  if (configured) return;
  configured = true;
  const tsNs = ((monaco as unknown as { typescript?: Record<string, unknown> }).typescript ??
    (monaco.languages as unknown as { typescript?: Record<string, unknown> }).typescript) as
    | { typescriptDefaults?: TsDefaults; javascriptDefaults?: TsDefaults; JsxEmit?: { React: number }; ScriptTarget?: { ES2022?: number; ESNext: number } }
    | undefined;
  const options = {
    target: tsNs?.ScriptTarget?.ES2022 ?? tsNs?.ScriptTarget?.ESNext ?? 99,
    allowNonTsExtensions: true,
    allowJs: true,
    jsx: tsNs?.JsxEmit?.React ?? 2,
    esModuleInterop: true,
    strict: false,
  };
  // 2307/2792/7016: unresolved imports such as 'react' (types are not bundled); 7026/2875/17004/2686: JSX without
  // React typings; 1375/1378: top-level await.
  const diagnostics = { noSemanticValidation: false, noSyntaxValidation: false, diagnosticCodesToIgnore: [2307, 2792, 7016, 7026, 2875, 17004, 1375, 1378, 2686] };
  for (const defaults of [tsNs?.typescriptDefaults, tsNs?.javascriptDefaults]) {
    defaults?.setCompilerOptions(options);
    defaults?.setDiagnosticsOptions(diagnostics);
  }
  monaco.editor.defineTheme('cf-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [],
    colors: { 'editor.background': '#0f1218', 'editorGutter.background': '#0f1218', 'editor.lineHighlightBackground': '#171b24' },
  });
  monaco.editor.defineTheme('cf-light', { base: 'vs', inherit: true, rules: [], colors: { 'editor.background': '#ffffff' } });
};

export const CodeEditor = forwardRef<CodeEditorHandle, Props>(function CodeEditor(
  { problemId, language, defaultValue, onChange, onRun, onSubmit, onReset },
  ref,
) {
  const def = getLanguage(language);
  const { editorFontSize, wordWrap, minimap, theme, update } = usePreferences();
  const editorRef = useRef<EditorInstance | null>(null);
  const monacoRef = useRef<MonacoInstance | null>(null);
  const handlers = useRef({ onRun, onSubmit });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    handlers.current = { onRun, onSubmit };
  }, [onRun, onSubmit]);

  useImperativeHandle(ref, () => ({
    setValue: (value) => editorRef.current?.setValue(value),
    focus: () => editorRef.current?.focus(),
  }));

  const onMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => handlers.current.onRun());
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.Enter, () => handlers.current.onSubmit());
  };

  const runAction = (id: string) => {
    editorRef.current?.focus();
    void editorRef.current?.getAction(id)?.run();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(editorRef.current?.getValue() ?? '');
      setCopied(true);
      setTimeout(() => setCopied(false), 1_500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-10 shrink-0 items-center gap-1 overflow-x-auto whitespace-nowrap border-b border-border px-2 scrollbar-thin" role="toolbar" aria-label="Editor actions">
        <span className="mr-2 rounded bg-panel-hover px-2 py-0.5 font-mono text-[11.5px] text-muted">{def?.name ?? language}</span>
        <Button size="sm" variant="ghost" onClick={() => runAction('editor.action.formatDocument')} aria-label="Format code" title="Format (Shift+Alt+F)">
          Format
        </Button>
        <Button size="sm" variant="ghost" onClick={() => runAction('actions.find')} aria-label="Find" title="Find (Ctrl+F)">
          Find
        </Button>
        <Button size="sm" variant="ghost" onClick={() => runAction('editor.action.startFindReplaceAction')} aria-label="Find and replace" title="Replace (Ctrl+H)" className="max-sm:hidden">
          Replace
        </Button>
        <Button size="sm" variant="ghost" aria-pressed={wordWrap} onClick={() => update({ wordWrap: !wordWrap })} title="Toggle word wrap">
          Wrap
        </Button>
        <div className="ml-auto flex items-center gap-1">
          <Button size="icon" variant="ghost" aria-label="Decrease font size" onClick={() => update({ editorFontSize: Math.max(11, editorFontSize - 1) })}>
            A−
          </Button>
          <span className="w-6 text-center text-[12px] tabular-nums text-muted" aria-label={`Font size ${editorFontSize}`}>
            {editorFontSize}
          </span>
          <Button size="icon" variant="ghost" aria-label="Increase font size" onClick={() => update({ editorFontSize: Math.min(24, editorFontSize + 1) })}>
            A+
          </Button>
          <Button size="sm" variant="ghost" onClick={() => void copy()} aria-label="Copy code">
            {copied ? 'Copied' : 'Copy'}
          </Button>
          <Button size="sm" variant="ghost" onClick={onReset} aria-label="Reset to starter code">
            Reset
          </Button>
        </div>
      </div>
      <div className="min-h-0 flex-1" aria-label="Code editor">
        <Editor
          path={`file:///problems/${problemId}/solution.${def?.extension ?? 'txt'}`}
          defaultLanguage={def?.monaco ?? 'plaintext'}
          defaultValue={defaultValue}
          theme={resolveTheme(theme) === 'light' ? 'cf-light' : 'cf-dark'}
          beforeMount={configureMonaco}
          onMount={onMount}
          onChange={(value) => onChange(value ?? '')}
          loading={
            <div className="flex items-center gap-2 text-[13px] text-muted">
              <Spinner /> Loading editor…
            </div>
          }
          options={{
            fontSize: editorFontSize,
            fontFamily: 'var(--font-jetbrains), ui-monospace, Menlo, Consolas, monospace',
            fontLigatures: true,
            wordWrap: wordWrap ? 'on' : 'off',
            minimap: { enabled: minimap },
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 2,
            renderLineHighlight: 'line',
            padding: { top: 12, bottom: 12 },
            ariaLabel: `${def?.name ?? language} solution editor. Press Ctrl+Enter to run tests, Ctrl+Shift+Enter to submit.`,
            accessibilitySupport: 'auto',
            fixedOverflowWidgets: true,
          }}
        />
      </div>
    </div>
  );
});
