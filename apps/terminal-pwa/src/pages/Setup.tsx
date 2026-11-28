import { useEffect, useState, type FormEvent } from "react";
import { Check, Settings } from "lucide-react";
import {
  getTerminalConfig,
  setTerminalConfig,
  type TerminalConfig,
} from "../db/syncState";

interface SetupProps {
  onSaved: (config: TerminalConfig) => void;
}

export function Setup({ onSaved }: SetupProps) {
  const [config, setConfig] = useState<TerminalConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getTerminalConfig()
      .then((terminalConfig) => {
        if (active) setConfig(terminalConfig);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load terminal settings.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!config) return;

    setSaving(true);
    setSaved(false);
    setError("");
    try {
      const normalizedConfig = {
        ...config,
        terminal_id: config.terminal_id.trim(),
        cashier_id: config.cashier_id.trim(),
        cashier_name: config.cashier_name.trim(),
        cafeteria_name: config.cafeteria_name.trim(),
        api_base_url: config.api_base_url.trim().replace(/\/+$/, ""),
        terminal_api_key: config.terminal_api_key.trim(),
      };
      await setTerminalConfig(normalizedConfig);
      setConfig(normalizedConfig);
      onSaved(normalizedConfig);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2500);
    } catch (saveError: unknown) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Could not save terminal settings.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="p-5 text-sm text-[#75685A]">Loading terminal settings...</p>;
  }
  if (!config) {
    return (
      <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">
        {error || "Terminal settings are unavailable."}
      </p>
    );
  }

  const update = (field: keyof TerminalConfig, value: string) =>
    setConfig((current) => (current ? { ...current, [field]: value } : current));

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 p-4">
      <div className="flex items-center gap-2">
        <Settings className="size-6 text-[#8C5E1E]" />
        <h2 className="text-xl font-bold text-[#231B12]">Terminal Settings</h2>
      </div>

      <form
        onSubmit={handleSave}
        className="space-y-4 rounded-2xl border border-[#E8DDCB] bg-white p-5"
      >
        <label className="block text-xs font-semibold uppercase text-[#75685A]">
          Terminal ID
          <input
            autoComplete="off"
            className="mt-1 w-full rounded-xl border border-[#E8DDCB] bg-[#FAF8F4] px-3 py-2 text-sm text-[#231B12]"
            onChange={(event) => update("terminal_id", event.target.value)}
            required
            value={config.terminal_id}
          />
        </label>

        <div>
          <span className="block text-xs font-semibold uppercase text-[#75685A]">
            Cashier name and ID
          </span>
          <div className="mt-1 grid grid-cols-2 gap-2">
            <input
              autoComplete="name"
              aria-label="Cashier name"
              className="min-w-0 rounded-xl border border-[#E8DDCB] bg-[#FAF8F4] px-3 py-2 text-sm text-[#231B12]"
              onChange={(event) => update("cashier_name", event.target.value)}
              placeholder="Cashier name"
              required
              value={config.cashier_name}
            />
            <input
              autoComplete="off"
              aria-label="Cashier ID"
              className="min-w-0 rounded-xl border border-[#E8DDCB] bg-[#FAF8F4] px-3 py-2 text-sm text-[#231B12]"
              onChange={(event) => update("cashier_id", event.target.value)}
              placeholder="Cashier ID"
              required
              value={config.cashier_id}
            />
          </div>
        </div>

        <label className="block text-xs font-semibold uppercase text-[#75685A]">
          Cafeteria name
          <input
            className="mt-1 w-full rounded-xl border border-[#E8DDCB] bg-[#FAF8F4] px-3 py-2 text-sm text-[#231B12]"
            onChange={(event) => update("cafeteria_name", event.target.value)}
            required
            value={config.cafeteria_name}
          />
        </label>

        <label className="block text-xs font-semibold uppercase text-[#75685A]">
          Backend server URL
          <input
            autoComplete="url"
            className="mt-1 w-full rounded-xl border border-[#E8DDCB] bg-[#FAF8F4] px-3 py-2 font-mono text-sm text-[#231B12]"
            onChange={(event) => update("api_base_url", event.target.value)}
            placeholder="https://api.example.com"
            required
            type="url"
            value={config.api_base_url}
          />
        </label>

        <label className="block text-xs font-semibold uppercase text-[#75685A]">
          Terminal API key
          <input
            autoComplete="new-password"
            className="mt-1 w-full rounded-xl border border-[#E8DDCB] bg-[#FAF8F4] px-3 py-2 font-mono text-sm text-[#231B12]"
            onChange={(event) => update("terminal_api_key", event.target.value)}
            placeholder="Required outside local development"
            type="password"
            value={config.terminal_api_key}
          />
          <span className="mt-1 block text-xs font-normal normal-case text-[#75685A]">
            Use the same value as TERMINAL_API_KEY on the backend. Leave blank only when local loopback access is enabled.
          </span>
        </label>

        {error && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-800" role="alert">
            {error}
          </p>
        )}

        <button
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#8C5E1E] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#76501D] disabled:cursor-not-allowed disabled:opacity-60"
          disabled={saving}
          type="submit"
        >
          {saved && <Check aria-hidden="true" className="size-4 text-emerald-200" />}
          {saving ? "Saving..." : saved ? "Settings saved" : "Save settings"}
        </button>
      </form>
    </div>
  );
}
