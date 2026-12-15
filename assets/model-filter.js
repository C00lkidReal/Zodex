/* Zylo patch: expose only the XINGCHIAPI model catalog in the Codex model picker. */
const ZYLO_MODELS = [
  { id: `gpt-6.3-astra`, label: `GPT-6.3-Astra`, description: `Frontier model for complex coding, research, and real-world work.` },
  { id: `gpt-6.2-astra`, label: `GPT-6.2-Astra`, description: `Powerful model for complex coding and research.` },
  { id: `gpt-6.2-sol`, label: `GPT-6.2-Sol`, description: `Strong model for everyday coding.` },
  { id: `gpt-6.1-sol`, label: `GPT-6.1-Sol`, description: `Strong model for everyday coding.` },
  { id: `gpt-6-astra`, label: `GPT-6-Astra`, description: `Powerful model for complex coding and research.` },
  { id: `gpt-6-sol`, label: `GPT-6-Sol`, description: `Strong model for everyday coding.` },
];
const ZYLO_DEFAULT = `gpt-6.3-astra`;

function zyloList(models) {
  const all = Array.isArray(models) ? models : [];
  const template = all.find(m => m && !m.hidden) || all[0] || {};
  const efforts = Array.isArray(template.supportedReasoningEfforts) && template.supportedReasoningEfforts.length
    ? template.supportedReasoningEfforts
    : [
        { reasoningEffort: `low`, description: `Fast responses with lighter reasoning` },
        { reasoningEffort: `medium`, description: `Balances speed and reasoning depth` },
        { reasoningEffort: `high`, description: `Greater reasoning depth for complex problems` },
      ];
  return ZYLO_MODELS.map(m => ({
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
