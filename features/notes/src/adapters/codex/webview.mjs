// 3.0 的 window.top 是 MCP WebView。这里只收本插件页面的 ID，不把项目或草稿送入访客页。
export function connectPromptWebview(signal,codex,receive) {
  function listen() {
    window.__mcxStopPicker?.();
    return new Promise(resolve => {
      const stop = data => {
        removeEventListener('message',message);
        delete window.__mcxStopPicker;
        resolve(data);
      };
      function message(event) {
        const frame = document.querySelector('iframe');
        const data = event.data;
        if (!frame || event.source !== frame.contentWindow || event.origin !== location.origin ||
            data?.type !== 'minecodex:insert-prompt' || !event.ports[0] ||
            !frame.contentDocument?.querySelector('[data-minecodex-quick-prompts=page]') ||
            !/^[a-zA-Z0-9-]+$/.test(data.promptId) || !(data.expiresAt > Date.now())) return;
        const port = event.ports[0];
        window.__mcxPickerResult = result => {port.postMessage(result);port.close();delete window.__mcxPickerResult;};
        if (data.supportsPicker) port.postMessage({selecting:true});
        stop({type:data.type,promptId:data.promptId,expiresAt:data.expiresAt,supportsPicker:Boolean(data.supportsPicker),focused:document.hasFocus()});
      }
      window.__mcxStopPicker = () => stop(null);
      addEventListener('message',message);
    });
  }
  function current() {
    const surfaces = [...document.querySelectorAll('[data-mcp-extension-surface] [data-mcp-app-expanded]')];
    if (!surfaces.length) return;
    const views = [...document.querySelectorAll('[data-mcp-app-frame] webview')];
    for (const surface of surfaces) {
      const view = codex.props(surface,p=>p.view?.resourceUri)?.view;
      if (view?.server !== 'minecodex' || view.pluginId !== 'minecodex@minecodex-local' ||
        !/^ui:\/\/minecodex\/(?:\d+\.\d+\.\d+\/)?prompts\.html$/.test(view.resourceUri)) continue;
      const box = surface.getBoundingClientRect();
      const matches = views.filter(guest => {
        if (!guest.checkVisibility() || !box.width || guest.title !== view.title || !guest.src.startsWith('https://')) return false;
        const bounds = guest.getBoundingClientRect();
        return new URL(guest.src).origin === guest.parentElement.dataset.mcpAppOriginGenerated &&
          ['left','top','width','height'].every(k=>Math.abs(box[k]-bounds[k])<2);
      });
      if (matches.length === 1) return matches[0];
    }
  }
  let active;
  async function bind(guest) {
    const connected = () => !signal.aborted && guest === active && guest === current();
    try {
      while (connected()) {
        const data = await guest.executeJavaScript('('+listen.toString()+')()');
        if (!data || !connected()) break;
        const port = {
          postMessage(result) {
            if (result.selecting || !connected()) return;
            void guest.executeJavaScript('window.__mcxPickerResult?.('+JSON.stringify(result)+')').catch(()=>{});
          },
          close() {},
        };
        await receive({data,ports:[port]},{connected,focused:data.focused});
      }
    } catch { if (connected()) codex.report('prompt-webview',false,'prompt-webview-unavailable'); }
  }
  function release() {
    if (!active) return;
    active.removeEventListener('dom-ready',ready);
    if (active.isConnected) void active.executeJavaScript('window.__mcxStopPicker?.();window.__mcxPickerResult?.({cancelled:true})').catch(()=>{});
    active = null;
  }
  function ready() { if (active) void bind(active); }
  function sync() {
    const guest=current();
    if (guest === active) return;
    release();
    if (!guest) return;
    active=guest;
    guest.addEventListener('dom-ready',ready);
    ready();
  }
  const observer=new MutationObserver(sync);
  observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['data-mcp-app-expanded','src','title']});
  signal.addEventListener('abort',()=>{observer.disconnect();release();},{once:true});
  sync();
}
