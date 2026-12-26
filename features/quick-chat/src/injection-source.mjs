import {loadRspackQuickChatBindings,loadRspackQuickChatIcon} from "./adapters/codex/rspack.mjs";
import { codexAppScope, findCodexModule, codexModuleRegistry } from '../../../packages/codex-adapter/src/renderer/modules.mjs';
import {quickChatLifecycleActions} from "./adapters/codex/lifecycle.mjs";
import { readFile } from "node:fs/promises";
import { createQuickChatAdapter } from "./adapters/codex/renderer.mjs";
import { quickChatOpenExport, quickChatLifecycleExports, quickChatNativeCommand, installQuickChatShortcut } from "./adapters/codex/shortcut.mjs";
import { createQuickChatSidebarAdapter, loadQuickChatSidebarIcon } from "./adapters/codex/sidebar.mjs";
import { installQuickChatSidebar } from "./frontend/sidebar.mjs";
export async function createPageScriptSource() {
  const source = await readFile(new URL("./frontend/entry.mjs", import.meta.url), "utf8");
  const functions = [findCodexModule, codexModuleRegistry, loadRspackQuickChatBindings, loadRspackQuickChatIcon, loadQuickChatSidebarIcon, createQuickChatSidebarAdapter, installQuickChatSidebar,
    quickChatLifecycleActions, codexAppScope, quickChatOpenExport, quickChatLifecycleExports, quickChatNativeCommand, installQuickChatShortcut, createQuickChatAdapter];
  return functions.map(fn => `const ${fn.name}=${fn.toString()};`).join('\n') + '\n' + source;
}
