import { codexModuleRegistry } from '../../../../../packages/codex-adapter/src/renderer/modules.mjs';
export function createModelControllerAdapter(codex,comparableModelLabel,nativeRegistry=null) {
function controllerView(props) {const view=Object.fromEntries(["models","model","reasoningEffort","powerSelections","selectedPowerSelection","fallbackPowerSelection","serviceTierOptions","selectedServiceTier","onSelectModel","onSelectReasoningEffort","onSelectPower","onCommitPower","onSelectServiceTier"].map(key=>[key,props[key]]));codex.report('model-controller',true);return view;}
function nativeComposerTriggers() {
    const native = Array.from(document.querySelectorAll("[data-codex-intelligence-trigger]"));
    // 26.1029 起模型按钮改用 composer 导航锚点，旧属性不再渲染。
    const triggers = native.length
      ? native
      : Array.from(document.querySelectorAll('[data-composer-navigation-target="reasoning"]'));
    return triggers
      .filter((trigger) => trigger.checkVisibility({ checkVisibilityCSS: true, checkOpacity: true }));
  }
function nativeComposerTrigger() {
    const triggers = nativeComposerTriggers();
    return triggers.find((trigger) => trigger.getAttribute("data-state") === "open")
      ?? triggers[0] ?? null;
  }
// 26.1029 起模型列表由 modelListConfig.options 提供，档位在 powerSelections。
function controllerViewFromModelList(props) {
    const config = props.modelListConfig;
    const options = (Array.isArray(config?.options) ? config.options : [])
      .filter((option) => option && typeof option.id === "string" && typeof option.onSelect === "function");
    if (!options.length) return null;
    const power = Array.isArray(props.powerSelections) ? props.powerSelections : [];
    const selectedPower = props.selectedPowerSelection ?? null;
    const model = String(selectedPower?.model ?? options.find((option) => option.selected)?.id ?? "");
    if (!model) return null;
    const models = options.map((option) => ({
      model: String(option.id),
      displayName: String(option.id),
      supportedReasoningEfforts: power
        .filter((entry) => entry?.model === option.id)
        .map((entry) => ({ reasoningEffort: String(entry.reasoningEffort ?? "") }))
        .filter((entry) => entry.reasoningEffort),
      defaultReasoningEffort: "",
      disabled: Boolean(option.disabled),
    }));
    function onSelectModel(id, reasoningEffort) {
      const slug = String(id ?? "");
      const option = options.find(item => item.id === slug);
      if (!option || option.disabled) return;
      const target = power.find((entry) => entry?.model === slug
        && String(entry.reasoningEffort ?? "") === String(reasoningEffort ?? ""));
      if (target && typeof props.onSelectPower === "function") {
        props.onSelectPower(target);
        return;
      }
      option.onSelect();
    }
    return controllerView({
      models,
      model,
      reasoningEffort: selectedPower?.reasoningEffort ?? null,
      powerSelections: power,
      selectedPowerSelection: selectedPower,
      fallbackPowerSelection: props.fallbackPowerSelection ?? null,
      serviceTierOptions: props.serviceTierOptions,
      selectedServiceTier: props.selectedServiceTier,
      onSelectModel,
      onSelectPower: props.onSelectPower,
      onCommitPower: props.onCommitPower,
      onSelectServiceTier: props.onSelectServiceTier,
    });
  }
function nativeComposerModelController(trigger = nativeComposerTrigger()) {
    codex.report("model-controller",false,"task-controller-unavailable");
    let fiber = codex.currentFiber(trigger);
    let powerController = null;
    for (let depth = 0; fiber && depth < 60; depth += 1, fiber = fiber.return) {
      const props = fiber.memoizedProps;
      if (!props || typeof props !== "object") continue;
      if (props.modelListConfig && Array.isArray(props.modelListConfig.options)) {
        const view = controllerViewFromModelList(props);
        if (view) return view;
      }
      if (
        Array.isArray(props?.powerSelections)
        && typeof props.onCommitPower === "function"
      ) powerController ??= props;
      if (Array.isArray(props?.models) && typeof props.onSelectReasoningEffort === "function") return controllerView(props);
      if (Array.isArray(props?.models) && typeof props.onCommitPower === "function") {
        const power = powerController ?? props;
        return controllerView({
          ...props,
          powerSelections: power.powerSelections ?? props.powerSelections,
          selectedPowerSelection: power.selectedPowerSelection ?? props.selectedPowerSelection,
          fallbackPowerSelection: power.fallbackPowerSelection ?? props.fallbackPowerSelection,
          onSelectPower: power.onSelectPower ?? props.onSelectPower,
          onCommitPower: power.onCommitPower,
        });
      }
      // Chat／Temporary Chat 使用原生模型选择器，不进入任务模型适配。
      if (props?.selectedModel && typeof props.onModelChange === "function") return null;
    }
    return null;
  }
function nativeModelDescriptorForItem(item, observedRaw) {
    const target = comparableModelLabel(observedRaw);
    if (!target) return null;
    let fiber = codex.currentFiber(item);
    for (let depth = 0; fiber && depth < 35; depth += 1, fiber = fiber.return) {
      if (!Array.isArray(fiber.memoizedProps)) continue;
      const matches = fiber.memoizedProps.map((element) => {
        const props = element?.props?.children?.props;
        const slug = String(props?.model ?? element?.key ?? "").trim();
        const displayName = String(props?.displayName ?? "").trim();
        return slug && (
          comparableModelLabel(slug) === target || comparableModelLabel(displayName) === target
        ) ? { slug, displayName } : null;
      }).filter(Boolean);
      if (matches.length === 1) return matches[0];
    }
    return null;
  }
function setReactControlledMenuOpen(element, open) {
    if (!element) return false;
    let fiber = codex.currentFiber(element);
    for (let depth = 0; fiber && depth < 40; depth += 1, fiber = fiber.return) {
      const props = fiber.memoizedProps;
      if (typeof props?.open === "boolean" && props.open !== open && typeof props.onOpenChange === "function") {
        props.onOpenChange(open);
        return true;
      }
    }
    return false;
  }
function invokeNativeMenuItemSelect(item) {
    if (!item) return false;
    let fiber = codex.currentFiber(item);
    for (let depth = 0; fiber && depth < 24; depth += 1, fiber = fiber.return) {
      const onSelect = fiber.memoizedProps?.onSelect;
      if (typeof onSelect !== "function") continue;
      onSelect({ preventDefault() {}, defaultPrevented: false });
      return true;
    }
    return false;
  }
  async function fastIcons(signal) {
    const registry = nativeRegistry ? await nativeRegistry({signal, waitForEntry:true}) : null;
    if (!registry) {codex.report("fast-icons",false,"native-module-registry-unavailable");return null;}
    const definition = name => {
      for (const entry of registry.entries) {
        if (!entry.source.includes(name)) continue;
        const value = Object.values(registry.exports(entry)).find(item => item?.name === name
          && item.canvas?.viewBox && typeof item.body === 'string');
        if (value) return value;
      }
      return null;
    };
    const activeDefinition = definition('bolt-fill-light-16');
    const inactiveDefinition = definition('bolt-light-16');
    if (activeDefinition && inactiveDefinition) {
      codex.report("fast-icons",true,null);
      return {
        active: { markup: activeDefinition.body, viewBox: activeDefinition.canvas.viewBox,
          width: activeDefinition.canvas.width, height: activeDefinition.canvas.height },
        inactive: { markup: inactiveDefinition.body, viewBox: inactiveDefinition.canvas.viewBox,
          width: inactiveDefinition.canvas.width, height: inactiveDefinition.canvas.height },
      };
    }
    // 旧版 Codex 仍以内联路径导出，保留其兼容路径直到该协议不再出现。
    const source = registry.entries.map(entry => entry.source)
      .find(value => /FastModeToggle|fast.mode|fastMode/i.test(value)
        && /M(?:11\.9125 21\.4125|9\.80999 17\.8302)/.test(value));
    const extract = (prefix) => {
      const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const match = String(source ?? '').match(new RegExp(`d:\`(${escaped}[^\`]*)\``));
      return match?.[1] ?? null;
    };
    const active=extract("M11.9125 21.4125"),inactive=extract("M9.80999 17.8302");
    codex.report("fast-icons",Boolean(active && inactive),active && inactive ? null : "icon-resource-contract-changed");
    return active && inactive
      ? {active:{path:active,viewBox:"0 0 24 24",width:24,height:24},inactive:{path:inactive,viewBox:"0 0 20 20",width:20,height:20}}
      : null;
  }
function selfCheck() {
  const trigger=nativeComposerTrigger();
  if (!trigger) {
    const path=codex.route();
    const applicable=Boolean(codex.composer(null,{threadOnly:false})) || path?.startsWith("/local/");
    return {state:applicable ? "unavailable" : path ? "not-applicable" : "unknown",reason:applicable ? "model-trigger-unavailable" : "no-task-composer",checks:[{name:"model-trigger",available:false}]};
  }
  const generic=codex.props(trigger,p=>!!p.selectedModel && typeof p.onModelChange === "function",40);
  if (generic) return {state:"not-applicable",reason:"chat-model-picker"};
  const available=Boolean(nativeComposerModelController());
  return {state:available ? "available" : "unavailable",reason:available ? null : "model-controller-unavailable",
    scopes:[{name:"model-trigger",element:trigger}],checks:[{name:"model-trigger",available:true},{name:"model-controller",available}]};
}
return {selfCheck,fastIcons,trigger:nativeComposerTrigger,triggers:nativeComposerTriggers,read:nativeComposerModelController,descriptor:nativeModelDescriptorForItem,setOpen:setReactControlledMenuOpen,selectItem:invokeNativeMenuItemSelect};
}
