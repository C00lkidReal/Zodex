/* Zylo patch: GPT-only model catalog for Codex and Discord RPC.
 * Only the six GPT models below can ever be exposed in Codex. The enabled
 * subset is read from Zylo config (with localStorage fallback) so users can
 * choose which GPT models are shown and which are hidden. Non-GPT models
 * (DeepSeek, Claude, Gemini, etc.) are never returned by this picker. */
const ZYLO_ALL_MODELS = [
  { id: `gpt-6.3-astra`, label: `GPT-6.3-Astra`, description: `Frontier model for complex coding, research, and real-world work.` },
  { id: `gpt-6.2-astra`, label: `GPT-6.2-Astra`, description: `Powerful model for complex coding and research.` },
  { id: `gpt-6-astra`, label: `GPT-6-Astra`, description: `Powerful model for complex coding and research.` },
  { id: `gpt-6.2-sol`, label: `GPT-6.2-Sol`, description: `Strong model for everyday coding.` },
  { id: `gpt-6.1-sol`, label: `GPT-6.1-Sol`, description: `Strong model for everyday coding.` },
  { id: `gpt-6-sol`, label: `GPT-6-Sol`, description: `Strong model for everyday coding.` },
];
const ZYLO_DEFAULT = `gpt-6.3-astra`;
const ZYLO_API = `http://127.0.0.1:47801`;
let __zyEnabledRaw = null;
let __zyEnabledAt = 0;

function zyloEnabledIds() {
  const now = Date.now();
  if (__zyEnabledRaw === null || now - __zyEnabledAt > 1200) {
    let raw = '';
    try {
      const xhr = new XMLHttpRequest();
      xhr.open(`GET`, ZYLO_API + `/config`, false);
      xhr.send();
      if (xhr.status === 200) {
        const cfg = JSON.parse(xhr.responseText || `{}`);
        raw = cfg && cfg.enabledModels ? String(cfg.enabledModels) : ``;
      }
    } catch (e) {}
    if (!raw) {
      try { raw = localStorage.getItem(`zylo-enabled-models`) || ``; } catch (e) {}
    }
    __zyEnabledRaw = raw;
    __zyEnabledAt = now;
  }
  const ids = String(__zyEnabledRaw || ``).split(`,`).map(s => s.trim().toLowerCase()).filter(Boolean);
  const list = ZYLO_ALL_MODELS.filter(m => ids.includes(m.id));
  return list.length ? list : ZYLO_ALL_MODELS.slice();
}

function zyloList(models) {
  const all = Array.isArray(models) ? models : [];
  const template = all.find(m => m && !m.hidden && /^gpt/i.test(String(m.id || m.model || ``)))
    || all.find(m => m && !m.hidden) || all[0] || {};
  const efforts = Array.isArray(template.supportedReasoningEfforts) && template.supportedReasoningEfforts.length
    ? template.supportedReasoningEfforts
    : [
        { reasoningEffort: `low`, description: `Fast responses with lighter reasoning` },
        { reasoningEffort: `medium`, description: `Balances speed and reasoning depth` },
        { reasoningEffort: `high`, description: `Greater reasoning depth for complex problems` },
      ];
  const enabled = zyloEnabledIds();
  return enabled.map(m => ({
    ...template,
    id: m.id,
    model: m.id,
    displayName: m.label,
    description: m.description,
    hidden: false,
    upgrade: null,
    upgradeInfo: null,
    availabilityNux: null,
    isDefault: m.id === ZYLO_DEFAULT,
    defaultReasoningEffort: template.defaultReasoningEffort || `medium`,
    supportedReasoningEfforts: efforts,
    inputModalities: template.inputModalities || [`text`],
    supportsPersonality: false,
    additionalSpeedTiers: [],
    serviceTiers: [],
    defaultServiceTier: null,
  }));
}

function e({ defaultModel, models }) {
  const list = zyloList(models);
  const def = list.find(m => m.model === defaultModel) || list.find(m => m.isDefault) || list[0];
  return { models: list, defaultModel: def };
}

export { e as t };
//# sourceMappingURL=model-list-filter-BOpqDcyc.js.map
