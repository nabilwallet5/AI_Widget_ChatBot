import { CloudArrowUp } from "@phosphor-icons/react";

export function FileManager({ files, uploading, onUpload }) {
  return (
    <div className="bg-white border border-zinc-200 rounded-xl p-3">
      <span className="text-xs font-body uppercase tracking-[0.1em] text-zinc-400 mb-2 block">Files</span>
      <label
        className="border-2 border-dashed border-zinc-200 rounded-lg p-3 flex flex-col items-center cursor-pointer hover:bg-zinc-50 transition-colors mb-2"
        data-testid="cc-upload"
      >
        <CloudArrowUp size={18} className="text-zinc-300 mb-0.5" />
        <span className="text-[10px] text-zinc-400">{uploading ? "Uploading..." : "Upload"}</span>
        <input
          type="file"
          className="hidden"
          onChange={onUpload}
          disabled={uploading}
          accept=".pdf,.docx,.pptx,.xlsx,.txt,.csv,.png,.jpg,.jpeg,.gif,.webp"
        />
      </label>
      <div className="space-y-1 max-h-24 overflow-auto">
        {files.map((file) => (
          <div key={file.id} className="text-[10px] text-zinc-600 bg-zinc-50 rounded px-2 py-1 font-body truncate">
            {file.original_filename}
          </div>
        ))}
      </div>
    </div>
  );
}
