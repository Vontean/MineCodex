// 只在宿主窗口解析本地项目。项目路径与会话标题不发给 MCP iframe。
export function promptProjects(codex) {
  const anchor = document.querySelector('[data-app-action-sidebar-project-row], [data-app-action-sidebar-thread-id]');
  const projects = codex.props(anchor, p => p.projectByKey instanceof Map)?.projectByKey;
  const threads = codex.props(anchor, p => Array.isArray(p.threads))?.threads ?? [];
  const byKey = new Map(threads.filter(t => t.kind === 'local').map(t => [t.key,t]));
  const labels = new Map([...document.querySelectorAll('[data-app-action-sidebar-thread-id]')]
    .map(row => [row.dataset.appActionSidebarThreadId,row.dataset.appActionSidebarThreadTitle]));
  const result = [];
  for (const {source,group} of projects?.values() ?? []) {
    if (source !== 'codex' || group?.projectKind !== 'local' || !group.projectId) continue;
    const sessions = [];
    for (const key of group.threadKeys) {
      const thread = byKey.get(key);
      if (!thread || key !== 'local:' + thread.threadId) continue;
      const date = thread.summary?.createdAt;
      const title = labels.get(key) || thread.summary?.title ||
        (date ? new Date(date).toLocaleString() : thread.threadId);
      sessions.push({threadId:thread.threadId,title});
    }
    result.push({id:group.projectId,label:group.label,path:group.path,sessions});
  }
  return result;
}

// 单独跳到首页会沿用 Work 或 Chat 模式。由原生新建动作同时切换模式并分配草稿。
export async function resolveNewSession(codex, signal) {
  const registry = await codexModuleRegistry({signal});
  const entry = registry.module(source => source.includes('focusComposerNonce') &&
    source.includes('unless-recording') && source.includes('prefillComposerMode'), 'New conversation');
  const {startNewConversation} = registry.exports(entry);
  const scope = codexAppScope(codex, codex.rail());
  if (!scope || typeof startNewConversation !== 'function') throw new Error('New session unavailable');
  return draft => startNewConversation(scope, draft);
}
