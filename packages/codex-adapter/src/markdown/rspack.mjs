// Markdown 共用原生角色；只沿已注册模块与原生 lazy 声明绑定依赖。
export async function loadRspackMarkdownToc(registry) {
  // 工厂已注册不等于依赖已初始化；并行加载的阅读与图表增强共用原生 import 完成点。
  const page=registry.module(source=>source.includes(').PageEditorContent')||/\{PageEditorContent:[\w$]+\}=await Promise\.all/.test(source),'Pages content loader');
  await registry.lazy(page,'PageEditorContent');
  const owner=registry.module(source=>source.includes('data-heading-preview')&&(source.includes('page-table-of-contents')||source.includes('data-page-outline')),'Pages table of contents');
  const body=marker=>{
    const at=owner.source.indexOf(marker),start=owner.source.lastIndexOf('function ',at);
    const end=owner.source.indexOf('}function ',at);
    if(at<0||start<0)throw new Error('native-page-toc-component-unavailable');
    return owner.source.slice(start,end<0?owner.source.length:end+1);
  };
  const requireMatch=(source,pattern)=>{
    const match=source.match(pattern);
    if(!match)throw new Error('native-page-toc-contract-changed');
    return match[1];
  };
  const rail=body('"data-floating-navigation-rail-list"'),list=body('"data-heading-preview"');
  const React=registry.binding(owner,requireMatch(rail,/\(0,([\w$]+)\.useState\)/));
  const roots=[...new Set(registry.entries.filter(entry=>/\.createRoot=/.test(entry.source)).map(entry=>registry.exports(entry)).filter(value=>typeof value.createRoot==='function'))];
  if(roots.length!==1)throw new Error('native-markdown-react-root-unavailable');
  const marker=requireMatch(rail,/\.jsx\)\(([\w$]+\.[\w$]+),\{hierarchyLevel:/);
  const indent=requireMatch(list,/"block",([\w$]+)\[e\.level\]/);
  const array=requireMatch(owner.source,new RegExp(`(?:^|[^\\w$])${indent}=(\\[[^\\]]+\\])`));
  if(!/^\[(?:void 0|"ms-\d+"|,)+\]$/.test(array))throw new Error('native-page-toc-indent-unavailable');
  const indentation=array.slice(1,-1).split(',').map(value=>value==='void 0'?'':value.slice(1,-1));
  const shared={React,ReactDOM:roots[0],Marker:registry.binding(owner,marker),indentation};
  const classes={
    rail:requireMatch(rail,/ref:[\w$]+,className:"([^"]+)","data-floating-navigation-rail-list"/),
    railButton:requireMatch(rail,/className:"([^"]+)","aria-current"/),
    menuButton:requireMatch(list,/className:(?:\(0,[\w$]+\.[\w$]+\)|[\w$]+\.[\w$]+)\("([^"]+)"/),
  };
  if(owner.source.includes('data-page-outline')) {
    const outline=body('"data-page-outline"');
    const Popover=registry.binding(owner,requireMatch(outline,/\.jsx\)\(([\w$]+\.[\w$]+)\.Trigger,\{children:\(0,[\w$]+\.jsx\)\("nav"/));
    if(!Popover.Trigger||!Popover.Content)throw new Error('native-page-outline-unavailable');
    const h=React.createElement;
    function Outline({children,tooltipContent,onOpenChange,onPointerLeave}) {
      return h(Popover,{showOnHover:true,onOpenChange},
        h(Popover.Trigger,null,h('div',{onPointerLeave},children)),
        h(Popover.Content,{'aria-label':'文档目录',side:'right',sideOffset:0,width:320,minWidth:'auto',autoFocus:false},tooltipContent));
    }
    return {...shared,Panel:'div',Tooltip:Outline,classes:{...classes,
      menu:requireMatch(list,/ref:[\w$]+,className:"([^"]+)",children:/),
      nav:requireMatch(outline,/"data-page-outline":!0,"aria-label":[\w$]+,className:"([^"]+)"/),
    }};
  }
  const layout=registry.binding(owner,marker.split('.')[0]);
  const panels=Object.values(layout).filter(value=>typeof value==='function'&&registry.sourceOf(value).includes('shadow-xl-spread'));
  if(panels.length!==1)throw new Error('native-page-toc-panel-unavailable');
  const tooltip=requireMatch(owner.source,/\.jsx\)\(([\w$]+\.[\w$]+),\{align:"center",delayOpen:!0,interactive:!0,side:"right",sideOffset:0,skipDelayKey:"page-table-of-contents"/);
  return {...shared,Panel:panels[0],Tooltip:registry.binding(owner,tooltip),classes:{...classes,
    menu:requireMatch(list,/ref:[\w$]+,className:"([^"]+)",variant:"viewer"/),
    nav:requireMatch(body('skipDelayKey:"page-table-of-contents"'),/\.jsx\)\("nav",\{"aria-label":[\w$]+,className:"([^"]+)"/),
  }};
}

