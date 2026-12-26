import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {installPromptInsertion} from '../src/adapters/codex/insertion.mjs';
import {assertPromptsRequest} from '../src/adapters/codex/requests.mjs';

function fixture() {
  const listeners = new Map(), calls = [], owner = {}, otherWindow = {};
  let focused = true, location = {path:'/mcp-app/prompts',key:'one'}, subscribed;
  const makeComposer = (id='one') => ({editable:{isConnected:true,closest:()=>null},threadId:id,root:{getAttribute:()=> 'thread'}});
  let composer=null,selected='one',projectId='project',nonce;
  const document = {hasFocus:()=>focused,documentElement:{},addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener(){}};
  const window = {addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener(){}};
  const navigation = {draftNonce:()=>nonce,location:()=>location,subscribe:fn=>{subscribed=fn;return ()=>{};},navigate:async (path,draft)=>{
    calls.push(['navigate',path]);location={path,key:'restored'};nonce=draft?.focusComposerNonce;composer=makeComposer(selected);subscribed?.(location);
  }};
  const codex = {navigation:()=>navigation,composer:()=>composer,props:(_,test)=>test({selectedProject:{type:'local',projectId}}),
    mcpAppSource:source=>source === owner ? {connected:()=>true} : null};
  let beforeRead = async()=>{}, lastResults;
  const api = async (route) => {await beforeRead(route);calls.push(['api',route]);return {prompts:[{id:'saved',body:'Body'}]};};
  const install = vm.runInNewContext(`(${installPromptInsertion.toString()})`,{window,document,AbortController,setTimeout,clearTimeout,console});
  const controller = new AbortController();
  install(controller.signal,{codex,api,resolveSession:async()=>draft=>{
    calls.push(['start',draft.codexAppMode,draft.freshDraft]);
    return navigation.navigate('/',draft);
  },projects:()=>[{id:'project',sessions:[{threadId:'one'}]}],choose:async()=>selected==='cancel'?null:{projectId:'project',threadId:selected},insertText:(body,editable)=>calls.push(['insert',body,editable])});

  const send = async (source=owner, expiresAt) => {
    const results=[];lastResults=results;await listeners.get('message')({source,data:{type:'minecodex:insert-prompt',promptId:'saved',supportsPicker:true,expiresAt},ports:[{postMessage:data=>{if(!data.selecting)results.push(data)},close(){}}]});return results;
  };
  return {calls,send,owner,otherWindow,controller,results:()=>lastResults,
    focus:value=>{focused=value;listeners.get('blur')?.();},read:fn=>{beforeRead=fn;},
    select:id=>{selected=id;},wrongProject:()=>{projectId='other';},
    route:path=>{location={path,key:'changed'};subscribed?.(location);}};
}
test('only the owned source window can insert, and usage follows synchronous insertion',async()=>{
  const f=fixture();assert.deepEqual(await f.send(f.otherWindow),[]);assert.equal(f.calls.length,0);
  assert.equal((await f.send())[0].ok,true);
  assert.deepEqual(f.calls.map(call=>call.slice(0,2)),[['api','/api/state'],['navigate','/local/one'],['insert','Body'],['api','/api/prompts/saved/use']]);
});
test('new project session requires its own navigation nonce and cancel does not read the prompt',async()=>{
  const f=fixture();f.select(null);assert.equal((await f.send())[0].ok,true);
  assert.deepEqual(f.calls.find(call=>call[0]==='start'),['start','codex',true]);
  assert.equal(f.calls.find(call=>call[0]==='navigate')[1],'/');
  const cancelled=fixture();cancelled.select('cancel');
  assert.equal((await cancelled.send())[0].cancelled,true);
  assert.deepEqual(cancelled.calls,[]);
});
test('window blur and user navigation cancel while the prompt is loading',async()=>{
  for (const change of [f=>f.focus(false),f=>f.route('/thread/other')]) {
    const f=fixture();f.read(async route=>{if(route==='/api/state')change(f);});
    assert.equal((await f.send())[0].error,'Input changed before insertion');
    assert.equal(f.calls.some(call=>call[0]==='insert'),false);
    assert.equal(f.calls.some(call=>call[1]?.endsWith('/use')),false);
  }
});
test('removed global insertion endpoints cannot enqueue or claim cross-window work',()=>{
  for (const route of ['/api/insertions','/api/insertions/claim','/api/insertions/result']) assert.throws(()=>assertPromptsRequest(route,'POST'));
});

test('a session outside the selected project and expired requests cannot insert',async()=>{
  const f=fixture();f.select('missing');assert.equal((await f.send())[0].error,'Input changed before insertion');
  assert.deepEqual(f.calls,[]);
  const expired=fixture();assert.equal((await expired.send(expired.owner,0))[0].error,'Input changed before insertion');
  assert.equal(expired.calls.some(call=>call[0]==='insert'),false);
});

test('successful insertion is acknowledged before a slow usage write',async()=>{
  const f=fixture();let release;
  f.read(route=>route.endsWith('/use') ? new Promise(resolve=>{release=resolve;}) : Promise.resolve());
  const pending=f.send();await new Promise(resolve=>setImmediate(resolve));
  assert.equal(f.results()[0].ok,true);assert.equal(f.calls.some(call=>call[0]==='insert'),true);
  release();await pending;
});

test('only a matching project draft can receive text even when routing succeeds',async()=>{
  const f=fixture();
  f.select(null);
  f.wrongProject();
  const pending=f.send();
  await new Promise(resolve=>setImmediate(resolve));
  f.controller.abort();
  await pending;
  assert.equal(f.calls.some(call=>call[0]==='insert'),false);
  assert.equal(f.calls.some(call=>call[1]?.endsWith('/use')),false);
});
