# Quick Chat

## 接入与生命周期

依据 macOS Codex 26.1218.42203（47485）的安装资源与实际浮窗。入口使用共享 codexModuleRegistry，从已组合的命令目录识别官方 quickChat，保留旧 ESM 入口。按能力标记、调用关系与导出表定位原生操作，不依赖压缩名称。图标来自 QuickChatWindow 的懒加载模块。

- shortcut.mjs 使用当前窗口的 AppScope，优先恢复已有浮窗。侧栏入口由 sidebar Adapter 与前端独立维护，侧栏卸载不影响键盘操作。
- renderer.mjs 以 onMinimize 和原生 presentation 识别浮窗。独立会话关闭前比对 session ID，只调用关闭动作，禁止调用 discard 或重置附件。缺少契约时不伪造关闭。
- MCP 页面内的 contentChat 与独立 Quick Chat 的会话身份不同。只有页面内浮动的 region 可使用本地隐藏标记，停靠面板不接入。恢复、路由切换和卸载时解除标记。
- 前端只挂载关闭按钮，释放失效按钮和观察器。不监听提交事件，不重建历史菜单。

## 验证

已在此构建验证独立横条的关闭命中、关闭后移除，以及 Prompt 页浮层关闭和合成快捷键恢复。未发送真实消息，未覆盖 Windows 物理按键。回归运行 `node --test features/quick-chat/test/*.test.mjs`。
