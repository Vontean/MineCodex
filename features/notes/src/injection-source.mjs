import {codexModuleRegistry, codexAppScope} from '../../../packages/codex-adapter/src/renderer/modules.mjs';
import {connectPromptWebview} from './adapters/codex/webview.mjs';
import {readFile} from 'node:fs/promises';
import {installPromptInsertion} from './adapters/codex/insertion.mjs';
import {promptProjects, resolveNewSession} from './adapters/codex/destinations.mjs';
import {choosePromptDestination} from './frontend/destination-dialog.mjs';
export async function createPageScriptSource() {
  const functions = [codexModuleRegistry,codexAppScope,resolveNewSession,connectPromptWebview,installPromptInsertion,promptProjects,choosePromptDestination];
  return functions.map(fn=>fn.toString()).join('\n')+'\n'+await readFile(new URL('./frontend/entry.mjs',import.meta.url),'utf8');
}
