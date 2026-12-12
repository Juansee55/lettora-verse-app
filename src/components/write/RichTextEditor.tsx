import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { countRichTextWords, sanitizeRichText, toEditorHtml } from "@/lib/richText";
import type { WritingFormat } from "./FormattingToolbar";

export interface RichTextEditorHandle {
  focus: () => void;
  format: (format: WritingFormat) => void;
}

interface RichTextEditorProps {
  content: string;
  onChange: (html: string, wordCount: number) => void;
  placeholder: string;
  className?: string;
  ariaLabel?: string;
}

const commandByFormat: Record<WritingFormat, [string, string?]> = {
  bold: ["bold"],
  italic: ["italic"],
  underline: ["underline"],
  heading: ["formatBlock", "<h2>"],
  quote: ["formatBlock", "<blockquote>"],
  bullet: ["insertUnorderedList"],
};

const RichTextEditor = forwardRef<RichTextEditorHandle, RichTextEditorProps>(
  ({ content, onChange, placeholder, className = "", ariaLabel = "Editor de texto" }, ref) => {
    const editorRef = useRef<HTMLDivElement>(null);
    const onChangeRef = useRef(onChange);
    onChangeRef.current = onChange;

    useEffect(() => {
      const editor = editorRef.current;
      if (!editor) return;
      const html = toEditorHtml(content);
      if (editor.innerHTML !== html) editor.innerHTML = html;
      editor.dataset.empty = String(countRichTextWords(html) === 0);
    }, [content]);

    const emitChange = () => {
      const editor = editorRef.current;
      if (!editor) return;
      const safeHtml = sanitizeRichText(editor.innerHTML);
      editor.dataset.empty = String(countRichTextWords(safeHtml) === 0);
      if (safeHtml !== editor.innerHTML) {
        const selection = window.getSelection();
        const range = selection?.rangeCount ? selection.getRangeAt(0).cloneRange() : null;
        editor.innerHTML = safeHtml;
        if (range && editor.contains(range.startContainer) && editor.contains(range.endContainer)) {
          selection?.removeAllRanges();
          selection?.addRange(range);
        }
      }
      onChangeRef.current(safeHtml, countRichTextWords(safeHtml));
    };

    const format = (action: WritingFormat) => {
      const editor = editorRef.current;
      if (!editor) return;
      editor.focus();
      const [command, value] = commandByFormat[action];
      document.execCommand(command, false, value);
      emitChange();
    };

    useImperativeHandle(ref, () => ({
      focus: () => editorRef.current?.focus(),
      format,
    }));

    const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (!(event.metaKey || event.ctrlKey)) return;
      const shortcuts: Record<string, WritingFormat> = { b: "bold", i: "italic", u: "underline" };
      const action = shortcuts[event.key.toLowerCase()];
      if (!action) return;
      event.preventDefault();
      format(action);
    };

    const handlePaste = (event: React.ClipboardEvent<HTMLDivElement>) => {
      event.preventDefault();
      const plainText = event.clipboardData.getData("text/plain");
      document.execCommand("insertText", false, plainText);
      emitChange();
    };

    return (
      <div
        ref={editorRef}
        role="textbox"
        aria-label={ariaLabel}
        aria-multiline="true"
        aria-placeholder={placeholder}
        contentEditable
        suppressContentEditableWarning
        spellCheck
        onInput={emitChange}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        data-placeholder={placeholder}
        className={`rich-text-editor min-h-[60vh] w-full overflow-visible whitespace-pre-wrap break-words rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-primary/20 ${className}`}
      />
    );
  },
);

RichTextEditor.displayName = "RichTextEditor";
export default RichTextEditor;
