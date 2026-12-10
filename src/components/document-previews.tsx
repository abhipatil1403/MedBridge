"use client";
import { ActionArrow } from "@/components/action-arrow";
import { useEffect, useState } from "react";
import { FileText, ExternalLink, ImageOff } from "@/components/ui-icons";
import { EditorialDialog } from "./editorial-dialog";
import { useLanguage } from "@/context/language-context";
type PreviewFile = { id: string; file_name: string; url: string };
const image = (name: string) => /\.(png|jpe?g|webp|gif|bmp|avif)$/i.test(name);
const pdf = (name: string) => /\.pdf$/i.test(name);
function TextThumbnail({ url }: { url: string }) {
  const [text, setText] = useState("");
  useEffect(() => {
    const request = new AbortController();
    fetch(url, { signal: request.signal, cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw Error();
        return r.text();
      })
      .then((value) => setText(value.slice(0, 450)))
      .catch(() => {});
    return () => request.abort();
  }, [url]);
  return text ? (
    <pre className="document-text-thumbnail">{text}</pre>
  ) : (
    <FileText size={28} />
  );
}
export function DocumentPreviews({ files }: { files: PreviewFile[] }) {
  const { t } = useLanguage();
  const [selected, setSelected] = useState<PreviewFile | null>(null);
  const [failed, setFailed] = useState<Record<string, boolean>>({});
  return (
    <>
      <div className="document-preview-grid">
        {files.map((file) => (
          <button
            key={file.id}
            type="button"
            className="document-preview-tile"
            onClick={() => setSelected(file)}
            aria-label={t("Open report") + ": " + file.file_name}
          >
            <span className="document-preview-thumbnail" aria-hidden="true">
              {image(file.file_name) && !failed[file.id] ? (
                <img
                  loading="lazy"
                  src={file.url}
                  alt=""
                  onError={() =>
                    setFailed((old) => ({ ...old, [file.id]: true }))
                  }
                />
              ) : pdf(file.file_name) ? (
                <object
                  data={file.url + "#page=1&toolbar=0&navpanes=0"}
                  type="application/pdf"
                  tabIndex={-1}
                >
                  <FileText size={28} />
                </object>
              ) : /\.txt$/i.test(file.file_name) ? (
                <TextThumbnail url={file.url} />
              ) : failed[file.id] ? (
                <ImageOff size={28} />
              ) : (
                <FileText size={28} />
              )}
            </span>
            <span className="document-preview-type">
              {file.file_name.split(".").pop()?.toUpperCase()} ·{" "}
              {t("View report")} <ActionArrow external />
            </span>
          </button>
        ))}
      </div>
      <EditorialDialog
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.file_name || t("Report preview")}
        wide
      >
        {selected && (
          <div className="document-preview-viewer">
            {image(selected.file_name) ? (
              <img src={selected.url} alt={selected.file_name} />
            ) : (
              <iframe
                key={selected.id}
                src={selected.url}
                title={selected.file_name}
                sandbox="allow-scripts allow-same-origin allow-downloads"
              />
            )}
            <a
              className="editorial-button-outline"
              href={selected.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink size={16} />
              {t("Open original or download")}
            </a>
            {!image(selected.file_name) && !pdf(selected.file_name) && (
              <p className="text-sm text-slate-500">
                {t(
                  "Text reports open here. If your browser cannot display this file type, use the original file link.",
                )}
              </p>
            )}
          </div>
        )}
      </EditorialDialog>
    </>
  );
}
