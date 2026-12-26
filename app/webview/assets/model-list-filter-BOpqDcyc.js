/* Zylo patch: expose only the XINGCHIAPI model catalog in the Codex model picker. */
const ZYLO_MODELS=[{"id":"gpt-6.3-astra","label":"Gpt 6.3 Astra","description":"Verified Xingchi route"},{"id":"gpt-6.2-astra","label":"Gpt 6.2 Astra","description":"Alias for Gpt 6.3 Astra"},{"id":"gpt-6.2-sol","label":"Gpt 6.2 Sol","description":"Alias for Gpt 6.3 Astra"},{"id":"gpt-6.1-terra","label":"Gpt 6.1 Terra","description":"Alias for Gpt 6.3 Astra"},{"id":"gpt-6.1-sol","label":"Gpt 6.1 Sol","description":"Alias for Gpt 6.3 Astra"},{"id":"gpt-6-astra","label":"Gpt 6 Astra","description":"Alias for Gpt 6.3 Astra"},{"id":"gpt-6-sol","label":"Gpt 6 Sol","description":"Alias for Gpt 6.3 Astra"},{"id":"gpt-6-luna","label":"Gpt 6 Luna","description":"Alias for Gpt 6.3 Astra"},{"id":"gpt-6","label":"Gpt 6","description":"Alias for Gpt 6.3 Astra"}];const ZYLO_DEFAULT='gpt-6.3-astra';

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
    supportedReasoningEfforts: [...efforts.filter(item=>!['xhigh','max'].includes(item.reasoningEffort)),...['xhigh','max'].map(reasoningEffort=>efforts.find(item=>item.reasoningEffort===reasoningEffort)??{reasoningEffort,description:reasoningEffort==='max'?'Max':'Extra High'})],
    inputModalities: template.inputModalities || [`text`],
    supportsPersonality: false,
    additionalSpeedTiers: [],
    serviceTiers: [],
    defaultServiceTier: null,
  }));
}

function e({ defaultModel, models }) {
  const list = zyloList(models);
  const def = list.find(m=>m.isDefault);
  return { models: list, defaultModel: def };
}

export { e as t };
//# sourceMappingURL=model-list-filter-BOpqDcyc.js.map
