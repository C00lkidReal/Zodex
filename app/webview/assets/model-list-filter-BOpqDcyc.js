/* Zylo patch: Model catalog for Codex and Discord RPC.
 * Default catalog is the six GPT models; /connect can register any
 * OpenAI-compatible provider and auto-detect its /models list. */
const ZYLO_ALL_MODELS = [
  { id: `gpt-6.3-astra`, label: `GPT-6.3 Astra`, description: `Frontier model for complex coding, research, and real-world work.` },
  { id: `gpt-6.2-astra`, label: `GPT-6.2 Astra`, description: `Powerful model for complex coding and research.` },
  { id: `gpt-6-astra`, label: `GPT-6 Astra`, description: `Powerful model for complex coding and research.` },
  { id: `gpt-6.2-sol`, label: `GPT-6.2 Sol`, description: `Strong model for everyday coding.` },
  { id: `gpt-6.1-sol`, label: `GPT-6.1 Sol`, description: `Strong model for everyday coding.` },
  { id: `gpt-6-sol`, label: `GPT-6 Sol`, description: `Strong model for everyday coding.` },
];
const ZYLO_DEFAULT = `gpt-6.3-astra`;
const ZYLO_API = `http://127.0.0.1:47831`;
let __zyModelCache = null;
let __zyEnabledAt = 0;
let configuredModel;

function zyloConfig() {
  try {
    const xhr = new XMLHttpRequest();
    xhr.open(`GET`, ZYLO_API + `/config`, false);
    xhr.send();
    if (xhr.status === 200) return JSON.parse(xhr.responseText || `{}`);
  } catch (e) {}
  return {};
}

function zyloCatalog(config) {
  let ids = [];
  try { ids = (localStorage.getItem(`zylo-connected-models`) || ``).split(`,`).map(s => s.trim()).filter(Boolean); } catch (e) {}
  if (Array.isArray(config && config.models) && config.models.length) ids = config.models;
  const enabled = String(config.enabledModels || '').split(',').filter(Boolean);
  if (enabled.length) ids = enabled;
  const seen = new Set();
  return ids.filter(id => !seen.has(id) && seen.add(id)).map(id => {
    const d = ZYLO_ALL_MODELS.find(x => x.id === id);
    return d || { id, label: id, description: `Model provided by connected provider.` };
  });
}

function zyloEnabledIds() {
  const now = Date.now();
  if (__zyModelCache === null || now - __zyEnabledAt > 1200) {
    const cfg = zyloConfig();
    configuredModel = cfg.model;
    __zyModelCache = zyloCatalog(cfg);
    __zyEnabledAt = now;
  }
  return __zyModelCache.length ? __zyModelCache : ZYLO_ALL_MODELS.slice();
}

function zyloList(models, defaultModel) {
  const all = Array.isArray(models) ? models : [];
  const template = all.find(m => m && !m.hidden && /^gpt/i.test(String(m.id || m.model || ``)))
    || all.find(m => m && !m.hidden) || all[0] || {};
  const inherited = Array.isArray(template.supportedReasoningEfforts) && template.supportedReasoningEfforts.length
    ? template.supportedReasoningEfforts
    : [
        { reasoningEffort: `low`, description: `Fast responses with lighter reasoning` },
        { reasoningEffort: `medium`, description: `Balances speed and reasoning depth` },
        { reasoningEffort: `high`, description: `Greater reasoning depth for complex problems` },
      ];
  const efforts = inherited.filter(option => !['xhigh','max'].includes(option.reasoningEffort));
  efforts.push({reasoningEffort:'xhigh',description:'Extra High'}, {reasoningEffort:'max',description:'Max'});
  const enabled = zyloEnabledIds();
  defaultModel = configuredModel || defaultModel;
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
    isDefault: m.id === (defaultModel || ZYLO_DEFAULT),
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
  defaultModel = defaultModel?.model || defaultModel?.id || defaultModel;
  const list = zyloList(models, defaultModel);
  const def = list.find(m => m.isDefault) || list.find(m => m.model === defaultModel) || list[0];
  if (!def) return { models: [], defaultModel: defaultModel };
  return { models: list, defaultModel: def };
}

export { e as t };
//# sourceMappingURL=model-list-filter-BOpqDcyc.js.map
