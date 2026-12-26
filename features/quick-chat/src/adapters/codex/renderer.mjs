export function createQuickChatAdapter(codex) {
  let dismissed;
  function pageFrame(surface) {
    if (!codex.route?.()?.startsWith('/mcp-app/')) return null;
    const props = codex.props(surface,p=>p.contentChat && typeof p.onMinimizedChange === 'function');
    return props && !props.inPane && !props.isHidden ? surface.closest('section[role=region]') : null;
  }
  function restore(focus=true) {
    if (!dismissed) return false;
    const {frame,route} = dismissed;
    frame.removeAttribute('data-mcx-chat-dismissed');
    dismissed = null;
    if (route !== codex.route() || !frame.isConnected) return false;
    if (focus) frame.querySelector('[contenteditable=true]')?.focus({preventScroll:true});
    return true;
  }
  function read(surface) {
    if (!surface.isConnected || surface.closest('[hidden],[inert],[aria-hidden=true]')) return null;
    const frame = pageFrame(surface);
    const session = codex.props(surface, p => p.session?.conversationId)?.session;
    if (!frame && (!session || !codex.props(surface, p => typeof p.onPresentationChange === "function"))) return null;
    const minimize = [...surface.querySelectorAll("button")].find(button =>
      button.checkVisibility({visibilityProperty:true}) &&
      codex.props(button, p => typeof p.onMinimize === "function", 5));
    if (!minimize) return null;
    // 插件页的输入条属于页面本身，独立 Quick Chat 的关闭动作会操作另一个会话。
    const dismiss = frame ? () => {
      dismissed = {frame,route:codex.route()};
      frame.setAttribute('data-mcx-chat-dismissed','');
    } : null;
    return {surface, minimize, sessionId:session?.conversationId, dismiss};
  }
  function surfaces() {
    if (dismissed && (dismissed.route !== codex.route() || !dismissed.frame.isConnected)) restore();
    return [...document.querySelectorAll('[data-floating-chat-surface]')].map(read).filter(Boolean);
  }
  return {read, surfaces, restore};
}
