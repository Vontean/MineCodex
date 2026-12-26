// 路由跳转会卸载发起请求的 iframe。目标由宿主选择，跳转后只接受该项目草稿或指定会话。
export function installPromptInsertion(signal, {codex, api, insertText, projects, choose, resolveSession, notifyFailure, connectWebview}) {
  let busy = false;
  const changed = 'Input changed before insertion';
  async function receive(event,guest) {
    const data = event.data, port = event.ports?.[0];
    if (data?.type !== 'minecodex:insert-prompt' || typeof data.promptId !== 'string' || !port) return;
    const source = guest ?? codex.mcpAppSource(event.source,{server:'minecodex',pluginId:'minecodex@minecodex-local',resourceUri:/^ui:\/\/minecodex\/(?:\d+\.\d+\.\d+\/)?prompts\.html$/});
    if (!source) return;
    const navigation = codex.navigation();
    if (signal.aborted || busy || !navigation || (!document.hasFocus() && !guest?.focused) || data.expiresAt <= Date.now()) {
      port.postMessage({error:changed}); port.close(); return;
    }
    busy = true;
    const life = new AbortController();
    const cancel = () => life.abort();
    signal.addEventListener('abort',cancel,{once:true});
    window.addEventListener('blur',()=>{if (!document.hasFocus()) cancel();},{signal:life.signal});
    let expected = navigation.location(), destination = null, nonce, timer;
    const unsubscribe = navigation.subscribe(location => {
      if ((destination && location.path === destination) || (nonce && location.path === '/' && navigation.draftNonce() === nonce)) {expected=location;destination=null;}
      else if (location.key !== expected.key) cancel();
    });
    const check = () => {
      if (life.signal.aborted || !document.hasFocus() || navigation.location().key !== expected.key) throw new Error(changed);
    };
    try {
      const options = projects();
      if (!options.length) throw new Error('Open the project sidebar to choose a local project');
      // 旧版插件页只等待 4.5 秒。由宿主接手选择后立即回应，调用次数仍只在填入成功后更新。
      if (!data.supportsPicker) port.postMessage({ok:true});
      else port.postMessage({selecting:true});
      const target = await choose(options,life.signal);
      if (!target) {if (data.supportsPicker) port.postMessage({cancelled:true});return;}
      check();
      if (!source.connected()) throw new Error(changed);
      const {projectId,threadId} = target;
      const project = projects().find(p => p.id === projectId);
      if (!project || (threadId && !project.sessions.some(t => t.threadId === threadId))) throw new Error(changed);
      const state = await api('/api/state');
      const prompt = state.prompts.find(item => item.id === data.promptId);
      if (!prompt) throw new Error('Prompt was not found');
      const start = threadId ? null : await resolveSession(life.signal);
      check();
      if (!source.connected()) throw new Error(changed);
      nonce = threadId ? null : Date.now();
      const path = threadId ? '/local/' + threadId : '/';
      const draft = threadId ? undefined : {codexAppMode:'codex',freshDraft:true,project:{type:'local',projectId},prefillLocalExecution:true,prefillComposerMode:'local',focusComposerNonce:nonce};
      destination = path;
      const timeout = new Promise((_,reject) => {
        timer = setTimeout(cancel,6000);
        life.signal.addEventListener('abort',()=>reject(new Error(changed)),{once:true});
      });
      await Promise.race([threadId ? navigation.navigate(path) : start(draft),timeout]);
      const find = () => {
        check();
        if (destination) return null;
        if (navigation.location().path !== path) throw new Error(changed);
        const composer = codex.composer(null,{threadOnly:false});
        if (!composer || composer.editable.closest('[data-floating-chat-surface],[data-right-panel-composer-overlay-content]')) return null;
        if (threadId) return composer.threadId === threadId ? composer.editable : null;
        return !composer.threadId && navigation.draftNonce() === nonce &&
          codex.props(composer.editable,p=>p.selectedProject?.type==='local' && p.selectedProject.projectId===projectId)
          ? composer.editable : null;
      };
      let editable;
      while (!(editable=find())) await Promise.race([new Promise(resolve=>setTimeout(resolve,50)),timeout]);
      insertText(prompt.body,editable);
      if (data.supportsPicker) port.postMessage({ok:true});
      try {await api('/api/prompts/'+encodeURIComponent(prompt.id)+'/use',{method:'POST',body:{action:'insert',success:true}});}
      catch (error) {console.warn('[Prompts] Usage could not be saved',error);}
    } catch (error) {
      if (!signal.aborted && document.hasFocus()) notifyFailure?.();
      port.postMessage({error:error.message});
    } finally {
      clearTimeout(timer);unsubscribe();signal.removeEventListener('abort',cancel);cancel();port.close();busy=false;
    }
  }
  window.addEventListener('message',receive,{signal});
  connectWebview?.(signal,codex,receive);
}
