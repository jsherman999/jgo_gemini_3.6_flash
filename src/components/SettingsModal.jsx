import React, { useState } from 'react';
import { X, Key, Cpu, ShieldCheck, HelpCircle, Check, Sliders } from 'lucide-react';

export default function SettingsModal({
  isOpen,
  onClose,
  settings,
  onSaveSettings
}) {
  const [vendor, setVendor] = useState(settings.vendor || 'heuristic');
  const [apiKey, setApiKey] = useState(settings.apiKey || '');
  const [enginePath, setEnginePath] = useState(settings.enginePath || '/opt/homebrew/bin/gnugo');
  const [engineLevel, setEngineLevel] = useState(settings.engineLevel || 8);
  const [showKey, setShowKey] = useState(false);
  const [savedStatus, setSavedStatus] = useState(false);

  if (!isOpen) return null;

  const handleSave = () => {
    onSaveSettings({
      vendor,
      apiKey,
      enginePath,
      engineLevel
    });
    setSavedStatus(true);
    setTimeout(() => {
      setSavedStatus(false);
      onClose();
    }, 600);
  };

  const vendorOptions = [
    { id: 'heuristic', name: 'Built-in Rule Tutor (Offline)', desc: 'Smart heuristic Go tutor engine (no API key required)' },
    { id: 'openai', name: 'OpenAI (GPT-4o)', desc: 'Uses OpenAI API for natural English Go coaching' },
    { id: 'anthropic', name: 'Anthropic (Claude 3.5)', desc: 'Deep strategic breakdowns using Claude' },
    { id: 'gemini', name: 'Google Gemini (1.5 Flash)', desc: 'Fast AI coaching via Google AI' },
    { id: 'openrouter', name: 'OpenRouter', desc: 'Connect to any OpenRouter supported LLM model' },
    { id: 'ollama', name: 'Local Ollama (Offline LLM)', desc: 'Connects to http://localhost:11434 (Llama 3)' }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fade-in">
      <div className="bg-[#181614] border border-stone-800 rounded-3xl w-full max-w-xl p-6 shadow-2xl text-stone-200 relative overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-800 pb-4 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-600/20 text-amber-400 border border-amber-600/30">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold font-heading text-amber-100">AI & Engine Settings</h2>
              <p className="text-xs text-stone-400">Configure LLM vendors, API keys, and local GNU Go engine</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-100 hover:bg-stone-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-1">
          {/* Section 1: LLM Vendor Selection */}
          <div className="space-y-3">
            <label className="text-xs font-semibold uppercase tracking-wider text-amber-400/90 flex items-center gap-1.5">
              <Key className="w-4 h-4" />
              LLM AI Coach Vendor
            </label>
            <div className="grid grid-cols-1 gap-2">
              {vendorOptions.map((v) => (
                <div
                  key={v.id}
                  onClick={() => setVendor(v.id)}
                  className={`p-3 rounded-xl border cursor-pointer transition flex items-start justify-between ${
                    vendor === v.id
                      ? 'bg-amber-950/40 border-amber-500/60 text-amber-100'
                      : 'bg-stone-900/60 border-stone-800 hover:border-stone-700 text-stone-300'
                  }`}
                >
                  <div>
                    <div className="text-sm font-semibold flex items-center gap-2">
                      {v.name}
                      {vendor === v.id && <span className="text-xs text-amber-400 font-bold">(Active)</span>}
                    </div>
                    <div className="text-xs text-stone-400 mt-0.5">{v.desc}</div>
                  </div>
                  <div className={`w-4 h-4 rounded-full border flex items-center justify-center mt-0.5 ${
                    vendor === v.id ? 'border-amber-400 bg-amber-500 text-black' : 'border-stone-600'
                  }`}>
                    {vendor === v.id && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 2: API Key Input (if vendor requires key) */}
          {vendor !== 'heuristic' && vendor !== 'ollama' && (
            <div className="space-y-2 bg-stone-900/80 p-4 rounded-2xl border border-stone-800">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-stone-300">
                  {vendor.toUpperCase()} API Key
                </label>
                <button
                  type="button"
                  onClick={() => setShowKey(!showKey)}
                  className="text-xs text-amber-400 hover:underline"
                >
                  {showKey ? 'Hide Key' : 'Show Key'}
                </button>
              </div>
              <input
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={`Paste your ${vendor} API key here...`}
                className="w-full bg-stone-950 border border-stone-800 focus:border-amber-500 rounded-xl px-3.5 py-2.5 text-sm text-stone-100 placeholder-stone-600 focus:outline-none transition"
              />
              <p className="text-[11px] text-stone-500 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                API key is stored locally in your browser session and never shared.
              </p>
            </div>
          )}

          {/* Section 3: GNU Go Engine Path & Level */}
          <div className="space-y-3 bg-stone-900/80 p-4 rounded-2xl border border-stone-800">
            <label className="text-xs font-semibold uppercase tracking-wider text-amber-400/90 flex items-center gap-1.5">
              <Cpu className="w-4 h-4" />
              GNU Go Backend Engine
            </label>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-stone-400 mb-1 block">GNU Go Binary Path</label>
                <input
                  type="text"
                  value={enginePath}
                  onChange={(e) => setEnginePath(e.target.value)}
                  placeholder="/opt/homebrew/bin/gnugo"
                  className="w-full bg-stone-950 border border-stone-800 focus:border-amber-500 rounded-xl px-3.5 py-2 text-xs font-mono text-stone-200 focus:outline-none transition"
                />
              </div>

              <div>
                <div className="flex justify-between items-center text-xs mb-1">
                  <span className="text-stone-400">GNU Go Search Strength (Level)</span>
                  <span className="font-bold text-amber-400">Level {engineLevel}</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={engineLevel}
                  onChange={(e) => setEngineLevel(parseInt(e.target.value, 10))}
                  className="w-full accent-amber-500 bg-stone-800 h-2 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-stone-500 mt-1">
                  <span>Fast (Level 1)</span>
                  <span>Balanced (Level 8)</span>
                  <span>Strongest (Level 10)</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 pt-4 border-t border-stone-800 flex items-center justify-between">
          <p className="text-xs text-stone-500 flex items-center gap-1">
            <HelpCircle className="w-3.5 h-3.5" />
            Runs locally on Mac / Linux
          </p>
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-stone-400 hover:text-stone-200 transition"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="px-5 py-2 rounded-xl text-xs font-semibold bg-amber-600 hover:bg-amber-500 text-white transition shadow-lg flex items-center gap-1.5"
            >
              {savedStatus ? <Check className="w-4 h-4 text-emerald-300" /> : null}
              {savedStatus ? 'Saved!' : 'Save Settings'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
