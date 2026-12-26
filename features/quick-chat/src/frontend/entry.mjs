const native = createQuickChatAdapter(config.codex);
const shortcut = installQuickChatShortcut(signal, config.codex, null, native.restore);
const sidebar = installQuickChatSidebar(signal, config, shortcut);
const controls = new Map();
const style = document.createElement('style');
style.textContent = `
  [data-mcx-chat-dismissed]{display:none!important}
  [data-floating-chat-surface] .absolute:has(>[data-mcx-quick-chat-close]) {
    display:flex; gap:4px; opacity:1!important; pointer-events:auto!important;
  }
`;
document.head.append(style);
function sync() {
  if (signal.aborted) return;
  shortcut.sync();
  const anchors = native.surfaces().filter(item => item.dismiss || shortcut.canClose());
  for (const [anchor, button] of controls) {
    if (anchors.some(item => item.minimize === anchor) && button.nextElementSibling === anchor) continue;
    button.remove();
    controls.delete(anchor);
  }
  for (const {surface, minimize} of anchors) {
    if (controls.has(minimize)) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = minimize.className;
    button.setAttribute('data-mcx-quick-chat-close','');
    const label = document.documentElement.lang.startsWith('zh') ? '关闭快捷聊天' : 'Close Quick Chat';
    button.setAttribute('aria-label',label);
    button.setAttribute('data-minecodex-tooltip',label);
    button.innerHTML = config.resources.close;
    const icon = button.querySelector('svg');
    icon.setAttribute('width','16');
    icon.setAttribute('height','16');
    icon.setAttribute('aria-hidden','true');
    button.onpointerdown = event => { event.preventDefault(); event.stopPropagation(); };
    button.onclick = event => {
      event.stopPropagation();
      const current = native.read(surface);
      if (current?.minimize !== minimize) return;
      if (current.dismiss) return current.dismiss();
      if (!shortcut.close(surface,current.sessionId))
        config.codex.report('quick-chat-close',false,'quick-chat-close-action-unavailable');
    };
    minimize.before(button);
    controls.set(minimize,button);
  }
}
const observer = new MutationObserver(sync);
observer.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-hidden','inert','hidden']});
sync();
void shortcut.ready.then(sync);
config.registerSelfCheck?.(() => {
  const anchors = native.surfaces(), entry = sidebar.status();
  const available = anchors.every(item => controls.get(item.minimize)?.isConnected) && (!entry.applicable || entry.available);
  return {state:!anchors.length && !entry.applicable ? 'not-applicable' : available ? 'available' : 'unavailable',
    reason:available ? null : 'quick-chat-controls-unavailable',
    scopes:anchors.map(item=>({name:'quick-chat',element:item.surface}))};
});
return () => {
  observer.disconnect();
  native.restore(false);
  style.remove();
  shortcut.dispose();
  sidebar.dispose();
  for (const button of controls.values()) button.remove();
  controls.clear();
};
