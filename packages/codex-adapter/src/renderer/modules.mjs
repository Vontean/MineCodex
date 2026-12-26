export function codexAppScope(codex, element) {
  for (let fiber=codex.currentFiber(element),depth=0;fiber && depth++<200;fiber=fiber.return) {
    const values=[];
    for (let hook=fiber.memoizedState,count=0;hook && count++<150;hook=hook.next) values.push(hook.memoizedState?.current);
    for (const row of fiber.updateQueue?.memoCache?.data ?? []) values.push(...row);
    const scope=values.find(value=>typeof value?.get==='function' && typeof value.set==='function' && value.scope?.__scopeBrand==='AppScope');
    if (scope) return scope;
  }
  return null;
}

// 只沿原生应用入口链读取模块引用；预加载标签不是完整的模块清单。
export async function findCodexModule(name, {read = null, signal, all = false, waitForEntry = false, via = []} = {}) {
  const links = () => [...document.querySelectorAll('link[rel="modulepreload"],script[src]')]
    .map(node => node.href || node.src).filter(Boolean);
  const entry = url => /\/(?:index|app-(?:main|initial))-[^/]+\.js(?:$|\?)/.test(url);
  let urls=links();
  signal?.throwIfAborted();
  if (waitForEntry && !urls.some(entry)) {
    await new Promise((resolve,reject) => {
      const cleanup=()=>{observer.disconnect();signal?.removeEventListener('abort',abort);};
      const abort=()=>{cleanup();reject(signal.reason);};
      const check=()=>{if(links().some(entry)){cleanup();resolve();}};
      const observer=new MutationObserver(check);
      observer.observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['src','href','rel']});
      signal?.addEventListener('abort',abort,{once:true});
      if(signal?.aborted) abort(); else check();
    });
    urls=links();
  }
  const matches=url=>new URL(url).pathname.split('/').at(-1)?.startsWith(`${name}-`)
    && /\.js(?:$|\?)/.test(url);
  const found=new Set(urls.filter(matches));
  if (found.size && !all) return [...found][0];
  const core=url=>/\/(?:index|app-(?:main|initial|primary|runtime|shared))-[^/]+\.js(?:$|\?)/.test(url)
    || via.some(role=>new URL(url).pathname.split('/').at(-1)?.startsWith(`${role}-`));
  const queue=urls.filter(core).sort((a,b)=>Number(a.includes('/app-shared-'))-Number(b.includes('/app-shared-')));
  const visited=new Set();
  const source=read ?? (async url=>{
    const response=await fetch(url,{signal});
    if(!response.ok) throw new Error('native-module-source-unavailable');
    return response.text();
  });
  while(queue.length) {
    signal?.throwIfAborted();
    const url=queue.shift();
    if(visited.has(url)) continue;
    visited.add(url);
    const text=await source(url);
    signal?.throwIfAborted();
    for(const match of text.matchAll(/["'`](\.\/[\w.-]+\.js)["'`]/g)) {
      const dependency=new URL(match[1],url).href;
      if(matches(dependency)) {found.add(dependency);if(!all)return dependency;}
      if(core(dependency) && !visited.has(dependency))queue.push(dependency);
    }
  }
  return all ? [...found] : null;
}

// 使用原生 lazy import 声明的 CSS 依赖，兼容 Vite 将语义样式名改成纯 hash。
export function codexModuleStyles(source, ownerUrl, moduleUrl) {
  const table=source.match(/\.f=\[([^\]]+)\]/)?.[1];
  if(!table)return [];
  const dependencies=JSON.parse(`[${table}]`);
  for(const match of source.matchAll(/import\(["'`]([^"'`]+)["'`]\)/g)) {
    if(new URL(match[1],ownerUrl).href!==moduleUrl)continue;
    const call=source.slice(match.index,source.indexOf('import.meta.url',match.index));
    const indices=call.match(/__vite__mapDeps\(\[([\d,]+)\]\)/)?.[1];
    if(!indices)return [];
    return [...new Set(indices.split(',').map(Number).map(index=>{
      const file=dependencies[index];
      if(typeof file!=='string')throw new Error('native-module-style-dependency-unavailable');
      return file;
    }).filter(file=>file.endsWith('.css')).map(file=>new URL(file,ownerUrl).href))];
  }
  return [];
}

// rspack 的入口公开原生 require；只读取已注册模块，不重新执行模块工厂。
export async function codexModuleRegistry({read = async url => (await fetch(url)).text(), load = url => import(url), signal, waitForEntry = false} = {}) {
  const scripts=()=>[...document.querySelectorAll('script[src]')];
  const visited=new Set();
  while (true) {
    signal?.throwIfAborted();
    for (const script of scripts()) {
      signal?.throwIfAborted();
      if (visited.has(script.src)) continue;
      visited.add(script.src);
      const url = script.src;
      if (!url) continue;
      const source = await read(url);
      if (!/export\s*\{[^}]*\bas\s+__webpack_require__\b/.test(source)) continue;
      const runtime = (await load(url)).__webpack_require__;
      if (typeof runtime !== 'function' || !runtime.m || !runtime.c) throw new Error('native-module-registry-unavailable');
      const sourceOf = value => {
        try { return Function.prototype.toString.call(value); } catch { return ''; }
      };
      const entries = Object.entries(runtime.m).map(([id, factory]) => ({id, source:sourceOf(factory)}));
      const unique = (values, role) => {
        if (values.length !== 1) throw new Error(`Native module contract changed: ${role}`);
        return values[0];
      };
      const resolvedExports = new Map();
      const exportsOf = entry => {
        if (resolvedExports.has(entry.id)) return resolvedExports.get(entry.id);
        const cached = runtime.c[entry.id];
        if (!cached || cached.error) throw new Error('native-module-not-loaded');
        return cached.exports;
      };
      const module = (predicate, role) => unique(entries.filter(entry => predicate(entry.source, entry)), role);
      const value = (entry, predicate, role) => unique(Object.values(exportsOf(entry)).filter(item => predicate(item, sourceOf(item))), role);
      const binding = (entry, reference) => {
        const [owner, ...properties] = reference.split('.');
        const escaped = owner.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const id = entry.source.match(new RegExp(`(?:^|[^\\w$])${escaped}=[\\w$]+\\("([^"\\n]+)"\\)`))?.[1];
        if (!id) throw new Error('native-module-binding-unavailable');
        let result = exportsOf({id});
        for (const property of properties) result = result?.[property];
        if (result == null) throw new Error('native-module-export-unavailable');
        return result;
      };
      const initialize = async entry => {
        const existing = runtime.c[entry.id];
        if (existing && !existing.error) {
          const exports = existing.exports && typeof existing.exports.then === 'function'
            ? await existing.exports
            : existing.exports;
          resolvedExports.set(entry.id, exports);
          return exports;
        }
        const result = runtime(entry.id);
        if (result && typeof result.then === 'function') await result;
        const cached = runtime.c[entry.id];
        if (!cached || cached.error) throw new Error('native-module-initialization-unavailable');
        const exports = cached.exports && typeof cached.exports.then === 'function'
          ? await cached.exports
          : cached.exports;
        resolvedExports.set(entry.id, exports);
        return exports;
      };
      const lazy = async (entry, name, {initialize = true} = {}) => {
        const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const direct=entry.source.match(new RegExp(`\\{${escaped}:[\\w$]+\\}=await [\\w$]+\\.e\\((\\d+)\\)\\.then\\(\\(\\)=>[\\w$]+\\("([^"\\n]+)"\\)\\)`));
        const match = direct ?? entry.source.match(new RegExp(`[\\w$]+\\.e\\((\\d+)\\)\\.then\\((?:[\\w$]+\\.bind\\([\\w$]+,|\\(\\)=>[\\w$]+\\()"([^"\\n]+)"\\)\\)\\.then\\([\\w$]+=>\\(\\{default:[\\w$]+\\.${escaped}\\}\\)\\)`));
        let id;
        if (match) {
          await runtime.e(Number(match[1]));
          id=match[2];
        } else {
          // Pages 与 KaTeX 使用具名异步导入；依赖列表仍完全来自原生声明。
          const destructured=entry.source.match(new RegExp(`\\{${escaped}:[\\w$]+\\}=await Promise\\.all\\(\\[([^\\]]+)\\]\\)\\.then\\(\\(\\)=>[\\w$]+\\("([^"\\n]+)"\\)\\)`));
          const group=destructured ?? entry.source.match(new RegExp(`Promise\\.all\\(\\[([^\\]]+)\\]\\)\\.then\\((?:[\\w$]+\\.bind\\([\\w$]+,|\\(\\)=>[\\w$]+\\()"([^"\\n]+)"\\)\\)(?:\\)\\.${escaped}\\b|\\.then\\(\\(\\{${escaped}(?=[:,}]))`));
          if(!group || !/^(?:[\w$]+\.e\(\d+\),?)+$/.test(group[1])) throw new Error('native-module-lazy-contract-unavailable');
          await Promise.all([...group[1].matchAll(/\.e\((\d+)\)/g)].map(item=>runtime.e(Number(item[1]))));
          id=group[2];
        }
        if (initialize) {
          const exports = await runtime(id);
          if (exports[name] == null) throw new Error('native-module-lazy-export-unavailable');
          resolvedExports.set(id,exports);
        }
        entries.splice(0,entries.length,...Object.entries(runtime.m).map(([id,factory])=>({id,source:sourceOf(factory)})));
        return {id, source:sourceOf(runtime.m[id])};
      };
      return {entries, module, value, binding, initialize, lazy, exports:exportsOf, sourceOf};
    }
    if (!waitForEntry || scripts().some(script=>/\/(?:index|app-(?:main|initial))-[^/]+\.js(?:$|\?)/.test(script.src))) return null;
    // HTML 仍在逐个挂载入口脚本时，首个 chunk 不一定拥有注册表。
    await new Promise((resolve,reject)=>{
      const cleanup=()=>{observer.disconnect();signal?.removeEventListener('abort',abort);};
      const abort=()=>{cleanup();reject(signal.reason);};
      const check=()=>{if(scripts().some(script=>!visited.has(script.src))){cleanup();resolve();}};
      const observer=new MutationObserver(check);
      observer.observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});
      signal?.addEventListener('abort',abort,{once:true});
      if(signal?.aborted)abort();else check();
    });
  }
}
