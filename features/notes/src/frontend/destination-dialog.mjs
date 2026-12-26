export function choosePromptDestination(projects, ui, signal) {
  const zh = document.documentElement.lang.startsWith('zh');
  const dialog = document.createElement('dialog');
  dialog.dataset.mcxPromptDestination = '';
  dialog.style.cssText = 'margin:auto;width:min(420px,calc(100vw - 32px));max-height:80vh;overflow:auto';
  const title = zh ? '使用提示词' : 'Use prompt';
  dialog.setAttribute('aria-label', title);
  ui.heading(dialog,{title,closeLabel:zh?'关闭':'Close',onClose:()=>dialog.close()});
  const project = document.createElement('select');
  project.setAttribute('aria-label',zh?'项目':'Project');
  project.className = 'w-full rounded-lg border border-default bg-surface px-3 py-2 text-sm';
  project.add(new Option(zh?'选择项目':'Select a project',''));
  for (const item of projects) {
    const shared = projects.some(p => p !== item && p.label === item.label);
    project.add(new Option(shared ? item.path : item.label,item.id));
  }
  const list = document.createElement('div');
  list.className = 'mt-3 flex flex-col gap-1';
  let selection = null;
  function row(label,target) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'w-full truncate rounded-lg px-3 py-2 text-left text-sm hover:bg-primary-ghost-hover focus-visible:ring-2 cursor-interaction';
    button.textContent = label;
    button.onclick = () => {selection=target;dialog.close();};
    list.append(button);
  }
  project.onchange = () => {
    list.replaceChildren();
    const item = projects.find(p => p.id === project.value);
    if (!item) return;
    row(zh?'新建会话':'New session',{projectId:item.id,threadId:null});
    if (!item.sessions.length) return;
    const heading = document.createElement('div');
    heading.className = 'px-3 pt-2 text-xs text-secondary';
    heading.textContent = zh?'已有会话':'Existing sessions';
    list.append(heading);
    for (const session of item.sessions) row(session.title,{projectId:item.id,threadId:session.threadId});
  };
  dialog.append(project,list);
  document.body.append(dialog);
  dialog.showModal();
  project.focus();
  return new Promise(resolve => {
    const cancel = () => dialog.close();
    signal.addEventListener('abort',cancel,{once:true});
    dialog.onclose = () => {
      signal.removeEventListener('abort',cancel);
      dialog.remove();
      resolve(selection);
    };
  });
}
