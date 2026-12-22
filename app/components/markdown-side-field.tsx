import { useEffect, useRef } from "react";
import { Field, inputClass, pairedFieldClass } from "~/components/shell";

export function MarkdownSideField({
  side,
  label,
  hint,
}: {
  side: "front" | "back";
  label: string;
  hint: string;
}) {
  const textRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const filesRef = useRef<File[]>([]);

  useEffect(() => {
    const input = fileRef.current;
    const form = input?.form;
    if (!form) return;
    const syncFiles = () => {
      if (!input) return;
      const transfer = new DataTransfer();
      for (const file of filesRef.current) transfer.items.add(file);
      input.files = transfer.files;
    };
    form.addEventListener("submit", syncFiles);
    return () => form.removeEventListener("submit", syncFiles);
  }, []);

  function insertToken(file: File) {
    const field = textRef.current;
    if (!field) return;
    const index = filesRef.current.length;
    filesRef.current.push(file);
    const token = `![${file.name}](pending:${side}:${index})`;
    const start = field.selectionStart ?? field.value.length;
    const end = field.selectionEnd ?? start;
    const before = field.value.slice(0, start);
    const after = field.value.slice(end);
    const lead = before && !before.endsWith("\n") ? "\n\n" : "";
    const tail = after && !after.startsWith("\n") ? "\n\n" : "";
    field.value = `${before}${lead}${token}${tail}${after}`;
    const cursor = before.length + lead.length + token.length;
    field.focus();
    field.setSelectionRange(cursor, cursor);
  }

  function syncInputFiles() {
    const input = fileRef.current;
    if (!input) return;
    const transfer = new DataTransfer();
    for (const file of filesRef.current) transfer.items.add(file);
    input.files = transfer.files;
  }

  return (
    <div className="grid gap-x-3">
      <Field className={pairedFieldClass} label={label} hint={hint}>
        <textarea
          ref={textRef}
          className={`${inputClass} text-sm`}
          name={`${side}Text`}
          rows={3}
        />
      </Field>
      <Field
        label={`${side === "front" ? "Front" : "Back"} image`}
        hint="Optional. Stores the image in the text at the cursor."
      >
        <input
          ref={fileRef}
          className={inputClass}
          type="file"
          name={`${side}File`}
          accept="image/jpeg,image/png,image/gif,image/webp"
          multiple
          onChange={(event) => {
            for (const file of Array.from(event.target.files ?? [])) {
              insertToken(file);
            }
            syncInputFiles();
          }}
        />
      </Field>
    </div>
  );
}
