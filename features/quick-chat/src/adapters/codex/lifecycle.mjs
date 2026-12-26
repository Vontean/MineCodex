// 从原生“丢弃 Quick Chat”动作中仅取关闭；不调用会话销毁，保留后台生成。
export function quickChatLifecycleActions(source) {
  const match = source.match(/let ([\w$]+)=([\w$]+)\.get\(([\w$]+)\);([\w$]+)\(\2\),\2\.set\(\3,null\),\1!=null&&\(([\w$]+)\(\2,\{draftKey:\1\.conversationId,content:null\}\),([\w$]+)\(\2,\1\.conversationId,[`"'][`"']\),\2\.set\(([\w$]+),\1\.conversationId,\[\]\)/);
  if (!match) throw new Error('quick-chat-close-contract-unavailable');
  const exports = source.slice(source.lastIndexOf('export{'));
  const exported = local => {
    const escaped = local.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    const name = exports.match(new RegExp(`(?:\\{|,)${escaped} as ([\\w$]+)(?:,|\\})`))?.[1];
    if (!name) throw new Error('quick-chat-close-export-unavailable');
    return name;
  };
  const roles = {session:exported(match[3]),close:exported(match[4])};
  const mode = source.match(/([\w$]+)=[\w$]+\([\w$]+,\(\{get:[\w$]+\}\)=>\{[\s\S]{0,700}?conversationDetailMode[\s\S]{0,700}?[`"']STEPS_PROSE[`"'][^{}]*\?[`"']work[`"']:[`"']codex[`"']/)?.[1];
  if (mode) roles.mode=exported(mode);
  return roles;
}
