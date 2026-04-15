import { useState } from "react";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { Button } from "../ui/button";
import { Switch } from "../ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Plus, Trash, Globe, CloudArrowUp, Database, ShieldCheck, Link as LinkIcon } from "@phosphor-icons/react";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function ConnectorsStep({ config, updateConfig, botId, headers }) {
  const [faqQ, setFaqQ] = useState("");
  const [faqA, setFaqA] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState([]);

  const addFaq = () => {
    if (!faqQ.trim() || !faqA.trim()) return;
    const faqs = [...(config.faqs || []), { question: faqQ, answer: faqA }];
    updateConfig({ faqs });
    setFaqQ("");
    setFaqA("");
  };

  const removeFaq = (i) => {
    const faqs = [...config.faqs];
    faqs.splice(i, 1);
    updateConfig({ faqs });
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !botId) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const { data } = await axios.post(`${API}/upload/${botId}`, formData, {
        headers: { ...headers, "Content-Type": "multipart/form-data" },
        withCredentials: true
      });
      setUploadedFiles(prev => [...prev, data]);
    } catch (err) {
      console.error("Upload error:", err);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div data-testid="wizard-connectors-step" className="space-y-8">
      <div>
        <p className="uppercase text-xs tracking-[0.2em] text-[#71717A] font-body mb-2">Step 6 of 8</p>
        <h1 className="font-heading text-4xl tracking-tight text-[#0A0A0A] mb-2">Connectors</h1>
        <p className="text-[#71717A] font-body text-base mb-8">Connect data sources for your chatbot.</p>
      </div>

      {/* Manual FAQ */}
      <div className="border border-[#E4E4E7] rounded-md p-5">
        <h3 className="font-heading text-sm text-[#0A0A0A] mb-1">Manual FAQ</h3>
        <p className="text-xs text-[#71717A] font-body mb-4">Manual FAQ is checked first in the reply pipeline.</p>
        <div className="space-y-3">
          <Input data-testid="faq-question-input" value={faqQ} onChange={e => setFaqQ(e.target.value)}
            className="h-10 rounded-md border-[#E4E4E7]" placeholder="Question" />
          <Textarea data-testid="faq-answer-input" value={faqA} onChange={e => setFaqA(e.target.value)}
            className="rounded-md border-[#E4E4E7] min-h-[60px]" placeholder="Answer" />
          <Button data-testid="faq-add-button" onClick={addFaq} variant="outline"
            className="border-[#E4E4E7] text-[#0A0A0A] hover:bg-[#FAFAFA] rounded-md h-9 text-sm">
            <Plus size={14} className="mr-1" /> Add FAQ entry
          </Button>
        </div>
        {(config.faqs || []).length > 0 && (
          <div className="mt-4 space-y-2">
            {config.faqs.map((faq, i) => (
              <div key={i} className="flex items-start gap-2 bg-[#FAFAFA] border border-[#E4E4E7] rounded-md p-3">
                <div className="flex-1">
                  <p className="text-xs font-medium text-[#0A0A0A]">Q: {faq.question}</p>
                  <p className="text-xs text-[#71717A] mt-1">A: {faq.answer}</p>
                </div>
                <button onClick={() => removeFaq(i)} className="text-red-500 hover:text-red-700 shrink-0">
                  <Trash size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Website URL */}
      <div className="border border-[#E4E4E7] rounded-md p-5">
        <div className="flex items-center gap-2 mb-1">
          <Globe size={16} className="text-[#0052FF]" />
          <h3 className="font-heading text-sm text-[#0A0A0A]">Website URL connector</h3>
        </div>
        <p className="text-xs text-[#71717A] font-body mb-3">Fetch text from a website URL and return matching snippets.</p>
        <Input data-testid="connector-website-input" value={config.website_url}
          onChange={e => updateConfig({ website_url: e.target.value })}
          className="h-10 rounded-md border-[#E4E4E7] font-mono text-sm" placeholder="https://example.com" />
      </div>

      {/* REST API */}
      <div className="border border-[#E4E4E7] rounded-md p-5">
        <div className="flex items-center gap-2 mb-1">
          <LinkIcon size={16} className="text-[#0052FF]" />
          <h3 className="font-heading text-sm text-[#0A0A0A]">REST API connector</h3>
        </div>
        <p className="text-xs text-[#71717A] font-body mb-3">GET or POST with bearer token and custom headers.</p>
        <div className="space-y-3">
          <Input data-testid="connector-api-url" value={config.rest_api_url}
            onChange={e => updateConfig({ rest_api_url: e.target.value })}
            className="h-10 rounded-md border-[#E4E4E7] font-mono text-sm" placeholder="https://httpbin.org/get" />
          <div className="grid grid-cols-2 gap-3">
            <Select value={config.rest_api_method} onValueChange={v => updateConfig({ rest_api_method: v })}>
              <SelectTrigger data-testid="connector-api-method" className="h-10 rounded-md border-[#E4E4E7]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="GET">GET</SelectItem>
                <SelectItem value="POST">POST</SelectItem>
              </SelectContent>
            </Select>
            <Input data-testid="connector-api-token" type="password" value={config.rest_api_token}
              onChange={e => updateConfig({ rest_api_token: e.target.value })}
              className="h-10 rounded-md border-[#E4E4E7]" placeholder="Bearer token (optional)" />
          </div>
        </div>
      </div>

      {/* File Upload */}
      <div className="border border-[#E4E4E7] rounded-md p-5">
        <div className="flex items-center gap-2 mb-1">
          <CloudArrowUp size={16} className="text-[#0052FF]" />
          <h3 className="font-heading text-sm text-[#0A0A0A]">File upload</h3>
        </div>
        <p className="text-xs text-[#71717A] font-body mb-3">Upload PDF, DOCX, PPTX, images, and more.</p>
        <label className="border-2 border-dashed border-[#E4E4E7] rounded-lg p-8 flex flex-col items-center justify-center cursor-pointer hover:bg-[#FAFAFA] transition-colors" data-testid="file-upload-dropzone">
          <CloudArrowUp size={32} className="text-[#71717A] mb-2" />
          <p className="text-sm text-[#71717A] font-body">{uploading ? "Uploading..." : "Click to upload a file"}</p>
          <p className="text-xs text-[#71717A]/60 mt-1">PDF, DOCX, PPTX, PNG, JPG, TXT, CSV</p>
          <input type="file" className="hidden" onChange={handleFileUpload} disabled={uploading}
            accept=".pdf,.docx,.pptx,.xlsx,.txt,.csv,.png,.jpg,.jpeg,.gif,.webp" />
        </label>
        {uploadedFiles.length > 0 && (
          <div className="mt-3 space-y-1">
            {uploadedFiles.map((f, i) => (
              <div key={i} className="flex items-center gap-2 text-xs text-[#0A0A0A] bg-[#FAFAFA] rounded-md px-3 py-2">
                <CloudArrowUp size={12} className="text-[#0052FF]" />
                {f.original_filename}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Target App Configuration */}
      <div className="border border-[#E4E4E7] rounded-md p-5">
        <div className="flex items-center gap-2 mb-1">
          <Database size={16} className="text-[#0052FF]" />
          <h3 className="font-heading text-sm text-[#0A0A0A]">Target App Configuration</h3>
        </div>
        <p className="text-xs text-[#71717A] font-body mb-4">Connect to your target application's database for live data.</p>

        <div className="space-y-4">
          <p className="uppercase text-xs tracking-[0.15em] text-[#71717A] font-body font-medium">App Info</p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-body text-[#71717A] mb-1 block">App name</Label>
              <Input data-testid="target-app-name" value={config.target_app_name}
                onChange={e => updateConfig({ target_app_name: e.target.value })}
                className="h-9 rounded-md border-[#E4E4E7] text-sm" placeholder="My Web App" />
            </div>
            <div>
              <Label className="text-xs font-body text-[#71717A] mb-1 block">Widget default domain</Label>
              <Input data-testid="target-app-domain" value={config.target_app_domain}
                onChange={e => updateConfig({ target_app_domain: e.target.value })}
                className="h-9 rounded-md border-[#E4E4E7] text-sm" placeholder="https://myapp.com" />
            </div>
          </div>

          <p className="uppercase text-xs tracking-[0.15em] text-[#71717A] font-body font-medium pt-2">Database Connection</p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-body text-[#71717A] mb-1 block">DB host</Label>
              <Input data-testid="target-db-host" value={config.db_host}
                onChange={e => updateConfig({ db_host: e.target.value })}
                className="h-9 rounded-md border-[#E4E4E7] text-sm font-mono" placeholder="127.0.0.1" />
            </div>
            <div>
              <Label className="text-xs font-body text-[#71717A] mb-1 block">DB port</Label>
              <Input data-testid="target-db-port" value={config.db_port}
                onChange={e => updateConfig({ db_port: e.target.value })}
                className="h-9 rounded-md border-[#E4E4E7] text-sm font-mono" placeholder="3306" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label className="text-xs font-body text-[#71717A] mb-1 block">Database name</Label>
              <Input data-testid="target-db-name" value={config.db_name}
                onChange={e => updateConfig({ db_name: e.target.value })}
                className="h-9 rounded-md border-[#E4E4E7] text-sm" placeholder="my_database" />
            </div>
            <div>
              <Label className="text-xs font-body text-[#71717A] mb-1 block">DB user</Label>
              <Input data-testid="target-db-user" value={config.db_user}
                onChange={e => updateConfig({ db_user: e.target.value })}
                className="h-9 rounded-md border-[#E4E4E7] text-sm" placeholder="db_user" />
            </div>
            <div>
              <Label className="text-xs font-body text-[#71717A] mb-1 block">DB password</Label>
              <Input data-testid="target-db-password" type="password" value={config.db_password}
                onChange={e => updateConfig({ db_password: e.target.value })}
                className="h-9 rounded-md border-[#E4E4E7] text-sm" placeholder="********" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-body text-[#71717A] mb-1 block">Search table (optional)</Label>
              <Input data-testid="target-search-table" value={config.search_table}
                onChange={e => updateConfig({ search_table: e.target.value })}
                className="h-9 rounded-md border-[#E4E4E7] text-sm" placeholder="products" />
            </div>
            <div>
              <Label className="text-xs font-body text-[#71717A] mb-1 block">Search column (optional)</Label>
              <Input data-testid="target-search-column" value={config.search_column}
                onChange={e => updateConfig({ search_column: e.target.value })}
                className="h-9 rounded-md border-[#E4E4E7] text-sm" placeholder="description" />
            </div>
          </div>

          <p className="uppercase text-xs tracking-[0.15em] text-[#71717A] font-body font-medium pt-2">Security & CORS</p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-body text-[#71717A] mb-1 block">JWT secret</Label>
              <Input data-testid="target-jwt-secret" type="password" value={config.jwt_secret_config}
                onChange={e => updateConfig({ jwt_secret_config: e.target.value })}
                className="h-9 rounded-md border-[#E4E4E7] text-sm" placeholder="********" />
            </div>
            <div>
              <Label className="text-xs font-body text-[#71717A] mb-1 block">JWT algorithm</Label>
              <Select value={config.jwt_algorithm} onValueChange={v => updateConfig({ jwt_algorithm: v })}>
                <SelectTrigger className="h-9 rounded-md border-[#E4E4E7] text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="HS256">HS256</SelectItem>
                  <SelectItem value="HS384">HS384</SelectItem>
                  <SelectItem value="RS256">RS256</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label className="text-xs font-body text-[#71717A] mb-1 block">CORS origins</Label>
            <Input data-testid="target-cors" value={config.cors_origins}
              onChange={e => updateConfig({ cors_origins: e.target.value })}
              className="h-9 rounded-md border-[#E4E4E7] text-sm" placeholder="https://myapp.com,https://www.myapp.com" />
          </div>
        </div>
      </div>

      {/* Auth Gate */}
      <div className="border border-[#E4E4E7] rounded-md p-5">
        <div className="flex items-center gap-2 mb-1">
          <ShieldCheck size={16} className="text-[#0052FF]" />
          <h3 className="font-heading text-sm text-[#0A0A0A]">Widget Placement & Auth Gate</h3>
        </div>
        <p className="text-xs text-[#71717A] font-body mb-4">Control whether the widget only appears on authenticated pages.</p>
        <div className="flex items-center gap-3 mb-4">
          <Switch data-testid="auth-gate-toggle" checked={config.require_auth}
            onCheckedChange={v => updateConfig({ require_auth: v })} />
          <span className="text-sm text-[#0A0A0A] font-body">Require authentication</span>
        </div>
        {config.require_auth && (
          <div className="space-y-3">
            <Select value={config.auth_method} onValueChange={v => updateConfig({ auth_method: v })}>
              <SelectTrigger data-testid="auth-method-select" className="h-9 rounded-md border-[#E4E4E7] text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="localStorage">localStorage</SelectItem>
                <SelectItem value="sessionStorage">sessionStorage</SelectItem>
                <SelectItem value="cookie">Cookie</SelectItem>
                <SelectItem value="selector">DOM Selector</SelectItem>
              </SelectContent>
            </Select>
            <Input data-testid="auth-key-input" value={config.auth_key}
              onChange={e => updateConfig({ auth_key: e.target.value })}
              className="h-9 rounded-md border-[#E4E4E7] text-sm" placeholder="Key name or CSS selector" />
            <div className="bg-[#FAFAFA] border border-[#E4E4E7] rounded-md p-3">
              <p className="text-xs text-[#71717A] font-body leading-relaxed">
                <strong>localStorage/sessionStorage:</strong> checks if the key exists.<br/>
                <strong>cookie:</strong> checks if a cookie with that name exists.<br/>
                <strong>selector:</strong> checks if a DOM element matching the CSS selector exists.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