export function loadRspackMarkdownRenderer(registry) {
  const owner=registry.module((source,entry)=>/\{getDefaultComponents:[\w$]+,\.\.\./.test(source)&&Object.values(registry.exports(entry)).some(value=>typeof value==='function'&&/\{getDefaultComponents:[\w$]+,\.\.\./.test(registry.sourceOf(value))),'Markdown component');
  const Markdown=registry.value(owner,(value,source)=>typeof value==='function'&&source.includes('getDefaultComponents:'),'Markdown renderer');
  const lexers=new Set();
  for(const entry of registry.entries) {
    const ref=entry.source.match(/tokens:(?:\(0,)?([\w$]+\.[\w$]+)\)?\([\w$]+,void 0\)/)?.[1];
    if(ref)lexers.add(registry.binding(entry,ref));
  }
  if(lexers.size!==1) throw new Error('native-markdown-lexer-ambiguous');
  const [lexer]=lexers;
  if(typeof lexer!=='function')throw new Error('native-markdown-lexer-unavailable');
  return {Markdown,lexer};
}

export function loadRspackMarkdownTableActions(registry,native) {
  const owner=registry.module(source=>source.includes('id:"markdown.expandTable"'),'Markdown table controls');
  const bind=pattern=>{
    const ref=owner.source.match(pattern)?.[1];
    if(!ref)throw new Error('native-table-actions-contract-changed');
    return registry.binding(owner,ref);
  };
  const actions=registry.module(source=>source.includes('"data-block-actions":!0'),'block action bar');
  const Actions=registry.value(actions,(value,source)=>typeof value==='function'&&source.includes('data-block-actions'),'block action bar');
  const modern=actions.source.includes('onExpand:');
  const code=modern ? registry.module(source=>source.includes('data-page-outline')&&source.includes('codeSnippet.wrap.disable'),'code wrap controls')
    : registry.module((source,entry)=>source.includes('id:"codeSnippet.wrap.disable"')&&Object.values(registry.exports(entry)).some(value=>typeof value==='function'&&registry.sourceOf(value).includes('id:"codeSnippet.wrap.disable"')),'code wrap controls');
  const pair=modern ? code.source.match(/\.wordWrap\?([\w$]+\.[\w$]+):([\w$]+\.[\w$]+)/)
    : code.source.match(/\?\(0,[\w$]+\.jsx\)\(([\w$]+\.[\w$]+),\{\}\):\(0,[\w$]+\.jsx\)\(([\w$]+\.[\w$]+),\{\}\)/);
  if(!pair)throw new Error('native-code-wrap-icons-unavailable');
  const controls=modern?actions:owner;
  const icon=controls.source.match(/\.jsx\)\(([\w$]+\.[\w$]+),\{icon:\{16:([\w$]+\.[\w$]+),20:([\w$]+\.[\w$]+)\}\}\)/);
  if(!icon)throw new Error('native-table-expand-icon-unavailable');
  const [Icon,small,medium]=icon.slice(1).map(ref=>registry.binding(controls,ref));
  const Button=registry.binding(controls,controls.source.match(/\.jsx\)\(([\w$]+\.[\w$]+),\{"aria-label":[\w$]+,"aria-expanded"/)?.[1]);
  let Tooltip=native.Tooltip;
  if(modern) {
    const Tip=registry.binding(actions,actions.source.match(/\.jsx\)\(([\w$]+\.[\w$]+),\{content:[\w$]+,openDelay:/)?.[1]);
    Tooltip=({tooltipContent,children})=>native.React.createElement(Tip,{content:tooltipContent,openDelay:250},children);
  }
  return {...native,...loadRspackMarkdownRenderer(registry),rspack:registry,Actions,Button,Tooltip,
    CopyButton:bind(/\.jsx\)\(([\w$]+\.[\w$]+),\{ariaLabel:[\w$.]+,buttonText:/),
    TablePreview:bind(/\.jsx\)\(([\w$]+\.[\w$]+),\{src:"",alt:/),
    Table:bind(/\.jsx\)\(([\w$]+\.[\w$]+),\{className:[\w$]+,children:[\w$]+\}/),
    tableClasses:bind(/([\w$]+\.[\w$]+)\.MarkdownTablePreview/),
    ExpandIcon:()=>native.React.createElement(Icon,{icon:{16:small,20:medium}}),
    wrapIcons:{disable:registry.binding(code,pair[1]),enable:registry.binding(code,pair[2])},
  };
}
