// 稳定 feature ID 对应功能说明；演示资源与实时状态分开维护。
const content = {
  'model-slider': [
    ['输入框的模型选择区域。', '模型较多时，逐个查找常用模型费时。', '输入模型名或提供商搜索，点星标收藏。思考强度沿用原生选项。'],
    ['The model selector beside the composer.', 'Long model lists make favorites hard to find.', 'Search by model or provider and click the star to save a favorite. Choose a native reasoning level.']],
  notes: [
    ['Prompt 页面和输入框旁的书本按钮。', '常用提示词需要在不同项目间反复复制。', '点书本按钮，按分类填入当前输入框。也可以在 Prompt 页点 Use，选项目，再选新会话或已有会话。填入后由你发送。'],
    ['The Prompt page and the book icon beside the composer.', 'Copying prompts between projects takes extra steps.', 'Use the book icon to insert a prompt here. On the Prompt page, click Use, choose a project, then pick a new or existing chat. You decide when to send.']],
  'session-status': [
    ['当前会话输入框下方。', '会话用量与生成速度不容易集中查看。', '查看当前会话的用量、上下文和生成指标；可用项目取决于会话与提供方。'],
    ['Below the composer in the current chat.', 'Usage and generation metrics are spread across the interface.', 'Read session usage, context and generation metrics when supported by the session and provider.']],
  'markdown-reading': [
    ['Codex 的 Markdown 文件预览。', '长文阅读、脚注跳转和表格查看不够方便。', '在文件预览中阅读增强排版，使用目录、脚注和表格操作。'],
    ['Markdown file previews in Codex.', 'Long documents, footnotes and tables take extra effort to read.', 'Read enhanced formatting and use the outline, footnote navigation and table actions.']],
  'mermaid-diagrams': [
    ['Markdown 文件预览中的 Mermaid 图表。', '复杂图表的布局、关系和数据细节不易阅读。', '默认增强图表排版，支持缩放和 PNG 下载；关闭后使用 Codex 原生图表。'],
    ['Mermaid diagrams in Markdown file previews.', 'Complex layouts, relationships and data details can be hard to read.', 'Enhanced layouts, zoom and PNG download are enabled by default. Turn it off to use native Codex diagrams.']],
  'file-navigation': [
    ['Codex 文件预览上方的路径区域。', '浏览相邻目录和文件需要额外跳转。', '点击路径展开分列目录，逐级浏览并打开另一个文件。'],
    ['The path above a file preview in Codex.', 'Browsing nearby files and folders takes extra navigation.', 'Open the path to browse cascading folder columns and choose another file.']],
  'files-auto-refresh': [
    ['Codex Side Panel 的 Files 目录列表。', 'Agent 改变项目文件后，需要反复收起、展开才能看到新列表。', '保持 Files 打开，自动同步根目录和已展开目录；保留当前文件与浏览位置。'],
    ['The Files tree in the Codex side panel.', 'File changes can require collapsing and reopening the tree.', 'Keep Files open to refresh the root and expanded folders while preserving the current file and browsing position.']],
  images: [
    ['Space → Image Gen。', '回看生成图时，很难找到当时的提示词。', '打开本机生成的图片，查看大图和可追溯的提示词。'],
    ['Space → Image Gen.', 'Finding the original prompt for a generated image takes time.', 'Open a locally generated image to see it at full size and read its prompt when available.']],
  sites: [
    ['Space → Sites 或独立的 Sites 页面。', '本地项目和常用网址分散在不同位置。', '点击 Add site，在 Project 中选择本地站点，或切到 Custom 填写网址和名称。'],
    ['Space → Sites or the standalone Sites page.', 'Project sites and saved links are scattered.', 'Click Add site. Select local sites under Project, or choose Custom to enter a URL and name.']],
  'quick-chat': [
    ['侧栏的 Quick Chat 入口和原生浮窗。', '临时提问后想收起浮窗，稍后继续。', '从侧栏或按 ⌘⌥N（Windows 用 Ctrl+Alt+N）打开或恢复。点 × 关闭，草稿保留。'],
    ['Quick Chat in the sidebar and its floating window.', 'You want to put a quick question aside and return to it later.', 'Open or restore it from the sidebar or press ⌘⌥N (Ctrl+Alt+N on Windows). Click × to close and keep your draft.']],
  'sidebar-focus': [
    ['侧栏顶部，Activity 和搜索之间。', '分组展开太多时，当前任务容易被淹没。', '点聚焦按钮收起其他分支。切换任务时自动跟随，再点一次恢复布局。'],
    ['Between Activity and Search at the top of the sidebar.', 'Expanded groups make the current task hard to spot.', 'Click Focus to collapse unrelated branches. Focus follows you as you switch tasks. Click again to restore the layout.']],

};
export function previewContent(id, locale) {
  return content[id]?.[locale === 'zh-CN' ? 0 : 1] ?? (locale === 'zh-CN'
    ? ['Codex 中对应功能的位置。', '请参考功能说明。', '效果取决于当前版本与适用页面。']
    : ['The feature’s location in Codex.', 'Refer to the feature description.', 'Availability depends on the version and current page.']);
}
