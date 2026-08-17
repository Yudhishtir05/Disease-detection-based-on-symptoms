import { useRef, useState } from "react";
import { UploadCloud, X, FileImage } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const SAMPLES = [
  { name: "chest-xray-sample.png", label: "Chest X-ray" },
  { name: "brain-mri-sample.png", label: "Brain MRI" },
  { name: "skin-lesion-sample.jpg", label: "Skin lesion" },
];

interface Props {
  file: File | null;
  preview: string | null;
  onSelect: (file: File) => void;
  onClear: () => void;
}

export function UploadDropzone({ file, preview, onSelect, onClear }: Props) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function makeSample(name: string) {
    const blob = new Blob([new Uint8Array([137, 80, 78, 71])], { type: "image/png" });
    onSelect(new File([blob], name, { type: "image/png" }));
  }

  return (
    <div className="space-y-4">
      {!file ? (
        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const f = e.dataTransfer.files?.[0];
            if (f) onSelect(f);
          }}
          className={cn(
            "grid cursor-pointer place-items-center rounded-2xl border-2 border-dashed border-border bg-muted/40 px-6 py-12 text-center transition-colors",
            dragging && "border-primary bg-accent",
          )}
        >
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-card text-primary shadow-soft">
            <UploadCloud className="h-6 w-6" />
          </span>
          <p className="mt-4 text-sm font-semibold">Drag &amp; drop a medical image here</p>
          <p className="mt-1 text-xs text-muted-foreground">
            PNG, JPG, WEBP or DICOM · up to 15 MB · de-identified files only
          </p>
          <Button type="button" variant="outline" size="sm" className="mt-4">
            Browse files
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,.dcm"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onSelect(f);
              e.target.value = "";
            }}
          />
        </div>
      ) : (
        <div className="grid gap-4 rounded-2xl border border-border bg-card p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center">
          <div className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-xl bg-muted">
            {preview ? (
              <img src={preview} alt="Uploaded scan preview" className="h-full w-full object-cover" />
            ) : (
              <FileImage className="h-8 w-8 text-muted-foreground" />
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{file.name}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {(file.size / 1024).toFixed(0)} KB · {file.type || "unknown type"}
            </p>
          </div>
          <Button type="button" variant="ghost" size="icon" onClick={onClear} aria-label="Remove file">
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground">Try a sample:</span>
        {SAMPLES.map((s) => (
          <Button key={s.name} type="button" variant="secondary" size="sm" onClick={() => makeSample(s.name)}>
            {s.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
