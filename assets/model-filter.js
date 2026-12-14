/* Zodex: model picker sourced from the local Zodex settings. */
const API = 'http://127.0.0.1:47801';

function readCfg() {
  try {
    const x = new XMLHttpRequest();
    x.open('GET', API + '/config', false);
    x.send(null);
    if (x.status === 200) return JSON.parse(x.responseText);
  } catch (e) {}
  return null;
}

function pretty(id) {
  return String(id).split('-').map((p, i) => {
    if (i === 0 && /^gpt$/i.test(p)) return 'GPT';
    return p ? p.charAt(0).toUpperCase() + p.slice(1) : p;
  }).join('-');
}

const CFG = readCfg() || {};
const IDS = String(CFG.models || '').split(',').map(s => s.trim()).filter(Boolean);
if (!IDS.length && CFG.model) IDS.push(CFG.model);
const DEFAULT_ID = CFG.model && IDS.includes(CFG.model) ? CFG.model : (IDS[0] || '');
const ZODEX_MODELS = IDS.map(id => ({ id, label: pretty(id), description: '' }));

function zodexList(models) {
  const all = Array.isArray(models) ? models : [];
  const template = all.find(m => m && !m.hidden) || all[0] || {};
  const efforts = Array.isArray(template.supportedReasoningEfforts) && template.supportedReasoningEfforts.length
    ? template.supportedReasoningEfforts
    : [
        { reasoningEffort: `low`, description: `Fast responses with lighter reasoning` },
        { reasoningEffort: `medium`, description: `Balances speed and reasoning depth` },
        { reasoningEffort: `high`, description: `Greater reasoning depth for complex problems` },
      ];
  return ZODEX_MODELS.map(m => ({
    ...template,
    id: m.id,
    model: m.id,
    displayName: m.label,
    description: m.description,
    hidden: false,
    upgrade: null,
    upgradeInfo: null,
    availabilityNux: null,
    isDefault: m.id === DEFAULT_ID,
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
  const list = zodexList(models);
  if (!list.length) return { models: [], defaultModel: defaultModel || defaultModel };
  const def = list.find(m => m.model === (defaultModel || DEFAULT_ID)) || list.find(m => m.isDefault) || list[0];
  return { models: list, defaultModel: def };
}

export { e as t };
