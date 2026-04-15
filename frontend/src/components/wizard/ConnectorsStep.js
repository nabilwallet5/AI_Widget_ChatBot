import { useState } from "react";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { Button } from "../ui/button";
import { Switch } from "../ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Plus, Trash, CloudArrowUp } from "@phosphor-icons/react";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function ConnectorsStep({ config, updateConfig }) {
  const [faqQ, setFaqQ] = useState("");
  const [faqA, setFaqA] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState([]);

  const addFaq = () => {
    if (!faqQ.trim() || !faqA.trim()) return;
    updateConfig({ faqs: [...(config.faqs || []), { question: faqQ, answer: faqA }] });
    setFaqQ(""); setFaqA("");
  };
  const removeFaq = (i) => {
    const f = [...config.faqs]; f.splice(i, 1); updateConfig({ faqs: f });
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData(); fd.append("file", file);
      const { data } = await axios.post(`${API}/upload`, fd, { headers: { "Content-Type": "multipart/form-data" } });
      setUploadedFiles(p => [...p, data]);
    } catch (err) { console.error("Upload error:", err); }
    finally { setUploading(false); }
  };

  return (
    <div data-testid="wizard-connectors-step" className="space-y-6">
      {/* Manual FAQ */}
      <section className="border border-zinc-200 rounded-xl p-5">
        <h3 className="font-heading text-sm text-zinc-900 mb-1">Manual FAQ</h3>
        <p className="text-xs text-zinc-400 font-body mb-3">Manual FAQ is checked first in the reply pipeline.</p>
        <div className="space-y-2">
          <Input data-testid="faq-q" value={faqQ} onChange={e => setFaqQ(e.target.value)} className="h-9 rounded-lg border-zinc-200 text-sm" placeholder="Question" />
          <Input data-testid="faq-a" value={faqA} onChange={e => setFaqA(e.target.value)} className="h-9 rounded-lg border-zinc-200 text-sm" placeholder="Answer" />
          <Button data-testid="faq-add" onClick={addFaq} variant="outline" className="border-zinc-200 text-zinc-700 h-8 text-xs rounded-lg">
            <Plus size={12} className="mr-1" /> Add FAQ entry
          </Button>
        </div>
        {(config.faqs || []).length > 0 && (
          <div className="mt-3 space-y-1">
            {config.faqs.map((f, i) => (
              <div key={`faq-${f.question}-${i}`} className="flex items-start gap-2 bg-zinc-50 border border-zinc-100 rounded-lg p-2 text-xs">
                <div className="flex-1"><b>Q:</b> {f.question}<br/><span className="text-zinc-500">A: {f.answer}</span></div>
                <button onClick={() => removeFaq(i)} className="text-red-400 hover:text-red-600 shrink-0"><Trash size={12} /></button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Website URL */}
      <section className="border border-zinc-200 rounded-xl p-5">
        <h3 className="font-heading text-sm text-zinc-900 mb-1">Website URL connector</h3>
        <p className="text-xs text-zinc-400 font-body mb-2">Fetch text from a single website URL and return the first useful matching snippet.</p>
        <Input data-testid="conn-url" value={config.website_url} onChange={e => updateConfig({ website_url: e.target.value })}
          className="h-9 rounded-lg border-zinc-200 font-mono text-sm" placeholder="https://example.com" />
      </section>

      {/* REST API */}
      <section className="border border-zinc-200 rounded-xl p-5">
        <h3 className="font-heading text-sm text-zinc-900 mb-1">REST API connector</h3>
        <p className="text-xs text-zinc-400 font-body mb-2">GET or POST only in this phase, with bearer token and custom headers support.</p>
        <div className="space-y-2">
          <Input data-testid="conn-api" value={config.rest_api_url} onChange={e => updateConfig({ rest_api_url: e.target.value })}
            className="h-9 rounded-lg border-zinc-200 font-mono text-sm" placeholder="https://httpbin.org/get" />
          <div className="grid grid-cols-2 gap-2">
            <Select value={config.rest_api_method} onValueChange={v => updateConfig({ rest_api_method: v })}>
              <SelectTrigger data-testid="conn-method" className="h-9 rounded-lg border-zinc-200 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="GET">GET</SelectItem><SelectItem value="POST">POST</SelectItem></SelectContent>
            </Select>
            <Input data-testid="conn-token" type="password" value={config.rest_api_token} onChange={e => updateConfig({ rest_api_token: e.target.value })}
              className="h-9 rounded-lg border-zinc-200 text-sm" placeholder="Bearer token (optional)" />
          </div>
        </div>
      </section>

      {/* File Upload */}
      <section className="border border-zinc-200 rounded-xl p-5">
        <h3 className="font-heading text-sm text-zinc-900 mb-1">File upload scaffold</h3>
        <p className="text-xs text-zinc-400 font-body mb-2">Files are saved locally under the app data folder. Metadata + saved path only in this phase.</p>
        <label className="border-2 border-dashed border-zinc-200 rounded-xl p-6 flex flex-col items-center cursor-pointer hover:bg-zinc-50 transition-colors" data-testid="file-upload">
          <CloudArrowUp size={28} className="text-zinc-300 mb-1" />
          <span className="text-xs text-zinc-400 font-body">{uploading ? "Uploading..." : "Choose File"}</span>
          <input type="file" className="hidden" onChange={handleUpload} disabled={uploading} accept=".pdf,.docx,.pptx,.xlsx,.txt,.csv,.png,.jpg,.jpeg,.gif,.webp" />
        </label>
        {uploadedFiles.length > 0 && (
          <div className="mt-2 space-y-1">{uploadedFiles.map((f) => (
            <div key={f.id || f.original_filename} className="text-xs text-zinc-600 bg-zinc-50 rounded-lg px-3 py-1.5 font-body">{f.original_filename}</div>
          ))}</div>
        )}
        {uploadedFiles.length === 0 && <p className="text-xs text-zinc-400 mt-2 text-center font-body">No local files saved yet.</p>}
      </section>

      {/* Target App Config */}
      <section className="border border-zinc-200 rounded-xl p-5">
        <h3 className="font-heading text-sm text-zinc-900 mb-1">Target App Configuration</h3>
        <p className="text-xs text-zinc-400 font-body mb-4">Connect the chatbot to your target application's database so it can answer questions from live data.</p>

        <p className="uppercase text-[10px] tracking-[0.15em] text-zinc-400 font-body font-medium mb-2">App Info</p>
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div><Label className="text-xs text-zinc-500 mb-1 block font-body">App name</Label>
            <Input data-testid="tgt-name" value={config.target_app_name} onChange={e => updateConfig({ target_app_name: e.target.value })} className="h-9 rounded-lg border-zinc-200 text-sm" placeholder="My Web App" /></div>
          <div><Label className="text-xs text-zinc-500 mb-1 block font-body">Widget default domain</Label>
            <Input data-testid="tgt-domain" value={config.target_app_domain} onChange={e => updateConfig({ target_app_domain: e.target.value })} className="h-9 rounded-lg border-zinc-200 text-sm" placeholder="https://myapp.com" /></div>
        </div>

        <p className="uppercase text-[10px] tracking-[0.15em] text-zinc-400 font-body font-medium mb-2">Database Connection</p>
        <div className="grid grid-cols-2 gap-3 mb-3">
          <div><Label className="text-xs text-zinc-500 mb-1 block font-body">DB host</Label>
            <Input data-testid="tgt-host" value={config.db_host} onChange={e => updateConfig({ db_host: e.target.value })} className="h-9 rounded-lg border-zinc-200 text-sm font-mono" placeholder="127.0.0.1" /></div>
          <div><Label className="text-xs text-zinc-500 mb-1 block font-body">DB port</Label>
            <Input data-testid="tgt-port" value={config.db_port} onChange={e => updateConfig({ db_port: e.target.value })} className="h-9 rounded-lg border-zinc-200 text-sm font-mono" placeholder="3306" /></div>
        </div>
        <div className="grid grid-cols-3 gap-3 mb-3">
          <div><Label className="text-xs text-zinc-500 mb-1 block font-body">Database name</Label>
            <Input data-testid="tgt-db" value={config.db_name} onChange={e => updateConfig({ db_name: e.target.value })} className="h-9 rounded-lg border-zinc-200 text-sm" placeholder="my_database" /></div>
          <div><Label className="text-xs text-zinc-500 mb-1 block font-body">DB user</Label>
            <Input data-testid="tgt-user" value={config.db_user} onChange={e => updateConfig({ db_user: e.target.value })} className="h-9 rounded-lg border-zinc-200 text-sm" placeholder="db_user" /></div>
          <div><Label className="text-xs text-zinc-500 mb-1 block font-body">DB password</Label>
            <Input data-testid="tgt-pw" type="password" value={config.db_password} onChange={e => updateConfig({ db_password: e.target.value })} className="h-9 rounded-lg border-zinc-200 text-sm" placeholder="********" /></div>
        </div>
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div><Label className="text-xs text-zinc-500 mb-1 block font-body">Search table (optional)</Label>
            <Input data-testid="tgt-table" value={config.search_table} onChange={e => updateConfig({ search_table: e.target.value })} className="h-9 rounded-lg border-zinc-200 text-sm" placeholder="products" /></div>
          <div><Label className="text-xs text-zinc-500 mb-1 block font-body">Search column (optional)</Label>
            <Input data-testid="tgt-col" value={config.search_column} onChange={e => updateConfig({ search_column: e.target.value })} className="h-9 rounded-lg border-zinc-200 text-sm" placeholder="description" /></div>
        </div>

        <p className="uppercase text-[10px] tracking-[0.15em] text-zinc-400 font-body font-medium mb-2">Security & CORS</p>
        <div className="grid grid-cols-2 gap-3 mb-3">
          <div><Label className="text-xs text-zinc-500 mb-1 block font-body">JWT secret</Label>
            <Input data-testid="tgt-jwt" type="password" value={config.jwt_secret_config} onChange={e => updateConfig({ jwt_secret_config: e.target.value })} className="h-9 rounded-lg border-zinc-200 text-sm" placeholder="********" /></div>
          <div><Label className="text-xs text-zinc-500 mb-1 block font-body">JWT algorithm</Label>
            <Select value={config.jwt_algorithm} onValueChange={v => updateConfig({ jwt_algorithm: v })}>
              <SelectTrigger className="h-9 rounded-lg border-zinc-200 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="HS256">HS256</SelectItem><SelectItem value="HS384">HS384</SelectItem><SelectItem value="RS256">RS256</SelectItem></SelectContent>
            </Select></div>
        </div>
        <div><Label className="text-xs text-zinc-500 mb-1 block font-body">CORS origins</Label>
          <Input data-testid="tgt-cors" value={config.cors_origins} onChange={e => updateConfig({ cors_origins: e.target.value })} className="h-9 rounded-lg border-zinc-200 text-sm" placeholder="https://myapp.com,https://www.myapp.com" /></div>
      </section>

      {/* Auth Gate */}
      <section className="border border-zinc-200 rounded-xl p-5">
        <h3 className="font-heading text-sm text-zinc-900 mb-1">Widget Placement & Auth Gate</h3>
        <p className="text-xs text-zinc-400 font-body mb-3">Control whether the widget only appears on authenticated pages of your target app.</p>
        <div className="flex items-center gap-3 mb-3">
          <Switch data-testid="auth-toggle" checked={config.require_auth} onCheckedChange={v => updateConfig({ require_auth: v })} />
          <span className="text-sm text-zinc-700 font-body">Require authentication</span>
        </div>
        {config.require_auth && (
          <div className="space-y-2 mt-2">
            <p className="text-xs text-zinc-500 font-body">Widget only loads when the user is authenticated in the target app.</p>
            <Select value={config.auth_method} onValueChange={v => updateConfig({ auth_method: v })}>
              <SelectTrigger data-testid="auth-method" className="h-9 rounded-lg border-zinc-200 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="localStorage">localStorage</SelectItem>
                <SelectItem value="sessionStorage">sessionStorage</SelectItem>
                <SelectItem value="cookie">Cookie</SelectItem>
                <SelectItem value="selector">DOM Selector</SelectItem>
              </SelectContent>
            </Select>
            <Input data-testid="auth-key" value={config.auth_key} onChange={e => updateConfig({ auth_key: e.target.value })}
              className="h-9 rounded-lg border-zinc-200 text-sm" placeholder="Key name or CSS selector" />
            <div className="bg-zinc-50 border border-zinc-100 rounded-lg p-3 text-xs text-zinc-500 font-body space-y-1">
              <p><b>localStorage / sessionStorage:</b> checks if the key exists in storage.</p>
              <p><b>cookie:</b> checks if a cookie with that name exists.</p>
              <p><b>selector:</b> checks if a DOM element matching the CSS selector exists.</p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
