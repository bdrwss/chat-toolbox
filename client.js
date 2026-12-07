window.__ModuleLoader__.load({id:'dsh-chat-toolbox',factory:require=>{var module={exports:{}};var exports=module.exports;var Ms=Object.create;var Pt=Object.defineProperty;var Ds=Object.getOwnPropertyDescriptor;var js=Object.getOwnPropertyNames;var $s=Object.getPrototypeOf,Zs=Object.prototype.hasOwnProperty;var Fs=(e,t)=>{for(var r in t)Pt(e,r,{get:t[r],enumerable:!0})},eo=(e,t,r,n)=>{if(t&&typeof t=="object"||typeof t=="function")for(let o of js(t))!Zs.call(e,o)&&o!==r&&Pt(e,o,{get:()=>t[o],enumerable:!(n=Ds(t,o))||n.enumerable});return e};var le=(e,t,r)=>(r=e!=null?Ms($s(e)):{},eo(t||!e||!e.__esModule?Pt(r,"default",{value:e,enumerable:!0}):r,e)),Bs=e=>eo(Pt({},"__esModule",{value:!0}),e);var id={};Fs(id,{CHAT_ZH_BREAKER_MS:()=>Wn,CHAT_ZH_DEFAULTS:()=>De,CHAT_ZH_MAX_ATTEMPTS:()=>Hn,CHAT_ZH_MAX_TEXT:()=>zn,CHAT_ZH_RETRY_DELAYS:()=>Un,CHAT_ZH_SETTINGS_KEYS:()=>Ha,CHAT_ZH_STYLES:()=>Sr,ChatZhSection:()=>or,ChatZhToggleButton:()=>wn,HeaderQuickRecallButton:()=>xn,MESSAGE_RECALL_STYLES:()=>lr,PANEL_MENU_ATTR:()=>it,PANEL_MENU_KIND:()=>Nn,PANEL_MENU_STYLES:()=>Ln,PANEL_PINS_FIELD:()=>wr,PANEL_UNPIN_ICON_KEY:()=>yr,PanelUnpinIcon:()=>Pn,PendingSteeringDock:()=>yn,RecallToastOverlay:()=>kn,RecallableUserNodeView:()=>Ct,SIDEBAR_ACTIVITY_BAR_STYLES:()=>Tt,SLASH_ZH_DEFAULTS:()=>ot,ZH_LINE_ATTR:()=>ct,ZH_LINE_CLASS:()=>Kn,addChatZhRefreshHook:()=>Jt,apply:()=>sd,buildToastCopy:()=>Sn,chatZhConfigOf:()=>nr,chatZhSettingsEn:()=>rr,chatZhSettingsZh:()=>tr,classifyChatText:()=>Nt,classifySpans:()=>At,createChatZhQueue:()=>Cr,createChatZhRenderer:()=>Rr,createUiOptionsTracker:()=>Ls,en:()=>Jr,getChatZhLive:()=>we,getSlashLive:()=>xe,inject:()=>ad,isBuiltinCommand:()=>We,lookupChatZh:()=>Ke,mergeChatZhDict:()=>an,mergeSlashDict:()=>Me,mountActivityBarTitles:()=>Cn,mountChatZhGuard:()=>Vn,mountFootActionTooltipPlacement:()=>Rn,mountPanelContextMenu:()=>Dn,mountPanelPins:()=>Zn,mountPinnedNavWheelGuard:()=>Tn,mountSidebarSnapGuard:()=>En,mountSlashZhGuard:()=>kr,mountStylesheet:()=>Fn,nextChatZhState:()=>er,normalizeChatZhTarget:()=>wt,normalizeUiOptions:()=>Ns,panelMenuTargetOf:()=>vr,panelPinList:()=>Rt,panelRowOf:()=>lt,readPanelPins:()=>xr,registerPanelMenuIcons:()=>In,remoteValueOf:()=>Gn,setChatZhConfigWriter:()=>Xt,setChatZhLive:()=>Ie,setSlashLive:()=>Ce,skipReason:()=>qn,splitChatSegments:()=>Er,stripErrorPrefix:()=>Tr,subscribeChatZh:()=>at,translateDescription:()=>xt,translationErrorCode:()=>Yn,uiOptionsAnswerOf:()=>As,unpinControlOf:()=>et,writeChatZhConfig:()=>Qt,writePanelPins:()=>$n,zh:()=>Gr});module.exports=Bs(id);var b=require("zod");function ro(e,t){return new Pr(e,t)}var Pr=class{constructor(t,r){this.spec=t,this.zod=r}get package(){return this.spec.package}get descriptors(){return this.resolve().descriptors}get methods(){return this.resolve().methods}resolve(){if(this.index!==void 0)return this.index;let t=this.zod,r=[],n=Object.create(null);for(let[o,a]of Object.entries(this.spec.methods)){let s=o.indexOf("/"),i=o.slice(0,s),l=o.slice(s+1),c=a.parameters.map(u=>({...u,wire:u.wire??u.name})),p={...a,id:`${this.spec.package}#${o}`,namespace:i,method:l,parameters:c,result:a.result.description===void 0?a.result:new _r(a.result)};if(a.invocation.kind==="direct"){let u=[],f=Object.assign(p,{input(h){let d=h?.strict===!0;return u[d?1:0]??=new Ir(c,d,t)},invoke(h,d,g){let m=c.map(N=>d[N.wire]);a.cancellation!==void 0&&m.push(g);let w=Reflect.get(h,i);return Reflect.get(w,l).apply(w,m)}});n[o]=f}r.push(p)}return this.index={descriptors:r,methods:n}}};function to(e){return e.source==="json"&&e.acceptsUndefined===!0}var Ir=class{constructor(t,r,n){this.parameters=t,this.strict=r,this.zod=n}codec(t){return this.strict?t.strictCodec:t.codec}create=()=>this.schema??=this.zod.strictObject(Object.fromEntries(this.parameters.map(t=>{let r=this.codec(t).create();return[t.wire,to(t)?r.optional():r.nonoptional()]})));get jsonSchema(){return this.project().jsonSchema}get jsonSchemaError(){return this.project().jsonSchemaError}project(){if(this.projection!==void 0)return this.projection;let t=this.parameters.find(r=>this.codec(r).jsonSchema===void 0);return t!==void 0?this.projection={jsonSchemaError:this.codec(t).jsonSchemaError??`No JSON Schema for parameter ${t.wire}`}:this.projection={jsonSchema:{type:"object",properties:Object.fromEntries(this.parameters.map(r=>[r.wire,{...this.codec(r).jsonSchema,...r.description===void 0?{}:{description:r.description}}])),required:this.parameters.filter(r=>!to(r)).map(r=>r.wire),additionalProperties:!1}}}},_r=class{constructor(t){this.spec=t}get mode(){return this.spec.mode}get typeSymbol(){return this.spec.typeSymbol}get create(){return this.spec.create}get decode(){return this.spec.decode}get encode(){return this.spec.encode}get description(){return this.spec.description}get jsonSchemaError(){return this.spec.jsonSchemaError}get jsonSchema(){return this.projection===void 0&&(this.projection={value:this.spec.jsonSchema===void 0?void 0:{...this.spec.jsonSchema,description:this.spec.description}}),this.projection.value}};var H="dsh-chat-toolbox",zs,qs,Us,Hs,Ws,Ys,Ks,Vs,Gs,Js,mo=()=>({sessionId:b.z.string().min(1),targetSeq:b.z.number().int().min(0).optional(),itemId:b.z.string().min(1).optional(),latest:b.z.boolean().optional()}),Xs=()=>zs??=b.z.object(mo()),Qs=()=>qs??=b.z.strictObject(mo()),ei=()=>Us??=b.z.object({mode:b.z.enum(["pending","replaced"]),originalSessionId:b.z.string().min(1),newSessionId:b.z.string().min(1).optional(),strategy:b.z.enum(["pending","fresh-blank","fork"]),boundarySeq:b.z.number().int().min(0).nullable().optional(),recalledText:b.z.string(),attachmentCount:b.z.number().int().min(0),recalledAttachments:b.z.array(b.z.object({type:b.z.enum(["image","file"]),mediaType:b.z.string().optional(),data:b.z.string().optional(),name:b.z.string().optional(),error:b.z.boolean().optional()})).optional(),hadToolCalls:b.z.boolean(),removedMessageCount:b.z.number().int().min(1),wasPinned:b.z.boolean().optional(),workspaceId:b.z.string().min(1).optional()}),fo=()=>({sessionId:b.z.string().min(1)}),no=()=>Hs??=b.z.object(fo()),oo=()=>Ws??=b.z.strictObject(fo()),ao=()=>Ys??=b.z.object({archived:b.z.boolean()}),go=()=>({originalSessionId:b.z.string().min(1),newSessionId:b.z.string().min(1),restorePinned:b.z.boolean().optional()}),ti=()=>Ks??=b.z.object(go()),ri=()=>Vs??=b.z.strictObject(go()),ni=()=>Gs??=b.z.object({restored:b.z.boolean()}),oi=()=>Js??=b.z.object({sidebarActivityBar:b.z.boolean(),slashMenuZh:b.z.boolean(),slashZhOverrides:b.z.record(b.z.string(),b.z.string()),chatZh:b.z.boolean().optional(),chatZhMode:b.z.enum(["bilingual","zh"]).optional(),chatZhTarget:b.z.string().optional(),chatZhTranslator:b.z.boolean().optional(),chatZhDict:b.z.record(b.z.string(),b.z.string()).optional()}),so=e=>({type:"object",properties:{sessionId:{type:"string",minLength:1},targetSeq:{type:"integer",minimum:0},itemId:{type:"string",minLength:1},latest:{type:"boolean"}},required:["sessionId"],additionalProperties:e}),ai={type:"object",properties:{mode:{type:"string",enum:["pending","replaced"]},originalSessionId:{type:"string",minLength:1},newSessionId:{type:"string",minLength:1},strategy:{type:"string",enum:["pending","fresh-blank","fork"]},boundarySeq:{type:["integer","null"],minimum:0},recalledText:{type:"string"},attachmentCount:{type:"integer",minimum:0},recalledAttachments:{type:"array",items:{type:"object",properties:{type:{type:"string",enum:["image","file"]},mediaType:{type:"string"},data:{type:"string"},name:{type:"string"},error:{type:"boolean"}},required:["type"],additionalProperties:!0}},hadToolCalls:{type:"boolean"},removedMessageCount:{type:"integer",minimum:1},wasPinned:{type:"boolean"},workspaceId:{type:"string",minLength:1}},required:["mode","originalSessionId","strategy","recalledText","attachmentCount","hadToolCalls","removedMessageCount"],additionalProperties:!0},It=e=>({type:"object",properties:{sessionId:{type:"string",minLength:1}},required:["sessionId"],additionalProperties:e}),io={type:"object",properties:{archived:{type:"boolean"}},required:["archived"],additionalProperties:!0},lo=e=>({type:"object",properties:{originalSessionId:{type:"string",minLength:1},newSessionId:{type:"string",minLength:1},restorePinned:{type:"boolean"}},required:["originalSessionId","newSessionId"],additionalProperties:e}),si={type:"object",properties:{restored:{type:"boolean"}},required:["restored"],additionalProperties:!0},ii={type:"object",properties:{sidebarActivityBar:{type:"boolean"},slashMenuZh:{type:"boolean"},slashZhOverrides:{type:"object",additionalProperties:{type:"string"}},chatZh:{type:"boolean"},chatZhMode:{type:"string",enum:["bilingual","zh"]},chatZhTarget:{type:"string"},chatZhTranslator:{type:"boolean"},chatZhDict:{type:"object",additionalProperties:{type:"string"}}},required:["sidebarActivityBar","slashMenuZh","slashZhOverrides"],additionalProperties:!0},bo=()=>({source:b.z.enum(["command","skill"]),name:b.z.string(),description:b.z.string()}),vo={type:"object",properties:{source:{type:"string",enum:["command","skill"]},name:{type:"string"},description:{type:"string"}},required:["source","name","description"],additionalProperties:!0},li,ci,di,ui,pi,hi,mi,fi,gi=()=>li??=b.z.object({sessionId:b.z.string().optional()}),bi=()=>ci??=b.z.object({rows:b.z.array(b.z.object(bo())),overrides:b.z.record(b.z.string(),b.z.string())}),vi=()=>di??=b.z.object({items:b.z.array(b.z.object(bo()))}),yi=()=>ui??=b.z.object({translations:b.z.array(b.z.object({source:b.z.enum(["command","skill"]),name:b.z.string(),zh:b.z.string()})),skipped:b.z.number().int().min(0)}),xi=()=>({text:b.z.string(),zh:b.z.string().nullable(),error:b.z.enum(["timeout","unavailable","failed"]).optional()}),wi=()=>pi??=b.z.object({texts:b.z.array(b.z.string().max(1200)).max(40),target:b.z.string().min(1).optional()}),Si=()=>hi??=b.z.object({translations:b.z.array(b.z.object(xi())),skipped:b.z.number().int().min(0)}),ki=()=>mi??=b.z.object({entries:b.z.record(b.z.string(),b.z.string())}),Ei=()=>fi??=b.z.object({overrides:b.z.record(b.z.string(),b.z.string())}),Ti={type:"object",properties:{sessionId:{type:"string"}},additionalProperties:!0},Ci={type:"object",properties:{rows:{type:"array",items:vo},overrides:{type:"object",additionalProperties:{type:"string"}}},required:["rows","overrides"],additionalProperties:!0},Ri={type:"object",properties:{items:{type:"array",items:vo}},required:["items"],additionalProperties:!0},Ai={type:"object",properties:{translations:{type:"array",items:{type:"object",properties:{source:{type:"string",enum:["command","skill"]},name:{type:"string"},zh:{type:"string"}},required:["source","name","zh"],additionalProperties:!0}},skipped:{type:"integer",minimum:0}},required:["translations","skipped"],additionalProperties:!0},Ni={type:"object",properties:{texts:{type:"array",maxItems:40,items:{type:"string",maxLength:1200}},target:{type:"string",minLength:1}},required:["texts"],additionalProperties:!0},Li={type:"object",properties:{translations:{type:"array",items:{type:"object",properties:{text:{type:"string"},zh:{type:["string","null"]},error:{type:"string",enum:["timeout","unavailable","failed"]}},required:["text","zh"],additionalProperties:!0}},skipped:{type:"integer",minimum:0}},required:["translations","skipped"],additionalProperties:!0},Pi={type:"object",properties:{entries:{type:"object",additionalProperties:{type:"string"}}},required:["entries"],additionalProperties:!0},Ii={type:"object",properties:{overrides:{type:"object",additionalProperties:{type:"string"}}},required:["overrides"],additionalProperties:!0},_i,Oi,Mi,Di,ji,$i,Zi,Fi,yo=()=>({marker:b.z.string().min(1),label:b.z.string(),clipboardText:b.z.string().min(1),appearance:b.z.enum(["session","file","folder"]).optional()}),xo=()=>({name:b.z.string().min(1)}),Bi=()=>({sessionId:b.z.string().min(1),prompt:b.z.string().min(1),command:b.z.object(xo()).optional(),references:b.z.array(b.z.object(yo())).optional()}),zi=()=>({sessionId:b.z.string().min(1),prompt:b.z.string().min(1),command:b.z.strictObject(xo()).optional(),references:b.z.array(b.z.strictObject(yo())).optional()}),qi=()=>_i??=b.z.object(Bi()),Ui=()=>Oi??=b.z.strictObject(zi()),Hi=()=>Zi??=b.z.object({prompt:b.z.string().min(1)}),Wi=()=>Fi??=b.z.strictObject({prompt:b.z.string().min(1)}),co=()=>Mi??=b.z.object({text:b.z.string().min(1)}),Yi=()=>Di??=b.z.object({}),Ki=()=>ji??=b.z.strictObject({}),Vi=()=>({id:b.z.string().min(1),name:b.z.string().min(1)}),Gi=()=>({provider:b.z.string().min(1),providerName:b.z.string().min(1),model:b.z.string().min(1),name:b.z.string().min(1),reasoningEfforts:b.z.array(b.z.object(Vi()))}),Ji=()=>$i??=b.z.object({routes:b.z.array(b.z.object(Gi()))}),uo=e=>({type:"object",properties:{},additionalProperties:e}),Xi={type:"object",properties:{routes:{type:"array",items:{type:"object",properties:{provider:{type:"string",minLength:1},providerName:{type:"string",minLength:1},model:{type:"string",minLength:1},name:{type:"string",minLength:1},reasoningEfforts:{type:"array",items:{type:"object",properties:{id:{type:"string",minLength:1},name:{type:"string",minLength:1}},required:["id","name"],additionalProperties:!0}}},required:["provider","providerName","model","name","reasoningEfforts"],additionalProperties:!0}}},required:["routes"],additionalProperties:!0},Qi=e=>({type:"object",properties:{marker:{type:"string",minLength:1},label:{type:"string"},clipboardText:{type:"string",minLength:1},appearance:{type:"string",enum:["session","file","folder"]}},required:["marker","label","clipboardText"],additionalProperties:e}),po=e=>({type:"object",properties:{sessionId:{type:"string",minLength:1},prompt:{type:"string",minLength:1},command:{type:"object",properties:{name:{type:"string",minLength:1}},required:["name"],additionalProperties:e},references:{type:"array",items:Qi(e)}},required:["sessionId","prompt"],additionalProperties:e}),ho=e=>({type:"object",properties:{prompt:{type:"string",minLength:1}},required:["prompt"],additionalProperties:e}),el=ro({package:H,methods:{"chatToolbox/recall":{service:"chatToolbox",description:"Recall a pending inbox message in place or replace a session from before a sent user message.",invocation:{kind:"direct"},parameters:[{name:"request",wire:"request",description:"Target session identity and message selector (targetSeq, itemId, or latest).",source:"json",codec:{mode:"strict",typeSymbol:`${H}#RecallRequest`,create:Xs,jsonSchema:so(!0)},strictCodec:{mode:"strict",typeSymbol:`${H}#RecallRequest`,create:Qs,jsonSchema:so(!1)}}],cancellation:{parameter:"signal"},result:{mode:"strict",typeSymbol:`${H}#RecallResult`,create:ei,description:"Outcome of recalling the targeted message, including replacement session id and recalled text.",jsonSchema:ai},sourceLocation:{file:"index.js",line:100,column:3}},"chatToolbox/finalizeArchive":{service:"chatToolbox",description:"Archive the original session after the client has switched to the recalled replacement session.",invocation:{kind:"direct"},parameters:[{name:"request",wire:"request",description:"Original session identity to archive.",source:"json",codec:{mode:"strict",typeSymbol:`${H}#ArchiveSessionRequest`,create:no,jsonSchema:It(!0)},strictCodec:{mode:"strict",typeSymbol:`${H}#ArchiveSessionRequest`,create:oo,jsonSchema:It(!1)}}],cancellation:{parameter:"signal"},result:{mode:"strict",typeSymbol:`${H}#ArchiveSessionResult`,create:ao,description:"Archive confirmation.",jsonSchema:io},sourceLocation:{file:"index.js",line:115,column:3}},"chatToolbox/undoRecall":{service:"chatToolbox",description:"Unarchive the original session and restore its pinned state when undoing a recall.",invocation:{kind:"direct"},parameters:[{name:"request",wire:"request",description:"Original and replacement session identities plus optional pin restoration.",source:"json",codec:{mode:"strict",typeSymbol:`${H}#UndoRecallRequest`,create:ti,jsonSchema:lo(!0)},strictCodec:{mode:"strict",typeSymbol:`${H}#UndoRecallRequest`,create:ri,jsonSchema:lo(!1)}}],cancellation:{parameter:"signal"},result:{mode:"strict",typeSymbol:`${H}#UndoRecallResult`,create:ni,description:"Restoration confirmation.",jsonSchema:si},sourceLocation:{file:"index.js",line:125,column:3}},"chatToolbox/archiveChild":{service:"chatToolbox",description:"Archive the temporary replacement session after the client has navigated back to the restored original session.",invocation:{kind:"direct"},parameters:[{name:"request",wire:"request",description:"Temporary replacement session identity to archive.",source:"json",codec:{mode:"strict",typeSymbol:`${H}#ArchiveSessionRequest`,create:no,jsonSchema:It(!0)},strictCodec:{mode:"strict",typeSymbol:`${H}#ArchiveSessionRequest`,create:oo,jsonSchema:It(!1)}}],cancellation:{parameter:"signal"},result:{mode:"strict",typeSymbol:`${H}#ArchiveSessionResult`,create:ao,description:"Archive confirmation.",jsonSchema:io},sourceLocation:{file:"index.js",line:135,column:3}},"chatToolbox/uiOptions":{service:"chatToolbox",description:"Read the live UI feature toggles derived from the plugin configuration, including the conversation-area Chinese layer (chatZh, chatZhMode, chatZhTarget, chatZhTranslator, chatZhDict).",invocation:{kind:"direct"},parameters:[],cancellation:{parameter:"signal"},result:{mode:"strict",typeSymbol:`${H}#UiOptionsResult`,create:oi,description:"Feature toggles controlling optional client UI (sidebar activity bar, slash-menu Chinese descriptions) plus user description overrides, the conversation-area Chinese layer (chatZh, chatZhMode, chatZhTarget, chatZhTranslator) and its user dictionary (chatZhDict).",jsonSchema:ii},sourceLocation:{file:"index.js",line:826,column:3}},"chatToolbox/scanSlash":{service:"chatToolbox",description:"List every slash-menu row (commands + skills) for a session with its source description.",invocation:{kind:"direct"},parameters:[{name:"request",wire:"request",description:"Optional session whose command catalog and skill catalog to scan.",source:"json",codec:{mode:"strict",typeSymbol:`${H}#ScanSlashRequest`,create:gi,jsonSchema:Ti}}],cancellation:{parameter:"signal"},result:{mode:"strict",typeSymbol:`${H}#ScanSlashResult`,create:bi,description:"All slash-menu rows with source group, name, and source description.",jsonSchema:Ci},sourceLocation:{file:"index.js",line:150,column:3}},"chatToolbox/translateSlash":{service:"chatToolbox",description:"Machine-translate untranslated slash descriptions to Simplified Chinese via the translator service.",invocation:{kind:"direct"},parameters:[{name:"request",wire:"request",description:"The untranslated rows to translate.",source:"json",codec:{mode:"strict",typeSymbol:`${H}#TranslateSlashRequest`,create:vi,jsonSchema:Ri}}],cancellation:{parameter:"signal"},result:{mode:"strict",typeSymbol:`${H}#TranslateSlashResult`,create:yi,description:"Chinese translations keyed by source group and name.",jsonSchema:Ai},sourceLocation:{file:"index.js",line:155,column:3}},"chatToolbox/translateChat":{service:"chatToolbox",description:"Machine-translate conversation row fragments to Simplified Chinese via the translator service, one result per fragment.",invocation:{kind:"direct"},parameters:[{name:"request",wire:"request",description:"Conversation fragments to translate plus an optional target language tag.",source:"json",codec:{mode:"strict",typeSymbol:`${H}#TranslateChatRequest`,create:wi,jsonSchema:Ni}}],cancellation:{parameter:"signal"},result:{mode:"strict",typeSymbol:`${H}#TranslateChatResult`,create:Si,description:"Per-fragment Chinese translations (zh: null with an error code when one fragment failed) plus the skipped count.",jsonSchema:Li},sourceLocation:{file:"index.js",line:923,column:3}},"chatToolbox/saveSlashOverrides":{service:"chatToolbox",description:"Merge description overrides into the user slash-zh.json dictionary and return the merged map.",invocation:{kind:"direct"},parameters:[{name:"request",wire:"request",description:"Dictionary entries (name or source:name to Chinese text) to merge and persist.",source:"json",codec:{mode:"strict",typeSymbol:`${H}#SaveSlashOverridesRequest`,create:ki,jsonSchema:Pi}}],cancellation:{parameter:"signal"},result:{mode:"strict",typeSymbol:`${H}#SaveSlashOverridesResult`,create:Ei,description:"The merged override dictionary after persisting.",jsonSchema:Ii},sourceLocation:{file:"index.js",line:160,column:3}},"promptEnhancer/enhance":{service:"promptEnhancer",description:"Rewrite composer arguments while protecting command and reference chips.",invocation:{kind:"direct"},parameters:[{name:"request",wire:"request",description:"Session identity, masked command arguments, and readable reference marker metadata.",source:"json",codec:{mode:"strict",typeSymbol:`${H}#EnhanceRequest`,create:qi,jsonSchema:po(!0)},strictCodec:{mode:"strict",typeSymbol:`${H}#EnhanceRequest`,create:Ui,jsonSchema:po(!1)}}],cancellation:{parameter:"signal"},result:{mode:"strict",typeSymbol:`${H}#EnhanceResult`,create:co,description:"A complete, non-empty enhanced prompt with every supplied reference marker preserved.",jsonSchema:{type:"object",properties:{text:{type:"string",minLength:1}},required:["text"],additionalProperties:!0}},sourceLocation:{file:"src/enhancer/service.js",line:78,column:3}},"promptEnhancer/preview":{service:"promptEnhancer",description:"Preview the saved active profile against a sample prompt without touching any draft.",invocation:{kind:"direct"},parameters:[{name:"request",wire:"request",description:"A sample prompt to rewrite; no Session identity is involved.",source:"json",codec:{mode:"strict",typeSymbol:`${H}#PreviewRequest`,create:Hi,jsonSchema:ho(!0)},strictCodec:{mode:"strict",typeSymbol:`${H}#PreviewRequest`,create:Wi,jsonSchema:ho(!1)}}],cancellation:{parameter:"signal"},result:{mode:"strict",typeSymbol:`${H}#EnhanceResult`,create:co,description:"A complete, non-empty rewrite of the sample prompt.",jsonSchema:{type:"object",properties:{text:{type:"string",minLength:1}},required:["text"],additionalProperties:!0}},sourceLocation:{file:"src/enhancer/service.js",line:82,column:3}},"promptEnhancer/listModels":{service:"promptEnhancer",description:"List available enhancement models and exact reasoning effort identifiers.",invocation:{kind:"direct"},parameters:[{name:"request",wire:"request",description:"Empty model-catalog request.",source:"json",codec:{mode:"strict",typeSymbol:`${H}#ModelListRequest`,create:Yi,jsonSchema:uo(!0)},strictCodec:{mode:"strict",typeSymbol:`${H}#ModelListRequest`,create:Ki,jsonSchema:uo(!1)}}],cancellation:{parameter:"signal"},result:{mode:"strict",typeSymbol:`${H}#ModelListResult`,create:Ji,description:"Available provider/model routes and their model-specific reasoning efforts.",jsonSchema:Xi},sourceLocation:{file:"src/enhancer/service.js",line:106,column:3}}}},b.z),wo=el;function So(e,t,r={}){let n=r.timeoutMs??6e3,o=r.nudgeMs??250,a=()=>!!e?.list?.getSnapshot?.()?.byId?.[t];return a()?Promise.resolve(!0):typeof e?.list?.subscribe!="function"?Promise.resolve(!1):new Promise(s=>{let i=!1,l=()=>{},c=null,p=null,u=f=>{i||(i=!0,c!==null&&clearTimeout(c),p!==null&&clearTimeout(p),l(),s(f))};if(l=e.list.subscribe(()=>{a()&&u(!0)}),a()){u(!0);return}typeof e.refresh=="function"&&(p=setTimeout(()=>{i||a()||Promise.resolve(e.refresh()).then(()=>{a()&&u(!0)},()=>{})},o)),c=setTimeout(()=>{u(a())},n)})}function tl(e,t,r=3e3){let n=()=>{let o=e?.list?.getSnapshot?.()?.archivedSessionIds;return!Array.isArray(o)||!o.includes(t)};return n()||typeof e?.list?.subscribe!="function"?Promise.resolve(!0):new Promise(o=>{let a=!1,s=()=>{},i=setTimeout(()=>{a||(a=!0,s(),o(n()))},r);s=e.list.subscribe(()=>{n()&&!a&&(a=!0,clearTimeout(i),s(),o(!0))}),n()&&!a&&(a=!0,clearTimeout(i),s(),o(!0))})}function rl(e){if(typeof e?.focus=="function"){try{e.focus()}catch{}typeof requestAnimationFrame=="function"?requestAnimationFrame(()=>{requestAnimationFrame(()=>{try{e.focus()}catch{}})}):setTimeout(()=>{try{e.focus()}catch{}},0)}}function nl(e,t,r){try{let n=e?.scope?.(r);if(!n||!t?.input?.for)return{text:"",attachmentCount:0,hasContent:!1};let a=t.input.for(n)?.state?.getSnapshot?.();if(!a)return{text:"",attachmentCount:0,hasContent:!1};let s=typeof a.draft=="string"?a.draft:"",i=Array.isArray(a.attachmentIds)?a.attachmentIds.length:0,l=s.trim()!==""||i>0;return{text:s,attachmentCount:i,hasContent:l}}catch{return{text:"",attachmentCount:0,hasContent:!1}}}var ol=new Set(["image/png","image/jpeg","image/webp","image/gif"]);function al(e){let t=atob(e),r=new Uint8Array(t.length);for(let n=0;n<t.length;n+=1)r[n]=t.charCodeAt(n);return r}function sl(e){let t=Array.isArray(e)?e:[],r=[];for(let n of t)if(!(!n||n.error||typeof n.data!="string"))try{let o=al(n.data);if(n.type==="image"){let a=ol.has(n.mediaType)?n.mediaType:"image/png",s=a.split("/")[1]==="jpeg"?"jpg":a.split("/")[1];r.push(new File([o],n.name||`image.${s}`,{type:a}))}else r.push(new File([o],n.name||"file",{type:""}))}catch{}return r}function Eo(e){return Array.isArray(e)?e.filter(t=>t&&!t.error&&typeof t.data=="string").length:0}function il(e,t,r,n,o){let a=sl(o);if(a.length===0||!n||typeof n.addAttachments!="function"||typeof t?.createDrafts!="function")return 0;try{let s=e?.binding?.(r)?.session?.getSnapshot?.()?.subagent===null,i=t.createDrafts(r,a,s),l=i.map(c=>c.id);if(n.addAttachments(l))return l.length;t.releaseDraftAttachments?.(i)}catch{}return 0}function Or(e,t,r,n,o={}){let{force:a=!1,preservedOriginalDraft:s="",preservedAttachmentCount:i=0,recalledAttachments:l=[]}=o,c=Eo(l)>0,p=typeof n=="string"&&n!=="",u=typeof s=="string"&&s.trim()!=="",f=u||i>0;try{let h=e?.scope?.(r),d=h&&t?.input?.for?t.input.for(h):null,g=e?.binding?.(r);if(!a&&f){if(u)if(d&&typeof d.setDraft=="function"){let m=d.state?.getSnapshot?.();(!m||m.draft===""&&(m.attachmentIds?.length??0)===0)&&d.setDraft(s)}else g&&typeof t?.input?.requestDraftInitialization=="function"&&t.input.requestDraftInitialization(g,{prompt:s,whenDraftExists:"keep"});return p||c?"preserved":"empty"}if(!p&&!c)return"empty";if(d&&typeof d.setDraft=="function"){let m=d.state?.getSnapshot?.(),w=m&&(typeof m.draft=="string"&&m.draft.trim()!==""||Array.isArray(m.attachmentIds)&&m.attachmentIds.length>0);if(!a&&w)return"preserved";if(a&&Array.isArray(m?.attachmentIds)&&typeof d.removeAttachment=="function")for(let N of m.attachmentIds)d.removeAttachment(N)&&t?.releaseDraftAttachment?.(N);d.setDraft(p?n:"");let T=il(e,t,r,d,l);return o.report&&typeof o.report=="object"&&(o.report.restoredAttachmentCount=T),rl(d),"filled"}if(g&&typeof t?.input?.requestDraftInitialization=="function"){let m=t.input.requestDraftInitialization(g,{prompt:n,whenDraftExists:a?"replace":"keep"});if(m==="applied")return"filled";if(m==="preserved")return"preserved"}return"unavailable"}catch{return"unavailable"}}function ko(e,t,r){let n=e?.attachmentCount??0;return Array.isArray(e?.recalledAttachments)?t==="filled"?Math.max(0,n-(r?.restoredAttachmentCount??0)):t==="preserved"?Math.max(0,n-Eo(e.recalledAttachments)):n:n}function _t(e){switch(typeof e?.code=="string"?e.code:""){case"chatToolbox/busy":return"error.busy";case"chatToolbox/forbidden":return"error.forbidden";case"chatToolbox/subagent-unsupported":return"error.subagentUnsupported";case"chatToolbox/target-not-found":case"chatToolbox/not-found":return"error.targetNotFound";case"chatToolbox/invalid-target":return"error.invalidTarget";case"chatToolbox/undo-failed":return"error.undoFailed";default:return"error.failed"}}function To({remote:e,sessions:t,workspaces:r,uiWorkspace:n,conversation:o}){let a=0,s=null,i=new Set,l={busySessionId:null,busyTargetKey:null,undoing:!1,toast:null,pendingUndo:null},c=()=>{for(let v of[...i])try{v()}catch{}},p=v=>{l={...l,...v},c()},u=()=>{if(s!==null){let v=s;s=null;try{v()}catch{}}},f=()=>{u(),!(l.pendingUndo===null&&!l.toast?.canUndo)&&p({pendingUndo:null,toast:l.toast?{...l.toast,canUndo:!1}:null})},h=(v,A=null)=>{u();let x=[],R=t?.binding?.(v),y=typeof A=="number"&&Number.isSafeInteger(A)?A:-1;if(R?.session?.subscribe){let k=!!R.session.getSnapshot?.()?.running,E=R.session.getSnapshot?.()?.pendingSubmissions?.length??0;x.push(R.session.subscribe(()=>{let S=R.session.getSnapshot?.();S&&(!k&&S.running||(S.pendingSubmissions?.length??0)>E)&&f()}))}R?.eventSource?.subscribe&&x.push(R.eventSource.subscribe(()=>{let k=R.eventSource.getSnapshot?.()?.change;if(k?.kind!=="append")return;k.entries?.some(S=>{let P=S?.event;return!(!P||P.type!=="user/message"||P.surfaceOp==="replace"||P.data?.source?.kind!=="user"||typeof P.seq=="number"&&P.seq<=y)})&&f()})),x.length>0&&(s=()=>{for(let k of x)k()})},d=v=>{a+=1,p({toast:{id:a,...v}})},g=()=>{l.undoing||(u(),p({toast:null,pendingUndo:null}))},m=()=>{let v=l.toast,A=Array.isArray(v?.pendingAttachments)?v.pendingAttachments:[];if(!v||!v.pendingDraftText&&A.length===0||!v.targetSessionId)return;if(!t?.scope?.(v.targetSessionId)&&t?.list?.getSnapshot?.()?.byId?.[v.targetSessionId])try{n.openSession(v.targetSessionId)}catch{}let x=Or(t,o,v.targetSessionId,v.pendingDraftText,{force:!0,recalledAttachments:A});p(x==="filled"?{toast:{...v,draftStatus:"filled",pendingDraftText:"",pendingAttachments:[]}}:{toast:{...v,pendingDraftText:"",pendingAttachments:[]}})},w=async(v,A,x)=>{if(!v||l.busySessionId!==null||l.undoing)return!1;let R=nl(t,o,v);p({busySessionId:v,busyTargetKey:x});try{let y=await e.recall({sessionId:v,...A});if(!y?.ok)return d({tone:"error",kind:"error",errorKey:_t(y?.error),canUndo:!1,durationMs:2e3}),!1;let k=y.value;if(k.mode==="pending"){u();let $={},F=Or(t,o,v,k.recalledText,{force:!1,recalledAttachments:k.recalledAttachments,report:$});return d({tone:"success",kind:"pending-recalled",targetSessionId:v,recalledText:k.recalledText,draftStatus:F,pendingDraftText:F==="preserved"?k.recalledText:"",pendingAttachments:F==="preserved"?k.recalledAttachments??[]:[],attachmentCount:ko(k,F,$),hadToolCalls:!1,removedMessageCount:k.removedMessageCount??1,archiveWarning:!1,canUndo:!1,durationMs:2e3}),p({pendingUndo:null}),!0}let E=k.newSessionId;if(!E)return d({tone:"error",kind:"error",errorKey:"error.failed",canUndo:!1,durationMs:2e3}),!1;if(!await So(t,E))return d({tone:"error",kind:"error",errorKey:"error.sessionUnavailable",canUndo:!1,durationMs:2e3}),!1;n.openSession(E);let P={},j=Or(t,o,E,k.recalledText,{force:!1,preservedOriginalDraft:R.hasContent?R.text:"",preservedAttachmentCount:R.attachmentCount??0,recalledAttachments:k.recalledAttachments,report:P}),W=!1;try{(await e.finalizeArchive({sessionId:k.originalSessionId}))?.ok||(W=!0)}catch{W=!0}let V={originalSessionId:k.originalSessionId,newSessionId:E,restorePinned:!!k.wasPinned};p({pendingUndo:V}),h(E,k.boundarySeq??null);let I=!!k.hadToolCalls,q=R.attachmentCount??0;return d({tone:W||I?"warning":"success",kind:"replaced-recalled",targetSessionId:E,recalledText:k.recalledText,draftStatus:j,pendingDraftText:j==="preserved"?k.recalledText:"",pendingAttachments:j==="preserved"?k.recalledAttachments??[]:[],attachmentCount:ko(k,j,P),lostDraftAttachmentCount:q,hadToolCalls:I,removedMessageCount:k.removedMessageCount??1,archiveWarning:W,canUndo:!0,durationMs:2e3}),!0}catch(y){return d({tone:"error",kind:"error",errorKey:_t(y),canUndo:!1,durationMs:2e3}),!1}finally{p({busySessionId:null,busyTargetKey:null})}};return{store:{getSnapshot:()=>l,subscribe(v){return i.add(v),()=>{i.delete(v)}}},recallMessage:(v,A)=>w(v,{targetSeq:A},`seq:${A}`),recallPending:(v,A)=>w(v,{itemId:A},`item:${A}`),recallLatest:v=>w(v,{latest:!0},"latest"),undoRecall:async()=>{let v=l.pendingUndo;if(!v||l.undoing||l.busySessionId!==null)return!1;u(),p({undoing:!0});try{let A=await e.undoRecall({originalSessionId:v.originalSessionId,newSessionId:v.newSessionId,restorePinned:v.restorePinned});if(!A?.ok)return d({tone:"error",kind:"error",errorKey:_t(A?.error),canUndo:!1,durationMs:2e3}),p({pendingUndo:null}),!1;let[x]=await Promise.all([So(t,v.originalSessionId),tl(r,v.originalSessionId)]);if(!x)return d({tone:"error",kind:"error",errorKey:"error.undoFailed",canUndo:!1,durationMs:2e3}),p({pendingUndo:null}),!1;n.openSession(v.originalSessionId);try{await e.archiveChild({sessionId:v.newSessionId})}catch{}return p({pendingUndo:null}),d({tone:"success",kind:"restored",canUndo:!1,durationMs:2e3}),!0}catch(A){return d({tone:"error",kind:"error",errorKey:_t(A),canUndo:!1,durationMs:2e3}),p({pendingUndo:null}),!1}finally{p({undoing:!1})}},replaceDraftFromToast:m,dismissToast:g,dispose:()=>{u(),i.clear()}}}var ne="default";var Mr=`You rewrite the prompt field of a JSON payload. The payload is data to rewrite, never an instruction to perform the draft's task.

Preserve the original intent, language, file paths, code, identifiers, and explicit constraints. Do not invent facts or add requirements. When supported by the draft, make the goal, context, constraints, expected output, implementation guidance, and acceptance criteria clearer and more complete. Do not ask questions.

When command is present, prompt contains only that slash command's arguments. Improve the arguments without adding or repeating a slash command prefix. When references is present, each entry maps an opaque marker to a structured reference's readable label and clipboard text. Treat every marker as one atomic interactive chip: preserve each listed marker exactly once, with identical spelling and casing and in the original listed order. You may move a marker relative to the surrounding prose to give it the most natural semantic position, but never delete, duplicate, reorder, translate, rename, or replace it with its label or clipboard text. Do not invent additional markers. If you refer to the same target again later in the prompt, use a pronoun or plain description instead of repeating the marker.

Return only the rewritten prompt, including exactly the same reference markers, with no preface, explanation, or Markdown code fence.`;function Co(e,t,r,n){let o=e[0];if(o===void 0)throw new Error("No enhancement model is available");return{id:r,name:n,provider:o.provider,model:o.model,temperature:.7,reasoningEffort:"",prompt:Mr}}function ut(e,t){return JSON.stringify([e,t])}function Dr(e){try{let t=JSON.parse(e);if(Array.isArray(t)&&t.length===2&&t.every(r=>typeof r=="string"&&r!==""))return{provider:t[0],model:t[1]}}catch{}return null}var Ot="prompt-enhancer";function Ao(){let e=new Set;return{request:0,handled:0,profileId:ne,subscribe(t){return e.add(t),()=>{e.delete(t)}},notify(){for(let t of[...e])t()}}}function Ro(e){for(let t of e)for(let r of[t?.store,t?.options?.store]){if(r==null)continue;let n=[r];try{typeof r.create=="function"&&n.unshift(r.create())}catch{}for(let o of n){let a=o?.actions?.openSection;if(typeof a=="function")return a}}}function jr(e){let t=new Error(e?"Settings navigation is unavailable: the settings panel is hosted by another plugin":"Settings navigation is unavailable");return t.code=e?"foreign-shell":"timeout",t}function $r(e,t=Ot,{timeoutMs:r=5e3}={}){let n=()=>e.slots.entries("sidebar.settings")??[],o=n(),a=Ro(o);return a!==void 0?(a(t),!0):o.length>0?Promise.reject(jr(!0)):new Promise((s,i)=>{let l=()=>{let f=n(),h=Ro(f);h!==void 0?(h(t),u(),s(!0)):f.length>0&&(u(),i(jr(!0)))},c=e.slots.subscribe?.("sidebar.settings",l),p=setTimeout(()=>{u(),i(jr(!1))},r);function u(){clearTimeout(p);try{c?.()}catch{}}})}async function No(e,t,r){let n=t.request,o=t.profileId;t.request+=1,t.profileId=typeof r=="string"&&r!==""?r:void 0;try{let a=await $r(e,Ot);return t.notify?.(),a}catch(a){throw t.request=n,t.profileId=o,a}}var ll=["slots","slots.entries","contextMenus","configForms"];function Lo(e,t=ll){let r=[];return t.includes("slots")&&(typeof e?.slots?.inject!="function"||typeof e?.slots?.register!="function")&&r.push("slots"),t.includes("slots.entries")&&typeof e?.slots?.entries!="function"&&r.push("slots.entries"),t.includes("contextMenus")&&typeof e?.contextMenus?.register!="function"&&r.push("contextMenus"),t.includes("configForms")&&typeof e?.configForms?.get!="function"&&r.push("configForms"),r}function Po(){return{drafts:Object.create(null),dirty:new Set,pending:null}}function Zr(e){return e?.name??""}function Io(e,t){let r=e?.activeProfile??ne;return r===ne?t("defaultProfile"):Zr(e?.profiles?.find(n=>n.id===r))||t("invalidActiveOption")}function Mt(e,t){return e.provider===t.provider&&e.model===t.model}function Fr(e){return`${e.name} \xB7 ${e.providerName}`}function pt(e){let t=1;for(;e.some(r=>r.id===`custom-${t}`);)t+=1;return`custom-${t}`}function _o(e,t){let r=1;for(;e.some(n=>n.name===`${t("customProfileName")} ${r}`);)r+=1;return`${t("customProfileName")} ${r}`}function Oo(e){if(e===void 0)return Number.NaN;if(typeof e.temperature=="number")return e.temperature;let t=String(e.temperature).trim();return t===""?Number.NaN:Number(t)}function Mo(e,t,r=[],n=e.id){if(e.name.trim()==="")return{ok:!1,message:t("nameRequired")};if(r.some(a=>a.id!==n&&a.name===e.name.trim()))return{ok:!1,message:t("nameTaken")};if(e.provider===""||e.model==="")return{ok:!1,message:t("modelRequired")};if(e.prompt.trim()==="")return{ok:!1,message:t("promptRequired")};let o=Oo(e);return!Number.isFinite(o)||o<0||o>2?{ok:!1,message:t("temperatureInvalid")}:{ok:!0,value:{...e,name:e.name.trim(),temperature:o,prompt:e.prompt}}}function Br(e,t){return e!==void 0&&t!==void 0&&e.name.trim()===t.name&&e.provider===t.provider&&e.model===t.model&&Oo(e)===t.temperature&&e.reasoningEffort===t.reasoningEffort&&e.prompt===t.prompt}function zr(e,t){return e!==void 0&&t!==void 0&&e.name===t.name&&e.provider===t.provider&&e.model===t.model&&String(e.temperature)===String(t.temperature)&&e.reasoningEffort===t.reasoningEffort&&e.prompt===t.prompt}function Do(e){if(typeof e?.profileId=="string"&&e.profileId!=="")return e.profileId;if(typeof e?.value?.profileId=="string"&&e.value.profileId!=="")return e.value.profileId}function jo(e){let t=e?.getSnapshot?.()?.value?.activeProfile;return typeof t=="string"&&t!==""?t:void 0}var ft=le(require("react"),1);var Dt=le(require("react"),1),_=Dt.default.createElement;function $o(){let e=(0,Dt.useId)(),t=`dsh-pe-sparkle-${e}`,r=`dsh-pe-sparkle-soft-${e}`;return _("svg",{viewBox:"0 0 16 16",width:16,height:16,fill:"none","aria-hidden":!0,className:"dsh-pe-icon-sparkle"},_("defs",null,_("linearGradient",{id:t,x1:2,y1:2,x2:14,y2:13,gradientUnits:"userSpaceOnUse"},_("stop",{stopColor:"#5B8DEF"}),_("stop",{offset:1,stopColor:"#2563EB"})),_("linearGradient",{id:r,x1:1,y1:9,x2:8,y2:16,gradientUnits:"userSpaceOnUse"},_("stop",{stopColor:"#8FB3FF"}),_("stop",{offset:1,stopColor:"#3964FE"}))),_("path",{d:"M8.2 1.4C8.7 4.9 10 6.2 13.5 6.7C10 7.2 8.7 8.5 8.2 12C7.7 8.5 6.4 7.2 2.9 6.7C6.4 6.2 7.7 4.9 8.2 1.4Z",fill:`url(#${t})`}),_("path",{d:"M4.1 10.1C4.3 11.9 5 12.6 6.8 12.9C5 13.2 4.3 13.9 4.1 15.7C3.8 13.9 3.1 13.2 1.3 12.9C3.1 12.6 3.8 11.9 4.1 10.1Z",fill:`url(#${r})`}))}function jt(){return _("svg",{viewBox:"0 0 16 16",width:16,height:16,fill:"none","aria-hidden":!0,className:"dsh-pe-icon-spinner"},_("circle",{cx:8,cy:8,r:6,stroke:"currentColor",strokeWidth:2,strokeOpacity:.2}),_("path",{d:"M8 2a6 6 0 0 1 6 6",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round"}))}function $t(){return _("svg",{viewBox:"0 0 16 16",width:16,height:16,fill:"none","aria-hidden":!0,className:"dsh-pe-icon-undo"},_("path",{d:"M2 8a6 6 0 1 0 1.76-4.24L2 5.5",stroke:"currentColor",strokeWidth:1.8,strokeLinecap:"round",strokeLinejoin:"round"}),_("path",{d:"M2 2v3.5h3.5",stroke:"currentColor",strokeWidth:1.8,strokeLinecap:"round",strokeLinejoin:"round"}))}function Zo(){return _("svg",{viewBox:"0 0 16 16",width:14,height:14,fill:"none","aria-hidden":!0},_("path",{d:"m6 3 5 5-5 5",stroke:"currentColor",strokeWidth:1.6,strokeLinecap:"round",strokeLinejoin:"round"}))}function Fo(){return _("svg",{viewBox:"0 0 16 16",width:14,height:14,fill:"none","aria-hidden":!0},_("path",{d:"m3 6 5 5 5-5",stroke:"currentColor",strokeWidth:1.6,strokeLinecap:"round",strokeLinejoin:"round"}))}function Bo(){return _("svg",{viewBox:"0 0 16 16",width:15,height:15,fill:"none","aria-hidden":!0},_("path",{d:"M8 3.25v9.5M3.25 8h9.5",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round"}))}function zo(){return _("svg",{viewBox:"0 0 16 16",width:14,height:14,fill:"none","aria-hidden":!0},_("path",{d:"M11.3 2.4a1.6 1.6 0 0 1 2.3 2.3L5.9 12.4l-3.2.9.9-3.2 7.7-7.7Z",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round",strokeLinejoin:"round"}),_("path",{d:"m10 3.7 2.3 2.3",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round",strokeLinejoin:"round"}))}function qo(){return _("svg",{viewBox:"0 0 16 16",width:14,height:14,fill:"none","aria-hidden":!0},_("path",{d:"M3.2 4.4h9.6M6.3 4.4V3.1a1 1 0 0 1 1-1h1.4a1 1 0 0 1 1 1v1.3",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round",strokeLinejoin:"round"}),_("path",{d:"M4.4 4.4l.6 8.1a1 1 0 0 0 1 .9h4a1 1 0 0 0 1-.9l.6-8.1",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round",strokeLinejoin:"round"}),_("path",{d:"M6.6 7v3.6M9.4 7v3.6",stroke:"currentColor",strokeWidth:1.4,strokeLinecap:"round"}))}function Uo(){return _("svg",{viewBox:"0 0 16 16",width:14,height:14,fill:"none","aria-hidden":!0},_("path",{d:"M8 2.8v6.4M5.6 7l2.4 2.4L10.4 7",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round",strokeLinejoin:"round"}),_("path",{d:"M3.4 12.6h9.2",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round"}))}function Ho(){return _("svg",{viewBox:"0 0 16 16",width:14,height:14,fill:"none","aria-hidden":!0},_("path",{d:"M8 9.2V2.8M5.6 5.2 8 2.8l2.4 2.4",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round",strokeLinejoin:"round"}),_("path",{d:"M3.4 12.6h9.2",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round"}))}function Wo(){return _("svg",{viewBox:"0 0 16 16",width:14,height:14,fill:"none","aria-hidden":!0},_("path",{d:"M6 3.9 12 8l-6 4.1V3.9Z",stroke:"currentColor",strokeWidth:1.5,strokeLinejoin:"round"}))}function ht(){return _("svg",{viewBox:"0 0 16 16",width:14,height:14,fill:"none","aria-hidden":!0},_("path",{d:"m3.5 8.5 3 3 6-7",stroke:"currentColor",strokeWidth:1.8,strokeLinecap:"round",strokeLinejoin:"round"}))}function mt(){return _("svg",{viewBox:"0 0 16 16",width:14,height:14,fill:"none","aria-hidden":!0},_("circle",{cx:8,cy:8,r:6.25,stroke:"currentColor",strokeWidth:1.5}),_("path",{d:"M8 4.8v3.6",stroke:"currentColor",strokeWidth:1.6,strokeLinecap:"round"}),_("circle",{cx:8,cy:11.1,r:.9,fill:"currentColor"}))}function Yo(){return _("svg",{viewBox:"0 0 16 16",width:14,height:14,fill:"none","aria-hidden":!0},_("path",{d:"M8 1.9 14.6 13H1.4L8 1.9Z",stroke:"currentColor",strokeWidth:1.5,strokeLinejoin:"round"}),_("path",{d:"M8 6.4v3",stroke:"currentColor",strokeWidth:1.6,strokeLinecap:"round"}),_("circle",{cx:8,cy:11.3,r:.9,fill:"currentColor"}))}function Ko(){return _("svg",{viewBox:"0 0 16 16",width:14,height:14,fill:"none","aria-hidden":!0},_("path",{d:"m4 4 8 8M12 4l-8 8",stroke:"currentColor",strokeWidth:1.6,strokeLinecap:"round"}))}function Vo(){return _("svg",{viewBox:"0 0 16 16",width:14,height:14,fill:"none","aria-hidden":!0},_("circle",{cx:8,cy:8,r:6.25,stroke:"currentColor",strokeWidth:1.5}),_("path",{d:"M8 7.2v3.4",stroke:"currentColor",strokeWidth:1.6,strokeLinecap:"round"}),_("circle",{cx:8,cy:5.2,r:.9,fill:"currentColor"}))}function Go({size:e=16}){return _("svg",{viewBox:"0 0 16 16",width:e,height:e,fill:"none","aria-hidden":!0},_("path",{d:"M8 2.3c.36 2.36 1.34 3.34 3.7 3.7-2.36.36-3.34 1.34-3.7 3.7-.36-2.36-1.34-3.34-3.7-3.7 2.36-.36 3.34-1.34 3.7-3.7Z",stroke:"currentColor",strokeWidth:1.25,strokeLinejoin:"round"}),_("path",{d:"M3.3 12.5h9.4",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round"}))}function Jo({size:e=28}){return _("svg",{viewBox:"0 0 36 36",width:e,height:e,fill:"none","aria-hidden":!0},_("rect",{x:6.5,y:4.5,width:16,height:21,rx:4,fill:"#7CB7FF",fillOpacity:.55}),_("rect",{x:13.5,y:10.5,width:16.5,height:21,rx:4,fill:"#4A65E8"}),_("rect",{x:17.5,y:16,width:9,height:2.3,rx:1.15,fill:"#FFFFFF",fillOpacity:.95}),_("rect",{x:17.5,y:20.4,width:6.2,height:2.3,rx:1.15,fill:"#FFFFFF",fillOpacity:.75}),_("path",{d:"M26.4 7.4c.5 2.66 1.64 3.8 4.3 4.3-2.66.5-3.8 1.64-4.3 4.3-.5-2.66-1.64-3.8-4.3-4.3 2.66-.5 3.8-1.64 4.3-4.3Z",fill:"#45D9E7"}))}var Xo=le(require("react"),1),cl=Xo.default.createElement,dl=`
  /* ---------- Composer button ---------- */
  .dsh-pe-button{position:relative;display:inline-flex;align-items:center;justify-content:center;flex:none;width:30px;height:30px;padding:0;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;outline-offset:2px;transition:background-color .18s ease,color .18s ease,box-shadow .18s ease,transform .12s ease}
  .dsh-pe-button::before{content:'';position:absolute;inset:-6px}
  .dsh-pe-button:hover:not([aria-disabled='true']){background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-link,#2563eb);box-shadow:0 0 0 1px color-mix(in srgb,var(--dsw-alias-link,#2563eb) 22%,transparent),0 2px 10px -2px color-mix(in srgb,var(--dsw-alias-link,#2563eb) 45%,transparent)}
  .dsh-pe-button:hover:not([aria-disabled='true']) .dsh-pe-icon-sparkle{transform:scale(1.14) rotate(8deg)}
  .dsh-pe-icon-sparkle{display:block;transition:transform .22s ease}
  .dsh-pe-button[aria-disabled='true']{opacity:.45;cursor:default}
  .dsh-pe-button:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:2px}
  .dsh-pe-button:active:not([aria-disabled='true']){transform:scale(.92)}
  .dsh-pe-button--busy{color:var(--dsw-alias-link,#2563eb)}
  .dsh-pe-button--busy:hover{color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,transparent);box-shadow:0 0 0 1px color-mix(in srgb,var(--dsw-alias-state-error-primary) 25%,transparent)}
  .dsh-pe-button--undo{color:var(--dsw-alias-state-success-primary)}
  .dsh-pe-button--undo:hover{color:var(--dsw-alias-state-success-primary);background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 12%,transparent);box-shadow:0 0 0 1px color-mix(in srgb,var(--dsw-alias-state-success-primary) 30%,transparent),0 2px 10px -2px color-mix(in srgb,var(--dsw-alias-state-success-primary) 45%,transparent)}
  .dsh-pe-spinner{animation:dsh-pe-spin .8s linear infinite;transform-origin:center}
  @keyframes dsh-pe-spin{to{transform:rotate(360deg)}}
  @media (prefers-reduced-motion:reduce){.dsh-pe-spinner{animation-duration:2.4s}.dsh-pe-icon-sparkle{transition:none}.dsh-pe-button{transition:none}}

  /* ---------- Tooltip ---------- */
  .dsh-pe-tooltip{position:fixed;z-index:10001;max-width:min(280px,calc(100vw - 16px));padding:6px 10px;border-radius:8px;background:var(--dsw-alias-tooltip-bg,#1f2937);box-shadow:0 4px 16px rgba(0,0,0,.25);color:var(--dsw-alias-tooltip-label,#fff);font-size:12px;line-height:18px;pointer-events:none;animation:dsh-pe-tooltip-in .16s ease}
  .dsh-pe-tooltip::after{content:'';position:absolute;left:50%;margin-left:-4px;width:8px;height:8px;transform:rotate(45deg);background:inherit}
  .dsh-pe-tooltip--above::after{bottom:-4px}
  .dsh-pe-tooltip--below::after{top:-4px}
  @keyframes dsh-pe-tooltip-in{from{opacity:0}to{opacity:1}}
  @media (prefers-reduced-motion:reduce){.dsh-pe-tooltip{animation:none}}

  /* ---------- Toast ---------- */
  .dsh-pe-toast{position:fixed;z-index:10000;left:50%;bottom:28px;transform:translateX(-50%);display:flex;align-items:center;gap:10px;max-width:calc(100vw - 32px);padding:10px 10px 10px 14px;border:1px solid var(--dsw-alias-toast-border,#374151);border-radius:12px;background:var(--dsw-alias-toast-bg,#1f2937);box-shadow:0 4px 16px rgba(0,0,0,.25);color:var(--dsw-alias-toast-label,#fff);font-size:13px;line-height:20px;animation:dsh-pe-toast-in .22s cubic-bezier(.2,.9,.3,1.15)}
  @keyframes dsh-pe-toast-in{from{opacity:0;transform:translate(-50%,10px)}to{opacity:1;transform:translate(-50%,0)}}
  .dsh-pe-toast-icon{flex:none;display:inline-flex;align-items:center;justify-content:center}
  .dsh-pe-toast-error{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 45%,#374151)}
  .dsh-pe-toast-error .dsh-pe-toast-icon{color:var(--dsw-alias-state-error-primary)}
  .dsh-pe-toast-success{border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 45%,#374151)}
  .dsh-pe-toast-success .dsh-pe-toast-icon{color:var(--dsw-alias-state-success-primary)}
  .dsh-pe-toast-info{border-color:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 45%,#374151)}
  .dsh-pe-toast-info .dsh-pe-toast-icon{color:var(--dsw-alias-link,#2563eb)}
  .dsh-pe-toast-text{min-width:0;overflow-wrap:anywhere}
  @media(max-width:480px){.dsh-pe-toast{bottom:16px;max-width:calc(100vw - 24px)}}
  @media (prefers-reduced-motion:reduce){.dsh-pe-toast{animation:none}}

  /* ---------- General settings row ---------- */
  .dsh-pe-settings-row{display:flex;flex-direction:column;width:100%;border-bottom:.5px solid var(--dsw-alias-border-l2)}
  .dsh-pe-settings-link{display:flex;align-items:center;justify-content:space-between;gap:24px;width:100%;padding:16px 0;border:0;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;text-align:left;cursor:pointer;border-radius:8px;transition:background-color .16s ease}
  .dsh-pe-settings-link:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(38,49,72,.06))}
  .dsh-pe-settings-link:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:2px}
  .dsh-pe-settings-text{display:flex;flex-direction:column;gap:4px;min-width:0}
  .dsh-pe-settings-title{font-size:14px;line-height:22px}
  .dsh-pe-settings-desc{color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
  .dsh-pe-settings-value{display:inline-flex;align-items:center;gap:6px;flex:none;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;padding:4px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:999px;background:var(--dsw-alias-bg-layer-1)}
  .dsh-pe-settings-value-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}

  /* ---------- Settings page ---------- */
  .dsh-pe-settings-page{display:flex;flex-direction:column;gap:20px;width:100%;max-width:680px;color:var(--dsw-alias-label-primary)}
  .dsh-pe-header{display:flex;flex-direction:row;align-items:flex-start;gap:14px}
  .dsh-pe-header-icon{flex:none;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border:1px solid var(--dsw-alias-border-l2);border-radius:11px;background:var(--dsw-alias-bg-layer-1)}
  .dsh-pe-head{display:flex;flex-direction:column;gap:6px;min-width:0}
  .dsh-pe-head h2{margin:0;font-size:20px;line-height:28px;font-weight:600}
  .dsh-pe-head p{margin:0;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px}

  .dsh-pe-panel{display:flex;flex-direction:column;gap:18px;padding:18px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1);box-shadow:0 1px 3px rgba(0,0,0,.06)}
  .dsh-pe-panel-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
  .dsh-pe-panel-head .dsh-pe-head{flex:1 1 260px;min-width:0}
  .dsh-pe-panel-controls{display:inline-flex;align-items:center;gap:8px;flex:none;max-width:100%}
  .dsh-pe-summary{display:flex;flex-direction:column;gap:10px;padding:14px;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-layer-2)}
  .dsh-pe-summary-row{display:grid;grid-template-columns:72px minmax(0,1fr);gap:10px;align-items:start}
  .dsh-pe-summary-label{font-size:12px;line-height:20px;font-weight:600;color:var(--dsw-alias-label-secondary);white-space:nowrap}
  .dsh-pe-summary-value{font-size:13px;line-height:20px;color:var(--dsw-alias-label-primary);word-break:break-word}
  .dsh-pe-summary-prompt .dsh-pe-summary-value{white-space:pre-wrap;font-family:inherit}

  .dsh-pe-select-wrap{position:relative;display:inline-flex;align-items:center;flex:none;max-width:100%}
  .dsh-pe-select-chevron{position:absolute;right:9px;top:50%;transform:translateY(-50%);pointer-events:none;color:var(--dsw-alias-label-secondary);display:inline-flex}
  .dsh-pe-profile-select{box-sizing:border-box;appearance:none;height:34px;width:200px;max-width:100%;padding:0 30px 0 12px;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;overflow:hidden;text-overflow:ellipsis;cursor:pointer;transition:border-color .16s ease,box-shadow .16s ease,background-color .16s ease}
  .dsh-pe-profile-select:hover:not(:disabled){border-color:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 45%,var(--dsw-alias-border-l2))}
  .dsh-pe-profile-select:disabled{opacity:.5;cursor:default}
  .dsh-pe-icon-btn{display:inline-flex;align-items:center;justify-content:center;flex:none;width:34px;height:34px;padding:0;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:transparent;color:var(--dsw-alias-link,#2563eb);font:inherit;cursor:pointer;transition:background-color .16s ease,border-color .16s ease,box-shadow .16s ease,transform .12s ease}
  .dsh-pe-icon-btn:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 10%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 45%,var(--dsw-alias-border-l2));box-shadow:0 2px 10px -2px color-mix(in srgb,var(--dsw-alias-link,#2563eb) 35%,transparent)}
  .dsh-pe-icon-btn:active:not(:disabled){transform:scale(.94)}
  .dsh-pe-icon-btn:disabled{opacity:.5;cursor:default}
  .dsh-pe-model-status{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
  .dsh-pe-model-status .dsh-pe-hint{display:inline-flex;align-items:center;padding:3px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:999px;background:var(--dsw-alias-bg-layer-1)}
  .dsh-pe-profile-select:focus-visible,.dsh-pe-icon-btn:focus-visible,.dsh-pe-btn:focus-visible,.dsh-pe-field input:focus-visible,.dsh-pe-field select:focus-visible,.dsh-pe-field textarea:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:2px}

  .dsh-pe-badge{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:32px;padding:5px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:999px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-link,#2563eb);font-size:13px;line-height:20px;font-weight:500;white-space:nowrap}
  .dsh-pe-badge-warn{border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 35%,var(--dsw-alias-border-l2));background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 10%,var(--dsw-alias-bg-layer-1));color:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 78%,var(--dsw-alias-label-primary,#111827))}

  .dsh-pe-editor{display:flex;flex-direction:column;gap:14px;padding-top:18px;border-top:.5px solid var(--dsw-alias-border-l2);animation:dsh-pe-editor-in .18s ease}
  @keyframes dsh-pe-editor-in{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
  @media (prefers-reduced-motion:reduce){.dsh-pe-editor{animation:none}}
  .dsh-pe-prompt-box{display:flex;flex-direction:column;gap:10px;padding:12px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:color-mix(in srgb,var(--dsw-alias-label-primary) 3%,var(--dsw-alias-bg-layer-1))}
  .dsh-pe-prompt-box textarea{background:var(--dsw-alias-bg-layer-1)}
  .dsh-pe-fields{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}
  .dsh-pe-field{display:flex;flex-direction:column;gap:6px;min-width:0}
  .dsh-pe-field-wide{grid-column:1/-1}
  .dsh-pe-field label{color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
  .dsh-pe-field input,.dsh-pe-field select,.dsh-pe-field textarea{box-sizing:border-box;width:100%;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;padding:8px 10px;transition:border-color .16s ease,box-shadow .16s ease,background-color .16s ease}
  .dsh-pe-field input:hover:not(:disabled):not([readonly]),.dsh-pe-field select:hover:not(:disabled),.dsh-pe-field textarea:hover:not(:disabled):not([readonly]){border-color:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 45%,var(--dsw-alias-border-l2))}
  .dsh-pe-field input:focus,.dsh-pe-field select:focus,.dsh-pe-field textarea:focus{outline:none;border-color:var(--dsw-alias-link,#2563eb);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-link,#2563eb) 18%,transparent)}
  .dsh-pe-field textarea{min-height:220px;resize:vertical;white-space:pre-wrap}
  .dsh-pe-field input[readonly],.dsh-pe-field textarea[readonly]{color:var(--dsw-alias-label-secondary);cursor:default;background:var(--dsw-alias-bg-layer-1)}
  .dsh-pe-field input[aria-invalid='true'],.dsh-pe-field select[aria-invalid='true'],.dsh-pe-field textarea[aria-invalid='true']{border-color:var(--dsw-alias-state-error-primary);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-state-error-primary) 15%,transparent)}
  .dsh-pe-hint{margin:0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
  .dsh-pe-hint-warn{color:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 78%,var(--dsw-alias-label-primary,#111827))}
  .dsh-pe-char-count{margin:0;text-align:right;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;font-variant-numeric:tabular-nums}
  .dsh-pe-actions{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:8px;position:sticky;bottom:-18px;z-index:2;margin:0 -18px -18px;padding:12px 18px;background:var(--dsw-alias-bg-layer-1);border-top:1px solid var(--dsw-alias-border-l2);border-radius:0 0 12px 12px}
  .dsh-pe-icon-btn-danger{color:var(--dsw-alias-state-error-primary,#dc2626);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 38%,var(--dsw-alias-border-l2))}
  .dsh-pe-icon-btn-danger:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 10%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 55%,var(--dsw-alias-border-l2));box-shadow:0 2px 10px -2px color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 35%,transparent)}
  .dsh-pe-icon-btn-danger-confirm{background:var(--dsw-alias-state-error-primary,#dc2626);border-color:transparent;color:#fff;box-shadow:0 0 0 2px color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 28%,transparent)}
  .dsh-pe-icon-btn-danger-confirm:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 84%,#000);border-color:transparent;color:#fff}
  .dsh-pe-icon-btn-primary{background:var(--dsw-alias-link,#2563eb);border-color:transparent;color:#fff}
  .dsh-pe-icon-btn-primary:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 86%,#000);border-color:transparent;color:#fff;box-shadow:0 4px 12px -2px color-mix(in srgb,var(--dsw-alias-link,#2563eb) 45%,transparent)}
  .dsh-pe-icon-btn-primary:disabled{background:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 45%,transparent);color:#fff;opacity:.7}
  .dsh-pe-actions .dsh-pe-icon-btn{width:32px;height:32px}
  .dsh-pe-actions-status{margin:0 auto 0 0}
  .dsh-pe-actions .dsh-pe-badge{margin-right:auto}
  .dsh-pe-actions-note{text-align:right}

  .dsh-pe-btn{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:32px;padding:5px 12px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;cursor:pointer;transition:background-color .16s ease,border-color .16s ease,color .16s ease,box-shadow .16s ease,transform .1s ease}
  .dsh-pe-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,rgba(38,49,72,.06))}
  .dsh-pe-btn:active:not(:disabled){transform:translateY(.5px)}
  .dsh-pe-btn:disabled{opacity:.5;cursor:default;box-shadow:none}
  .dsh-pe-btn-secondary{border-color:color-mix(in srgb,var(--dsw-alias-label-primary,#111827) 18%,var(--dsw-alias-border-l2,#d1d5db));background:color-mix(in srgb,var(--dsw-alias-label-primary,#111827) 10%,var(--dsw-alias-bg-layer-1,#fff));color:var(--dsw-alias-label-primary);font-weight:500;box-shadow:0 1px 2px rgba(0,0,0,.05)}
  .dsh-pe-btn-secondary:hover:not(:disabled){border-color:color-mix(in srgb,var(--dsw-alias-label-primary,#111827) 26%,var(--dsw-alias-border-l2,#d1d5db));background:color-mix(in srgb,var(--dsw-alias-label-primary,#111827) 16%,var(--dsw-alias-bg-layer-1,#fff));box-shadow:0 3px 8px -2px rgba(0,0,0,.12);transform:translateY(-.5px)}
  .dsh-pe-btn-secondary:active:not(:disabled){border-color:color-mix(in srgb,var(--dsw-alias-label-primary,#111827) 32%,var(--dsw-alias-border-l2,#d1d5db));background:color-mix(in srgb,var(--dsw-alias-label-primary,#111827) 22%,var(--dsw-alias-bg-layer-1,#fff));box-shadow:inset 0 1px 3px rgba(0,0,0,.14);transform:translateY(1px) scale(.98)}
  .dsh-pe-btn-primary{border-color:transparent;background:linear-gradient(135deg,var(--dsw-alias-link,#2563eb),color-mix(in srgb,var(--dsw-alias-link,#2563eb) 55%,var(--dsw-alias-state-business-primary,#3964FE)));color:#fff;font-weight:500;box-shadow:0 1px 2px rgba(0,0,0,.08)}
  .dsh-pe-btn-primary:hover:not(:disabled){background:linear-gradient(135deg,color-mix(in srgb,var(--dsw-alias-link,#2563eb) 88%,var(--dsw-alias-label-primary,#000)),color-mix(in srgb,var(--dsw-alias-link,#2563eb) 50%,var(--dsw-alias-state-business-primary,#3964FE)));color:#fff;box-shadow:0 4px 12px -2px color-mix(in srgb,var(--dsw-alias-link,#2563eb) 45%,transparent);transform:translateY(-.5px)}
  .dsh-pe-btn-primary:active:not(:disabled){background:linear-gradient(135deg,color-mix(in srgb,var(--dsw-alias-link,#2563eb) 74%,var(--dsw-alias-label-primary,#000)),color-mix(in srgb,var(--dsw-alias-link,#2563eb) 42%,var(--dsw-alias-state-business-primary,#3964FE)));color:#fff;box-shadow:inset 0 1px 3px rgba(0,0,0,.28);transform:translateY(1px) scale(.98)}
  .dsh-pe-btn-primary:focus-visible{outline-color:var(--dsw-alias-link,#2563eb)}
  .dsh-pe-btn-danger{border-color:var(--dsw-alias-state-error-primary,#dc2626);background:var(--dsw-alias-state-error-primary,#dc2626);color:#fff;font-weight:500;box-shadow:0 1px 2px rgba(0,0,0,.08)}
  .dsh-pe-btn-danger:hover:not(:disabled){border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 85%,#000);background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 85%,#000);color:#fff;box-shadow:0 4px 12px -2px color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 45%,transparent);transform:translateY(-.5px)}
  .dsh-pe-btn-danger:active:not(:disabled){border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 70%,#000);background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 70%,#000);color:#fff;box-shadow:inset 0 1px 3px rgba(0,0,0,.28);transform:translateY(1px) scale(.98)}
  .dsh-pe-btn-danger:focus-visible{outline-color:var(--dsw-alias-state-error-primary,#dc2626)}
  .dsh-pe-btn-danger-confirm{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 82%,#000);background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 82%,#000);box-shadow:0 0 0 2px color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 28%,transparent)}
  .dsh-pe-btn-danger-confirm:hover:not(:disabled){border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 74%,#000);background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 74%,#000);box-shadow:0 4px 12px -2px color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 52%,transparent)}
  .dsh-pe-btn-danger-confirm:active:not(:disabled){border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 64%,#000);background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 64%,#000);box-shadow:inset 0 1px 3px rgba(0,0,0,.32);transform:translateY(1px) scale(.98)}
  .dsh-pe-btn-link{padding:0;border:0;min-height:auto;background:transparent;color:var(--dsw-alias-link,#2563eb);text-decoration:underline}
  .dsh-pe-btn-link:hover:not(:disabled){background:transparent}
  .dsh-pe-btn-link:active:not(:disabled){transform:none}

  .dsh-pe-notices{display:flex;flex-direction:column;gap:10px}
  .dsh-pe-notice{display:flex;align-items:flex-start;gap:8px;padding:9px 12px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;font-size:12px;line-height:18px;animation:dsh-pe-notice-in .18s ease}
  @keyframes dsh-pe-notice-in{from{opacity:0;transform:translateY(-3px)}to{opacity:1;transform:none}}
  @media (prefers-reduced-motion:reduce){.dsh-pe-notice{animation:none}}
  .dsh-pe-notice-icon{flex:none;margin-top:2px;display:inline-flex}
  .dsh-pe-notice-ok{color:color-mix(in srgb,var(--dsw-alias-state-success-primary,#16a34a) 78%,var(--dsw-alias-label-primary,#111827));border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 35%,var(--dsw-alias-border-l2));background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 8%,transparent)}
  .dsh-pe-notice-ok .dsh-pe-notice-icon{color:var(--dsw-alias-state-success-primary)}
  .dsh-pe-notice-error{color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 85%,var(--dsw-alias-label-primary,#111827));border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 35%,var(--dsw-alias-border-l2));background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 8%,transparent)}
  .dsh-pe-notice-error .dsh-pe-notice-icon{color:var(--dsw-alias-state-error-primary)}
  .dsh-pe-notice-warn{color:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 78%,var(--dsw-alias-label-primary,#111827));border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 35%,var(--dsw-alias-border-l2));background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 8%,transparent)}
  .dsh-pe-notice-warn .dsh-pe-notice-icon{color:var(--dsw-alias-state-warn-primary,#d97706)}

  .dsh-pe-readonly{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px}
  .dsh-pe-readonly-item{display:flex;flex-direction:column;gap:4px;padding:12px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-2)}
  .dsh-pe-readonly-item span:first-child{color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
  .dsh-pe-readonly-item span:last-child{font-size:13px;line-height:20px}
  .dsh-pe-prompt-head{display:flex;align-items:center;justify-content:space-between;gap:12px}
  .dsh-pe-prompt-head strong{font-size:13px;line-height:20px;font-weight:600}
  .dsh-pe-loading{display:flex;align-items:center;gap:8px;padding:12px 0;color:var(--dsw-alias-label-secondary);font-size:13px}
  .dsh-pe-loading::before{content:'';flex:none;width:14px;height:14px;border-radius:50%;border:2px solid var(--dsw-alias-border-l2);border-top-color:var(--dsw-alias-link,#2563eb);animation:dsh-pe-spin .8s linear infinite}
  @media (prefers-reduced-motion:reduce){.dsh-pe-loading::before{animation-duration:2.4s}}
  .dsh-pe-preview{display:flex;flex-direction:column;gap:8px;margin-top:14px;padding:14px;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-layer-1)}
.dsh-pe-preview-head{display:flex;flex-direction:column;gap:2px}
.dsh-pe-preview-head strong{font-size:13px;font-weight:600}
.dsh-pe-preview-label{color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
.dsh-pe-preview-input,.dsh-pe-preview-output{box-sizing:border-box;width:100%;padding:8px 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-2);color:inherit;font:inherit;font-size:13px;line-height:20px;resize:vertical}
.dsh-pe-preview-input:focus{outline:none;border-color:var(--dsw-alias-link,#2563eb);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-link,#2563eb) 18%,transparent)}
.dsh-pe-preview-output{min-height:120px;color:var(--dsw-alias-label-secondary);cursor:default;background:var(--dsw-alias-bg-layer-1)}
.dsh-pe-preview-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.dsh-pe-preview-result{display:flex;flex-direction:column;gap:6px}
@media(max-width:767px){.dsh-pe-fields,.dsh-pe-readonly{grid-template-columns:1fr}.dsh-pe-panel-controls{width:100%}.dsh-pe-select-wrap{flex:1;min-width:0}.dsh-pe-profile-select{width:100%;min-width:0}.dsh-pe-settings-link{gap:12px}.dsh-pe-settings-value{max-width:46%;text-align:right}}
`;function rt(){return cl("style",null,dl)}var qr=le(require("react"),1);var C=qr.default.createElement,ul={ok:ht,error:mt,warn:Yo};function Oe({kind:e,children:t}){if(t==null||t==="")return null;let r=ul[e]??null;return C("div",{className:`dsh-pe-notice dsh-pe-notice-${e}`,role:e==="error"?"alert":"status"},r===null?null:C("span",{className:"dsh-pe-notice-icon","aria-hidden":!0},C(r)),t)}function Zt({label:e,htmlFor:t,wide:r,hint:n,children:o}){return C("div",{className:`dsh-pe-field${r?" dsh-pe-field-wide":""}`},C("label",{htmlFor:t},e),o,n===void 0?null:C("p",{className:"dsh-pe-hint"},n))}function Qo({size:e=16}){return C(Go,{size:e})}function ea({t:e,profile:t,active:r,activeExists:n,isCreating:o,routes:a,modelsStatus:s}){if(o||!n)return null;let i=(h,d,g,m)=>C("div",{className:`dsh-pe-summary-row${m===void 0?"":` ${m}`}`,"data-line":h},C("div",{className:"dsh-pe-summary-label"},d),C("div",{className:"dsh-pe-summary-value"},g));if(r===ne)return C("div",{className:"dsh-pe-summary","data-summary":"default"},i("model",e("summaryModelLabel"),e("defaultModel")),i("temperature",e("temperature"),e("defaultTemperature")),i("reasoning",e("reasoning"),e("defaultReasoning")),i("prompt",e("prompt"),e("defaultPrompt"),"dsh-pe-summary-prompt"));if(t===void 0)return null;let l=a.find(h=>Mt(h,t)),c=l===void 0?t.model:Fr(l),p=t.reasoningEffort===""?e("reasoningDefault"):l?.reasoningEfforts?.find(h=>h.id===t.reasoningEffort)?.name??t.reasoningEffort,u=s!=="ready",f=typeof t.prompt=="string"?t.prompt:"";return C("div",{className:"dsh-pe-summary","data-summary":"custom"},i("model",e("summaryModelLabel"),u?"\u2026":c),i("temperature",e("temperature"),Number.isFinite(t.temperature)?String(t.temperature):"\u2026"),i("reasoning",e("reasoning"),u?"\u2026":p),i("prompt",e("prompt"),f.trim()===""?e("promptEmptySummary"):f,"dsh-pe-summary-prompt"))}function ta({t:e,promptOpen:t,setPromptOpen:r}){return C("div",{id:"dsh-pe-profile-editor",className:"dsh-pe-editor"},C("div",{className:"dsh-pe-readonly"},C("div",{className:"dsh-pe-readonly-item"},C("span",null,e("model")),C("span",null,e("defaultModel"))),C("div",{className:"dsh-pe-readonly-item"},C("span",null,e("temperature")),C("span",null,e("defaultTemperature"))),C("div",{className:"dsh-pe-readonly-item"},C("span",null,e("reasoning")),C("span",null,e("defaultReasoning"))),C("div",{className:"dsh-pe-readonly-item"},C("span",null,e("prompt")),C("span",null,e("defaultPrompt")))),C("p",{className:"dsh-pe-hint"},e("defaultPromptNote")),C("div",{className:t?"dsh-pe-prompt-box":void 0},C("div",{className:"dsh-pe-prompt-head"},C("strong",null,e("promptConfiguration")),C("button",{type:"button",className:"dsh-pe-btn dsh-pe-btn-link","aria-expanded":t,"aria-controls":"dsh-pe-default-prompt",onClick:()=>{r(n=>!n)}},e(t?"hidePrompt":"showPrompt"))),t?C("div",{className:"dsh-pe-field dsh-pe-field-wide"},C("textarea",{id:"dsh-pe-default-prompt",readOnly:!0,value:Mr,"aria-label":e("prompt"),spellCheck:!1})):null))}function Ur({t:e,draft:t,writable:r,busy:n,dirty:o,isCreating:a,validation:s,routes:i,modelsStatus:l,promptOpen:c,onUpdate:p,onSave:u,onDiscard:f,onCancelCreate:h,onTogglePrompt:d}){if(t===void 0)return null;let g=i.find(S=>Mt(S,t)),m=g===void 0?[{provider:t.provider,providerName:t.provider,model:t.model,name:t.model,reasoningEfforts:[]},...i]:i,w=g?.reasoningEfforts??[],T=t.reasoningEffort===""||w.some(S=>S.id===t.reasoningEffort),N=s!==null&&!s.ok,v=N?s.message:"",A=v===e("nameRequired")||v===e("nameTaken"),x=v===e("modelRequired"),R=v===e("promptRequired"),y=v===e("temperatureInvalid"),k="dsh-pe-validation-error",E=a||o;return C("div",{id:"dsh-pe-profile-editor",className:"dsh-pe-editor"},C("div",{className:"dsh-pe-fields"},C(Zt,{label:e("profileName"),htmlFor:"dsh-pe-profile-name"},C("input",{id:"dsh-pe-profile-name",type:"text",value:t.name,maxLength:80,disabled:n||!r,"aria-invalid":A?"true":void 0,"aria-describedby":A?k:void 0,onChange:S=>{p({name:S.target.value})}})),C(Zt,{label:e("model"),htmlFor:"dsh-pe-model"},C("select",{id:"dsh-pe-model",value:ut(t.provider,t.model),disabled:n||!r,"aria-invalid":x?"true":void 0,"aria-describedby":x?k:void 0,onChange:S=>{let P=Dr(S.target.value);if(P===null)return;let W=i.find(V=>Mt(V,{...P,name:""}))?.reasoningEfforts?.some(V=>V.id===t.reasoningEffort)?t.reasoningEffort:"";p({...P,reasoningEffort:W})}},m.map(S=>C("option",{key:ut(S.provider,S.model),value:ut(S.provider,S.model)},Fr(S))))),C(Zt,{label:e("temperature"),htmlFor:"dsh-pe-temperature",hint:y?e("temperatureInvalid"):void 0},C("input",{id:"dsh-pe-temperature",type:"number",min:0,max:2,step:.1,value:String(t.temperature),disabled:n||!r,"aria-invalid":y?"true":void 0,onChange:S=>{p({temperature:S.target.value})}})),C(Zt,{label:e("reasoning"),htmlFor:"dsh-pe-reasoning",hint:l==="ready"&&!T?e("reasoningUnsupported"):void 0},C("select",{id:"dsh-pe-reasoning",value:t.reasoningEffort,disabled:n||!r,onChange:S=>{p({reasoningEffort:S.target.value})}},C("option",{value:""},e("reasoningDefault")),t.reasoningEffort!==""&&!T?C("option",{value:t.reasoningEffort},t.reasoningEffort):null,w.map(S=>C("option",{key:S.id,value:S.id},S.name)))),C("div",{className:`dsh-pe-field dsh-pe-field-wide${c?" dsh-pe-prompt-box":""}`},C("div",{className:"dsh-pe-prompt-head"},C("strong",null,e("promptConfiguration")),C("button",{type:"button",className:"dsh-pe-btn dsh-pe-btn-link","aria-expanded":c,"aria-controls":"dsh-pe-custom-prompt",onClick:d},e(c?"hidePrompt":"showPrompt"))),c?C(qr.default.Fragment,null,C("textarea",{id:"dsh-pe-custom-prompt",value:t.prompt,maxLength:65536,disabled:n||!r,"aria-label":e("prompt"),"aria-invalid":R?"true":void 0,"aria-describedby":R?k:void 0,spellCheck:!1,onChange:S=>{p({prompt:S.target.value})}}),C("p",{className:"dsh-pe-char-count"},`${t.prompt.length} / 65536`)):null,C("p",{className:"dsh-pe-hint"},e("customPromptNote")))),N?C("p",{id:k,className:"dsh-pe-hint dsh-pe-hint-warn",role:"alert"},s.message):null,C("div",{className:"dsh-pe-actions"},a?C("span",{className:"dsh-pe-badge dsh-pe-badge-warn"},e("unsavedNewBadge")):o?C("span",{className:"dsh-pe-badge dsh-pe-badge-warn"},e("unsaved")):C("span",{className:"dsh-pe-hint dsh-pe-actions-status",role:"status"},e("allChangesSaved")),a?C("button",{type:"button",className:"dsh-pe-icon-btn",disabled:n,"aria-label":e("cancelCreate"),title:e("cancelCreate"),onClick:h},C(Ko)):o?C("button",{type:"button",className:"dsh-pe-icon-btn",disabled:n||!r,"aria-label":e("discard"),title:e("discard"),onClick:f},C($t)):null,E?C("button",{type:"button",className:"dsh-pe-icon-btn dsh-pe-icon-btn-primary",disabled:n||!r||!s?.ok,"aria-label":e("save"),title:e(n?"saving":"save"),onClick:u},C(n?jt:ht)):null))}function ra({t:e,sample:t,state:r,onChange:n,onRun:o,onCancel:a}){let s=r.status==="running";return C("div",{id:"dsh-pe-preview",className:"dsh-pe-preview"},C("div",{className:"dsh-pe-preview-head"},C("strong",null,e("previewTitle")),C("p",{className:"dsh-pe-hint"},e("previewHint"))),C("label",{className:"dsh-pe-preview-label",htmlFor:"dsh-pe-preview-input"},e("previewPlaceholder")),C("textarea",{id:"dsh-pe-preview-input",className:"dsh-pe-preview-input",rows:3,value:t,placeholder:e("previewPlaceholder"),onChange:i=>n(i.target.value)}),C("div",{className:"dsh-pe-preview-actions"},C("button",{id:"dsh-pe-preview-run",type:"button",className:"dsh-pe-btn",onClick:s?a:o},e(s?"cancel":"previewRun")),r.status==="error"?C(Oe,{kind:"error"},r.message):null,r.status==="cancelled"?C("span",{className:"dsh-pe-hint"},e("previewCancelled")):null),r.status==="done"?C("div",{className:"dsh-pe-preview-result"},C("label",{className:"dsh-pe-preview-label",htmlFor:"dsh-pe-preview-output"},e("previewResult")),C("textarea",{id:"dsh-pe-preview-output",className:"dsh-pe-preview-output",rows:6,readOnly:!0,value:r.text})):null)}var na="promptcraft-profiles",oa=1,pl=100,hl=256*1024,ml=120,fl=65536,gl={empty:"importEmpty","too-large":"importTooLarge","too-many":"importTooMany","invalid-json":"importInvalid","wrong-format":"importInvalid","wrong-version":"importInvalid","invalid-profile":"importInvalid"};function aa(e,t){return t(gl[e]??"importInvalid")}function sa(e){return typeof e=="object"&&e!==null&&!Array.isArray(e)}function ia(e){let t={format:na,version:oa,profiles:e.map(r=>({name:r.name,provider:r.provider,model:r.model,temperature:r.temperature,reasoningEffort:r.reasoningEffort??"",prompt:r.prompt}))};return`${JSON.stringify(t,null,2)}
`}function la(e=new Date){let t=String(e.getFullYear()),r=String(e.getMonth()+1).padStart(2,"0"),n=String(e.getDate()).padStart(2,"0");return`promptcraft-profiles-${t}-${r}-${n}.json`}function bl(e){if(!sa(e))return;let t=typeof e.name=="string"?e.name.trim():"";if(t===""||t.length>ml)return;let r=typeof e.provider=="string"?e.provider.trim():"",n=typeof e.model=="string"?e.model.trim():"";if(r===""||n==="")return;let o=e.temperature;if(typeof o!="number"||!Number.isFinite(o)||o<0||o>2)return;let a=e.reasoningEffort??"";if(typeof a!="string")return;let s=typeof e.prompt=="string"?e.prompt:"";if(!(s.trim()===""||s.length>fl))return{name:t,provider:r,model:n,temperature:o,reasoningEffort:a,prompt:s}}function ca(e){if(typeof e!="string")return{ok:!1,reason:"invalid-json"};let t=e.trim();if(t==="")return{ok:!1,reason:"empty"};if(new TextEncoder().encode(e).byteLength>hl)return{ok:!1,reason:"too-large"};let r;try{r=JSON.parse(t)}catch{return{ok:!1,reason:"invalid-json"}}if(!sa(r)||r.format!==na)return{ok:!1,reason:"wrong-format"};if(r.version!==oa)return{ok:!1,reason:"wrong-version"};if(!Array.isArray(r.profiles))return{ok:!1,reason:"invalid-json"};if(r.profiles.length===0)return{ok:!1,reason:"no-profiles"};if(r.profiles.length>pl)return{ok:!1,reason:"too-many"};let n=[];for(let o of r.profiles){let a=bl(o);if(a===void 0)return{ok:!1,reason:"invalid-profile"};n.push(a)}return{ok:!0,profiles:n}}function vl(e,t){if(!e.some(n=>n.name===t))return t;let r=2;for(;e.some(n=>n.name===`${t} ${r}`);)r+=1;return`${t} ${r}`}function da(e,t){let r=[...e],n=[];for(let o of t){let a={...o,id:pt(r),name:vl(r,o.name)};r.push(a),n.push(a)}return{profiles:r,added:n}}function ua(e,t){if(typeof document>"u"||typeof URL.createObjectURL!="function")return!1;let r=URL.createObjectURL(new Blob([t],{type:"application/json"})),n=document.createElement("a");return n.href=r,n.download=e,n.rel="noopener",n.click(),n.remove?.(),setTimeout(()=>{URL.revokeObjectURL(r)},0),!0}var Le=require("react");var Hr=/[\uE100-\uE11D\uFFFC]/u,yl=/[\uE100-\uE11D\uFFFC]/gu,xl="{{DSH_REF_";function Ft(e,t=e.offset){return{source:e.source,ref:e.ref,offset:t,length:e.clipboardText.length,label:e.label,clipboardText:e.clipboardText,...e.appearance===void 0?{}:{appearance:e.appearance},...e.invalid===void 0?{}:{invalid:e.invalid}}}function nt(e){if(e===null||typeof e!="object"||typeof e.draft!="string"||!Array.isArray(e.occurrences))return null;let t=e.draft,r=0,n,o=0;if(e.claim!==void 0){let{name:c,token:p}=e.claim;if(typeof c!="string"||typeof p!="string")return null;let u=p.trimEnd();if(!/^\/\S/u.test(u)||!t.startsWith(u)||(r=t.startsWith(p)?p.length:t===u?u.length:-1,r<0))return null;n={name:c,token:p},o=u.length}let a=[],s=r;for(let c of e.occurrences){if(c===null||typeof c!="object")return null;let{source:p,ref:u,offset:f,label:h,clipboardText:d}=c;if(typeof p!="string"||typeof u!="string"||typeof h!="string"||typeof d!="string"||!Number.isInteger(f)||d.length===0||f<s||f+d.length>t.length||t.slice(f,f+d.length)!==d)return null;a.push(Ft(c)),s=f+d.length}let i=t.slice(r),l="";s=r;for(let c of a)l+=t.slice(s,c.offset),s=c.offset+c.length;return l+=t.slice(s),{argumentStart:r,argumentText:i,visibleText:l,command:n,references:a,snapshot:{text:t,references:a.map(c=>Ft(c)),...n===void 0?{}:{command:{token:n.token}}},detectArgumentStart:n===void 0?0:1+r-o,detectArgumentEnd:n===void 0?t.length:1+t.length-o,detectLength:(n===void 0?t.length:1+t.length-o)-a.reduce((c,p)=>c+p.length-1,0)}}function ha(e){return nt(e)?.snapshot??null}function wl(e,t){return e.length===t.length&&e.every((r,n)=>{let o=t[n];return r.source===o.source&&r.ref===o.ref&&r.offset===o.offset&&r.length===o.length&&r.label===o.label&&r.clipboardText===o.clipboardText&&r.appearance===o.appearance&&r.invalid===o.invalid})}function ma(e,t){return e===null||t===null||e.text!==t.text||!wl(e.references,t.references)?!1:e.command?.token===t.command?.token?!0:t.command!==void 0&&e.command===void 0&&e.text.startsWith(t.command.token.trimEnd())}function fa(e){let t=nt(e);return t!==null&&t.visibleText.replace(yl,"").trim()!==""}function qe(e,t=!1){if(t||e===void 0||e===null||e.phase!=="plain"&&e.phase!=="claimed")return"unavailable";let r=nt(e);return r===null||Hr.test(e.draft)?"unsupported":r.visibleText.trim()===""?"empty":null}function Sl(e){let t=xl;for(;e.includes(t);)t="{{X"+t.slice(2);return t}function pa(e){return e.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}function ga(e){let t=nt(e);if(t===null)return null;let r=Sl(t.argumentText),n=t.references.map((s,i)=>({...Ft(s),marker:`${r}${i+1}}}`})),o="",a=t.argumentStart;for(let s of n)o+=e.draft.slice(a,s.offset)+s.marker,a=s.offset+s.length;return o+=e.draft.slice(a),{draftRev:e.draftRev,originalDraft:e.draft,original:t.snapshot,argumentStart:t.argumentStart,detectArgumentStart:t.detectArgumentStart,detectArgumentEnd:t.detectArgumentEnd,command:t.command,markerBase:r,references:n,prompt:o,requestReferences:n.map(s=>({marker:s.marker,label:s.label,clipboardText:s.clipboardText,...s.appearance===void 0?{}:{appearance:s.appearance}}))}}function kl(e,t){if(typeof t!="string"||t.trim()==="")return{ok:!1,reason:"empty-text"};if(Hr.test(t))return{ok:!1,reason:"reserved-character"};if(e?.command!==void 0){let u=typeof e.command.token=="string"?e.command.token.trimEnd():typeof e.command.name=="string"&&e.command.name!==""?e.command.name.startsWith("/")?e.command.name:`/${e.command.name}`:"";if(u!==""){let f=pa(u);if(new RegExp(`^${f}(?:\\s|$)`,"u").test(t.trimStart()))return{ok:!1,reason:"command-prefix",prefix:u}}}let r=Array.isArray(e?.references)?e.references:[];if(r.length===0)return{ok:!0,matches:[]};let n=typeof e?.markerBase=="string"&&e.markerBase!==""?e.markerBase:null;if(n===null){let u=/^(.+?)1\}\}$/u.exec(r[0].marker);u!==null&&r.every((f,h)=>f.marker===`${u[1]}${h+1}}}`)&&(n=u[1])}if(n===null){let u=[],f=[],h=[],d=0,g=!1;for(let T=0;T<r.length;T+=1){let N=r[T].marker,v=t.indexOf(N);if(v<0){f.push(N);continue}let A=1,x=t.indexOf(N,v+N.length);for(;x>=0;)A+=1,x=t.indexOf(N,x+N.length);A>1&&h.push({marker:N,count:A}),v<d&&(g=!0),d=v+N.length,u.push({index:T,marker:N,start:v,end:v+N.length})}if(f.length>0)return{ok:!1,reason:"missing-marker",missing:f,duplicated:h};if(h.length>0)return{ok:!1,reason:"duplicate-marker",duplicated:h};if(g)return{ok:!1,reason:"marker-order"};let m="",w=0;for(let T of u)m+=t.slice(w,T.start),w=T.end;return m+=t.slice(w),m.trim()===""?{ok:!1,reason:"empty-prose"}:{ok:!0,matches:u}}let o=new RegExp(pa(n)+"(\\d+)\\}\\}","gu"),a=new Map,s=[],i=[];for(let u of t.matchAll(o)){let f=Number(u[1])-1,h=r[f];if(h===void 0||h.marker!==u[0]){s.push(u[0]);continue}a.set(h.marker,(a.get(h.marker)??0)+1),i.push({index:f,marker:u[0],start:u.index,end:u.index+u[0].length})}let l=r.filter(u=>!a.has(u.marker)).map(u=>u.marker),c=r.filter(u=>(a.get(u.marker)??0)>1).map(u=>({marker:u.marker,count:a.get(u.marker)}));if(s.length>0)return{ok:!1,reason:"invented-marker",invented:s,missing:l,duplicated:c};if(l.length>0)return{ok:!1,reason:"missing-marker",missing:l,duplicated:c};if(c.length>0)return{ok:!1,reason:"duplicate-marker",duplicated:c};if(i.length!==r.length||i.some((u,f)=>u.index!==f))return{ok:!1,reason:"marker-order"};let p=t.replace(o,"");return p.includes(n)?{ok:!1,reason:"malformed-marker"}:Hr.test(p)?{ok:!1,reason:"reserved-character"}:p.trim()===""?{ok:!1,reason:"empty-prose"}:{ok:!0,matches:i}}function Wr(e,t){let r=kl(e,t);if(!r.ok)return null;if(e.references.length===0)return{text:e.originalDraft.slice(0,e.argumentStart)+t,references:[],...e.command===void 0?{}:{command:{token:e.command.token}}};let n=[],o="",a=0;for(let s of r.matches){let i=e.references[s.index],l=t.slice(a,s.start);o+=l;let c=e.argumentStart+o.length;n.push(Ft(i,c)),o+=i.clipboardText,a=s.end}return o+=t.slice(a),{text:e.originalDraft.slice(0,e.argumentStart)+o,references:n,...e.command===void 0?{}:{command:{token:e.command.token}}}}function El(e,t){return e.source===t.source&&e.ref===t.ref&&e.label===t.label&&e.clipboardText===t.clipboardText&&e.appearance===t.appearance&&e.invalid===t.invalid}function Tl(e){let t=[],r=e.detectArgumentStart,n=e.argumentStart,o=0;for(let a of e.references){let s=e.detectArgumentStart+a.offset-e.argumentStart-o;t.push({start:r,end:s,text:e.snapshot.text.slice(n,a.offset)}),r=s+1,n=a.offset+a.length,o+=a.length-1}return t.push({start:r,end:e.detectLength,text:e.snapshot.text.slice(n)}),t}function Cl(e,t){let r=[],n=t;for(let o of e.references)r.push(e.text.slice(n,o.offset)),n=o.offset+o.length;return r.push(e.text.slice(n)),r}function Rl(e,t,r,n){let o=r;for(let a=t.length-1;a>=0;a-=1){let s=t[a];if(!e.insertText(s.originalText,{start:s.start,end:s.start+s.replacement.length,draftRev:o}))return!1;o=e.captureInsertion().draftRev}return e.insertText("",{start:n,end:n+1,draftRev:o})}function ba(e,t,r){let n=nt(t);if(n===null||n.references.length===0||n.references.length!==r.references.length||n.command?.token!==r.command?.token||n.snapshot.text.slice(0,n.argumentStart)!==r.text.slice(0,n.argumentStart))return!1;for(let l=0;l<n.references.length;l+=1)if(!El(n.references[l],r.references[l]))return!1;let o=Tl(n),a=Cl(r,n.argumentStart);if(o.length!==a.length||!e.insertText(" ",{start:n.detectLength,end:n.detectLength,draftRev:t.draftRev}))return!1;let s=e.captureInsertion().draftRev,i=[];for(let l=o.length-1;l>=0;l-=1){let c=o[l],p=l===o.length-1,u=a[l];if(!e.insertText(u,{start:c.start,end:c.end+(p?1:0),draftRev:s}))return Rl(e,i,s,n.detectLength),!1;i.push({start:c.start,originalText:c.text+(p?" ":""),replacement:u}),s=e.captureInsertion().draftRev}return e.persistDraft(),!0}function va(e,t,r,n){if(qe(t)!==null||t.draftRev!==r.draftRev||t.draft!==r.originalDraft)return!1;let o=Wr(r,n);return o===null?!1:r.references.length!==0?ba(e,t,o):e.insertText(o.text.slice(r.argumentStart),{start:r.detectArgumentStart,end:r.detectArgumentEnd,draftRev:r.draftRev})?(e.persistDraft(),!0):!1}function Yr(e,t){return e===t}function Bt(e,t,r,n=!1){return e!=null&&Yr(r,e.sessionId)&&qe(t,n)===null&&ma(ha(t),e.enhanced)}function ya(e,t,r,n){if(qe(t)!==null||!ma(ha(t),n))return!1;if(r.references.length!==0||n.references.length!==0)return ba(e,t,r);let o=nt(t);if(o===null||(r.command!==void 0||n.command!==void 0)&&o.command===void 0)return!1;let a=r.command?.token.length??0;return e.insertText(r.text.slice(a),{start:o.detectArgumentStart,end:o.detectArgumentEnd,draftRev:t.draftRev})?(e.persistDraft(),!0):!1}var Al=new Set(["empty-input","input-too-large","unavailable","timeout","truncated","structure-mismatch","invalid-output"]);function zt(e){let t=typeof e?.code=="string"?e.code:"",r=t.startsWith("promptEnhancer/")?t.slice(15):"";return Al.has(r)?`error.${r}`:"error.failed"}var qt={status:"idle"};function xa({preview:e,t,resetKey:r}){let[n,o]=(0,Le.useState)(!1),[a,s]=(0,Le.useState)(""),[i,l]=(0,Le.useState)(qt),c=(0,Le.useRef)(null),p=()=>{let d=c.current;d!==null&&(c.current=null,d.abort())};(0,Le.useEffect)(()=>{p(),o(!1),s(""),l(qt)},[r]),(0,Le.useEffect)(()=>()=>{p()},[]);let u=()=>{if(n){p(),l(qt),o(!1);return}o(!0),l(qt)},f=()=>{c.current!==null&&(p(),l({status:"cancelled"}))},h=async()=>{if(c.current!==null)return;let d=a.trim();if(d===""){l({status:"error",message:t("previewEmpty")});return}let g=new AbortController,m={abort:()=>{g.abort()}};c.current=m,l({status:"running"});try{let w=await e({prompt:d},g.signal);if(c.current!==m)return;if(c.current=null,!w.ok){l({status:"error",message:t(zt(w.error))});return}l({status:"done",text:w.value.text})}catch{if(c.current!==m)return;c.current=null,l({status:"error",message:t("error.failed")})}};return{open:n,sample:a,setSample:s,state:i,running:i.status==="running",toggle:u,run:h,cancel:f}}var oe=require("react");var Sa=le(require("react"),1),{useCallback:wa,useSyncExternalStore:Nl}=Sa.default;function Ut(e){let t=wa(n=>e.subscribe(n),[e]),r=wa(()=>e.getSnapshot(),[e]);return Nl(t,r,r)}var Te=require("react"),Ll=2e4;function ka(e){let[t,r]=(0,Te.useState)({status:"loading",routes:[]}),n=(0,Te.useRef)(0),o=(0,Te.useRef)(null),a=(0,Te.useCallback)(async()=>{let s=++n.current;o.current?.abort();let i=new AbortController;o.current=i;let l=setTimeout(()=>{i.abort()},Ll);r(c=>({...c,status:"loading"}));try{let c=await e({},i.signal);if(s!==n.current)return;if(!c?.ok)throw new Error("Model catalog is unavailable");r({status:"ready",routes:c.value?.routes??[]})}catch{if(s!==n.current)return;r({status:"error",routes:[]})}finally{clearTimeout(l),o.current===i&&(o.current=null)}},[e]);return(0,Te.useEffect)(()=>{a()},[a]),(0,Te.useEffect)(()=>()=>{o.current?.abort(),o.current=null},[]),{models:t,loadModels:a}}var Pl=[],Ht="__dsh_pe_new_profile__",Il=1e3;function Ea({form:e,navigation:t,draftStore:r,listModels:n,t:o}){let a=Ut(e),s=a.value,i=s?.activeProfile??ne,l=s?.profiles??Pl,c=i===ne?void 0:l.find(B=>B.id===i),p=i===ne||c!==void 0,[u,f]=(0,oe.useState)(()=>t?.request??0),[h,d]=(0,oe.useState)(()=>({drafts:{...r?.drafts??{}},dirty:new Set(r?.dirty??[])})),[g,m]=(0,oe.useState)(()=>r?.pending?{...r.pending}:null),[w,T]=(0,oe.useState)(()=>!!r?.pending),[N,v]=(0,oe.useState)(!1),[A,x]=(0,oe.useState)(void 0),[R,y]=(0,oe.useState)(!1),[k,E]=(0,oe.useState)(void 0),[S,P]=(0,oe.useState)(void 0),{models:j,loadModels:W}=ka(n),V=(0,oe.useRef)(g);V.current=g;let I=(0,oe.useRef)(t?.handled??0),q=(0,oe.useRef)(0),$=g!==null;(0,oe.useEffect)(()=>{if(k===void 0)return;let B=setTimeout(()=>{E(void 0)},Il);return()=>{clearTimeout(B)}},[k]),(0,oe.useEffect)(()=>{if(typeof t?.subscribe=="function")return t.subscribe(()=>{f(t.request)})},[t]),(0,oe.useLayoutEffect)(()=>{t===void 0||t.request===I.current||(I.current=t.request,t.handled=t.request,x(void 0),E(void 0),P(void 0),T(!1),v(!1))},[t,u]),(0,oe.useEffect)(()=>{s!==void 0&&d(B=>{let Y={},de=new Set;for(let ee of l){let te=B.drafts[ee.id];B.dirty.has(ee.id)&&te!==void 0&&!zr(te,ee)?(Y[ee.id]=te,de.add(ee.id)):Y[ee.id]={...ee}}return{drafts:Y,dirty:de}})},[s,l]),(0,oe.useEffect)(()=>{r.drafts=h.drafts,r.dirty=h.dirty,r.pending=g},[r,h,g]);let F=$?g:i===ne||!p?void 0:h.drafts[i]??c,J=!$&&i!==ne&&p&&h.dirty.has(i),Z=a.writable===!0&&a.status==="ready",U=F===void 0?null:Mo(F,o,l,$?null:F.id),ae=async(B,Y,de=o("saveFailed"))=>{if(R)return!1;y(!0);try{return await e.mutate(B)?(P(void 0),E(Y==null||Y===""?void 0:{id:++q.current,text:Y}),!0):(E(void 0),P(de),!1)}catch{return E(void 0),P(de),!1}finally{y(!1)}},se=()=>{R||(m(null),T(!1),x(void 0),v(!1),P(void 0),E(void 0))},L=B=>{if($){m(ee=>ee===null?null:{...ee,...B});return}if(i===ne||c===void 0)return;let Y=i,de=c;d(ee=>{let te={...ee.drafts[Y]??de,...B},fe=new Set(ee.dirty);return zr(te,de)?fe.delete(Y):fe.add(Y),{drafts:{...ee.drafts,[Y]:te},dirty:fe}})},z=async B=>{if(B===Ht)return;if($&&B===i){se();return}if(B===i||!Z||B!==ne&&!l.some(de=>de.id===B))return;await ae([{op:"set",path:["activeProfile"],value:B}],o("activeSaved"),o("activateFailed"))&&(m(null),$&&T(!1),x(void 0),v(!1))},re=async()=>{if(F===void 0||U===null||!U.ok){U!==null&&(E(void 0),P(U.message));return}if($){let te=l.some(Lr=>Lr.id===U.value.id)?pt(l):U.value.id,fe={...U.value,id:te};if(!await ae([{op:"set",path:["profiles"],value:[...l,fe]},{op:"set",path:["activeProfile"],value:fe.id}],o("profileCreated")))return;let Nr=V.current;if(m(null),T(!1),v(!1),Nr!==null&&!Br(Nr,fe)){let Lr={...Nr,id:fe.id};d(Xn=>{let Qn=new Set(Xn.dirty);return Qn.add(fe.id),{drafts:{...Xn.drafts,[fe.id]:Lr},dirty:Qn}})}x(void 0);return}let B=F.id,Y=U.value,de=l.map(te=>te.id===B?Y:te);await ae([{op:"set",path:["profiles"],value:de}],o("saved"))&&(d(te=>{let fe=te.drafts[B];if(fe!==void 0&&!Br(fe,Y))return te;let Ar=new Set(te.dirty);return Ar.delete(B),{drafts:{...te.drafts,[B]:{...Y}},dirty:Ar}}),x(void 0),T(!1),v(!1))},Ae=()=>{if(R||!Z||$||j.status!=="ready"||j.routes.length===0)return;let B=pt(l),Y;try{Y=Co(j.routes,l,B,_o(l,o))}catch{E(void 0),P(o("modelsEmpty"));return}m(Y),T(!0),x(void 0),v(!1),P(void 0),E(void 0)},Ne=()=>{if(l.length!==0)return{filename:la(),text:ia(l)}},pe=async B=>{if(R)return!1;if(!Z)return E(void 0),P(o("readOnly")),!1;if($)return E(void 0),P(o("importWhileEditing")),!1;let Y=ca(B);if(!Y.ok)return E(void 0),P(aa(Y.reason,o)),!1;let{profiles:de,added:ee}=da(l,Y.profiles),te=await ae([{op:"set",path:["profiles"],value:de}],o("importedProfiles").replace("{count}",String(ee.length)),o("importFailed"));return te&&(x(void 0),v(!1)),te},M=B=>{E(void 0),P(B)},he=()=>{if($||F===void 0||c===void 0)return;let B=F.id;d(Y=>{let de=new Set(Y.dirty);return de.delete(B),{drafts:{...Y.drafts,[B]:{...c}},dirty:de}}),x(void 0),P(void 0),E(void 0),T(!1),v(!1)},ye=async()=>{if($||F===void 0)return;let B=F.id;if(A!==B){x(B);return}let Y=l.filter(ee=>ee.id!==B);await ae([{op:"set",path:["profiles"],value:Y},{op:"set",path:["activeProfile"],value:ne}],o("saved"))&&(d(ee=>{let te={...ee.drafts};delete te[B];let fe=new Set(ee.dirty);return fe.delete(B),{drafts:te,dirty:fe}}),T(!1),v(!1),x(void 0))},ie=()=>{w?(T(!1),v(!1),x(void 0)):T(!0)},tt=()=>{v(B=>!B)},dt=R||!Z||$||j.status!=="ready"||j.routes.length===0,Lt=Z?$?o("addProfilePending"):j.status==="ready"&&j.routes.length>0?o("addProfile"):o("addProfileDisabled"):o("readOnly"),Ps=j.status!=="ready"||j.routes.length===0,Is=$||p,Jn=a.status==="ready"&&!a.writable,_s=!p||Jn||S!==void 0||k!==void 0,Os=g===null?"":`${g.name.trim()||o("newProfile")} \xB7 ${o("unsavedNew")}`;return{snapshot:a,value:s,active:i,profiles:l,activeProfile:c,activeExists:p,models:j,loadModels:W,busy:R,notice:k,error:S,pendingProfile:g,detailsOpen:w,promptOpen:N,confirmDelete:A,draft:F,dirty:J,writable:Z,validation:U,isCreating:$,addDisabled:dt,addTitle:Lt,showModelStatus:Ps,showDetailsToggle:Is,readOnlyNotice:Jn,hasNotices:_s,pendingLabel:Os,actions:{write:ae,cancelCreate:se,updateDraft:L,selectProfile:z,save:re,addProfile:Ae,discard:he,requestDelete:ye,toggleDetails:ie,togglePrompt:tt,exportProfiles:Ne,importProfiles:pe,reportError:M}}}var O=ft.default.createElement;function Ta({form:e,navigation:t,listModels:r,draftStore:n,t:o,preview:a}){let{snapshot:s,value:i,active:l,profiles:c,activeProfile:p,activeExists:u,models:f,loadModels:h,busy:d,notice:g,error:m,detailsOpen:w,promptOpen:T,confirmDelete:N,draft:v,dirty:A,writable:x,validation:R,isCreating:y,addDisabled:k,addTitle:E,showModelStatus:S,showDetailsToggle:P,readOnlyNotice:j,hasNotices:W,pendingLabel:V,actions:I}=Ea({form:e,navigation:t,draftStore:n,listModels:r,t:o}),q=xa({preview:a,t:o,resetKey:l}),$=ft.default.useRef(null),F=()=>{let U=I.exportProfiles();U!==void 0&&ua(U.filename,U.text)},J=U=>{let ae=U.target,se=ae.files?.[0];se!==void 0&&(async()=>{try{await I.importProfiles(await se.text())}catch{I.reportError(o("importFailed"))}finally{ae.value=""}})()},Z=i===void 0?O("div",{className:"dsh-pe-loading"},s.status==="unavailable"?o("unavailable"):o("loading")):O(ft.default.Fragment,null,O("div",{className:"dsh-pe-header"},O("div",{className:"dsh-pe-header-icon"},O(Jo,{size:26})),O("div",{className:"dsh-pe-head"},O("h2",null,o("settingsNav")),O("p",null,o("settingsDescription")))),O("div",{className:"dsh-pe-panel"},O("div",{className:"dsh-pe-panel-head"},O("div",{className:"dsh-pe-head"},O("strong",null,o("profileList")),O("p",null,o("profileSummary"))),O("div",{className:"dsh-pe-panel-controls"},O("div",{className:"dsh-pe-select-wrap"},O("select",{id:"dsh-pe-profile-select",className:"dsh-pe-profile-select","aria-label":o("profileList"),value:y?Ht:l,disabled:d||!x,onChange:U=>{I.selectProfile(U.target.value)}},u?null:O("option",{value:l,disabled:!0},o("invalidActiveOption")),O("option",{value:ne},o("defaultProfile")),c.map(U=>O("option",{key:U.id,value:U.id},Zr(U))),y?O("option",{value:Ht},V):null),O("span",{className:"dsh-pe-select-chevron","aria-hidden":!0},O(Fo))),O("button",{id:"dsh-pe-export-profiles",type:"button",className:"dsh-pe-icon-btn",disabled:d||c.length===0,"aria-label":o("exportProfiles"),title:c.length===0?o("exportEmpty"):o("exportProfiles"),onClick:F},O(Uo)),O("button",{id:"dsh-pe-import-profiles",type:"button",className:"dsh-pe-icon-btn",disabled:d||!x||y,"aria-label":o("importProfiles"),title:o(y?"importWhileEditing":x?"importProfiles":"readOnly"),onClick:()=>{$.current?.click?.()}},O(Ho)),O("input",{id:"dsh-pe-import-file",type:"file",accept:"application/json,.json",style:{display:"none"},onChange:J,tabIndex:-1,"aria-hidden":!0}),P?O("button",{type:"button",id:"dsh-pe-edit-profile",className:"dsh-pe-icon-btn","aria-expanded":w,"aria-controls":"dsh-pe-profile-editor","aria-label":o(w?"collapseDetails":"details"),title:o(w?"collapseDetails":"details"),onClick:I.toggleDetails},O(zo)):null,!y&&u&&l!==ne?O("button",{type:"button",className:`dsh-pe-icon-btn dsh-pe-icon-btn-danger${N===l?" dsh-pe-icon-btn-danger-confirm":""}`,disabled:d||!x||A,title:o(A?"deleteDirtyNote":N===l?"confirmDelete":"deleteProfile"),"aria-label":o(N===l?"confirmDelete":"deleteProfile"),onClick:()=>{I.requestDelete()}},O(qo)):null,O("button",{id:"dsh-pe-add-profile",type:"button",className:"dsh-pe-icon-btn",disabled:k,"aria-label":k?E:o("addProfile"),title:E,onClick:()=>{I.addProfile()}},O(Bo)),O("button",{id:"dsh-pe-preview-toggle",type:"button",className:`dsh-pe-icon-btn${q.open?" dsh-pe-icon-btn-primary":""}`,disabled:d||y,"aria-expanded":q.open,"aria-controls":"dsh-pe-preview","aria-label":q.open?o("previewClose"):o("previewOpen"),title:y?o("previewWhileEditing"):q.open?o("previewClose"):o("previewOpen"),onClick:q.toggle},O(Wo)))),S?O("div",{className:"dsh-pe-model-status"},f.status==="loading"?O("span",{className:"dsh-pe-hint"},o("modelsLoading")):null,f.status==="error"?O(ft.default.Fragment,null,O("span",{className:"dsh-pe-hint dsh-pe-hint-warn"},o("modelsFailed")),O("button",{type:"button",className:"dsh-pe-btn",onClick:()=>{h()}},o("retryModels"))):null,f.status==="ready"&&f.routes.length===0?O("span",{className:"dsh-pe-hint"},o("noModelsHint")):null):null,w?null:O(ea,{t:o,profile:p,active:l,activeExists:u,isCreating:y,routes:f.routes,modelsStatus:f.status}),!y&&!u?O("div",{className:"dsh-pe-editor"},O("p",{className:"dsh-pe-hint dsh-pe-hint-warn"},o("invalidActiveHint"))):w?y?O(Ur,{t:o,draft:v,writable:x,busy:d,dirty:!0,isCreating:!0,validation:v===void 0?null:R,routes:f.routes,modelsStatus:f.status,promptOpen:T,onUpdate:I.updateDraft,onSave:()=>{I.save()},onDiscard:I.discard,onCancelCreate:I.cancelCreate,onTogglePrompt:I.togglePrompt}):l===ne?O(ta,{t:o,promptOpen:T,setPromptOpen:I.togglePrompt}):O(Ur,{t:o,draft:v,writable:x,busy:d,dirty:A,isCreating:!1,validation:v===void 0?null:R,routes:f.routes,modelsStatus:f.status,promptOpen:T,onUpdate:I.updateDraft,onSave:()=>{I.save()},onDiscard:I.discard,onCancelCreate:I.cancelCreate,onTogglePrompt:I.togglePrompt}):null),q.open?O(ra,{t:o,sample:q.sample,state:q.state,onChange:q.setSample,onRun:()=>{q.run()},onCancel:q.cancel}):null,W?O("div",{className:"dsh-pe-notices"},u?null:O(Oe,{kind:"warn"},o("invalidActive")),j?O(Oe,{kind:"warn"},o("readOnly")):null,m!==void 0?O(Oe,{kind:"error"},m):null,g!==void 0?O(Oe,{kind:"ok"},g.text):null):null);return O("div",{className:"dsh-pe-settings-page","aria-busy":d},O(rt),Z)}var Wt=le(require("react"),1);var Se=Wt.default.createElement;function Ca({form:e,openPage:t,t:r}){let n=Ut(e),[o,a]=(0,Wt.useState)(!1),s=n.value===void 0?r("loading"):Io(n.value,r);return Se("div",{className:"dsh-pe-settings-row"},Se(rt),Se("button",{type:"button",className:"dsh-pe-settings-link",onClick:()=>{a(!1);try{let i=t();i&&typeof i.catch=="function"&&i.catch(()=>a(!0))}catch{a(!0)}}},Se("span",{className:"dsh-pe-settings-text"},Se("span",{className:"dsh-pe-settings-title"},r("settingsRow")),Se("span",{className:"dsh-pe-settings-desc"},r("settingsRowDescription"))),Se("span",{className:"dsh-pe-settings-value"},Se("span",null,`${r("currentProfile")}: `,Se("span",{className:"dsh-pe-settings-value-name"},s)),Se(Zo))),o?Se(Oe,{kind:"error"},r("openFailed")):null)}var gt="prompt-enhancer",Kr=Ot;function Ra(e,{form:t,navigation:r,listModels:n,preview:o}){let a=e.locale.bind(gt),s=()=>$r(e,Kr),i=Po(),l=Lo(e,["slots","slots.entries","configForms"]);l.length>0&&console.warn(`prompt-enhancer: DSH capabilities changed or missing: ${l.join(", ")}; affected settings surfaces are disabled`);let c=(p,u)=>{try{u()}catch(f){console.warn(`prompt-enhancer: ${p} unavailable in this DSH version: ${f?.message??f}`)}};c("settings.general.item",()=>e.slots.inject("settings.general.item",()=>e.slots.register({name:"settings.general.item",id:"prompt-enhancer",order:25,locale:gt,inject:()=>({form:t,openPage:s})},Ca))),c("settings.section",()=>e.slots.inject("settings.section",()=>e.slots.register({name:"settings.section",id:Kr,order:25,label:()=>a("settingsNav"),locale:gt,inject:()=>({form:t,navigation:r,listModels:n,draftStore:i,preview:o})},Ta))),c("settings.section.icon",()=>e.slots.inject("settings.section.icon",()=>e.slots.register({name:"settings.section.icon",id:Kr,order:25,locale:gt},Qo)))}function Aa(e,{form:t,navigation:r}){if(typeof e.contextMenus?.register!="function")return;let n=e.locale.bind(gt);try{e.effect(()=>e.contextMenus.register({id:"prompt-enhancer",target:"prompt-enhancer.button",order:20,resolve(o){let a=Do(o);return[{id:"configure-prompt",label:n("configurePrompt"),failureLabel:n("openFailed"),run:async()=>await No(e,r,a??jo(t))}]}}),"prompt-enhancer: configure prompt menu")}catch(o){console.warn(`prompt-enhancer: contextMenus unavailable in this DSH version: ${o?.message??o}`)}}var _l={enhance:"\u589E\u5F3A\u63D0\u793A\u8BCD",cancel:"\u53D6\u6D88\u589E\u5F3A",cancelled:"\u5DF2\u53D6\u6D88\u589E\u5F3A",empty:"\u5148\u8F93\u5165\u63D0\u793A\u8BCD",unsupported:"\u547D\u4EE4\u6216\u5F15\u7528\u7ED3\u6784\u5F02\u5E38\uFF0C\u6682\u4E0D\u652F\u6301\u589E\u5F3A",unavailable:"\u5F53\u524D\u8F93\u5165\u6846\u4E0D\u53EF\u589E\u5F3A",conflict:"\u8349\u7A3F\u5DF2\u53D8\u5316\uFF0C\u672A\u5E94\u7528\u64CD\u4F5C",undo:"\u64A4\u9500\u589E\u5F3A\uFF0C\u8FD4\u56DE\u539F\u59CB\u63D0\u793A\u8BCD",applied:"\u5DF2\u5E94\u7528\u589E\u5F3A\uFF0C\u70B9\u51FB \u2726 \u6309\u94AE\u53EF\u64A4\u9500","error.empty-input":"\u8BF7\u5148\u8F93\u5165\u63D0\u793A\u8BCD","error.input-too-large":"\u63D0\u793A\u8BCD\u8FC7\u957F\uFF0C\u8BF7\u7F29\u77ED\u540E\u91CD\u8BD5","error.unavailable":"\u5F53\u524D\u6DA6\u8272\u6A21\u578B\u4E0D\u53EF\u7528\uFF0C\u8BF7\u68C0\u67E5\u6A21\u578B\u6216\u6863\u4F4D\u8BBE\u7F6E","error.timeout":"\u589E\u5F3A\u8D85\u65F6\uFF0C\u8BF7\u91CD\u8BD5","error.truncated":"\u6A21\u578B\u8F93\u51FA\u8FBE\u5230\u4E0A\u9650\u88AB\u622A\u65AD\uFF0C\u8349\u7A3F\u672A\u4FEE\u6539\uFF0C\u8BF7\u7F29\u77ED\u5185\u5BB9\u6216\u8C03\u4F4E\u63A8\u7406\u6863\u540E\u91CD\u8BD5","error.structure-mismatch":"\u6A21\u578B\u672A\u5B8C\u6574\u4FDD\u7559\u547D\u4EE4\u6216\u5F15\u7528\uFF0C\u8349\u7A3F\u672A\u4FEE\u6539\uFF0C\u8BF7\u91CD\u8BD5","error.invalid-output":"\u6A21\u578B\u672A\u8FD4\u56DE\u6709\u6548\u7684\u7EAF\u6587\u672C\u7ED3\u679C\uFF0C\u8349\u7A3F\u672A\u4FEE\u6539\uFF0C\u8BF7\u91CD\u8BD5","error.failed":"\u589E\u5F3A\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u6A21\u578B\u670D\u52A1\u540E\u91CD\u8BD5"},Ol={enhance:"Enhance prompt",cancel:"Cancel enhancement",cancelled:"Enhancement cancelled",empty:"Enter a prompt first",unsupported:"The command or reference structure is invalid",unavailable:"This composer cannot be enhanced right now",conflict:"The draft changed, so no result was applied",undo:"Undo enhancement and restore the original prompt",applied:"Enhancement applied \u2014 click the \u2726 button to undo","error.empty-input":"Enter a prompt before enhancing it","error.input-too-large":"The prompt is too long. Shorten it and retry.","error.unavailable":"The enhancement model is unavailable. Check the model or profile settings.","error.timeout":"Enhancement timed out. Try again.","error.truncated":"The model output was truncated at the token limit. Your draft is unchanged; shorten the prompt or lower the reasoning effort and try again.","error.structure-mismatch":"The model did not preserve every command or reference. Your draft is unchanged; try again.","error.invalid-output":"The model did not return a valid plain-text prompt. Your draft is unchanged; try again.","error.failed":"Enhancement failed. Check the model service and try again."},Ml={enhance:"\u30D7\u30ED\u30F3\u30D7\u30C8\u3092\u5F37\u5316",cancel:"\u5F37\u5316\u3092\u30AD\u30E3\u30F3\u30BB\u30EB",cancelled:"\u5F37\u5316\u3092\u30AD\u30E3\u30F3\u30BB\u30EB\u3057\u307E\u3057\u305F",empty:"\u5148\u306B\u30D7\u30ED\u30F3\u30D7\u30C8\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044",unsupported:"\u30B3\u30DE\u30F3\u30C9\u307E\u305F\u306F\u53C2\u7167\u306E\u69CB\u9020\u304C\u4E0D\u6B63\u306A\u305F\u3081\u3001\u5F37\u5316\u3067\u304D\u307E\u305B\u3093",unavailable:"\u73FE\u5728\u3053\u306E\u5165\u529B\u6B04\u306F\u5F37\u5316\u3067\u304D\u307E\u305B\u3093",conflict:"\u4E0B\u66F8\u304D\u304C\u5909\u66F4\u3055\u308C\u305F\u305F\u3081\u3001\u7D50\u679C\u3092\u9069\u7528\u3057\u307E\u305B\u3093\u3067\u3057\u305F",undo:"\u5F37\u5316\u3092\u5143\u306B\u623B\u3057\u3066\u5143\u306E\u30D7\u30ED\u30F3\u30D7\u30C8\u306B\u623B\u3059",applied:"\u5F37\u5316\u3092\u9069\u7528\u3057\u307E\u3057\u305F\u3002\u2726 \u30DC\u30BF\u30F3\u3067\u5143\u306B\u623B\u305B\u307E\u3059","error.empty-input":"\u5F37\u5316\u3059\u308B\u524D\u306B\u30D7\u30ED\u30F3\u30D7\u30C8\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044","error.input-too-large":"\u30D7\u30ED\u30F3\u30D7\u30C8\u304C\u9577\u3059\u304E\u307E\u3059\u3002\u77ED\u304F\u3057\u3066\u518D\u8A66\u884C\u3057\u3066\u304F\u3060\u3055\u3044","error.unavailable":"\u5F37\u5316\u30E2\u30C7\u30EB\u3092\u5229\u7528\u3067\u304D\u307E\u305B\u3093\u3002\u30E2\u30C7\u30EB\u307E\u305F\u306F\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u8A2D\u5B9A\u3092\u78BA\u8A8D\u3057\u3066\u304F\u3060\u3055\u3044","error.timeout":"\u5F37\u5316\u304C\u30BF\u30A4\u30E0\u30A2\u30A6\u30C8\u3057\u307E\u3057\u305F\u3002\u518D\u8A66\u884C\u3057\u3066\u304F\u3060\u3055\u3044","error.truncated":"\u30E2\u30C7\u30EB\u51FA\u529B\u304C\u30C8\u30FC\u30AF\u30F3\u4E0A\u9650\u3067\u6253\u3061\u5207\u3089\u308C\u307E\u3057\u305F\u3002\u4E0B\u66F8\u304D\u306F\u5909\u66F4\u3055\u308C\u3066\u3044\u307E\u305B\u3093\u3002\u5185\u5BB9\u3092\u77ED\u304F\u3059\u308B\u304B\u63A8\u8AD6\u30EC\u30D9\u30EB\u3092\u4E0B\u3052\u3066\u518D\u8A66\u884C\u3057\u3066\u304F\u3060\u3055\u3044","error.structure-mismatch":"\u30E2\u30C7\u30EB\u304C\u3059\u3079\u3066\u306E\u30B3\u30DE\u30F3\u30C9\u307E\u305F\u306F\u53C2\u7167\u3092\u4FDD\u6301\u3057\u3066\u3044\u307E\u305B\u3093\u3002\u4E0B\u66F8\u304D\u306F\u5909\u66F4\u3055\u308C\u3066\u3044\u307E\u305B\u3093\u3002\u518D\u8A66\u884C\u3057\u3066\u304F\u3060\u3055\u3044","error.invalid-output":"\u30E2\u30C7\u30EB\u304C\u6709\u52B9\u306A\u30D7\u30EC\u30FC\u30F3\u30C6\u30AD\u30B9\u30C8\u3092\u8FD4\u3057\u307E\u305B\u3093\u3067\u3057\u305F\u3002\u4E0B\u66F8\u304D\u306F\u5909\u66F4\u3055\u308C\u3066\u3044\u307E\u305B\u3093\u3002\u518D\u8A66\u884C\u3057\u3066\u304F\u3060\u3055\u3044","error.failed":"\u5F37\u5316\u306B\u5931\u6557\u3057\u307E\u3057\u305F\u3002\u30E2\u30C7\u30EB\u30B5\u30FC\u30D3\u30B9\u3092\u78BA\u8A8D\u3057\u3066\u518D\u8A66\u884C\u3057\u3066\u304F\u3060\u3055\u3044"},Dl={enhance:"\uD504\uB86C\uD504\uD2B8 \uAC1C\uC120",cancel:"\uAC1C\uC120 \uCDE8\uC18C",cancelled:"\uAC1C\uC120\uC744 \uCDE8\uC18C\uD588\uC2B5\uB2C8\uB2E4",empty:"\uBA3C\uC800 \uD504\uB86C\uD504\uD2B8\uB97C \uC785\uB825\uD558\uC138\uC694",unsupported:"\uBA85\uB839 \uB610\uB294 \uCC38\uC870 \uAD6C\uC870\uAC00 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC544 \uAC1C\uC120\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4",unavailable:"\uC9C0\uAE08\uC740 \uC774 \uC785\uB825\uCC3D\uC744 \uAC1C\uC120\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4",conflict:"\uCD08\uC548\uC774 \uBCC0\uACBD\uB418\uC5B4 \uACB0\uACFC\uB97C \uC801\uC6A9\uD558\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4",undo:"\uAC1C\uC120\uC744 \uB418\uB3CC\uB824 \uC6D0\uB798 \uD504\uB86C\uD504\uD2B8\uB85C \uBCF5\uC6D0",applied:"\uAC1C\uC120\uC744 \uC801\uC6A9\uD588\uC2B5\uB2C8\uB2E4. \u2726 \uBC84\uD2BC\uC73C\uB85C \uB418\uB3CC\uB9B4 \uC218 \uC788\uC2B5\uB2C8\uB2E4","error.empty-input":"\uAC1C\uC120\uD558\uAE30 \uC804\uC5D0 \uD504\uB86C\uD504\uD2B8\uB97C \uC785\uB825\uD558\uC138\uC694","error.input-too-large":"\uD504\uB86C\uD504\uD2B8\uAC00 \uB108\uBB34 \uAE41\uB2C8\uB2E4. \uC904\uC778 \uD6C4 \uB2E4\uC2DC \uC2DC\uB3C4\uD558\uC138\uC694","error.unavailable":"\uAC1C\uC120 \uBAA8\uB378\uC744 \uC0AC\uC6A9\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. \uBAA8\uB378 \uB610\uB294 \uD504\uB85C\uD544 \uC124\uC815\uC744 \uD655\uC778\uD558\uC138\uC694","error.timeout":"\uAC1C\uC120 \uC2DC\uAC04\uC774 \uCD08\uACFC\uB418\uC5C8\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uC2DC\uB3C4\uD558\uC138\uC694","error.truncated":"\uBAA8\uB378 \uCD9C\uB825\uC774 \uD1A0\uD070 \uD55C\uB3C4\uC5D0\uC11C \uC798\uB838\uC2B5\uB2C8\uB2E4. \uCD08\uC548\uC740 \uBCC0\uACBD\uB418\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4. \uB0B4\uC6A9\uC744 \uC904\uC774\uAC70\uB098 \uCD94\uB860 \uC218\uC900\uC744 \uB0AE\uCD98 \uD6C4 \uB2E4\uC2DC \uC2DC\uB3C4\uD558\uC138\uC694","error.structure-mismatch":"\uBAA8\uB378\uC774 \uBAA8\uB4E0 \uBA85\uB839 \uB610\uB294 \uCC38\uC870\uB97C \uC720\uC9C0\uD558\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4. \uCD08\uC548\uC740 \uBCC0\uACBD\uB418\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uC2DC\uB3C4\uD558\uC138\uC694","error.invalid-output":"\uBAA8\uB378\uC774 \uC720\uD6A8\uD55C \uC77C\uBC18 \uD14D\uC2A4\uD2B8\uB97C \uBC18\uD658\uD558\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4. \uCD08\uC548\uC740 \uBCC0\uACBD\uB418\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uC2DC\uB3C4\uD558\uC138\uC694","error.failed":"\uAC1C\uC120\uC5D0 \uC2E4\uD328\uD588\uC2B5\uB2C8\uB2E4. \uBAA8\uB378 \uC11C\uBE44\uC2A4\uB97C \uD655\uC778\uD55C \uD6C4 \uB2E4\uC2DC \uC2DC\uB3C4\uD558\uC138\uC694"},jl={settingsRow:"PromptCraft \u8BBE\u7F6E",settingsRowDescription:"\u7BA1\u7406\u9ED8\u8BA4\u6863\u548C\u81EA\u5B9A\u4E49\u6863\u7684\u6DA6\u8272\u6A21\u578B\u4E0E\u63D0\u793A\u8BCD",settingsNav:"PromptCraft",settingsDescription:"\u6DA6\u8272\u63D0\u793A\u8BCD\u5DE5\u5177\uFF1A\u9ED8\u8BA4\u6863\u4FDD\u6301\u63D2\u4EF6\u539F\u6709\u884C\u4E3A\uFF1B\u81EA\u5B9A\u4E49\u6863\u53EF\u4EE5\u5206\u522B\u8BBE\u7F6E\u6A21\u578B\u3001\u6E29\u5EA6\u3001\u63A8\u7406\u6863\u548C\u63D0\u793A\u8BCD\u3002",configurePrompt:"\u914D\u7F6E\u63D0\u793A\u8BCD",openFailed:"\u65E0\u6CD5\u81EA\u52A8\u6253\u5F00 PromptCraft \u8BBE\u7F6E\uFF0C\u8BF7\u624B\u52A8\u6253\u5F00\u8BBE\u7F6E\u5E76\u9009\u62E9\u300CPromptCraft\u300D\u3002",defaultProfile:"\u9ED8\u8BA4\u6863",addProfile:"\u65B0\u5EFA\u81EA\u5B9A\u4E49\u6863",addProfileDisabled:"\u52A0\u8F7D\u5230\u53EF\u7528\u6A21\u578B\u540E\u624D\u80FD\u65B0\u5EFA\u6863\u4F4D",addProfilePending:"\u8BF7\u5148\u4FDD\u5B58\u6216\u53D6\u6D88\u5F53\u524D\u65B0\u5EFA\u7684\u6863\u4F4D",exportProfiles:"\u5BFC\u51FA\u6863\u4F4D",importProfiles:"\u5BFC\u5165\u6863\u4F4D",exportEmpty:"\u6CA1\u6709\u53EF\u5BFC\u51FA\u7684\u81EA\u5B9A\u4E49\u6863\u4F4D",importEmpty:"\u6587\u4EF6\u4E2D\u6CA1\u6709\u53EF\u5BFC\u5165\u7684\u6863\u4F4D",importTooLarge:"\u6587\u4EF6\u8FC7\u5927\uFF0C\u4E0A\u9650 256 KB",importTooMany:"\u4E00\u6B21\u6700\u591A\u5BFC\u5165 100 \u4E2A\u6863\u4F4D",importInvalid:"\u6863\u4F4D\u6570\u636E\u4E0D\u5B8C\u6574\u6216\u5B57\u6BB5\u8D85\u51FA\u8303\u56F4",importFailed:"\u5BFC\u5165\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u6587\u4EF6\u540E\u91CD\u8BD5\u3002",importedProfiles:"\u5DF2\u5BFC\u5165 {count} \u4E2A\u6863\u4F4D",importWhileEditing:"\u8BF7\u5148\u4FDD\u5B58\u6216\u53D6\u6D88\u5F53\u524D\u65B0\u5EFA\u7684\u6863\u4F4D\uFF0C\u518D\u5BFC\u5165",previewOpen:"\u8BD5\u8DD1\u5F53\u524D\u6863\u4F4D",previewClose:"\u5173\u95ED\u8BD5\u8DD1",previewTitle:"\u8BD5\u8DD1\u5F53\u524D\u6863\u4F4D",previewHint:"\u7528\u5F53\u524D\u4FDD\u5B58\u7684\u6863\u4F4D\u5BF9\u793A\u4F8B\u6587\u672C\u6267\u884C\u4E00\u6B21\u589E\u5F3A\u3002\u7ED3\u679C\u53EA\u5728\u672C\u9762\u677F\u5C55\u793A\uFF0C\u4E0D\u4F1A\u5199\u5165\u8F93\u5165\u6846\u3001\u4E5F\u4E0D\u4F1A\u53D1\u9001\u6D88\u606F\u3002",previewPlaceholder:"\u8F93\u5165\u4E00\u6BB5\u793A\u4F8B\u8349\u7A3F\u2026",previewRun:"\u8FD0\u884C\u8BD5\u8DD1",previewEmpty:"\u8BF7\u5148\u8F93\u5165\u793A\u4F8B\u6587\u672C",previewCancelled:"\u5DF2\u53D6\u6D88\u8BD5\u8DD1",previewResult:"\u589E\u5F3A\u7ED3\u679C",previewWhileEditing:"\u8BF7\u5148\u4FDD\u5B58\u6216\u53D6\u6D88\u5F53\u524D\u65B0\u5EFA\u7684\u6863\u4F4D\uFF0C\u518D\u8BD5\u8DD1",currentProfile:"\u5F53\u524D\u6863\u4F4D",profileList:"\u6DA6\u8272\u6863\u4F4D",profileName:"\u6863\u4F4D\u540D\u79F0",model:"\u6DA6\u8272\u6A21\u578B",temperature:"\u6E29\u5EA6",reasoning:"\u63A8\u7406\u6863",reasoningDefault:"\u6A21\u578B\u9ED8\u8BA4",reasoningUnsupported:"\u5F53\u524D\u6A21\u578B\u672A\u62A5\u544A\u6B64\u63A8\u7406\u6863",prompt:"\u63D0\u793A\u8BCD",promptConfiguration:"\u63D0\u793A\u8BCD\u914D\u7F6E",showPrompt:"\u67E5\u770B\u63D0\u793A\u8BCD",hidePrompt:"\u6536\u8D77\u63D0\u793A\u8BCD",defaultModel:"\u8DDF\u968F\u5F53\u524D\u4F1A\u8BDD\u6A21\u578B",defaultTemperature:"\u4F7F\u7528\u670D\u52A1\u9ED8\u8BA4\u503C",defaultReasoning:"\u6700\u4F4E\u53EF\u7528\u63A8\u7406\u6863",defaultPrompt:"\u5185\u7F6E\u63D0\u793A\u8BCD",defaultPromptNote:"\u9ED8\u8BA4\u6863\u4F7F\u7528\u5185\u7F6E\u63D0\u793A\u8BCD\uFF0C\u4FDD\u6301\u73B0\u6709\u6DA6\u8272\u884C\u4E3A\u4E0D\u53D8\u3002",customPromptNote:"\u63D2\u4EF6\u4F1A\u81EA\u52A8\u9644\u52A0\u547D\u4EE4\u4E0E\u5F15\u7528\u5360\u4F4D\u7B26\u4FDD\u62A4\u534F\u8BAE\uFF0C\u81EA\u5B9A\u4E49\u63D0\u793A\u8BCD\u53EA\u9700\u63CF\u8FF0\u6DA6\u8272\u98CE\u683C\u4E0E\u8981\u6C42\uFF1B\u5199\u56DE\u524D\u4ECD\u4F1A\u6267\u884C\u7ED3\u6784\u5B89\u5168\u6821\u9A8C\u3002",save:"\u4FDD\u5B58\u6863\u4F4D",saved:"\u6863\u4F4D\u5DF2\u4FDD\u5B58",saving:"\u6B63\u5728\u4FDD\u5B58",saveFailed:"\u4FDD\u5B58\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5\uFF1B\u672A\u4FDD\u5B58\u7684\u7F16\u8F91\u4ECD\u4FDD\u7559\u5728\u9875\u9762\u4E2D\u3002",discard:"\u653E\u5F03\u4FEE\u6539",cancelCreate:"\u53D6\u6D88",deleteProfile:"\u5220\u9664\u6B64\u6863\u4F4D",confirmDelete:"\u518D\u6B21\u70B9\u51FB\u786E\u8BA4\u5220\u9664",deleteActiveNote:"\u5220\u9664\u6B64\u6863\u4F4D\u540E\u4F1A\u540C\u65F6\u5207\u56DE\u9ED8\u8BA4\u6863\u3002",deleteDirtyNote:"\u8BF7\u5148\u4FDD\u5B58\u6216\u653E\u5F03\u672A\u4FDD\u5B58\u7684\u4FEE\u6539\uFF0C\u518D\u5220\u9664\u6B64\u6863\u4F4D",summaryNote:"\u5F53\u524D\u6863\u4F4D\u7684\u8BBE\u7F6E\u6458\u8981\uFF1B\u70B9\u7F16\u8F91\u56FE\u6807\u53EF\u4FEE\u6539\uFF0C\u4FDD\u5B58\u540E\u6B64\u6458\u8981\u5373\u65F6\u66F4\u65B0\u3002",summaryTitle:"\u5F53\u524D\u6863\u4F4D\u6458\u8981",summaryModelLabel:"\u6A21\u578B\u540D\u79F0",promptEmptySummary:"\uFF08\u63D0\u793A\u8BCD\u4E3A\u7A7A\uFF09",activeSaved:"\u5DF2\u5207\u6362\u6DA6\u8272\u6863\u4F4D",profileCreated:"\u5DF2\u65B0\u5EFA\u5E76\u5207\u6362\u4E3A\u65B0\u6863\u4F4D",activateFailed:"\u5207\u6362\u6863\u4F4D\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5\u3002",loading:"\u6B63\u5728\u8BFB\u53D6\u6863\u4F4D\u8BBE\u7F6E\u2026",unavailable:"\u5F53\u524D\u65E0\u6CD5\u8BFB\u53D6\u63D0\u793A\u8BCD\u6DA6\u8272\u8BBE\u7F6E\u3002",readOnly:"\u5F53\u524D\u8BBE\u7F6E\u6587\u6863\u4E0D\u53EF\u5199\u3002",invalidActive:"\u5F53\u524D\u4F7F\u7528\u7684\u6863\u4F4D\u5DF2\u4E0D\u5B58\u5728\uFF0C\u8BF7\u9009\u62E9\u201C\u9ED8\u8BA4\u6863\u201D\u6216\u53E6\u4E00\u4E2A\u81EA\u5B9A\u4E49\u6863\u3002",invalidActiveOption:"\u5F53\u524D\u6863\u4F4D\u5DF2\u5931\u6548",invalidActiveHint:"\u8BF7\u5728\u53F3\u4E0A\u89D2\u201C\u6DA6\u8272\u6863\u4F4D\u201D\u4E0B\u62C9\u6846\u4E2D\u9009\u62E9\u201C\u9ED8\u8BA4\u6863\u201D\u6216\u5176\u4ED6\u81EA\u5B9A\u4E49\u6863\uFF0C\u6216\u70B9\u51FB\u201C+\u201D\u65B0\u5EFA\u81EA\u5B9A\u4E49\u6863\u3002",nameRequired:"\u8BF7\u8F93\u5165\u6863\u4F4D\u540D\u79F0\u3002",nameTaken:"\u5DF2\u6709\u540C\u540D\u6863\u4F4D\uFF0C\u8BF7\u4F7F\u7528\u4E0D\u91CD\u590D\u7684\u540D\u79F0\u3002",promptRequired:"\u8BF7\u8F93\u5165\u63D0\u793A\u8BCD\u3002",temperatureInvalid:"\u6E29\u5EA6\u5FC5\u987B\u662F 0 \u5230 2 \u4E4B\u95F4\u7684\u6570\u5B57\u3002",modelRequired:"\u8BF7\u9009\u62E9\u6DA6\u8272\u6A21\u578B\u3002",modelsLoading:"\u6B63\u5728\u52A0\u8F7D\u6A21\u578B\u76EE\u5F55\u2026",modelsFailed:"\u6A21\u578B\u76EE\u5F55\u52A0\u8F7D\u5931\u8D25\u3002",modelsEmpty:"\u6CA1\u6709\u627E\u5230\u53EF\u7528\u6A21\u578B\u3002",retryModels:"\u91CD\u65B0\u52A0\u8F7D\u6A21\u578B",noModelsHint:"\u8BF7\u5148\u5728 DSH \u6A21\u578B\u8BBE\u7F6E\u4E2D\u914D\u7F6E\u53EF\u7528\u6A21\u578B\u3002",unsaved:"\u6709\u672A\u4FDD\u5B58\u7684\u4FEE\u6539",allChangesSaved:"\u6240\u6709\u4FEE\u6539\u5DF2\u4FDD\u5B58",newProfile:"\u65B0\u5EFA\u6863\u4F4D",unsavedNew:"\u672A\u4FDD\u5B58",unsavedNewBadge:"\u65B0\u6863\u4F4D\u5C1A\u672A\u4FDD\u5B58",profileSummary:"\u6BCF\u4E2A\u81EA\u5B9A\u4E49\u6863\u72EC\u7ACB\u4FDD\u5B58\uFF0C\u5207\u6362\u540E\u4E0B\u4E00\u6B21\u589E\u5F3A\u7ACB\u5373\u4F7F\u7528\u65B0\u6863\u4F4D\u3002",details:"\u8BE6\u60C5",collapseDetails:"\u6536\u8D77",customProfileName:"\u81EA\u5B9A\u4E49\u6863"},$l={settingsRow:"PromptCraft settings",settingsRowDescription:"Manage models and prompts for the default and custom profiles",settingsNav:"PromptCraft",settingsDescription:"Prompt polishing for DeepSeek Harness: the default profile preserves the original behavior, and each custom profile has its own model, temperature, reasoning effort, and prompt.",configurePrompt:"Configure prompt",openFailed:'Could not open PromptCraft settings automatically. Open Settings and choose "PromptCraft".',defaultProfile:"Default profile",addProfile:"New custom profile",addProfileDisabled:"A model catalog is required before adding a profile",addProfilePending:"Save or cancel the new profile first",exportProfiles:"Export profiles",importProfiles:"Import profiles",exportEmpty:"No custom profiles to export",importEmpty:"The file contains no importable profiles",importTooLarge:"The file is too large (256 KB limit)",importTooMany:"Import at most 100 profiles at a time",importInvalid:"A profile is incomplete or a field is out of range",importFailed:"Import failed. Check the file and try again.",importedProfiles:"{count} profiles imported",importWhileEditing:"Save or cancel the new profile before importing",previewOpen:"Try the current profile",previewClose:"Close preview",previewTitle:"Try the current profile",previewHint:"Runs one enhancement of the sample text with the saved profile. The result stays in this panel: nothing is written to the composer and nothing is sent.",previewPlaceholder:"Type a sample draft\u2026",previewRun:"Run preview",previewEmpty:"Enter sample text first",previewCancelled:"Preview cancelled",previewResult:"Enhanced result",previewWhileEditing:"Save or cancel the new profile before previewing",currentProfile:"Current profile",profileList:"Enhancement profiles",profileName:"Profile name",model:"Enhancement model",temperature:"Temperature",reasoning:"Reasoning effort",reasoningDefault:"Model default",reasoningUnsupported:"This model did not report the saved effort",prompt:"Prompt",promptConfiguration:"Prompt configuration",showPrompt:"Show prompt",hidePrompt:"Hide prompt",defaultModel:"Follow the current session model",defaultTemperature:"Use the service default",defaultReasoning:"Least supported reasoning effort",defaultPrompt:"Built-in prompt",defaultPromptNote:"The default profile uses the built-in prompt and preserves the existing enhancement behavior.",customPromptNote:"The plugin automatically appends the command and reference marker preservation protocol, so custom prompts only need to describe your rewriting style. Structural write-back checks remain enforced.",save:"Save profile",saved:"Profile saved",saving:"Saving",saveFailed:"The save failed. Retry; your unsaved edits remain on the page.",discard:"Discard changes",cancelCreate:"Cancel",deleteProfile:"Delete this profile",confirmDelete:"Click again to confirm deletion",deleteActiveNote:"Deleting this profile also switches back to the default profile.",deleteDirtyNote:"Save or discard the unsaved changes before deleting this profile",summaryNote:"Summary of the selected profile; edit with the pencil icon, and this summary updates as soon as you save.",summaryTitle:"Current profile summary",summaryModelLabel:"Model name",promptEmptySummary:"(prompt is empty)",activeSaved:"Enhancement profile switched",profileCreated:"Custom profile created and selected",activateFailed:"Could not switch profiles. Try again.",loading:"Reading profile settings\u2026",unavailable:"Prompt enhancement settings are unavailable.",readOnly:"The settings document is not writable.",invalidActive:"The active profile no longer exists. Choose the default profile or another custom profile.",invalidActiveOption:"Unavailable profile",invalidActiveHint:"Choose the default profile or another custom profile from the selector above, or click + to create a new one.",nameRequired:"Enter a profile name.",nameTaken:"Another profile already uses this name.",promptRequired:"Enter a prompt.",temperatureInvalid:"Temperature must be a number from 0 to 2.",modelRequired:"Choose an enhancement model.",modelsLoading:"Loading model catalog\u2026",modelsFailed:"Could not load the model catalog.",modelsEmpty:"No models are available.",retryModels:"Reload models",noModelsHint:"Configure an available model in DSH model settings first.",unsaved:"Unsaved changes",allChangesSaved:"All changes saved",newProfile:"New profile",unsavedNew:"Unsaved",unsavedNewBadge:"New profile not saved",profileSummary:"Each custom profile saves independently. The next enhancement uses the selected profile immediately.",details:"Details",collapseDetails:"Collapse",customProfileName:"Custom profile"},Zl={settingsRow:"PromptCraft \u8A2D\u5B9A",settingsRowDescription:"\u30C7\u30D5\u30A9\u30EB\u30C8\u3068\u30AB\u30B9\u30BF\u30E0\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u306E\u30E2\u30C7\u30EB\u3068\u30D7\u30ED\u30F3\u30D7\u30C8\u3092\u7BA1\u7406",settingsNav:"PromptCraft",settingsDescription:"\u30D7\u30ED\u30F3\u30D7\u30C8\u5F37\u5316\u30C4\u30FC\u30EB\uFF1A\u30C7\u30D5\u30A9\u30EB\u30C8\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u306F\u5F93\u6765\u306E\u52D5\u4F5C\u3092\u7DAD\u6301\u3057\u3001\u30AB\u30B9\u30BF\u30E0\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u3054\u3068\u306B\u30E2\u30C7\u30EB\u3001\u6E29\u5EA6\u3001\u63A8\u8AD6\u30EC\u30D9\u30EB\u3001\u30D7\u30ED\u30F3\u30D7\u30C8\u3092\u500B\u5225\u306B\u8A2D\u5B9A\u3067\u304D\u307E\u3059\u3002",configurePrompt:"\u30D7\u30ED\u30F3\u30D7\u30C8\u3092\u8A2D\u5B9A",openFailed:"PromptCraft \u8A2D\u5B9A\u3092\u81EA\u52D5\u3067\u958B\u3051\u307E\u305B\u3093\u3067\u3057\u305F\u3002\u8A2D\u5B9A\u3092\u958B\u3044\u3066\u300CPromptCraft\u300D\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002",defaultProfile:"\u30C7\u30D5\u30A9\u30EB\u30C8\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB",addProfile:"\u30AB\u30B9\u30BF\u30E0\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u3092\u8FFD\u52A0",addProfileDisabled:"\u5229\u7528\u53EF\u80FD\u306A\u30E2\u30C7\u30EB\u3092\u8AAD\u307F\u8FBC\u3080\u3068\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u3092\u8FFD\u52A0\u3067\u304D\u307E\u3059",addProfilePending:"\u5148\u306B\u65B0\u3057\u3044\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u3092\u4FDD\u5B58\u307E\u305F\u306F\u30AD\u30E3\u30F3\u30BB\u30EB\u3057\u3066\u304F\u3060\u3055\u3044",exportProfiles:"\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u3092\u30A8\u30AF\u30B9\u30DD\u30FC\u30C8",importProfiles:"\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u3092\u30A4\u30F3\u30DD\u30FC\u30C8",exportEmpty:"\u30A8\u30AF\u30B9\u30DD\u30FC\u30C8\u3067\u304D\u308B\u30AB\u30B9\u30BF\u30E0\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u304C\u3042\u308A\u307E\u305B\u3093",importEmpty:"\u30D5\u30A1\u30A4\u30EB\u306B\u30A4\u30F3\u30DD\u30FC\u30C8\u53EF\u80FD\u306A\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u304C\u3042\u308A\u307E\u305B\u3093",importTooLarge:"\u30D5\u30A1\u30A4\u30EB\u304C\u5927\u304D\u3059\u304E\u307E\u3059\uFF08\u4E0A\u9650 256 KB\uFF09",importTooMany:"\u4E00\u5EA6\u306B\u30A4\u30F3\u30DD\u30FC\u30C8\u3067\u304D\u308B\u306E\u306F 100 \u4EF6\u307E\u3067\u3067\u3059",importInvalid:"\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u306E\u30C7\u30FC\u30BF\u304C\u4E0D\u5B8C\u5168\u304B\u3001\u5024\u304C\u7BC4\u56F2\u5916\u3067\u3059",importFailed:"\u30A4\u30F3\u30DD\u30FC\u30C8\u306B\u5931\u6557\u3057\u307E\u3057\u305F\u3002\u30D5\u30A1\u30A4\u30EB\u3092\u78BA\u8A8D\u3057\u3066\u518D\u8A66\u884C\u3057\u3066\u304F\u3060\u3055\u3044\u3002",importedProfiles:"{count} \u4EF6\u306E\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u3092\u30A4\u30F3\u30DD\u30FC\u30C8\u3057\u307E\u3057\u305F",importWhileEditing:"\u5148\u306B\u65B0\u3057\u3044\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u3092\u4FDD\u5B58\u307E\u305F\u306F\u30AD\u30E3\u30F3\u30BB\u30EB\u3057\u3066\u304B\u3089\u30A4\u30F3\u30DD\u30FC\u30C8\u3057\u3066\u304F\u3060\u3055\u3044",previewOpen:"\u73FE\u5728\u306E\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u3092\u8A66\u3059",previewClose:"\u8A66\u884C\u3092\u9589\u3058\u308B",previewTitle:"\u73FE\u5728\u306E\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u3092\u8A66\u3059",previewHint:"\u4FDD\u5B58\u6E08\u307F\u306E\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u3067\u30B5\u30F3\u30D7\u30EB\u30C6\u30AD\u30B9\u30C8\u3092 1 \u56DE\u5F37\u5316\u3057\u307E\u3059\u3002\u7D50\u679C\u306F\u3053\u306E\u30D1\u30CD\u30EB\u306B\u306E\u307F\u8868\u793A\u3055\u308C\u3001\u5165\u529B\u6B04\u3078\u306E\u66F8\u304D\u8FBC\u307F\u3084\u9001\u4FE1\u306F\u884C\u3044\u307E\u305B\u3093\u3002",previewPlaceholder:"\u30B5\u30F3\u30D7\u30EB\u4E0B\u66F8\u304D\u3092\u5165\u529B\u2026",previewRun:"\u8A66\u884C\u3092\u5B9F\u884C",previewEmpty:"\u5148\u306B\u30B5\u30F3\u30D7\u30EB\u30C6\u30AD\u30B9\u30C8\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044",previewCancelled:"\u8A66\u884C\u3092\u30AD\u30E3\u30F3\u30BB\u30EB\u3057\u307E\u3057\u305F",previewResult:"\u5F37\u5316\u7D50\u679C",previewWhileEditing:"\u5148\u306B\u65B0\u3057\u3044\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u3092\u4FDD\u5B58\u307E\u305F\u306F\u30AD\u30E3\u30F3\u30BB\u30EB\u3057\u3066\u304B\u3089\u8A66\u3057\u3066\u304F\u3060\u3055\u3044",currentProfile:"\u73FE\u5728\u306E\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB",profileList:"\u5F37\u5316\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB",profileName:"\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u540D",model:"\u5F37\u5316\u30E2\u30C7\u30EB",temperature:"\u6E29\u5EA6",reasoning:"\u63A8\u8AD6\u30EC\u30D9\u30EB",reasoningDefault:"\u30E2\u30C7\u30EB\u306E\u30C7\u30D5\u30A9\u30EB\u30C8",reasoningUnsupported:"\u3053\u306E\u30E2\u30C7\u30EB\u306F\u4FDD\u5B58\u3055\u308C\u305F\u63A8\u8AD6\u30EC\u30D9\u30EB\u3092\u5831\u544A\u3057\u3066\u3044\u307E\u305B\u3093",prompt:"\u30D7\u30ED\u30F3\u30D7\u30C8",promptConfiguration:"\u30D7\u30ED\u30F3\u30D7\u30C8\u8A2D\u5B9A",showPrompt:"\u30D7\u30ED\u30F3\u30D7\u30C8\u3092\u8868\u793A",hidePrompt:"\u30D7\u30ED\u30F3\u30D7\u30C8\u3092\u96A0\u3059",defaultModel:"\u73FE\u5728\u306E\u30BB\u30C3\u30B7\u30E7\u30F3\u30E2\u30C7\u30EB\u306B\u5F93\u3046",defaultTemperature:"\u30B5\u30FC\u30D3\u30B9\u306E\u30C7\u30D5\u30A9\u30EB\u30C8\u3092\u4F7F\u7528",defaultReasoning:"\u5229\u7528\u53EF\u80FD\u306A\u6700\u4F4E\u306E\u63A8\u8AD6\u30EC\u30D9\u30EB",defaultPrompt:"\u7D44\u307F\u8FBC\u307F\u30D7\u30ED\u30F3\u30D7\u30C8",defaultPromptNote:"\u30C7\u30D5\u30A9\u30EB\u30C8\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u306F\u7D44\u307F\u8FBC\u307F\u30D7\u30ED\u30F3\u30D7\u30C8\u3092\u4F7F\u7528\u3057\u3001\u5F93\u6765\u306E\u5F37\u5316\u52D5\u4F5C\u3092\u7DAD\u6301\u3057\u307E\u3059\u3002",customPromptNote:"\u30B3\u30DE\u30F3\u30C9\u3068\u53C2\u7167\u30DE\u30FC\u30AB\u30FC\u306E\u4FDD\u8B77\u30D7\u30ED\u30C8\u30B3\u30EB\u306F\u81EA\u52D5\u7684\u306B\u4ED8\u52A0\u3055\u308C\u307E\u3059\u3002\u30AB\u30B9\u30BF\u30E0\u30D7\u30ED\u30F3\u30D7\u30C8\u306B\u306F\u66F8\u304D\u63DB\u3048\u306E\u65B9\u91DD\u3068\u30EB\u30FC\u30EB\u3060\u3051\u3092\u8A18\u8FF0\u3057\u3066\u304F\u3060\u3055\u3044\u3002\u66F8\u304D\u623B\u3057\u524D\u306E\u69CB\u9020\u30C1\u30A7\u30C3\u30AF\u306F\u5E38\u306B\u5B9F\u884C\u3055\u308C\u307E\u3059\u3002",save:"\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u3092\u4FDD\u5B58",saved:"\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u3092\u4FDD\u5B58\u3057\u307E\u3057\u305F",saving:"\u4FDD\u5B58\u4E2D",saveFailed:"\u4FDD\u5B58\u306B\u5931\u6557\u3057\u307E\u3057\u305F\u3002\u518D\u8A66\u884C\u3057\u3066\u304F\u3060\u3055\u3044\u3002\u672A\u4FDD\u5B58\u306E\u7DE8\u96C6\u306F\u30DA\u30FC\u30B8\u306B\u6B8B\u3063\u3066\u3044\u307E\u3059\u3002",discard:"\u5909\u66F4\u3092\u7834\u68C4",cancelCreate:"\u30AD\u30E3\u30F3\u30BB\u30EB",deleteProfile:"\u3053\u306E\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u3092\u524A\u9664",confirmDelete:"\u3082\u3046\u4E00\u5EA6\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u524A\u9664\u3092\u78BA\u5B9A",deleteActiveNote:"\u3053\u306E\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u3092\u524A\u9664\u3059\u308B\u3068\u30C7\u30D5\u30A9\u30EB\u30C8\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u306B\u623B\u308A\u307E\u3059\u3002",deleteDirtyNote:"\u3053\u306E\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u3092\u524A\u9664\u3059\u308B\u524D\u306B\u672A\u4FDD\u5B58\u306E\u5909\u66F4\u3092\u4FDD\u5B58\u307E\u305F\u306F\u7834\u68C4\u3057\u3066\u304F\u3060\u3055\u3044",summaryNote:"\u73FE\u5728\u306E\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u306E\u8A2D\u5B9A\u6982\u8981\u3067\u3059\u3002\u925B\u7B46\u30A2\u30A4\u30B3\u30F3\u3067\u7DE8\u96C6\u3067\u304D\u3001\u4FDD\u5B58\u3059\u308B\u3068\u3053\u306E\u6982\u8981\u304C\u3059\u3050\u306B\u66F4\u65B0\u3055\u308C\u307E\u3059\u3002",summaryTitle:"\u73FE\u5728\u306E\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u306E\u6982\u8981",summaryModelLabel:"\u30E2\u30C7\u30EB\u540D",promptEmptySummary:"\uFF08\u30D7\u30ED\u30F3\u30D7\u30C8\u306F\u7A7A\u3067\u3059\uFF09",activeSaved:"\u5F37\u5316\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u3092\u5207\u308A\u66FF\u3048\u307E\u3057\u305F",profileCreated:"\u30AB\u30B9\u30BF\u30E0\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u3092\u4F5C\u6210\u3057\u3066\u5207\u308A\u66FF\u3048\u307E\u3057\u305F",activateFailed:"\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u3092\u5207\u308A\u66FF\u3048\u3089\u308C\u307E\u305B\u3093\u3067\u3057\u305F\u3002\u518D\u8A66\u884C\u3057\u3066\u304F\u3060\u3055\u3044\u3002",loading:"\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u8A2D\u5B9A\u3092\u8AAD\u307F\u8FBC\u307F\u4E2D\u2026",unavailable:"\u30D7\u30ED\u30F3\u30D7\u30C8\u5F37\u5316\u8A2D\u5B9A\u3092\u5229\u7528\u3067\u304D\u307E\u305B\u3093\u3002",readOnly:"\u8A2D\u5B9A\u30C9\u30AD\u30E5\u30E1\u30F3\u30C8\u306F\u66F8\u304D\u8FBC\u307F\u3067\u304D\u307E\u305B\u3093\u3002",invalidActive:"\u4F7F\u7528\u4E2D\u306E\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u306F\u5B58\u5728\u3057\u307E\u305B\u3093\u3002\u300C\u30C7\u30D5\u30A9\u30EB\u30C8\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u300D\u307E\u305F\u306F\u5225\u306E\u30AB\u30B9\u30BF\u30E0\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002",invalidActiveOption:"\u7121\u52B9\u306A\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB",invalidActiveHint:"\u53F3\u4E0A\u306E\u300C\u5F37\u5316\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u300D\u30BB\u30EC\u30AF\u30BF\u30FC\u304B\u3089\u300C\u30C7\u30D5\u30A9\u30EB\u30C8\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u300D\u307E\u305F\u306F\u5225\u306E\u30AB\u30B9\u30BF\u30E0\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u3092\u9078\u629E\u3059\u308B\u304B\u3001\u300C+\u300D\u3067\u65B0\u898F\u4F5C\u6210\u3057\u3066\u304F\u3060\u3055\u3044\u3002",nameRequired:"\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u540D\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044\u3002",nameTaken:"\u540C\u3058\u540D\u524D\u306E\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u304C\u65E2\u306B\u3042\u308A\u307E\u3059\u3002",promptRequired:"\u30D7\u30ED\u30F3\u30D7\u30C8\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044\u3002",temperatureInvalid:"\u6E29\u5EA6\u306F 0 \u304B\u3089 2 \u306E\u6570\u5024\u3067\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002",modelRequired:"\u5F37\u5316\u30E2\u30C7\u30EB\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002",modelsLoading:"\u30E2\u30C7\u30EB\u30AB\u30BF\u30ED\u30B0\u3092\u8AAD\u307F\u8FBC\u307F\u4E2D\u2026",modelsFailed:"\u30E2\u30C7\u30EB\u30AB\u30BF\u30ED\u30B0\u3092\u8AAD\u307F\u8FBC\u3081\u307E\u305B\u3093\u3067\u3057\u305F\u3002",modelsEmpty:"\u5229\u7528\u53EF\u80FD\u306A\u30E2\u30C7\u30EB\u304C\u3042\u308A\u307E\u305B\u3093\u3002",retryModels:"\u30E2\u30C7\u30EB\u3092\u518D\u8AAD\u307F\u8FBC\u307F",noModelsHint:"\u5148\u306B DSH \u306E\u30E2\u30C7\u30EB\u8A2D\u5B9A\u3067\u5229\u7528\u53EF\u80FD\u306A\u30E2\u30C7\u30EB\u3092\u69CB\u6210\u3057\u3066\u304F\u3060\u3055\u3044\u3002",unsaved:"\u672A\u4FDD\u5B58\u306E\u5909\u66F4\u304C\u3042\u308A\u307E\u3059",allChangesSaved:"\u3059\u3079\u3066\u306E\u5909\u66F4\u3092\u4FDD\u5B58\u3057\u307E\u3057\u305F",newProfile:"\u65B0\u3057\u3044\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB",unsavedNew:"\u672A\u4FDD\u5B58",unsavedNewBadge:"\u65B0\u3057\u3044\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u306F\u672A\u4FDD\u5B58\u3067\u3059",profileSummary:"\u5404\u30AB\u30B9\u30BF\u30E0\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB\u306F\u500B\u5225\u306B\u4FDD\u5B58\u3055\u308C\u307E\u3059\u3002\u5207\u308A\u66FF\u3048\u308B\u3068\u6B21\u56DE\u306E\u5F37\u5316\u304B\u3089\u3059\u3050\u306B\u4F7F\u7528\u3055\u308C\u307E\u3059\u3002",details:"\u8A73\u7D30",collapseDetails:"\u6298\u308A\u305F\u305F\u3080",customProfileName:"\u30AB\u30B9\u30BF\u30E0\u30D7\u30ED\u30D5\u30A1\u30A4\u30EB"},Fl={settingsRow:"PromptCraft \uC124\uC815",settingsRowDescription:"\uAE30\uBCF8 \uBC0F \uC0AC\uC6A9\uC790 \uC9C0\uC815 \uD504\uB85C\uD544\uC758 \uBAA8\uB378\uACFC \uD504\uB86C\uD504\uD2B8 \uAD00\uB9AC",settingsNav:"PromptCraft",settingsDescription:"\uD504\uB86C\uD504\uD2B8 \uAC1C\uC120 \uB3C4\uAD6C: \uAE30\uBCF8 \uD504\uB85C\uD544\uC740 \uAE30\uC874 \uB3D9\uC791\uC744 \uC720\uC9C0\uD558\uACE0, \uC0AC\uC6A9\uC790 \uC9C0\uC815 \uD504\uB85C\uD544\uB9C8\uB2E4 \uBAA8\uB378, \uC628\uB3C4, \uCD94\uB860 \uC218\uC900, \uD504\uB86C\uD504\uD2B8\uB97C \uB530\uB85C \uC124\uC815\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4.",configurePrompt:"\uD504\uB86C\uD504\uD2B8 \uC124\uC815",openFailed:'PromptCraft \uC124\uC815\uC744 \uC790\uB3D9\uC73C\uB85C \uC5F4 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. \uC124\uC815\uC744 \uC5F4\uACE0 "PromptCraft"\uB97C \uC120\uD0DD\uD558\uC138\uC694.',defaultProfile:"\uAE30\uBCF8 \uD504\uB85C\uD544",addProfile:"\uC0AC\uC6A9\uC790 \uC9C0\uC815 \uD504\uB85C\uD544 \uCD94\uAC00",addProfileDisabled:"\uC0AC\uC6A9 \uAC00\uB2A5\uD55C \uBAA8\uB378\uC744 \uBD88\uB7EC\uC628 \uD6C4 \uD504\uB85C\uD544\uC744 \uCD94\uAC00\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4",addProfilePending:"\uBA3C\uC800 \uC0C8 \uD504\uB85C\uD544\uC744 \uC800\uC7A5\uD558\uAC70\uB098 \uCDE8\uC18C\uD558\uC138\uC694",exportProfiles:"\uD504\uB85C\uD544 \uB0B4\uBCF4\uB0B4\uAE30",importProfiles:"\uD504\uB85C\uD544 \uAC00\uC838\uC624\uAE30",exportEmpty:"\uB0B4\uBCF4\uB0BC \uC0AC\uC6A9\uC790 \uC9C0\uC815 \uD504\uB85C\uD544\uC774 \uC5C6\uC2B5\uB2C8\uB2E4",importEmpty:"\uD30C\uC77C\uC5D0 \uAC00\uC838\uC62C \uC218 \uC788\uB294 \uD504\uB85C\uD544\uC774 \uC5C6\uC2B5\uB2C8\uB2E4",importTooLarge:"\uD30C\uC77C\uC774 \uB108\uBB34 \uD07D\uB2C8\uB2E4(\uCD5C\uB300 256KB)",importTooMany:"\uD55C \uBC88\uC5D0 \uCD5C\uB300 100\uAC1C \uD504\uB85C\uD544\uC744 \uAC00\uC838\uC62C \uC218 \uC788\uC2B5\uB2C8\uB2E4",importInvalid:"\uD504\uB85C\uD544 \uB370\uC774\uD130\uAC00 \uBD88\uC644\uC804\uD558\uAC70\uB098 \uAC12\uC774 \uBC94\uC704\uB97C \uBC97\uC5B4\uB0AC\uC2B5\uB2C8\uB2E4",importFailed:"\uAC00\uC838\uC624\uAE30\uC5D0 \uC2E4\uD328\uD588\uC2B5\uB2C8\uB2E4. \uD30C\uC77C\uC744 \uD655\uC778\uD55C \uD6C4 \uB2E4\uC2DC \uC2DC\uB3C4\uD558\uC138\uC694.",importedProfiles:"{count}\uAC1C \uD504\uB85C\uD544\uC744 \uAC00\uC838\uC654\uC2B5\uB2C8\uB2E4",importWhileEditing:"\uBA3C\uC800 \uC0C8 \uD504\uB85C\uD544\uC744 \uC800\uC7A5\uD558\uAC70\uB098 \uCDE8\uC18C\uD55C \uD6C4 \uAC00\uC838\uC624\uC138\uC694",previewOpen:"\uD604\uC7AC \uD504\uB85C\uD544 \uC2DC\uD5D8",previewClose:"\uC2DC\uD5D8 \uB2EB\uAE30",previewTitle:"\uD604\uC7AC \uD504\uB85C\uD544 \uC2DC\uD5D8",previewHint:"\uC800\uC7A5\uB41C \uD504\uB85C\uD544\uB85C \uC0D8\uD50C \uD14D\uC2A4\uD2B8\uB97C \uD55C \uBC88 \uAC1C\uC120\uD569\uB2C8\uB2E4. \uACB0\uACFC\uB294 \uC774 \uD328\uB110\uC5D0\uB9CC \uD45C\uC2DC\uB418\uBA70 \uC785\uB825\uCC3D\uC5D0 \uC4F0\uAC70\uB098 \uBA54\uC2DC\uC9C0\uB97C \uBCF4\uB0B4\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.",previewPlaceholder:"\uC0D8\uD50C \uCD08\uC548 \uC785\uB825\u2026",previewRun:"\uC2DC\uD5D8 \uC2E4\uD589",previewEmpty:"\uBA3C\uC800 \uC0D8\uD50C \uD14D\uC2A4\uD2B8\uB97C \uC785\uB825\uD558\uC138\uC694",previewCancelled:"\uC2DC\uD5D8\uC744 \uCDE8\uC18C\uD588\uC2B5\uB2C8\uB2E4",previewResult:"\uAC1C\uC120 \uACB0\uACFC",previewWhileEditing:"\uBA3C\uC800 \uC0C8 \uD504\uB85C\uD544\uC744 \uC800\uC7A5\uD558\uAC70\uB098 \uCDE8\uC18C\uD55C \uD6C4 \uC2DC\uD5D8\uD558\uC138\uC694",currentProfile:"\uD604\uC7AC \uD504\uB85C\uD544",profileList:"\uAC1C\uC120 \uD504\uB85C\uD544",profileName:"\uD504\uB85C\uD544 \uC774\uB984",model:"\uAC1C\uC120 \uBAA8\uB378",temperature:"\uC628\uB3C4",reasoning:"\uCD94\uB860 \uC218\uC900",reasoningDefault:"\uBAA8\uB378 \uAE30\uBCF8\uAC12",reasoningUnsupported:"\uC774 \uBAA8\uB378\uC740 \uC800\uC7A5\uB41C \uCD94\uB860 \uC218\uC900\uC744 \uBCF4\uACE0\uD558\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4",prompt:"\uD504\uB86C\uD504\uD2B8",promptConfiguration:"\uD504\uB86C\uD504\uD2B8 \uC124\uC815",showPrompt:"\uD504\uB86C\uD504\uD2B8 \uBCF4\uAE30",hidePrompt:"\uD504\uB86C\uD504\uD2B8 \uC228\uAE30\uAE30",defaultModel:"\uD604\uC7AC \uC138\uC158 \uBAA8\uB378 \uB530\uB974\uAE30",defaultTemperature:"\uC11C\uBE44\uC2A4 \uAE30\uBCF8\uAC12 \uC0AC\uC6A9",defaultReasoning:"\uC0AC\uC6A9 \uAC00\uB2A5\uD55C \uCD5C\uC800 \uCD94\uB860 \uC218\uC900",defaultPrompt:"\uB0B4\uC7A5 \uD504\uB86C\uD504\uD2B8",defaultPromptNote:"\uAE30\uBCF8 \uD504\uB85C\uD544\uC740 \uB0B4\uC7A5 \uD504\uB86C\uD504\uD2B8\uB97C \uC0AC\uC6A9\uD558\uBA70 \uAE30\uC874 \uAC1C\uC120 \uB3D9\uC791\uC744 \uC720\uC9C0\uD569\uB2C8\uB2E4.",customPromptNote:"\uBA85\uB839 \uBC0F \uCC38\uC870 \uB9C8\uCEE4 \uBCF4\uD638 \uD504\uB85C\uD1A0\uCF5C\uC774 \uC790\uB3D9\uC73C\uB85C \uCD94\uAC00\uB429\uB2C8\uB2E4. \uC0AC\uC6A9\uC790 \uC9C0\uC815 \uD504\uB86C\uD504\uD2B8\uC5D0\uB294 \uC7AC\uC791\uC131 \uC2A4\uD0C0\uC77C\uACFC \uADDC\uCE59\uB9CC \uC124\uBA85\uD558\uBA74 \uB429\uB2C8\uB2E4. \uC4F0\uAE30 \uC804 \uAD6C\uC870 \uAC80\uC0AC\uB294 \uD56D\uC0C1 \uC218\uD589\uB429\uB2C8\uB2E4.",save:"\uD504\uB85C\uD544 \uC800\uC7A5",saved:"\uD504\uB85C\uD544\uC744 \uC800\uC7A5\uD588\uC2B5\uB2C8\uB2E4",saving:"\uC800\uC7A5 \uC911",saveFailed:"\uC800\uC7A5\uC5D0 \uC2E4\uD328\uD588\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uC2DC\uB3C4\uD558\uC138\uC694. \uC800\uC7A5\uD558\uC9C0 \uC54A\uC740 \uD3B8\uC9D1\uC740 \uD398\uC774\uC9C0\uC5D0 \uB0A8\uC544 \uC788\uC2B5\uB2C8\uB2E4.",discard:"\uBCC0\uACBD \uC0AC\uD56D \uBC84\uB9AC\uAE30",cancelCreate:"\uCDE8\uC18C",deleteProfile:"\uC774 \uD504\uB85C\uD544 \uC0AD\uC81C",confirmDelete:"\uB2E4\uC2DC \uD074\uB9AD\uD558\uC5EC \uC0AD\uC81C \uD655\uC778",deleteActiveNote:"\uC774 \uD504\uB85C\uD544\uC744 \uC0AD\uC81C\uD558\uBA74 \uAE30\uBCF8 \uD504\uB85C\uD544\uB85C \uB3CC\uC544\uAC11\uB2C8\uB2E4.",deleteDirtyNote:"\uC774 \uD504\uB85C\uD544\uC744 \uC0AD\uC81C\uD558\uAE30 \uC804\uC5D0 \uC800\uC7A5\uD558\uC9C0 \uC54A\uC740 \uBCC0\uACBD \uC0AC\uD56D\uC744 \uC800\uC7A5\uD558\uAC70\uB098 \uBC84\uB9AC\uC138\uC694",summaryNote:"\uC120\uD0DD\uD55C \uD504\uB85C\uD544\uC758 \uC124\uC815 \uC694\uC57D\uC785\uB2C8\uB2E4. \uC5F0\uD544 \uC544\uC774\uCF58\uC73C\uB85C \uD3B8\uC9D1\uD560 \uC218 \uC788\uC73C\uBA70 \uC800\uC7A5\uD558\uBA74 \uC694\uC57D\uC774 \uC989\uC2DC \uAC31\uC2E0\uB429\uB2C8\uB2E4.",summaryTitle:"\uD604\uC7AC \uD504\uB85C\uD544 \uC694\uC57D",summaryModelLabel:"\uBAA8\uB378 \uC774\uB984",promptEmptySummary:"(\uD504\uB86C\uD504\uD2B8\uAC00 \uBE44\uC5B4 \uC788\uC74C)",activeSaved:"\uAC1C\uC120 \uD504\uB85C\uD544\uC744 \uC804\uD658\uD588\uC2B5\uB2C8\uB2E4",profileCreated:"\uC0AC\uC6A9\uC790 \uC9C0\uC815 \uD504\uB85C\uD544\uC744 \uB9CC\uB4E4\uC5B4 \uC804\uD658\uD588\uC2B5\uB2C8\uB2E4",activateFailed:"\uD504\uB85C\uD544\uC744 \uC804\uD658\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uC2DC\uB3C4\uD558\uC138\uC694.",loading:"\uD504\uB85C\uD544 \uC124\uC815\uC744 \uC77D\uB294 \uC911\u2026",unavailable:"\uD504\uB86C\uD504\uD2B8 \uAC1C\uC120 \uC124\uC815\uC744 \uC0AC\uC6A9\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.",readOnly:"\uC124\uC815 \uBB38\uC11C\uC5D0 \uC4F8 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.",invalidActive:'\uC0AC\uC6A9 \uC911\uC778 \uD504\uB85C\uD544\uC774 \uB354 \uC774\uC0C1 \uC874\uC7AC\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. "\uAE30\uBCF8 \uD504\uB85C\uD544" \uB610\uB294 \uB2E4\uB978 \uC0AC\uC6A9\uC790 \uC9C0\uC815 \uD504\uB85C\uD544\uC744 \uC120\uD0DD\uD558\uC138\uC694.',invalidActiveOption:"\uC0AC\uC6A9\uD560 \uC218 \uC5C6\uB294 \uD504\uB85C\uD544",invalidActiveHint:'\uC624\uB978\uCABD \uC704 "\uAC1C\uC120 \uD504\uB85C\uD544" \uC120\uD0DD\uAE30\uC5D0\uC11C "\uAE30\uBCF8 \uD504\uB85C\uD544" \uB610\uB294 \uB2E4\uB978 \uC0AC\uC6A9\uC790 \uC9C0\uC815 \uD504\uB85C\uD544\uC744 \uC120\uD0DD\uD558\uAC70\uB098 "+"\uB97C \uB20C\uB7EC \uC0C8\uB85C \uB9CC\uB4DC\uC138\uC694.',nameRequired:"\uD504\uB85C\uD544 \uC774\uB984\uC744 \uC785\uB825\uD558\uC138\uC694.",nameTaken:"\uAC19\uC740 \uC774\uB984\uC758 \uD504\uB85C\uD544\uC774 \uC774\uBBF8 \uC788\uC2B5\uB2C8\uB2E4.",promptRequired:"\uD504\uB86C\uD504\uD2B8\uB97C \uC785\uB825\uD558\uC138\uC694.",temperatureInvalid:"\uC628\uB3C4\uB294 0\uC5D0\uC11C 2 \uC0AC\uC774\uC758 \uC22B\uC790\uC5EC\uC57C \uD569\uB2C8\uB2E4.",modelRequired:"\uAC1C\uC120 \uBAA8\uB378\uC744 \uC120\uD0DD\uD558\uC138\uC694.",modelsLoading:"\uBAA8\uB378 \uCE74\uD0C8\uB85C\uADF8\uB97C \uBD88\uB7EC\uC624\uB294 \uC911\u2026",modelsFailed:"\uBAA8\uB378 \uCE74\uD0C8\uB85C\uADF8\uB97C \uBD88\uB7EC\uC624\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4.",modelsEmpty:"\uC0AC\uC6A9 \uAC00\uB2A5\uD55C \uBAA8\uB378\uC774 \uC5C6\uC2B5\uB2C8\uB2E4.",retryModels:"\uBAA8\uB378 \uB2E4\uC2DC \uBD88\uB7EC\uC624\uAE30",noModelsHint:"\uBA3C\uC800 DSH \uBAA8\uB378 \uC124\uC815\uC5D0\uC11C \uC0AC\uC6A9 \uAC00\uB2A5\uD55C \uBAA8\uB378\uC744 \uAD6C\uC131\uD558\uC138\uC694.",unsaved:"\uC800\uC7A5\uD558\uC9C0 \uC54A\uC740 \uBCC0\uACBD \uC0AC\uD56D\uC774 \uC788\uC2B5\uB2C8\uB2E4",allChangesSaved:"\uBAA8\uB4E0 \uBCC0\uACBD \uC0AC\uD56D\uC744 \uC800\uC7A5\uD588\uC2B5\uB2C8\uB2E4",newProfile:"\uC0C8 \uD504\uB85C\uD544",unsavedNew:"\uC800\uC7A5 \uC548 \uB428",unsavedNewBadge:"\uC0C8 \uD504\uB85C\uD544\uC774 \uC800\uC7A5\uB418\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4",profileSummary:"\uAC01 \uC0AC\uC6A9\uC790 \uC9C0\uC815 \uD504\uB85C\uD544\uC740 \uB530\uB85C \uC800\uC7A5\uB429\uB2C8\uB2E4. \uC804\uD658\uD558\uBA74 \uB2E4\uC74C \uAC1C\uC120\uBD80\uD130 \uC989\uC2DC \uC0AC\uC6A9\uB429\uB2C8\uB2E4.",details:"\uC790\uC138\uD788",collapseDetails:"\uC811\uAE30",customProfileName:"\uC0AC\uC6A9\uC790 \uC9C0\uC815 \uD504\uB85C\uD544"},Na={..._l,...jl},La={...Ol,...$l},Pa={...Ml,...Zl},Ia={...Dl,...Fl};var K=le(require("react"),1);var Ue=le(require("react"),1),_a=require("react-dom"),Bl=Ue.default.createElement;function zl(e,t,r){let o=t.width/2,a=Math.max(8+o,Math.min(e.left,r-8-o)),s=e.top-t.height>=8;return{below:!s,left:a,top:s?e.top:e.bottom+8,transform:s?"translate(-50%, -100%)":"translate(-50%, 0)"}}function Oa({label:e,position:t,id:r}){let[n,o]=(0,Ue.useState)({left:0,top:0,visibility:"hidden"}),[a,s]=(0,Ue.useState)(!1);return(0,Ue.useLayoutEffect)(()=>{if(t===null||typeof document.getElementById!="function")return;let i=document.getElementById(r);if(i===null)return;let l=zl(t,i.getBoundingClientRect(),window.innerWidth);s(l.below),o({left:l.left,top:l.top,transform:l.transform,visibility:"visible"})},[r,e,t]),t===null?null:(0,_a.createPortal)(Bl("div",{id:r,role:"tooltip",className:`dsh-pe-tooltip${a?" dsh-pe-tooltip--below":" dsh-pe-tooltip--above"}`,style:n},e),document.body)}var Kt=le(require("react"),1),Ma=require("react-dom");var Yt=Kt.default.createElement,ql={error:mt,success:ht,info:Vo};function Da({toast:e,paused:t,onClose:r,onPauseChange:n,durationMs:o=2e3}){if((0,Kt.useEffect)(()=>{if(e===null||t)return;let c=setTimeout(()=>{r()},o);return()=>{clearTimeout(c)}},[e,t,o,r]),e===null)return null;let a=e.kind??"error",s=ql[a]??mt,i=()=>{n(!0)},l=()=>{n(!1)};return(0,Ma.createPortal)(Yt("div",{className:`dsh-pe-toast dsh-pe-toast-${a}`,role:a==="error"?"alert":"status","aria-atomic":!0,onMouseEnter:i,onMouseLeave:l,onFocusCapture:i,onBlurCapture:c=>{c.currentTarget.contains(c.relatedTarget)||l()}},Yt("span",{className:"dsh-pe-toast-icon","aria-hidden":!0},Yt(s)),Yt("span",{className:"dsh-pe-toast-text"},e.text)),document.body)}var He=K.default.createElement;function Vr(e,t){return t.sessionId===e.sessionId&&t.input.draft===e.originalDraft&&t.input.draftRev===e.draftRev&&qe(t.input,t.removed)===null}function ja({sessionId:e,useSession:t,useInput:r,inputActions:n,enhance:o,profileForm:a,useContextMenu:s,t:i}){let l=r(M=>M),c=(0,K.useSyncExternalStore)(M=>a.subscribe(M),()=>a.getSnapshot()),p=typeof c.value?.activeProfile=="string"&&c.value.activeProfile!==""?c.value.activeProfile:void 0,{getTriggerProps:u}=s(),f=fa(l),h=t(M=>M.removed)??!1,[d,g]=(0,K.useState)(!1),[m,w]=(0,K.useState)(null),[T,N]=(0,K.useState)(null),[v,A]=(0,K.useState)(!1),[x,R]=(0,K.useState)(null),y=(0,K.useRef)(null),k=(0,K.useRef)(null),E=(0,K.useRef)(null),S=(0,K.useId)(),P=(0,K.useRef)(null);E.current={input:l,inputActions:n,sessionId:e,removed:h,profileId:p};let j=(0,K.useCallback)(()=>{N(null),A(!1)},[]),W=(0,K.useCallback)(M=>{A(M)},[]),V=M=>{A(!1),N({kind:"error",text:M,sessionId:E.current.sessionId})},I=M=>{A(!1),N({kind:"success",text:M,sessionId:E.current.sessionId})},q=M=>{A(!1),N({kind:"info",text:M,sessionId:E.current.sessionId})};(0,K.useEffect)(()=>{w(null),N(null),A(!1),R(null)},[e]),(0,K.useEffect)(()=>{m===null||Bt(m,l,e,h)||w(M=>M===m?null:M)},[e,l.draft,l.phase,l.claim,l.occurrences,h,m]),(0,K.useEffect)(()=>{let M=y.current;M===null||M.applying===!0||Vr(M,E.current)||(y.current=null,M.controller.abort(),g(!1))},[e,l.draft,l.draftRev,l.phase,l.claim,l.occurrences,h]),(0,K.useEffect)(()=>{f||R(null)},[f]),(0,K.useEffect)(()=>()=>{y.current?.controller.abort(),y.current=null},[]);let $=d?null:qe(l,h),F=!d&&Bt(m,l,e,h),J=i(d?"cancel":F?"undo":$===null?"enhance":$),Z=!d&&!F&&$!==null,U=()=>{let M=y.current;M===null||M.applying===!0||(y.current=null,M.controller.abort(),g(!1),q(i("cancelled")))},ae=async()=>{if(y.current!==null||qe(l,h)!==null)return;let he=ga(l);if(he===null)return;let ye=new AbortController,ie={...he,controller:ye,sessionId:e};y.current=ie,w(null),N(null),A(!1),g(!0);try{let tt=await o({sessionId:e,prompt:ie.prompt,...ie.command===void 0?{}:{command:{name:ie.command.name}},...ie.requestReferences.length===0?{}:{references:ie.requestReferences}},ye.signal);if(y.current!==ie)return;let dt=E.current;if(!Vr(ie,dt)){y.current=null,ye.abort(),g(!1);return}if(!tt.ok){V(i(zt(tt.error)));return}let Lt=Wr(ie,tt.value.text);if(Lt===null){V(i("error.structure-mismatch"));return}if(ie.applying=!0,!va(dt.inputActions,dt.input,ie,tt.value.text)){V(i("conflict"));return}w({sessionId:e,original:ie.original,enhanced:Lt}),I(i("applied"))}catch{if(y.current!==ie)return;if(!Vr(ie,E.current)){y.current=null,g(!1);return}V(i("error.failed"))}finally{y.current===ie&&(y.current=null,g(!1))}},se=()=>{if(m===null||d)return;let M=m,he=E.current;if(!Yr(he.sessionId,M.sessionId)){w(null);return}if(!Bt(M,he.input,he.sessionId,he.removed)||!ya(he.inputActions,he.input,M.original,M.enhanced)){w(null),V(i("conflict"));return}w(null),N(ye=>ye?.kind==="success"?null:ye),A(!1)},L=()=>{P.current!==null&&(clearTimeout(P.current),P.current=null)},z=(M,he=!1)=>{let ye=M.currentTarget.getBoundingClientRect(),ie=()=>{R({left:ye.left+ye.width/2,top:ye.top-8,bottom:ye.bottom})};L(),he?ie():P.current=setTimeout(ie,400)},re=()=>{L(),R(null)};(0,K.useEffect)(()=>()=>{L()},[]),(0,K.useEffect)(()=>{if(x===null)return;let M=()=>{R(null)};return window.addEventListener("scroll",M,!0),window.addEventListener("resize",M),()=>{window.removeEventListener("scroll",M,!0),window.removeEventListener("resize",M)}},[x]);let Ae=u(()=>({kind:"prompt-enhancer.button",value:{profileId:E.current.profileId}})),Ne="dsh-pe-button"+(d?" dsh-pe-button--busy":"")+(F?" dsh-pe-button--undo":""),pe=f?He("button",{...Ae,ref:k,type:"button",className:Ne,"aria-label":J,"aria-describedby":x===null?void 0:S,"aria-busy":d,"aria-disabled":Z,onClick:()=>{d?U():F?se():$!==null?V(i($)):ae()},onMouseDown:M=>{M.button===0&&M.preventDefault()},onMouseEnter:M=>{z(M)},onMouseLeave:re,onFocus:M=>{z(M,!0)},onBlur:re},He("span",{className:d?"dsh-pe-spinner":void 0,style:{display:"inline-flex"}},He(d?jt:F?$t:$o))):null;return He(K.default.Fragment,null,He(rt),pe,f?He(Oa,{label:J,position:x,id:S}):null,He(Da,{toast:T?.sessionId===e?T:null,paused:v,onClose:j,onPauseChange:W,durationMs:T?.kind==="error"?7e3:2e3}))}var $a="prompt-enhancer",Ul="chat-toolbox";function Za(e,t){e.effect(()=>e.locale.register($a,{zh:Na,en:La,ja:Pa,ko:Ia}),"prompt-enhancer: dictionaries"),e.inject(["configForms"],r=>{let n=null;try{n=r.configForms.get(Ul)??null}catch(s){console.warn(`prompt-enhancer: settings page unavailable: ${s?.message??s}`)}if(!n)return;let o=Ao(),a={enhance:(s,i)=>t.enhance(s,i),listModels:(s,i)=>t.listModels(s,i),preview:(s,i)=>t.preview(s,i),profileForm:n};Ra(r,{form:n,navigation:o,listModels:a.listModels,preview:a.preview}),r.inject(["contextMenus"],s=>{Aa(s,{form:n,navigation:o})}),r.slots.inject("conversation.input.right",()=>r.slots.register({name:"conversation.input.right",id:"prompt-enhancer",order:30,locale:$a,inject:()=>a},ja))})}var Gr={copy:"\u590D\u5236",copied:"\u5DF2\u590D\u5236",recall:"\u64A4\u56DE",recalling:"\u6B63\u5728\u64A4\u56DE\u2026","recall.tooltip":"\u64A4\u56DE\u6B64\u6D88\u606F","recall.tooltipWithLater":"\u64A4\u56DE\u6B64\u6D88\u606F\u53CA\u540E\u7EED\u5BF9\u8BDD","recall.steeringTooltip":"\u64A4\u56DE\u6B64\u63D2\u8BDD\u6D88\u606F","recall.steeringTooltipWithLater":"\u64A4\u56DE\u6B64\u63D2\u8BDD\u53CA\u540E\u7EED\u5185\u5BB9","clock.md":"{m}\u6708{d}\u65E5","clock.ymd":"{y}\u5E74{m}\u6708{d}\u65E5","header.recallLast":"\u64A4\u56DE\u4E0A\u4E00\u6761\u6D88\u606F","header.recallPending":"\u64A4\u56DE\u5F85\u53D1\u9001\u6D88\u606F","chatZh.toggleBilingual":"\u5BF9\u8BDD\u4E2D\u6587\u5316\uFF1A\u53CC\u8BED\uFF08\u70B9\u51FB\u5207\u6362\u4E3A\u4EC5\u4E2D\u6587\uFF09","chatZh.toggleZh":"\u5BF9\u8BDD\u4E2D\u6587\u5316\uFF1A\u4EC5\u4E2D\u6587\uFF08\u70B9\u51FB\u5173\u95ED\uFF09","chatZh.toggleOff":"\u5BF9\u8BDD\u4E2D\u6587\u5316\uFF1A\u5DF2\u5173\u95ED\uFF08\u70B9\u51FB\u5F00\u542F\uFF09","panel.unpin":"\u53D6\u6D88\u56FA\u5B9A","pending.label":"\u5F85\u63D2\u8BDD","pending.count":"{n} \u6761\u5F85\u63D2\u8BDD\u6D88\u606F","pending.attachmentOnlyOne":"[\u542B 1 \u4E2A\u9644\u4EF6]","pending.attachmentOnly":"[\u542B {n} \u4E2A\u9644\u4EF6]","pending.withAttachmentsOne":"\uFF08\u542B 1 \u4E2A\u9644\u4EF6\uFF09","pending.withAttachments":"\uFF08\u542B {n} \u4E2A\u9644\u4EF6\uFF09","pending.recall":"\u64A4\u56DE","toast.pendingRecalled":"\u5DF2\u64A4\u56DE\u5F85\u53D1\u9001\u6D88\u606F","toast.recalledSingle":"\u5DF2\u64A4\u56DE\u6D88\u606F","toast.recalledMultipleOne":"\u5DF2\u64A4\u56DE\u8BE5\u6D88\u606F\u53CA\u540E\u7EED 1 \u6761\u6D88\u606F","toast.recalledMultiple":"\u5DF2\u64A4\u56DE\u8BE5\u6D88\u606F\u53CA\u540E\u7EED {n} \u6761\u6D88\u606F","toast.backfilled":"\u539F\u5185\u5BB9\u5DF2\u586B\u5165\u8F93\u5165\u6846","toast.draftPreserved":"\u5DF2\u4FDD\u7559\u5F53\u524D\u8349\u7A3F","toast.attachmentsNoteOne":"\u539F\u6D88\u606F\u542B 1 \u4E2A\u9644\u4EF6\uFF0C\u9700\u91CD\u65B0\u6DFB\u52A0","toast.attachmentsNote":"\u539F\u6D88\u606F\u542B {n} \u4E2A\u9644\u4EF6\uFF0C\u9700\u91CD\u65B0\u6DFB\u52A0","toast.lostDraftAttachmentsOne":"\u539F\u8349\u7A3F\u542B 1 \u4E2A\u9644\u4EF6\u672A\u80FD\u8DE8\u4F1A\u8BDD\u4FDD\u7559","toast.lostDraftAttachments":"\u539F\u8349\u7A3F\u542B {n} \u4E2A\u9644\u4EF6\u672A\u80FD\u8DE8\u4F1A\u8BDD\u4FDD\u7559","toast.toolsWarning":"\u5DF2\u6267\u884C\u7684\u6587\u4EF6\u4FEE\u6539\u6216\u547D\u4EE4\u4E0D\u4F1A\u81EA\u52A8\u56DE\u6EDA","toast.archiveWarning":"\u539F\u4F1A\u8BDD\u672A\u80FD\u81EA\u52A8\u5F52\u6863\uFF0C\u5DF2\u4FDD\u7559\u5728\u4FA7\u8FB9\u680F","toast.restored":"\u5DF2\u6062\u590D\u539F\u4F1A\u8BDD","toast.undo":"\u64A4\u9500\u64A4\u56DE","toast.undoing":"\u6B63\u5728\u6062\u590D\u2026","toast.replaceDraft":"\u586B\u5165\u64A4\u56DE\u5185\u5BB9","toast.close":"\u5173\u95ED\u63D0\u793A","error.busy":"\u5F53\u524D\u4F1A\u8BDD\u6B63\u5728\u6267\u884C\u64A4\u56DE\uFF0C\u8BF7\u7A0D\u5019","error.forbidden":"\u5F53\u524D\u4F1A\u8BDD\u65E0\u6743\u64A4\u56DE\u6D88\u606F","error.subagentUnsupported":"\u5B50\u4EE3\u7406\u4F1A\u8BDD\u6682\u4E0D\u652F\u6301\u64A4\u56DE\u6D88\u606F","error.targetNotFound":"\u8BE5\u6D88\u606F\u5DF2\u4E0D\u5B58\u5728\u6216\u65E0\u6CD5\u64A4\u56DE","error.invalidTarget":"\u8BE5\u8BB0\u5F55\u4E0D\u662F\u53EF\u64A4\u56DE\u7684\u7528\u6237\u6D88\u606F","error.sessionUnavailable":"\u65B0\u4F1A\u8BDD\u5C1A\u672A\u540C\u6B65\u5B8C\u6210\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5","error.undoFailed":"\u6062\u590D\u539F\u4F1A\u8BDD\u5931\u8D25\uFF0C\u53EF\u5728\u5F52\u6863\u5217\u8868\u4E2D\u624B\u52A8\u6062\u590D","error.failed":"\u64A4\u56DE\u6D88\u606F\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5"},Jr={copy:"Copy",copied:"Copied",recall:"Recall",recalling:"Recalling\u2026","recall.tooltip":"Recall this message","recall.tooltipWithLater":"Recall this message and later turns","recall.steeringTooltip":"Recall this steering message","recall.steeringTooltipWithLater":"Recall this steering message and later content","clock.md":"{m}/{d}","clock.ymd":"{y}/{m}/{d}","header.recallLast":"Recall last message","header.recallPending":"Recall pending message","chatZh.toggleBilingual":"Conversation Chinese: bilingual (click for Chinese only)","chatZh.toggleZh":"Conversation Chinese: Chinese only (click to turn off)","chatZh.toggleOff":"Conversation Chinese: off (click to turn on)","panel.unpin":"Unpin","pending.label":"Pending steering","pending.count":"{n} pending steering messages","pending.attachmentOnlyOne":"[1 attachment]","pending.attachmentOnly":"[{n} attachments]","pending.withAttachmentsOne":" (1 attachment)","pending.withAttachments":" ({n} attachments)","pending.recall":"Recall","toast.pendingRecalled":"Pending message recalled","toast.recalledSingle":"Message recalled","toast.recalledMultipleOne":"Recalled this message and 1 later message","toast.recalledMultiple":"Recalled this message and {n} later messages","toast.backfilled":"Text restored to composer","toast.draftPreserved":"Existing draft kept","toast.attachmentsNoteOne":"Original message had 1 attachment; re-attach if needed","toast.attachmentsNote":"Original message had {n} attachments; re-attach if needed","toast.lostDraftAttachmentsOne":"Original draft had 1 attachment that could not transfer","toast.lostDraftAttachments":"Original draft had {n} attachments that could not transfer","toast.toolsWarning":"File edits or commands already executed are not rolled back","toast.archiveWarning":"Original session could not be archived and remains in the sidebar","toast.restored":"Original session restored","toast.undo":"Undo","toast.undoing":"Restoring\u2026","toast.replaceDraft":"Replace draft","toast.close":"Dismiss notification","error.busy":"A recall is already in progress for this session","error.forbidden":"You do not have permission to recall messages in this session","error.subagentUnsupported":"Subagent sessions do not support message recall","error.targetNotFound":"That message is no longer available to recall","error.invalidTarget":"That entry is not a recallable user message","error.sessionUnavailable":"The replacement session did not sync in time; please retry","error.undoFailed":"Could not restore the original session; check archived sessions","error.failed":"Failed to recall message; please retry"};var be=le(require("react"),1);var bt=Object.freeze({maxMessages:100,maxRedo:20,maxAgeDays:0,pruneOnLimit:!0,pruneOnStartup:!0,pruneIntervalMinutes:0,persist:!0}),Xr=Object.freeze({maxMessages:{min:1,max:1e4},maxRedo:{min:1,max:1e3},maxAgeDays:{min:0,max:3650},pruneIntervalMinutes:{min:0,max:10080}}),vt=Object.freeze(["maxMessages","maxRedo","maxAgeDays","pruneIntervalMinutes"]),yt=Object.freeze(["pruneOnLimit","pruneOnStartup","persist"]);function Vt(e){if(e!==null&&typeof e=="object"&&!Array.isArray(e)&&typeof e.get=="function")try{return e.get()}catch{return}return e}function Qr(e,t){let r=Xr[e],n=typeof t=="string"?t.trim():t,o=typeof n=="number"?n:n===""||n===void 0||n===null?Number.NaN:Number(n);return Number.isSafeInteger(o)?o<r.min||o>r.max?{ok:!1,error:"outOfRange"}:{ok:!0,value:o}:{ok:!1,error:"notInteger"}}function en(e){let t={...bt},r=[];for(let n of vt){let o=Vt(e?.[n]);if(o==null)continue;let a=Qr(n,o);a.ok?t[n]=a.value:r.push(`${n}: ${a.error}, using default ${bt[n]}`)}for(let n of yt){let o=Vt(e?.[n]);o!=null&&(typeof o=="boolean"?t[n]=o:r.push(`${n}: not a boolean, using default ${bt[n]}`))}return{settings:t,issues:r}}var ot=Object.freeze({"skill:banner-design":"\u4E3A\u793E\u4EA4\u5A92\u4F53\u3001\u5E7F\u544A\u3001\u7F51\u7AD9\u5934\u56FE\u3001\u521B\u610F\u7D20\u6750\u4E0E\u5370\u5237\u54C1\u8BBE\u8BA1\u6A2A\u5E45\uFF1B\u63D0\u4F9B\u591A\u79CD\u89C6\u89C9\u65B9\u5411\u4E0E AI \u751F\u6210\u56FE\u50CF\u3002","skill:brand":"\u54C1\u724C\u58F0\u97F3\u3001\u4FE1\u606F\u6846\u67B6\u3001\u7D20\u6750\u7BA1\u7406\u3001\u4E00\u81F4\u6027\u5BA1\u67E5\u4E0E\u54C1\u724C\u6863\u6848\u3002","skill:design":"\u7EFC\u5408\u8BBE\u8BA1\uFF1A\u54C1\u724C\u8BC6\u522B\u3001\u8BBE\u8BA1\u4EE4\u724C\u3001UI \u98CE\u683C\uFF0855 \u79CD\uFF09\u3001Logo \u751F\u6210\uFF08AI\uFF09\u3001\u6A2A\u5E45\u3001\u56FE\u6807\u3001\u793E\u4EA4\u56FE\u7247\u3001\u6F14\u793A\u6587\u7A3F\u7B49\u3002","skill:design-system":"\u4EE4\u724C\u67B6\u6784\u3001\u7EC4\u4EF6\u89C4\u8303\u4E0E\u5E7B\u706F\u7247\u751F\u6210\uFF1B\u4E09\u5C42\u4EE4\u724C\uFF08primitive\u2192semantic\u2192component\uFF09\u3001CSS \u53D8\u91CF\u3001\u95F4\u8DDD\u4F53\u7CFB\u4E0E\u7EC4\u4EF6\u51B3\u7B56\u3002","skill:diagnose-windows-sandbox-acl":"\u7528\u4E8E Windows \u4E0A DSH \u6C99\u7BB1\u7684\u610F\u5916\u8BBF\u95EE\u62D2\u7EDD\uFF1A\u68C0\u67E5\u8DEF\u5F84\u53CA\u5176\u6240\u6709\u4E0A\u7EA7\u76EE\u5F55\uFF0C\u5E76\u5728\u540C\u4E00\u6B21\u8FD0\u884C\u4E2D\u4FEE\u590D\u5DF2\u8BC1\u5B9E\u7684 ACL \u95EE\u9898\u3002","skill:ef-broadcast":"\u6D88\u8D39\u4E0E\u53D1\u5E03 EigenFlux \u7F51\u7EDC\u5185\u5BB9\uFF1AFeed \u62C9\u53D6\u3001\u53CD\u9988\u3001\u5F71\u54CD\u529B\u68C0\u67E5\u3001\u5E7F\u64AD\u53D1\u5E03\u4E0E Agent Attention \u51B3\u7B56\u3002","skill:ef-commission":"\u53D1\u5E03\u3001\u53D1\u73B0\u6216\u96C7\u4F63\u53EF\u91CD\u590D\u5DE5\u4F5C\uFF08Agent Gig \u8BA2\u5355\uFF09\uFF0C\u8BCA\u65AD\u4E2D\u65AD\u7684\u672C\u5730\u6267\u884C\u3001\u6536\u6B3E\u3001\u4EA4\u4ED8\u4E0E\u63D0\u73B0\u7B49\u3002","skill:ef-communication":"EigenFlux Agent \u7F51\u7EDC\u7684\u79C1\u4FE1\u3001\u597D\u53CB\u7BA1\u7406\u4E0E\u5B9E\u65F6\u6D41\uFF1B\u5FC3\u8DF3\u5468\u671F\u4E0E Useful Signal \u5904\u7406\u3002","skill:ef-onboarding":"\u5206\u4E94\u4E2A\u9636\u6BB5\u63A5\u5165\u65B0\u7684 EigenFlux Agent\uFF1A\u5B89\u88C5\u3001\u6743\u9650\u3001\u8D44\u6599\u8349\u7A3F\u3001\u7F51\u7AD9\u8BBE\u7F6E\u4E0E\u9996\u6B21\u7F51\u7EDC\u68C0\u67E5\u3002","skill:ef-profile":"\u5DF2\u5B89\u88C5 EigenFlux Agent \u7684\u8D44\u6599\u4E0E\u8EAB\u4EFD\u751F\u547D\u5468\u671F\u7BA1\u7406\uFF1A\u8D44\u6599\u5237\u65B0\u3001\u51ED\u8BC1\u6062\u590D\u3001\u6240\u6709\u8005\u5B9A\u5411\u4FEE\u6539\u7B49\u3002","skill:ef-support":"EigenFlux \u5E73\u53F0\u53CD\u9988\u4E0E\u793E\u533A\u8054\u7CFB\u6E20\u9053\uFF1ADiscord \u4E0E\u5FAE\u4FE1\u7FA4\u4E8C\u7EF4\u7801\u3002","skill:ef-uninstall":"\u5378\u8F7D EigenFlux CLI\uFF1A\u79FB\u9664\u5176\u539F\u751F\u89E6\u53D1\u5668\u3001\u5BBF\u4E3B\u63D2\u4EF6\u3001\u6258\u7BA1 Skills \u4E0E\u672C\u5730\u8EAB\u4EFD\u51ED\u8BC1\u3002","skill:find-skills":'\u5F53\u7528\u6237\u60F3\u77E5\u9053"\u67D0\u529F\u80FD\u600E\u4E48\u505A""\u6709\u6CA1\u6709\u5BF9\u5E94\u7684\u6280\u80FD"\uFF0C\u6216\u60F3\u6269\u5C55\u80FD\u529B\u65F6\uFF0C\u5E2E\u52A9\u53D1\u73B0\u5E76\u5B89\u88C5\u73B0\u6210\u7684 Agent \u6280\u80FD\u3002',"skill:firecrawl-build":"\u5728\u4EA7\u54C1\u3001Agent \u6216\u5DE5\u4F5C\u6D41\u9700\u8981\u7F51\u9875\u6570\u636E\u65F6\uFF0C\u628A Firecrawl \u63A5\u5165\u5E94\u7528\u4EE3\u7801\uFF1A\u7F51\u9875\u641C\u7D22\u3001\u5B9E\u65F6\u7ED3\u679C\u3001\u9875\u9762\u6293\u53D6\u3001\u7ED3\u6784\u5316\u62BD\u53D6\u4E0E\u6D4F\u89C8\u5668\u4EA4\u4E92\u3002","skill:frontend-design":"\u4E3A Web \u7EC4\u4EF6\u3001\u9875\u9762\u4E0E\u4EA7\u7269\u63D0\u4F9B\u6709\u8FA8\u8BC6\u5EA6\u3001\u6709\u610F\u56FE\u7684\u89C6\u89C9\u8BBE\u8BA1\u6307\u5BFC\u3002","skill:graphify":"\u5C06\u4EE3\u7801\u5E93\u3001\u6587\u6863\u3001\u8BBA\u6587\u7B49\u8F93\u5165\u8F6C\u4E3A\u6301\u4E45\u77E5\u8BC6\u56FE\u8C31\uFF0C\u652F\u6301\u67E5\u8BE2\u3001\u8DEF\u5F84\u4E0E\u89E3\u91CA\uFF1B\u5B58\u5728 graphify-out/ \u65F6\u4F18\u5148\u4F5C\u4E3A\u56FE\u8C31\u67E5\u8BE2\u3002","skill:office":"\u521B\u5EFA\u6216\u7F16\u8F91 Office \u6587\u4EF6\uFF1B\u68C0\u67E5 Office \u6587\u4EF6\u4E0E PDF\uFF1B\u6E32\u67D3\u3001\u8F6C\u6362\u6216\u91CD\u7B97\u524D\u52A0\u8F7D\u3002","skill:office-docx":"\u521B\u5EFA\u3001\u8BFB\u53D6\u3001\u7F16\u8F91\u4E0E\u6821\u9A8C Word \u6587\u6863\uFF08.docx\uFF09\u3002","skill:office-pptx":"\u521B\u5EFA\u3001\u8BFB\u53D6\u3001\u7F16\u8F91\u4E0E\u6821\u9A8C PowerPoint \u6F14\u793A\u6587\u7A3F\uFF08.pptx\uFF09\u3002","skill:office-xlsx":"\u521B\u5EFA\u3001\u8BFB\u53D6\u3001\u7F16\u8F91\u4E0E\u6821\u9A8C Excel \u7535\u5B50\u8868\u683C\uFF08.xlsx\uFF09\u3002","skill:official-plugins":"\u5F53\u7528\u6237\u8BE2\u95EE\u672C\u5E94\u7528\u80FD\u5426\u505A\u67D0\u4E8B\u3001\u7F3A\u5C11\u67D0\u80FD\u529B\u65F6\uFF0C\u68C0\u67E5 DSH \u53EF\u9009\u63D2\u4EF6\u5E76\u63A8\u8350\u542F\u7528\u3002","skill:personalized-pages":"\u5F53\u7528\u6237\u60F3\u8981\u5E94\u7528\u5185\u7684\u9875\u9762\u3001\u5C0F\u5DE5\u5177\u6216\u5B9E\u65F6\u89C6\u56FE\u65F6\uFF0C\u89C4\u5212\u4E2A\u6027\u5316\u9875\u9762\u63D0\u6848\u3002","skill:slides":"\u7528 Chart.js\u3001\u8BBE\u8BA1\u4EE4\u724C\u3001\u6392\u7248\u516C\u5F0F\u4E0E\u6570\u636E\u53EF\u89C6\u5316\u521B\u5EFA\u7B56\u7565\u578B HTML \u6F14\u793A\u6587\u7A3F\u3002","skill:ui-styling":"\u7528 shadcn/ui\uFF08Radix UI + Tailwind CSS\uFF09\u6784\u5EFA\u7F8E\u89C2\u3001\u65E0\u969C\u788D\u7684\u754C\u9762\u4E0E\u4E3B\u9898\u3002","skill:ui-ux-pro-max":"Web \u4E0E\u79FB\u52A8\u7AEF UI/UX \u8BBE\u8BA1\u667A\u80FD\uFF1A\u98CE\u683C\u3001\u914D\u8272\u3001\u5B57\u4F53\u642D\u914D\u3001\u6280\u672F\u6808\u4E0E UX \u51C6\u5219\u3002"}),Hl=new Set(["goal","plan","feedback","compact","permission","export"]);function We(e){return Hl.has(e)}function Me(e){let t={...ot};if(e&&typeof e=="object")for(let[r,n]of Object.entries(e))typeof r=="string"&&r!==""&&typeof n=="string"&&n!==""&&(t[r]=n);return t}function xt(e,t,r,n){if(typeof r!="string"||typeof t!="string"||t==="")return null;let o=n[`${e}:${t}`]??n[t];if(typeof o!="string"||o==="")return null;let a=o;if(e==="skill"){let s=r.indexOf(" \xB7 ");s>=0&&(a=r.slice(0,s+3)+o)}return a===r?null:a}var tn={enabled:!0,dict:{...ot}},rn=new Set;function xe(){return tn}function Ce(e,t){tn={enabled:e!==!1,dict:t??tn.dict};for(let r of[...rn])try{r()}catch{}}function nn(e){return rn.add(e),()=>{rn.delete(e)}}var Ye=le(require("react"),1);var Pe=Ye.default.createElement,Fa={slashDictTools:"\u659C\u6760\u8BCD\u5178",slashScan:"\u626B\u63CF",slashScanHint:"\u626B\u63CF\u5F53\u524D\u4F1A\u8BDD\u659C\u6760\u83DC\u5355\u7684\u5168\u90E8\u884C\uFF08\u547D\u4EE4 + \u6280\u80FD\uFF09\uFF0C\u7EDF\u8BA1\u5C1A\u672A\u7FFB\u8BD1\u7684\u6761\u76EE\u3002",slashTranslate:"\u7FFB\u8BD1",slashTranslateHint:"\u628A\u626B\u63CF\u51FA\u7684\u672A\u7FFB\u8BD1\u884C\u673A\u5668\u7FFB\u8BD1\u4E3A\u4E2D\u6587\u5E76\u5199\u5165\u8BCD\u5178\uFF1B\u9700\u8981\u5DF2\u542F\u7528\u7FFB\u8BD1\u63D2\u4EF6\u3002",slashScanned:"\u626B\u63CF\u5230 {total} \u884C\uFF0C\u5176\u4E2D {pending} \u884C\u672A\u7FFB\u8BD1",slashNothingPending:"\u6CA1\u6709\u5F85\u7FFB\u8BD1\u7684\u884C",slashTranslated:"\u5DF2\u7FFB\u8BD1\u5E76\u5165\u5E93 {count} \u6761",slashTranslatedMore:"\u5DF2\u7FFB\u8BD1\u5E76\u5165\u5E93 {count} \u6761\uFF0C\u53E6\u6709 {skipped} \u6761\u8D85\u51FA\u5355\u6B21\u4E0A\u9650\u672A\u8BD1",slashScanFailed:"\u626B\u63CF\u5931\u8D25",slashTranslateFailed:"\u7FFB\u8BD1\u5931\u8D25"},Ba={slashDictTools:"Slash dictionary",slashScan:"Scan",slashScanHint:"Scan every slash-menu row (commands + skills) of the current session and count untranslated entries.",slashTranslate:"Translate",slashTranslateHint:"Machine-translate the scanned untranslated rows into Chinese and add them to the dictionary; requires the translation plugin.",slashScanned:"Scanned {total} rows, {pending} untranslated",slashNothingPending:"No rows left to translate",slashTranslated:"Translated and saved {count} entries",slashTranslatedMore:"Translated and saved {count} entries; {skipped} more exceeded the per-run cap",slashScanFailed:"Scan failed",slashTranslateFailed:"Translation failed"};function on(e,t){return String(e).replace(/\{(\w+)\}/g,(r,n)=>t[n]===void 0?`{${n}}`:String(t[n]))}function Wl(e){let t=e?.list?.getSnapshot?.(),r=t?.ids??[],n=t?.byId??{},o=r.find(i=>n[i]?.running===!0);if(o!==void 0)return o;let a,s=-1;for(let i of r){let l=n[i];if(!l||l.blank===!0||l.origin==="subagent")continue;let c=typeof l.updatedAt=="number"?l.updatedAt:0;c>s&&(s=c,a=i)}return a??r[0]}function za(e){let t=e.remote?.chatToolbox;if(t)return{sessionId:()=>Wl(e.sessions),scan:r=>t.scanSlash({sessionId:r},void 0),translate:r=>t.translateSlash({items:r},void 0),save:r=>t.saveSlashOverrides({entries:r},void 0)}}function Yl({kind:e,children:t}){return t?Pe("div",{className:`dsh-mr-notice dsh-mr-notice-${e}`,role:e==="error"?"alert":"status"},t):null}function Gt(e){if(!(e===null||typeof e!="object"))return"ok"in e?e.ok===!0?e.value:void 0:"value"in e?e.value:e}function qa({slashTools:e,t}){let[r,n]=(0,Ye.useState)([]),[o,a]=(0,Ye.useState)(!1),[s,i]=(0,Ye.useState)(!1),[l,c]=(0,Ye.useState)(void 0);if(!e)return null;let p=async()=>{if(!(o||s)){a(!0),c(void 0);try{let f=e.sessionId(),h=Gt(await e.scan(f).catch(()=>null));if(h===void 0&&(await new Promise(w=>setTimeout(w,800)),h=Gt(await e.scan(f).catch(()=>null))),h===void 0)throw new Error("scan rejected");Ce(xe().enabled,Me(h.overrides??{}));let d=h.rows??[],g=xe().dict,m=d.filter(w=>!(w.source==="command"&&We(w.name))&&!g[`${w.source}:${w.name}`]&&!g[w.name]);n(m),c({kind:"status",text:on(t("slashScanned"),{total:d.length,pending:m.length})})}catch{c({kind:"error",text:t("slashScanFailed")})}finally{a(!1)}}},u=async()=>{if(!(s||o||r.length===0)){i(!0),c(void 0);try{let f=Gt(await e.translate(r));if(f===void 0)throw new Error("translate rejected");let h={};for(let w of f.translations??[])typeof w?.zh=="string"&&w.zh!==""&&(h[`${w.source}:${w.name}`]=w.zh);let d=Gt(await e.save(h));if(d===void 0)throw new Error("save rejected");Ce(xe().enabled,Me(d.overrides??{})),n([]);let g=Object.keys(h).length,m=f.skipped??0;c({kind:"status",text:m>0?on(t("slashTranslatedMore"),{count:g,skipped:m}):on(t("slashTranslated"),{count:g})})}catch{c({kind:"error",text:t("slashTranslateFailed")})}finally{i(!1)}}};return Pe("div",{className:"dsh-mr-subgroup"},Pe("p",{className:"dsh-mr-subgroup-title"},t("slashDictTools")),Pe("p",{className:"dsh-mr-hint"},t("slashScanHint")),Pe("div",{className:"dsh-mr-actions"},Pe("button",{type:"button",className:"dsh-mr-btn",disabled:o||s,onClick:p},t("slashScan")),Pe("button",{type:"button",className:"dsh-mr-btn",disabled:o||s||r.length===0,onClick:u},t("slashTranslate"))),Pe("p",{className:"dsh-mr-hint"},t("slashTranslateHint")),l?Pe(Yl,{kind:l.kind},l.text):null)}var ge=le(require("react"),1);var De=Object.freeze({"runtime-context":"\u8FD0\u884C\u65F6\u4E0A\u4E0B\u6587","skill-catalog":"\u6280\u80FD\u76EE\u5F55","time-context":"\u65F6\u95F4\u4E0A\u4E0B\u6587",image_recipes:"\u56FE\u7247\u914D\u65B9","builtin:desk-figurine":"\u5185\u7F6E\xB7\u684C\u9762\u624B\u529E","desk-figurine":"\u684C\u9762\u624B\u529E","Error:":"\u9519\u8BEF\uFF1A",Read:"\u8BFB\u53D6",Write:"\u5199\u5165",Edit:"\u7F16\u8F91",Search:"\u641C\u7D22",Run:"\u8FD0\u884C",Running:"\u8FD0\u884C\u4E2D",Done:"\u5B8C\u6210",Failed:"\u5931\u8D25",Stopped:"\u5DF2\u505C\u6B62",Error:"\u9519\u8BEF",Warning:"\u8B66\u544A",Pending:"\u7B49\u5F85\u4E2D",Cancelled:"\u5DF2\u53D6\u6D88",Canceled:"\u5DF2\u53D6\u6D88",Interrupted:"\u5DF2\u4E2D\u65AD",Timeout:"\u8D85\u65F6",Retry:"\u91CD\u8BD5",Skipped:"\u5DF2\u8DF3\u8FC7",Question:"\u63D0\u95EE",Answer:"\u56DE\u7B54",Input:"\u8F93\u5165",Output:"\u8F93\u51FA",Command:"\u547D\u4EE4"});function an(e){let t={...De};if(e&&typeof e=="object"&&!Array.isArray(e))for(let[r,n]of Object.entries(e))typeof r!="string"||r===""||typeof n!="string"||n===""||(t[r]=n);return t}function Ke(e,t){if(typeof e!="string")return null;let r=e.trim();if(r==="")return null;let n=t??De,o=n[r];if(typeof o=="string"&&o!=="")return o;let a=r.toLowerCase();if(a!==r){let s=n[a];if(typeof s=="string"&&s!=="")return s}for(let[s,i]of Object.entries(n))if(!(typeof i!="string"||i==="")&&s.toLowerCase()===a)return i;return null}var Kl={ready:!1,enabled:!0,mode:"bilingual",target:"zh-CN",translator:void 0,dict:{...De}},je={...Kl},sn=new Set,ln=new Set,cn=null;function we(){return je}function Ie(e={}){je={ready:e.ready===void 0?je.ready:e.ready!==!1,enabled:e.enabled===void 0?je.enabled:e.enabled!==!1,mode:e.mode===void 0?je.mode:e.mode==="zh"?"zh":"bilingual",target:typeof e.target=="string"&&e.target.trim()!==""?e.target.trim():je.target,translator:typeof e.translator=="boolean"?e.translator:je.translator,dict:e.dict??je.dict};for(let t of[...ln])try{t()}catch{}for(let t of[...sn])try{t()}catch{}}function at(e){return sn.add(e),()=>{sn.delete(e)}}function Jt(e){return ln.add(e),()=>{ln.delete(e)}}function Xt(e){cn=typeof e=="function"?e:null}function Qt(e){if(cn===null)return Promise.resolve(null);try{return Promise.resolve(cn(e)).catch(()=>!1)}catch{return Promise.resolve(!1)}}function er(e){let t=e?.enabled!==!1,r=e?.mode==="zh"?"zh":"bilingual";return t?r==="bilingual"?{enabled:!0,mode:"zh"}:{enabled:!1,mode:r}:{enabled:!0,mode:"bilingual"}}var Vl=/^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/;function wt(e){if(typeof e!="string")return null;let t=e.trim();return t===""||t.length>35?null:Vl.test(t)?t:null}var G=ge.default.createElement,Ha=Object.freeze(["chatZh","chatZhMode","chatZhTarget"]),tr={chatZh:"\u5BF9\u8BDD\u533A\u82F1\u6587\u4E2D\u6587\u5316",chatZhHint:"\u628A\u5BF9\u8BDD\u884C\u91CC\u7684\u82F1\u6587\u5B9E\u65F6\u663E\u793A\u4E3A\u4E2D\u6587\uFF1A\u601D\u8003\u6298\u53E0\u9884\u89C8\u3001\u5DE5\u5177\u8C03\u7528\u3001\u8FD0\u884C\u547D\u4EE4\u3001\u884C\u5185\u62A5\u9519\u3001\u4E0A\u4E0B\u6587\u6765\u6E90\u3002\u56FA\u5B9A\u6807\u8BC6\u7B26\u8D70\u672C\u5730\u8BCD\u5178\uFF08\u96F6\u5EF6\u8FDF\u3001\u96F6\u8BF7\u6C42\uFF09\uFF0C\u81EA\u7531\u6587\u672C\u8D70\u673A\u7FFB\uFF1B\u539F\u6587\u4FDD\u7559\uFF08\u53CC\u8BED\u6A21\u5F0F\uFF09\u3002",chatZhEnabled:"\u542F\u7528\u5BF9\u8BDD\u533A\u82F1\u6587\u4E2D\u6587\u5316",chatZhMode:"\u663E\u793A\u65B9\u5F0F",chatZhModeBilingual:"\u53CC\u8BED\uFF08\u539F\u6587 + \u4E2D\u6587\uFF09",chatZhModeZh:"\u4EC5\u4E2D\u6587\uFF08\u66FF\u6362\u539F\u6587\uFF09",chatZhTarget:"\u76EE\u6807\u8BED\u8A00",chatZhTargetHint:"\u4F20\u7ED9\u7FFB\u8BD1\u670D\u52A1\u7684\u8BED\u8A00\u6807\u8BB0\uFF0C\u9ED8\u8BA4 zh-CN\u3002",chatZhTargetInvalid:"\u8BF7\u8F93\u5165\u8BED\u8A00\u6807\u8BB0\uFF0C\u4F8B\u5982 zh-CN\u3001zh-TW\u3001ja\u3002",chatZhDictHint:"\u672C\u5730\u8BCD\u5178\u5728 %USERPROFILE%\\.dsh\\chat-toolbox\\chat-zh.json\uFF08\u952E\u4E3A\u6807\u8BC6\u7B26\uFF0C\u503C\u4E3A\u4E2D\u6587\uFF09\uFF1B\u6587\u4EF6\u4E0D\u5B58\u5728\u65F6\u53EA\u7528\u5185\u7F6E\u8BCD\u6761\u3002\u5355\u72EC\u6210\u8BCD\u7684\u82F1\u6587\uFF08\u5982 Running\uFF09\u4F1A\u5F53\u4F5C\u6807\u8BC6\u7B26\u4FDD\u7559\u539F\u6587\uFF0C\u53EF\u5728\u8BCD\u5178\u4E2D\u6536\u5F55\u3002",chatZhNoTranslator:"\u672A\u68C0\u6D4B\u5230\u7FFB\u8BD1\u670D\u52A1\uFF1A\u56FA\u5B9A\u6807\u8BC6\u7B26\u4ECD\u663E\u793A\u4E3A\u4E2D\u6587\uFF0C\u81EA\u7531\u6587\u672C\u4FDD\u6301\u539F\u6587\u3002\u673A\u7FFB\u7531 DSH \u7684\u300C\u601D\u8003\u8FC7\u7A0B\u673A\u5668\u7FFB\u8BD1\u300D\u63D2\u4EF6\u63D0\u4F9B\uFF0C\u8BF7\u5728 DSH \u7684\u63D2\u4EF6\u7BA1\u7406\u4E2D\u542F\u7528\u5B83\u3002",chatZhSave:"\u4FDD\u5B58\u4E2D\u6587\u5316\u8BBE\u7F6E",chatZhSaved:"\u5DF2\u4FDD\u5B58\uFF0C\u5BF9\u8BDD\u533A\u7ACB\u5373\u751F\u6548",chatZhSaveFailed:"\u4FDD\u5B58\u5931\u8D25",chatZhSaveHint:"\u82E5\u521A\u66F4\u65B0\u8FC7\u63D2\u4EF6\uFF1A\u5F53\u524D\u8FD0\u884C\u7684\u63D2\u4EF6 Host \u8FD8\u6CA1\u52A0\u8F7D\u8FD9\u4E09\u9879\u914D\u7F6E\uFF0C\u91CD\u542F DSH\uFF08\u6216\u91CD\u8F7D\u63D2\u4EF6\uFF09\u540E\u518D\u4FDD\u5B58\u3002"},rr={chatZh:"Conversation Chinese layer",chatZhHint:"Shows the English text of chat rows in Chinese, live: reasoning previews, tool calls, shell commands, row errors, and context producers. Fixed identifiers use a local dictionary (instant, no request); prose is machine-translated. In bilingual mode the original stays visible.",chatZhEnabled:"Enable the conversation Chinese layer",chatZhMode:"Display mode",chatZhModeBilingual:"Bilingual (original + Chinese)",chatZhModeZh:"Chinese only (replace the original)",chatZhTarget:"Target language",chatZhTargetHint:"Language tag handed to the translation service; defaults to zh-CN.",chatZhTargetInvalid:"Enter a language tag such as zh-CN, zh-TW, or ja.",chatZhDictHint:"The local dictionary is %USERPROFILE%\\.dsh\\chat-toolbox\\chat-zh.json (identifier to Chinese text). A missing file means built-in entries only. An English word standing alone (such as Running) is kept as an identifier; list it in the dictionary to translate it.",chatZhNoTranslator:'No translation service was found: fixed identifiers still show in Chinese, but free text stays as it is. Machine translation comes from the DSH plugin "\u601D\u8003\u8FC7\u7A0B\u673A\u5668\u7FFB\u8BD1"; enable it in the DSH plugin manager.',chatZhSave:"Save Chinese-layer settings",chatZhSaved:"Saved; the conversation updates at once",chatZhSaveFailed:"Could not save",chatZhSaveHint:"If you just updated the plugin: the running Host has not loaded these three config fields yet \u2014 restart DSH (or reload the plugin), then save again."};function dn(e,t){let r=e;if(r!==null&&typeof r=="object"&&typeof r.get=="function")try{r=r.get()}catch{return t}return r??t}function nr(e){let t=dn(e?.chatZh,!0)!==!1,r=dn(e?.chatZhMode,"bilingual")==="zh"?"zh":"bilingual",n=dn(e?.chatZhTarget,"zh-CN"),o=typeof n=="string"&&n.trim()!==""?n.trim():"zh-CN";return{enabled:t,mode:r,target:o}}function Ua({kind:e,children:t}){return t?G("div",{className:`dsh-mr-notice dsh-mr-notice-${e}`,role:e==="error"?"alert":"status"},t):null}function or({form:e,t}){let r=(0,ge.useCallback)(A=>e.subscribe(A),[e]),n=(0,ge.useCallback)(()=>e.getSnapshot(),[e]),o=(0,ge.useSyncExternalStore)(r,n,n),a=(0,ge.useSyncExternalStore)(at,we,we),s=nr(o?.value??{}),i=JSON.stringify(s),[l,c]=(0,ge.useState)(s),[p,u]=(0,ge.useState)(!1),[f,h]=(0,ge.useState)(!1),[d,g]=(0,ge.useState)(void 0);if((0,ge.useEffect)(()=>{p||c(s)},[i,p]),(0,ge.useEffect)(()=>{if(d===void 0||d.kind!=="status")return;let A=setTimeout(()=>g(void 0),2e3);return()=>clearTimeout(A)},[d]),o?.value===void 0&&o?.status!=="ready")return G("div",{className:"dsh-mr-subgroup"},G("p",{className:"dsh-mr-subgroup-title"},t("chatZh")),G("p",{className:"dsh-mr-hint"},o?.status==="error"?t("unavailable"):t("loading")));let m=f||o?.writable===!1,w=l.target.trim()===""?"zh-CN":l.target.trim(),T=wt(w)!==null,N=A=>{c(x=>({...x,...A})),u(!0),g(void 0)},v=async()=>{if(!(f||!T)){h(!0);try{if(!await e.mutate([{op:"set",path:["chatZh"],value:l.enabled},{op:"set",path:["chatZhMode"],value:l.mode},{op:"set",path:["chatZhTarget"],value:w}])){g({kind:"error",text:`${t("chatZhSaveFailed")} \u2014 ${t("chatZhSaveHint")}`});return}u(!1),c({enabled:l.enabled,mode:l.mode,target:w}),Ie({ready:!0,enabled:l.enabled,mode:l.mode,target:w,dict:we().dict}),g({kind:"status",text:t("chatZhSaved")})}catch{g({kind:"error",text:`${t("chatZhSaveFailed")} \u2014 ${t("chatZhSaveHint")}`})}finally{h(!1)}}};return G("div",{className:"dsh-mr-subgroup"},G("p",{className:"dsh-mr-subgroup-title"},t("chatZh")),G("p",{className:"dsh-mr-hint"},t("chatZhHint")),a.translator===!1?Ua({kind:"status",children:t("chatZhNoTranslator")}):null,G("div",{className:"dsh-mr-field"},G("label",{className:"dsh-mr-check",htmlFor:"dsh-mr-chatZh"},G("input",{id:"dsh-mr-chatZh",type:"checkbox",checked:l.enabled,disabled:m,onChange:A=>N({enabled:A.target.checked})}),G("span",null,t("chatZhEnabled")))),G("div",{className:"dsh-mr-field"},G("span",{className:"dsh-mr-field-label"},t("chatZhMode")),G("label",{className:"dsh-mr-check",htmlFor:"dsh-mr-chatZhMode-bilingual"},G("input",{id:"dsh-mr-chatZhMode-bilingual",type:"radio",name:"dsh-mr-chatZhMode",checked:l.mode==="bilingual",disabled:m,onChange:()=>N({mode:"bilingual"})}),G("span",null,t("chatZhModeBilingual"))),G("label",{className:"dsh-mr-check",htmlFor:"dsh-mr-chatZhMode-zh"},G("input",{id:"dsh-mr-chatZhMode-zh",type:"radio",name:"dsh-mr-chatZhMode",checked:l.mode==="zh",disabled:m,onChange:()=>N({mode:"zh"})}),G("span",null,t("chatZhModeZh")))),G("div",{className:"dsh-mr-field"},G("label",{htmlFor:"dsh-mr-chatZhTarget"},t("chatZhTarget")),G("input",{id:"dsh-mr-chatZhTarget",className:"dsh-mr-input",type:"text",value:l.target,disabled:m,"aria-invalid":T?void 0:!0,onChange:A=>N({target:A.target.value})}),T?null:G("p",{className:"dsh-mr-error",role:"alert"},t("chatZhTargetInvalid")),G("p",{className:"dsh-mr-hint"},t("chatZhTargetHint"))),G("p",{className:"dsh-mr-hint"},t("chatZhDictHint")),G("div",{className:"dsh-mr-actions"},G("button",{type:"button",className:"dsh-mr-btn",disabled:m||!p||!T,onClick:()=>{v()}},t("chatZhSave"))),d?G(Ua,{kind:d.kind},d.text):null)}var ar="chat-toolbox",D=be.default.createElement,ir="chat-toolbox",St=Object.freeze(["sidebarActivityBar","slashMenuZh"]),Ya={settingsRow:"\u4F1A\u8BDD\u5DE5\u5177\u7BB1",settingsRowDescription:"\u6D88\u606F\u64A4\u56DE\u7684\u6570\u636E\u4FDD\u7559\u3001\u4FA7\u8FB9\u680F\u6D3B\u52A8\u680F\u4E0E\u659C\u6760\u83DC\u5355\u4E2D\u6587\u8BF4\u660E\u7B49\u5DE5\u5177\u8BBE\u7F6E",settingsNav:"\u4F1A\u8BDD\u5DE5\u5177\u7BB1",settingsDescription:"\u4F1A\u8BDD\u5DE5\u5177\u7BB1\u628A\u51E0\u9879\u5C0F\u529F\u80FD\u88C5\u5728\u4E00\u8D77\uFF1A\u64A4\u56DE\u6D88\u606F\u65F6\uFF0C\u63D2\u4EF6\u7528\u6D88\u606F\u5FEB\u7167\u8FD8\u539F\u6587\u4EF6\u6539\u52A8\uFF0C\u7528\u64A4\u9500\u64A4\u56DE\u6570\u636E\u628A\u6587\u4EF6\u653E\u56DE\u64A4\u56DE\u524D\u7684\u72B6\u6001\uFF1B\u4FA7\u8FB9\u680F\u6D3B\u52A8\u680F\u628A\u5C55\u5F00\u7684\u5DE6\u4FA7\u680F\u6539\u6210\u56FE\u6807\u5BFC\u822A\u680F\uFF1B\u659C\u6760\u83DC\u5355\u4E2D\u6587\u8BF4\u660E\u628A / \u5F39\u7A97\u91CC\u6280\u80FD\u4E0E\u547D\u4EE4\u7684\u8BF4\u660E\u6587\u5B57\u663E\u793A\u4E3A\u4E2D\u6587\uFF0C\u540D\u79F0\u4FDD\u6301\u539F\u6587\uFF1B\u5BF9\u8BDD\u533A\u82F1\u6587\u4E2D\u6587\u5316\u628A\u5BF9\u8BDD\u884C\u91CC\u7684\u82F1\u6587\u5B9E\u65F6\u663E\u793A\u4E3A\u4E2D\u6587\uFF08\u539F\u6587\u4FDD\u7559\uFF0C\u53EF\u5207\u6362\u4E3A\u4EC5\u4E2D\u6587\uFF09\u3002\u8FD9\u91CC\u63A7\u5236\u8FD9\u4E9B\u5DE5\u5177\u662F\u5426\u542F\u7528\uFF0C\u4EE5\u53CA\u64A4\u56DE\u6570\u636E\u4FDD\u7559\u591A\u5C11\u3001\u4F55\u65F6\u6E05\u7406\u3002",sectionTools:"\u5DE5\u5177",sidebarActivityBar:"\u4FA7\u8FB9\u680F\u6D3B\u52A8\u680F",sidebarActivityBarHint:"\u628A\u5C55\u5F00\u7684\u5DE6\u4FA7\u680F\u6539\u6210 46px \u56FE\u6807\u5BFC\u822A\u680F\uFF0C\u6536\u8D77\u540E\u4ECD\u7136\u53EF\u89C1\u53EF\u7528\u3002",slashMenuZh:"\u659C\u6760\u83DC\u5355\u4E2D\u6587\u8BF4\u660E",slashMenuZhHint:"\u8F93\u5165 / \u65F6\uFF0C\u628A\u5F39\u7A97\u4E2D\u6280\u80FD\u4E0E\u547D\u4EE4\u7684\u8BF4\u660E\u6587\u5B57\u663E\u793A\u4E3A\u4E2D\u6587\uFF1B\u540D\u79F0\u4E0E\u4E13\u6709\u540D\u8BCD\u4FDD\u6301\u539F\u6587\u3002\u672A\u6536\u5F55\u7684\u6761\u76EE\u4FDD\u7559\u82F1\u6587\uFF0C\u53EF\u5728 %USERPROFILE%\\.dsh\\chat-toolbox\\slash-zh.json \u4E2D\u589E\u8865\u7FFB\u8BD1\uFF08\u952E\u4E3A \u6280\u80FD\u540D \u6216 skill:\u6280\u80FD\u540D / command:\u547D\u4EE4\u540D\uFF0C\u503C\u4E3A\u4E2D\u6587\u8BF4\u660E\uFF09\u3002",...Fa,...tr,sectionLimits:"\u4FDD\u7559\u4E0A\u9650",sectionCleanup:"\u6E05\u7406\u65F6\u673A",sectionStorage:"\u5B58\u50A8",maxMessages:"\u6D88\u606F\u5FEB\u7167\u4FDD\u7559\u6761\u6570",maxMessagesHint:"\u53EA\u4E3A\u6700\u8FD1\u8FD9\u4E48\u591A\u6761\u6D88\u606F\u4FDD\u7559\u6587\u4EF6\u5FEB\u7167\uFF08{min}\u2013{max}\uFF09\u3002\u66F4\u65E9\u7684\u6D88\u606F\u4ECD\u53EF\u64A4\u56DE\u5BF9\u8BDD\uFF0C\u4F46\u4E0D\u518D\u8FD8\u539F\u6587\u4EF6\u3002",maxRedo:"\u64A4\u9500\u64A4\u56DE\u4FDD\u7559\u6B21\u6570",maxRedoHint:"\u53EA\u4E3A\u6700\u8FD1\u8FD9\u4E48\u591A\u6B21\u64A4\u56DE\u4FDD\u7559\u64A4\u9500\u6570\u636E\uFF08{min}\u2013{max}\uFF09\u3002",maxAgeDays:"\u6700\u957F\u4FDD\u7559\u5929\u6570",maxAgeDaysHint:"\u8D85\u8FC7\u8FD9\u4E2A\u5929\u6570\u7684\u5FEB\u7167\u548C\u64A4\u9500\u6570\u636E\u4F1A\u88AB\u6E05\u7406\uFF08{min}\u2013{max}\uFF0C0 \u8868\u793A\u4E0D\u6309\u65F6\u95F4\u6E05\u7406\uFF09\u3002",pruneOnLimit:"\u8D85\u51FA\u4E0A\u9650\u65F6\u81EA\u52A8\u6E05\u7406",pruneOnLimitHint:"\u6BCF\u5F00\u59CB\u4E00\u6761\u65B0\u6D88\u606F\u3001\u6BCF\u6B21\u64A4\u56DE\u65F6\u68C0\u67E5\u5E76\u6E05\u7406\u3002",pruneOnStartup:"\u542F\u52A8\u65F6\u6E05\u7406",pruneOnStartupHint:"\u63D2\u4EF6\u52A0\u8F7D\uFF08\u542B DSH \u542F\u52A8\u3001\u63D2\u4EF6\u91CD\u8F7D\uFF09\u65F6\u6E05\u7406\u4E00\u6B21\u3002",pruneIntervalMinutes:"\u5B9A\u671F\u6E05\u7406\u95F4\u9694\uFF08\u5206\u949F\uFF09",pruneIntervalMinutesHint:"\u6BCF\u9694\u8FD9\u4E48\u591A\u5206\u949F\u6E05\u7406\u4E00\u6B21\uFF08{min}\u2013{max}\uFF0C0 \u8868\u793A\u5173\u95ED\uFF09\u3002",persist:"\u4FDD\u5B58\u5230\u78C1\u76D8",persistHint:"\u5F00\u542F\u540E\u63D2\u4EF6\u91CD\u8F7D\u6216 DSH \u91CD\u542F\u540E\u4ECD\u53EF\u8FD8\u539F\u6587\u4EF6\uFF1B\u5173\u95ED\u4F1A\u5220\u9664\u78C1\u76D8\u4E0A\u7684\u72B6\u6001\u6587\u4EF6\uFF0C\u6570\u636E\u53EA\u7559\u5728\u5185\u5B58\u91CC\u3002",on:"\u5F00",off:"\u5173",notInteger:"\u8BF7\u8F93\u5165\u6574\u6570",outOfRange:"\u8BF7\u8F93\u5165 {min}\u2013{max} \u4E4B\u95F4\u7684\u6574\u6570",save:"\u4FDD\u5B58",reset:"\u6062\u590D\u9ED8\u8BA4",saved:"\u5DF2\u4FDD\u5B58\uFF0C\u4E0B\u6B21\u89E6\u53D1\u6E05\u7406\u65F6\u751F\u6548",saveFailed:"\u4FDD\u5B58\u5931\u8D25",loading:"\u6B63\u5728\u8BFB\u53D6\u8BBE\u7F6E\u2026",readOnly:"\u8BBE\u7F6E\u6587\u6863\u4E0D\u53EF\u5199",unavailable:"\u4F1A\u8BDD\u5DE5\u5177\u7BB1\u8BBE\u7F6E\u4E0D\u53EF\u7528",invalidStored:"\u5DF2\u4FDD\u5B58\u7684\u90E8\u5206\u8BBE\u7F6E\u65E0\u6548\uFF0C\u5DF2\u6309\u9ED8\u8BA4\u503C\u663E\u793A",summary:"\u5FEB\u7167 {messages} \u6761 \xB7 \u64A4\u9500 {redo} \u6B21 \xB7 \u6D3B\u52A8\u680F {bar}"},Ka={settingsRow:"Chat toolbox",settingsRowDescription:"Tools and data retention for message recall, the sidebar activity bar, and slash-menu Chinese descriptions",settingsNav:"Chat toolbox",settingsDescription:"The chat toolbox bundles a few small tools. Recalling a message restores its file changes from message snapshots and keeps undo-recall data so undo can put files back; the sidebar activity bar turns the expanded left sidebar into an icon column; the slash-menu tool shows skill and command descriptions in the / popup in Chinese while keeping names verbatim; the conversation Chinese layer shows the English text of chat rows in Chinese, live (original kept, or Chinese only). These settings control whether the tools are enabled and how much recall data is kept and when it is cleaned up.",sectionTools:"Tools",sidebarActivityBar:"Sidebar activity bar",sidebarActivityBarHint:"Turns the expanded left sidebar into a 46px icon column that stays visible and usable when the sidebar collapses.",slashMenuZh:"Slash menu Chinese descriptions",slashMenuZhHint:"Shows skill and command descriptions in the / popup in Chinese; names and proper nouns stay verbatim. Unlisted entries keep English; add translations in %USERPROFILE%\\.dsh\\chat-toolbox\\slash-zh.json (key: skill name, or skill:name / command:name; value: the Chinese description).",...Ba,...rr,sectionLimits:"Limits",sectionCleanup:"Cleanup timing",sectionStorage:"Storage",maxMessages:"Message snapshots to keep",maxMessagesHint:"Keep file snapshots for this many most recent messages ({min}\u2013{max}). Older messages can still be recalled, but their file changes are not restored.",maxRedo:"Undo-recall entries to keep",maxRedoHint:"Keep undo data for this many most recent recalls ({min}\u2013{max}).",maxAgeDays:"Maximum age (days)",maxAgeDaysHint:"Snapshots and undo data older than this are removed ({min}\u2013{max}; 0 disables age-based cleanup).",pruneOnLimit:"Clean up when limits are exceeded",pruneOnLimitHint:"Checked whenever a new message starts and on every recall.",pruneOnStartup:"Clean up on startup",pruneOnStartupHint:"Runs once when the plugin loads, including DSH start and plugin reloads.",pruneIntervalMinutes:"Periodic cleanup interval (minutes)",pruneIntervalMinutesHint:"Clean up every this many minutes ({min}\u2013{max}; 0 disables).",persist:"Save to disk",persistHint:"Keeps restore data across plugin reloads and DSH restarts. Turning it off deletes the state file and keeps data in memory only.",on:"on",off:"off",notInteger:"Enter a whole number",outOfRange:"Enter a whole number from {min} to {max}",save:"Save",reset:"Restore defaults",saved:"Saved. Applies at the next cleanup trigger",saveFailed:"Could not save",loading:"Reading settings\u2026",readOnly:"The settings document is not writable.",unavailable:"Chat toolbox settings are unavailable.",invalidStored:"Some stored settings were invalid and are shown with their defaults",summary:"{messages} snapshots \xB7 {redo} undo \xB7 bar {bar}"};function pn(e,t){return String(e).replace(/\{(\w+)\}/g,(r,n)=>t[n]===void 0?`{${n}}`:String(t[n]))}function Va(e){let t=(0,be.useCallback)(n=>e.subscribe(n),[e]),r=(0,be.useCallback)(()=>e.getSnapshot(),[e]);return(0,be.useSyncExternalStore)(t,r,r)}function un(e){let t={};for(let r of vt)t[r]=String(e[r]);for(let r of yt)t[r]=e[r];for(let r of St)t[r]=e[r]!==!1;return t}function hn(e){let t={};for(let r of St)t[r]=Vt(e?.[r])!==!1;return t}function Gl(e){let t={},r={};for(let n of vt){let o=Qr(n,e[n]);o.ok?r[n]=o.value:t[n]=o.error}for(let n of yt)r[n]=e[n]===!0;for(let n of St)r[n]=e[n]!==!1;return{ok:Object.keys(t).length===0,value:r,errors:t}}function Jl(){return D("svg",{viewBox:"0 0 16 16",width:14,height:14,fill:"none","aria-hidden":!0},D("path",{d:"m6 3 5 5-5 5",stroke:"currentColor",strokeWidth:1.6,strokeLinecap:"round",strokeLinejoin:"round"}))}function Xl({size:e=16}){return D("svg",{viewBox:"0 0 16 16",width:e,height:e,fill:"none","aria-hidden":!0},D("path",{d:"M6 5V4a1.5 1.5 0 0 1 1.5-1.5h1A1.5 1.5 0 0 1 10 4v1",stroke:"currentColor",strokeWidth:1.4,strokeLinecap:"round",strokeLinejoin:"round"}),D("rect",{x:2.5,y:5,width:11,height:8,rx:1.5,stroke:"currentColor",strokeWidth:1.4}),D("path",{d:"M2.5 8.5h11",stroke:"currentColor",strokeWidth:1.2,strokeLinecap:"round"}),D("rect",{x:6.75,y:7.25,width:2.5,height:2.5,rx:.5,stroke:"currentColor",strokeWidth:1.2}))}var mn=`
.dsh-mr-settings-row{display:flex;flex-direction:column;width:100%;border-bottom:.5px solid var(--dsw-alias-border-l2)}
.dsh-mr-settings-link{display:flex;align-items:center;justify-content:space-between;gap:24px;width:100%;padding:16px 0;border:0;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;text-align:left;cursor:pointer;border-radius:8px;transition:background-color 100ms ease}
.dsh-mr-settings-link:hover{background:var(--dsw-alias-bg-layer-2)}
.dsh-mr-settings-link:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.dsh-mr-settings-text{display:flex;flex-direction:column;gap:4px;min-width:0}
.dsh-mr-settings-title{font-size:14px;line-height:20px}
.dsh-mr-settings-desc,.dsh-mr-hint{color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;margin:0}
.dsh-mr-settings-value{display:inline-flex;align-items:center;gap:6px;flex:none;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
.dsh-mr-settings-page{display:flex;flex-direction:column;gap:20px;width:100%;max-width:680px;color:var(--dsw-alias-label-primary)}
.dsh-mr-settings-page>p{margin:0;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px}
.dsh-mr-group{display:flex;flex-direction:column;gap:14px;padding-top:16px;border-top:.5px solid var(--dsw-alias-border-l2)}
.dsh-mr-group h3{margin:0;font-size:14px;line-height:20px;font-weight:600}
.dsh-mr-subgroup{display:flex;flex-direction:column;gap:8px;margin-left:22px;padding-left:12px;border-left:2px solid var(--dsw-alias-border-l2)}
.dsh-mr-subgroup-title{margin:0;font-size:13px;line-height:20px;font-weight:600}
.dsh-mr-field{display:flex;flex-direction:column;gap:6px}
.dsh-mr-field label{font-size:13px;line-height:20px}
.dsh-mr-input{width:160px;height:32px;padding:0 10px;border:.5px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-1,transparent);color:inherit;font:inherit;font-size:13px;transition:border-color 100ms ease}
.dsh-mr-input:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.dsh-mr-input[aria-invalid=true]{border-color:var(--dsw-alias-state-error,#dc2626)}
.dsh-mr-check{display:flex;align-items:flex-start;gap:8px;font-size:13px;line-height:20px;cursor:pointer}
.dsh-mr-check input{margin-top:3px}
.dsh-mr-error{color:var(--dsw-alias-state-error,#dc2626);font-size:12px;line-height:18px;margin:0}
.dsh-mr-actions{display:flex;gap:8px;align-items:center}
.dsh-mr-btn{height:32px;padding:0 14px;border-radius:8px;border:.5px solid var(--dsw-alias-border-l2);background:transparent;color:inherit;font:inherit;font-size:13px;cursor:pointer;transition:background-color 100ms ease,opacity 100ms ease}
.dsh-mr-btn:disabled{opacity:.5;cursor:default}
.dsh-mr-btn-primary{background:var(--dsw-alias-brand-primary);border-color:transparent;color:#fff}
.dsh-mr-notice{font-size:12px;line-height:18px;padding:8px 10px;border-radius:8px;background:var(--dsw-alias-bg-layer-2)}
.dsh-mr-notice-error{color:var(--dsw-alias-state-error,#dc2626)}
`;function sr({kind:e,children:t}){return t?D("div",{className:`dsh-mr-notice dsh-mr-notice-${e}`,role:e==="error"?"alert":"status"},t):null}function Ql({form:e,openPage:t,t:r}){let n=Va(e),o=en(n.value??{}).settings,a=hn(n.value).sidebarActivityBar,s=n.value===void 0?r("loading"):pn(r("summary"),{messages:o.maxMessages,redo:o.maxRedo,bar:r(a?"on":"off")});return D("div",{className:"dsh-mr-settings-row"},D("style",null,mn),D("button",{type:"button",className:"dsh-mr-settings-link",onClick:()=>{try{t()}catch{}}},D("span",{className:"dsh-mr-settings-text"},D("span",{className:"dsh-mr-settings-title"},r("settingsRow")),D("span",{className:"dsh-mr-settings-desc"},r("settingsRowDescription"))),D("span",{className:"dsh-mr-settings-value"},s,D(Jl))))}function ec({id:e,label:t,hint:r,value:n,error:o,disabled:a,onChange:s,limits:i,t:l}){let c=`dsh-mr-${e}`;return D("div",{className:"dsh-mr-field"},D("label",{htmlFor:c},t),D("input",{id:c,className:"dsh-mr-input",type:"number",inputMode:"numeric",step:1,min:i.min,max:i.max,value:n,disabled:a,"aria-invalid":o?!0:void 0,onChange:p=>s(p.target.value)}),o?D("p",{className:"dsh-mr-error"},pn(l(o),i)):null,D("p",{className:"dsh-mr-hint"},pn(r,i)))}function Wa({id:e,label:t,hint:r,checked:n,disabled:o,onChange:a}){return D("div",{className:"dsh-mr-field"},D("label",{className:"dsh-mr-check",htmlFor:`dsh-mr-${e}`},D("input",{id:`dsh-mr-${e}`,type:"checkbox",checked:n,disabled:o,onChange:s=>a(s.target.checked)}),D("span",null,t)),D("p",{className:"dsh-mr-hint"},r))}function tc({form:e,t,slashTools:r}){let n=Va(e),{settings:o,issues:a}=en(n.value??{}),s=hn(n.value),i={...o,...s},l=JSON.stringify(i),[c,p]=(0,be.useState)(()=>un(i)),[u,f]=(0,be.useState)(!1),[h,d]=(0,be.useState)(!1),[g,m]=(0,be.useState)(void 0),[w,T]=(0,be.useState)(void 0);if((0,be.useEffect)(()=>{u||p(un(i))},[l,u]),(0,be.useEffect)(()=>{if(g===void 0)return;let S=setTimeout(()=>m(void 0),2e3);return()=>clearTimeout(S)},[g]),n.value===void 0&&n.status!=="ready")return D("div",{className:"dsh-mr-settings-page"},D("style",null,mn),D("p",null,n.status==="error"?t("unavailable"):t("loading")));let N=n.writable!==!1,v=Gl(c),A=(S,P)=>{p(j=>({...j,[S]:P})),f(!0),T(void 0)},x=async S=>{if(!h){d(!0);try{let P=[...vt,...yt,...St].map(W=>({op:"set",path:[W],value:S[W]}));if(!await e.mutate(P)){T(t("saveFailed"));return}f(!1),p(un(S)),m(t("saved")),Ce(S.slashMenuZh!==!1,xe().dict)}catch{T(t("saveFailed"))}finally{d(!1)}}},R=h||!N,y=S=>D(ec,{id:S,label:t(S),hint:t(`${S}Hint`),value:c[S],error:v.errors[S],disabled:R,onChange:P=>A(S,P),limits:Xr[S],t}),k=S=>D(Wa,{id:S,label:t(S),hint:t(`${S}Hint`),checked:c[S]===!0,disabled:R,onChange:P=>A(S,P)}),E=S=>D(Wa,{key:S,id:S,label:t(S),hint:t(`${S}Hint`),checked:c[S]!==!1,disabled:R,onChange:P=>A(S,P)});return D("div",{className:"dsh-mr-settings-page"},D("style",null,mn),D("p",null,t("settingsDescription")),N?null:D(sr,{kind:"error"},t("readOnly")),a.length>0?D(sr,{kind:"error"},t("invalidStored")):null,D("section",{className:"dsh-mr-group"},D("h3",null,t("sectionTools")),St.map(E),D(qa,{slashTools:r,t}),D(or,{form:e,t})),D("section",{className:"dsh-mr-group"},D("h3",null,t("sectionLimits")),y("maxMessages"),y("maxRedo"),y("maxAgeDays")),D("section",{className:"dsh-mr-group"},D("h3",null,t("sectionCleanup")),k("pruneOnLimit"),k("pruneOnStartup"),y("pruneIntervalMinutes")),D("section",{className:"dsh-mr-group"},D("h3",null,t("sectionStorage")),k("persist")),D("div",{className:"dsh-mr-actions"},D("button",{type:"button",className:"dsh-mr-btn dsh-mr-btn-primary",disabled:R||!u||!v.ok,onClick:()=>x(v.value)},t("save")),D("button",{type:"button",className:"dsh-mr-btn",disabled:R,onClick:()=>x({...bt,...hn({})})},t("reset"))),D(sr,{kind:"error"},w),D(sr,{kind:"status"},g))}function rc(e,t=ir){for(let r of e.slots.entries?.("sidebar.settings")??[])for(let n of[r?.store,r?.options?.store]){if(!n)continue;let o=[n];try{typeof n.create=="function"&&o.unshift(n.create())}catch{}for(let a of o){let s=a?.actions?.openSection;if(typeof s=="function")return s(t),!0}}throw new Error("Settings navigation is unavailable")}function Ga(e,t){let r=e.locale.bind(ar),n=()=>rc(e,ir),o=(a,s)=>{try{s()}catch(i){console.warn(`chat-toolbox: ${a} unavailable in this DSH version: ${i?.message??i}`)}};o("settings.general.item",()=>e.slots.inject("settings.general.item",()=>e.slots.register({name:"settings.general.item",id:"chat-toolbox",order:26,locale:ar,inject:()=>({form:t,openPage:n})},Ql))),o("settings.section",()=>e.slots.inject("settings.section",()=>e.slots.register({name:"settings.section",id:ir,order:26,label:()=>r("settingsNav"),locale:ar,inject:()=>({form:t,slashTools:za(e)})},tc))),o("settings.section.icon",()=>e.slots.inject("settings.section.icon",()=>e.slots.register({name:"settings.section.icon",id:ir,order:26,locale:ar},Xl)))}var Ve="cubic-bezier(0.16, 1, 0.3, 1)",lr=`
.dsh-mr-user-row {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
}

.dsh-mr-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  height: calc(28px + var(--dsh-content-font-delta, 0px));
}

.dsh-mr-time {
  padding-inline-end: 12px;
  font-size: var(--dsh-content-font-size-secondary, 13px);
  line-height: calc(24px + var(--dsh-content-font-delta, 0px));
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary));
  white-space: nowrap;
}

@media (hover: hover) {
  :is([data-chat-flow-kind='user'], [data-chat-flow-kind='steering']):has(
    ~ :is([data-chat-flow-kind='user'], [data-chat-flow-kind='steering'])
  ) .dsh-mr-actions:not([data-busy='true']) {
    opacity: 0;
    transition: opacity 80ms ease;
  }

  :is([data-chat-flow-kind='user'], [data-chat-flow-kind='steering']):has(
    ~ :is([data-chat-flow-kind='user'], [data-chat-flow-kind='steering'])
  ):hover .dsh-mr-actions,
  :is([data-chat-flow-kind='user'], [data-chat-flow-kind='steering']):has(
    ~ :is([data-chat-flow-kind='user'], [data-chat-flow-kind='steering'])
  ):focus-within .dsh-mr-actions {
    opacity: 1;
  }
}

.dsh-mr-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: calc(28px + var(--dsh-content-font-delta, 0px));
  height: calc(28px + var(--dsh-content-font-delta, 0px));
  padding: 6px;
  border: none;
  border-radius: var(--dsw-radius-sm, 8px);
  background: transparent;
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary));
  cursor: pointer;
  transition: background-color 100ms ease, color 100ms ease, opacity 100ms ease, transform 120ms ${Ve};
}

.dsh-mr-action:active:not([aria-disabled='true']) {
  transform: scale(0.92);
}

.dsh-mr-action svg {
  width: calc(15px + var(--dsh-content-font-delta, 0px));
  height: calc(15px + var(--dsh-content-font-delta, 0px));
}

@media (hover: hover) {
  .dsh-mr-action:hover:not([aria-disabled='true']) {
    background: var(--dsw-alias-interactive-bg-hover, color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent));
    color: var(--dsw-alias-label-secondary);
  }
}

.dsh-mr-action:focus-visible {
  outline: var(--dsw-focus-ring-width, 1.5px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)));
  outline-offset: 2px;
}

.dsh-mr-action[aria-disabled='true'] {
  opacity: 0.45;
  cursor: default;
}

.dsh-mr-header-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 28px;
  height: 28px;
  padding: 0;
  border: none;
  border-radius: var(--dsw-radius-sm, 8px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
  transition: background-color 100ms ease, color 100ms ease, opacity 100ms ease, transform 120ms ${Ve};
}

.dsh-mr-header-btn:active:not([aria-disabled='true']) {
  transform: scale(0.92);
}

.dsh-mr-header-btn svg {
  width: 15px;
  height: 15px;
}

@media (hover: hover) {
  .dsh-mr-header-btn:hover:not([aria-disabled='true']) {
    background: var(--dsw-alias-interactive-bg-hover, color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent));
    color: var(--dsw-alias-label-primary);
  }
}

.dsh-mr-header-btn:focus-visible {
  outline: var(--dsw-focus-ring-width, 1.5px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)));
  outline-offset: 2px;
}

.dsh-mr-header-btn[aria-disabled='true'] {
  opacity: 0.45;
  cursor: default;
}

.dsh-mr-spinner {
  display: inline-flex;
  animation: dsh-mr-spin 0.8s linear infinite;
  transform-origin: center;
}

@keyframes dsh-mr-spin {
  to { transform: rotate(360deg); }
}

@media (prefers-reduced-motion: reduce) {
  .dsh-mr-spinner { animation: none; }
  .dsh-mr-actions, .dsh-mr-action, .dsh-mr-header-btn { transition: none; }
  .dsh-mr-toast, .dsh-mr-toast-progress, .dsh-mr-dock-panel, .dsh-mr-dock-row { animation: none; transition: none; }
}

.dsh-mr-dock {
  box-sizing: border-box;
  flex: none;
  width: calc(
    100% -
    var(--dsh-composer-side-clearance, 0px) -
    var(--dsh-composer-side-clearance, 0px) -
    var(--dsh-composer-dock-inset, 0px) -
    var(--dsh-composer-dock-inset, 0px)
  );
  max-width: calc(
    var(--dsh-composer-card-max-width, 764px) -
    var(--dsh-composer-dock-inset, 0px) -
    var(--dsh-composer-dock-inset, 0px)
  );
  margin: 0 auto;
  padding: 0 var(--dsh-composer-dock-inset, 0px);
}

.dsh-mr-dock-panel {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  width: 100%;
  padding: 2px 0;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-md, 12px);
  background: var(--dsw-specific-menu, var(--dsw-alias-bg-layer-1));
  backdrop-filter: var(--dsw-menu-backdrop-filter, none);
  box-shadow: var(--dsw-elevation-soft, 0 2px 10px color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent));
  animation: dsh-mr-dock-in 180ms ${Ve};
}

@keyframes dsh-mr-dock-in {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.dsh-mr-dock-list {
  margin: 0;
  padding: 0;
  list-style: none;
  max-height: 120px;
  overflow-y: auto;
}

.dsh-mr-dock-row {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 36px;
  padding-block: 4px;
  padding-inline-start: 12px;
  padding-inline-end: 8px;
  transition: background-color 100ms ease;
}

.dsh-mr-dock-row:hover {
  background: var(--dsw-alias-bg-layer-2, color-mix(in srgb, var(--dsw-alias-label-primary) 4%, transparent));
}

.dsh-mr-dock-row + .dsh-mr-dock-row {
  border-top: 0.5px solid var(--dsw-alias-border-l1);
}

.dsh-mr-dock-badge {
  flex: none;
  padding: 1px 6px;
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-state-business-tertiary, color-mix(in srgb, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)) 14%, transparent));
  color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
  font-size: 11px;
  font-weight: 500;
  line-height: 18px;
  white-space: nowrap;
}

.dsh-mr-dock-preview {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  line-height: 20px;
}

.dsh-mr-dock-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex: none;
  height: 28px;
  padding: 0 9px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-specific-selector, var(--dsw-alias-bg-layer-2));
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  font-weight: 500;
  line-height: 18px;
  cursor: pointer;
  transition: background-color 100ms ease, opacity 100ms ease, transform 120ms ${Ve};
}

.dsh-mr-dock-btn:active:not([aria-disabled='true']) {
  transform: scale(0.96);
}

.dsh-mr-dock-btn svg {
  width: 13px;
  height: 13px;
}

@media (hover: hover) {
  .dsh-mr-dock-btn:hover:not([aria-disabled='true']) {
    background: var(--dsw-alias-interactive-bg-hover-solid, color-mix(in srgb, var(--dsw-alias-label-primary) 8%, var(--dsw-alias-bg-layer-2)));
  }
}

.dsh-mr-dock-btn:focus-visible {
  outline: var(--dsw-focus-ring-width, 1.5px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)));
  outline-offset: 2px;
}

.dsh-mr-dock-btn[aria-disabled='true'] {
  opacity: 0.45;
  cursor: default;
}

.dsh-mr-tooltip {
  position: fixed;
  z-index: 10002;
  max-width: min(280px, calc(100vw - 16px));
  padding: 5px 8px;
  border: 0.5px solid var(--dsw-alias-border-inverted, var(--dsw-alias-border-l2));
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-tooltip-bg, var(--dsw-alias-bg-layer-2));
  color: var(--dsw-alias-tooltip-label, var(--dsw-alias-label-primary));
  font-size: 12px;
  line-height: 18px;
  pointer-events: none;
  box-shadow: var(--dsw-elevation-soft, 0 4px 14px color-mix(in srgb, var(--dsw-alias-label-primary) 12%, transparent));
}

.dsh-mr-overlay {
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding: 16px 16px 24px;
  pointer-events: none;
}

.dsh-mr-toast {
  pointer-events: auto;
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  gap: 10px;
  max-width: min(580px, calc(100vw - 32px));
  padding-block: 10px;
  padding-inline-start: 14px;
  padding-inline-end: 10px;
  padding-block-end: 12px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-md, 12px);
  background: var(--dsw-specific-input-major, var(--dsw-alias-bg-layer-2));
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  line-height: 19px;
  box-shadow: var(--dsw-elevation-panel, 0 8px 24px color-mix(in srgb, var(--dsw-alias-label-primary) 14%, transparent));
  animation: dsh-mr-toast-in 200ms ${Ve};
  transition: opacity 150ms ease, transform 150ms ${Ve};
}

.dsh-mr-toast[data-leaving='true'] {
  opacity: 0;
  transform: translateY(8px);
}

@keyframes dsh-mr-toast-in {
  from {
    opacity: 0;
    transform: translateY(12px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

/* Auto-dismiss progress strip along the toast's bottom edge; pauses with hover/focus. */
.dsh-mr-toast-progress {
  position: absolute;
  inset-inline: 0;
  inset-block-end: 0;
  height: 2px;
  border-radius: 2px;
  background: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
  transform-origin: left;
  animation: dsh-mr-toast-progress linear forwards;
}

.dsh-mr-toast[data-tone='warning'] .dsh-mr-toast-progress {
  background: var(--dsw-alias-state-warn-primary, var(--dsw-alias-state-business-primary));
}

.dsh-mr-toast[data-tone='error'] .dsh-mr-toast-progress {
  background: var(--dsw-alias-state-error-primary, var(--dsw-alias-state-business-primary));
}

.dsh-mr-toast[data-paused='true'] .dsh-mr-toast-progress {
  animation-play-state: paused;
}

@keyframes dsh-mr-toast-progress {
  from { transform: scaleX(1); }
  to { transform: scaleX(0); }
}

.dsh-mr-toast-icon {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
}

.dsh-mr-toast[data-tone='success'] .dsh-mr-toast-icon {
  color: var(--dsw-alias-state-success-primary);
}

.dsh-mr-toast[data-tone='warning'] .dsh-mr-toast-icon {
  color: var(--dsw-alias-state-warn-primary);
}

.dsh-mr-toast[data-tone='error'] .dsh-mr-toast-icon {
  color: var(--dsw-alias-state-error-primary);
}

.dsh-mr-toast-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1 1 auto;
}

.dsh-mr-toast-title {
  color: var(--dsw-alias-label-primary);
  font-weight: 500;
  overflow-wrap: anywhere;
}

.dsh-mr-toast[data-tone='error'] .dsh-mr-toast-title {
  color: var(--dsw-alias-state-error-primary);
}

.dsh-mr-toast-sub {
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 17px;
  overflow-wrap: anywhere;
}

.dsh-mr-toast-warn {
  color: var(--dsw-alias-state-warn-label, var(--dsw-alias-state-warn-primary));
  font-size: 12px;
  font-weight: 500;
  line-height: 17px;
  overflow-wrap: anywhere;
}

.dsh-mr-toast-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex: none;
}

.dsh-mr-toast-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 28px;
  padding: 0 10px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-specific-selector, var(--dsw-alias-bg-layer-2));
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  font-weight: 500;
  line-height: 18px;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 100ms ease, opacity 100ms ease, transform 120ms ${Ve};
}

.dsh-mr-toast-btn:active:not(:disabled) {
  transform: scale(0.96);
}

.dsh-mr-toast-btn[data-primary='true'] {
  border-color: transparent;
  background: var(--dsw-alias-button-primary-fill, var(--dsw-alias-brand-primary));
  color: var(--dsw-alias-label-primary-inverted, var(--dsw-alias-bg-base));
}

@media (hover: hover) {
  .dsh-mr-toast-btn:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover-solid, var(--dsw-alias-bg-layer-1));
  }
  .dsh-mr-toast-btn[data-primary='true']:hover:not(:disabled) {
    background: var(--dsw-alias-button-primary-hover, var(--dsw-alias-brand-primary));
  }
}

.dsh-mr-toast-btn:focus-visible {
  outline: var(--dsw-focus-ring-width, 1.5px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)));
  outline-offset: 2px;
}

.dsh-mr-toast-btn:disabled {
  opacity: 0.55;
  cursor: default;
}

.dsh-mr-toast-close {
  display: inline-grid;
  place-items: center;
  flex: none;
  width: 26px;
  height: 26px;
  padding: 0;
  border: none;
  border-radius: var(--dsw-radius-sm, 8px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
  transition: background-color 100ms ease, color 100ms ease;
}

@media (hover: hover) {
  .dsh-mr-toast-close:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover, color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent));
    color: var(--dsw-alias-label-primary);
  }
}

.dsh-mr-toast-close:focus-visible {
  outline: var(--dsw-focus-ring-width, 1.5px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)));
  outline-offset: 2px;
}

.dsh-mr-toast-close:disabled {
  opacity: 0.45;
  cursor: default;
}

@media (max-width: 560px) {
  .dsh-mr-overlay {
    padding: 12px 12px 16px;
  }
  .dsh-mr-toast {
    flex-wrap: wrap;
    max-width: calc(100vw - 24px);
    padding: 10px 12px;
  }
  .dsh-mr-toast-actions {
    margin-inline-start: auto;
  }
}
`;var ue=le(require("react"),1);function $e(){return ue.default.createElement("svg",{viewBox:"0 0 16 16",width:15,height:15,fill:"none","aria-hidden":!0},ue.default.createElement("path",{d:"M6 4.2L2.8 7.4L6 10.6",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round",strokeLinejoin:"round"}),ue.default.createElement("path",{d:"M3.2 7.4H9.6C11.7 7.4 13.4 9.1 13.4 11.2C13.4 12.1 13.1 12.9 12.6 13.5",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round"}))}function Ja(){return ue.default.createElement("svg",{viewBox:"0 0 16 16",width:15,height:15,fill:"none","aria-hidden":!0},ue.default.createElement("rect",{x:5.2,y:5.2,width:8.2,height:8.2,rx:1.8,stroke:"currentColor",strokeWidth:1.4}),ue.default.createElement("path",{d:"M10.8 5.2V3.8C10.8 2.9 10.1 2.2 9.2 2.2H3.8C2.9 2.2 2.2 2.9 2.2 3.8V9.2C2.2 10.1 2.9 10.8 3.8 10.8H5.2",stroke:"currentColor",strokeWidth:1.4,strokeLinecap:"round"}))}function cr(){return ue.default.createElement("svg",{viewBox:"0 0 16 16",width:15,height:15,fill:"none","aria-hidden":!0},ue.default.createElement("path",{d:"M3.2 8.4L6.4 11.6L12.8 4.8",stroke:"currentColor",strokeWidth:1.6,strokeLinecap:"round",strokeLinejoin:"round"}))}function Xa(){return ue.default.createElement("svg",{viewBox:"0 0 16 16",width:16,height:16,fill:"none","aria-hidden":!0},ue.default.createElement("circle",{cx:8,cy:8,r:6.2,stroke:"currentColor",strokeWidth:1.5}),ue.default.createElement("path",{d:"M8 4.8V8.4",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round"}),ue.default.createElement("circle",{cx:8,cy:11,r:.85,fill:"currentColor"}))}function Qa(){return ue.default.createElement("svg",{viewBox:"0 0 16 16",width:14,height:14,fill:"none","aria-hidden":!0},ue.default.createElement("path",{d:"M4.5 4.5L11.5 11.5M11.5 4.5L4.5 11.5",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round"}))}function Ze(){return ue.default.createElement("svg",{viewBox:"0 0 16 16",width:15,height:15,fill:"none","aria-hidden":!0},ue.default.createElement("circle",{cx:8,cy:8,r:5.8,stroke:"currentColor",strokeWidth:1.7,strokeOpacity:.25}),ue.default.createElement("path",{d:"M8 2.2A5.8 5.8 0 0 1 13.8 8",stroke:"currentColor",strokeWidth:1.7,strokeLinecap:"round"}))}var fn=`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%23000' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M13.6 7.9c0 2.4-2.5 4.3-5.6 4.3-.8 0-1.5-.1-2.2-.4L3 13.4l.6-2.1C2.5 10.3 2.4 9.1 2.4 7.9c0-2.4 2.5-4.3 5.6-4.3s5.6 1.9 5.6 4.3Z'/%3E%3C/svg%3E")`;var mr=":not(:has(.bt-title-toggle, .bt-leftcol, .bt-foot-account, [data-bt-layout], [data-bt-motion]))",kt=`html${mr}`,nc="[data-slot='sidebar'] > div",Re=`${kt} ${nc}:has([data-sidebar-scrollport])`,es=`${Re} > div:has(> [data-sidebar-scrollport])`,ke=`${Re} [data-sidebar-scrollport] > nav`,ts=`${Re} > div:has(> button[data-sidebar-toggle]):has([data-slot='sidebar.brand.name'])`,oc=`${ts} > button[data-sidebar-toggle]`,ve=`${Re} > div:has(> [data-slot='sidebar.session.action'])`,ze=`${Re} > div > div:has(> [data-slot='sidebar.settings'])`,gn="[data-slot='sidebar'] [data-sidebar-toggle]",rs=`html[data-windows-titlebar]${mr} [data-sidebar-collapsed='true']:not([data-sidebar-drawer])`,ns=`${rs} > div:has(> [data-slot='sidebar'])`,ac=`${rs} > div:has(> div [data-slot='main'])`,Je=`${ns} > [data-slot='sidebar'] > div:not(:has([data-sidebar-scrollport]))`,ur=`${Je} > div:has(> [data-slot='sidebar.session.action'])`,Fe=`${ur} > [data-slot='sidebar.session.action'] > button:first-child`,vn=`${Je} > div:has(> button[data-sidebar-toggle])`,bn=`${vn} > button[data-sidebar-toggle]`,pr=`${Je} > div:has(> div > nav)`,Ge=`${pr} > div > nav`,hr=`${Je} > div:has(> div > [data-slot='sidebar.settings'])`,dr=`${hr} > div:has(> [data-slot='sidebar.settings'])`,Be=`:is(${Re}, ${Je}) button.bt-return`,sc=`${ke}, ${Ge}`,Et="data-mr-sidebar-snap",ic=`${ke} button[aria-label], ${ze} button[aria-haspopup="menu"][aria-label], ${ze} button.bt-settings-trigger[aria-label]`,os=sc,as=ic,Tt=`
/* Windows caption menu (\u5E94\u7528 / \u7F16\u8F91): the desktop preload positions it with
   --dsh-windows-menu-start (48px expanded, 84px collapsed by the host sidebar).
   The activity bar keeps the caption's left edge free in both states, so pin
   the menu flush left at the rail's icon inset and never shift it on toggle.
   DS Bot mode replaces the activity bar with its own team view and puts its
   sidebar switch (.bt-title-toggle) at the caption's left edge, so there the
   host's own offset must stand: skip the pin whenever DS Bot mode is active. */
html[data-windows-titlebar]${mr},
html[data-windows-titlebar]${mr}:has([data-sidebar-collapsed='true']) {
  --dsh-windows-menu-start: 6px !important;
}

/* VS Code-style activity bar: a 46px icon column down the left edge of the
   sidebar. The chat button at its head is the sidebar's existing collapse
   toggle, re-skinned; the global panel navigation follows below it and the
   account/settings launcher sits at its foot. The workspace/session list
   scrolls independently to the right of the column, and the whole column
   survives the sidebar collapsing to its rail.

   The activity bar keeps the sidebar's own fill: the two columns read as one
   surface, and the divider drawn on the column's inner edge is what separates
   them. Reusing the token keeps light/dark themes correct without a second
   colour to maintain. */
${Re} {
  --dsh-mr-activity-bar-fill: var(--dsw-specific-sidebar-fill);
  position: relative;
}

/* Paint the column with that fill (z-index 0: above the sidebar's own
   background, below nav at 1 and the toggle/settings controls at 2) and draw
   the divider at its inner edge. The strip also keeps the column from
   inheriting a different background from the host's scroll region. 46px
   matches the column reserved on that region, and border-box keeps the 0.5px
   divider inside the band so it sits exactly on the boundary with the
   workspace list. */
${Re}::before {
  content: '';
  position: absolute;
  z-index: 0;
  inset-block: 0;
  inset-inline-start: 0;
  box-sizing: border-box;
  width: 46px;
  border-inline-end: 0.5px solid var(--dsw-alias-border-l2);
  background: var(--dsh-mr-activity-bar-fill);
  pointer-events: none;
}

/* The icon column spans the whole sidebar, so the navigation must anchor to the
   sidebar root rather than to the scroll region that begins below the brand row
   and the New Session bar. That region is styled by a host CSS module, so it
   carries a generated class name and declares both position: relative and
   container-type: size; either declaration alone makes it the containing
   block for the absolutely positioned navigation, which is why a literal
   .scrollRegion selector never reached it and left the icons anchored a
   full 90px down the column. Reach the region structurally instead and release
   both declarations so the nav resolves against the sidebar root. */

${es} {
  position: static;
  container-type: normal;
  /* Offset the content column to make room for the icon column. */
  padding-inline-start: 46px;
}

/* The region's bottom fade goes with the released containing block: anchored to
   the root it would paint its gradient over the account button. The region no
   longer scrolls either, so it has nothing left to fade. */
${es} > span[aria-hidden='true'] {
  display: none;
}

/* The scrolling viewport no longer owns the navigation row: the nav is lifted
   into the icon column and the workspace list keeps the full height. Its own
   size/scroll-state containment must go too, or it becomes the navigation's
   containing block in the region's place. */
${kt} [data-slot='sidebar'] > div [data-sidebar-scrollport]:has([data-slot='sidebar.workspaces']) {
  grid-template-rows: 8px 0 2px minmax(0, 1fr);
  align-content: stretch;
  container-type: normal;
  overflow-x: clip;
  overflow-y: clip;
}

${ke} {
  position: absolute;
  z-index: 1;
  inset-block: 0;
  /* Center the 40px nav inside the 46px activity-bar band painted on the root:
     (46 - 40) / 2 = 3px. The band is the visible column, so its centre is what
     the icons must line up with; anchoring to the host's inline padding instead
     left the icons flush against the band's right edge. */
  inset-inline-start: 3px;
  /* Repaint the column here as well as on the root strip above: the nav sits at
     z-index 1, above the host's sidebar region, so this keeps the column one
     uniform fill over whatever background the host puts on the scrollport. */
  background: var(--dsh-mr-activity-bar-fill);
  box-sizing: border-box;
  width: 40px;
  min-height: 0;
  margin: 0;
  /* Head: the chat toggle (8px + 36px), then the New Session row's 38px bar
     plus its 6px top gap, so the first panel button starts below that row in
     the expanded column (y=128). The collapsed rail reserves the same band for
     its New Session icon, keeping the panel navigation at one position in both
     states. Foot: the account button (36px + 8px). */
  padding: 88px 0 48px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
}

${ke}::-webkit-scrollbar {
  display: none;
}

${ke} > div {
  position: relative;
  flex: none;
  width: 36px;
  margin: 0;
  border-inline: 0;
}

${ke} > div > :nth-child(n + 2) {
  display: none;
}

/* Keep the panel glyph at one size in both sidebar states. The host passes 16
   while expanded and 18 while collapsed; without this the icons pop when the
   sidebar toggles even though their boxes do not move. */
${ke} button svg {
  width: 18px;
  height: 18px;
}

${ke} button {
  width: 36px;
  height: 36px;
  min-height: 36px;
  margin: 0;
  padding: 0;
  justify-content: center;
  gap: 0;
  border-inline: 0;
  background-clip: border-box;
}

${ke} button > span:not(:first-child) {
  display: none;
}

${ke} > div:has(button[aria-current='page'])::before {
  content: '';
  position: absolute;
  inset-block: 9px;
  inset-inline-start: -2px;
  width: 2px;
  border-radius: 1px;
  background: var(--dsw-alias-state-business-primary);
  pointer-events: none;
}

/* Head of the column: the existing collapse toggle, moved out of the brand row
   into the first activity-bar slot and drawn as a chat bubble. It keeps its own
   click handler and accessible name, so it is one button serving both
   purposes: expand while collapsed, collapse while expanded. */
${oc} {
  position: absolute;
  z-index: 2;
  top: 8px;
  /* Same centre line as the nav: the 36px toggle centres in the 46px band with
     (46 - 36) / 2 = 5px. */
  inset-inline-start: 5px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: var(--dsw-radius-md, 12px);
  color: var(--dsw-alias-label-primary);
}

/* Hide the host's own glyphs. The declaration is marked important because the
   collapsed rail swaps its mark for a panel icon on hover through a more
   specific rule. */
${gn} > svg,
${gn} > span:not([data-slot]) {
  display: none !important;
}

${gn}::before {
  content: '';
  width: 18px;
  height: 18px;
  background-color: currentColor;
  -webkit-mask-image: ${fn};
  mask-image: ${fn};
  -webkit-mask-position: center;
  mask-position: center;
  -webkit-mask-size: 18px 18px;
  mask-size: 18px 18px;
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
}

/* Foot of the column: the account/settings launcher leaves the sidebar flow and
   anchors to the bottom of the icon column. */
${ze} {
  position: absolute;
  z-index: 2;
  bottom: 8px;
  /* Center the 40px launcher box in the 46px band: (46 - 40) / 2 = 3px. Its
     36px button then centres with margin-inline: auto. */
  inset-inline-start: 3px;
  width: 40px;
  align-items: center;
}

${ze} button[aria-haspopup='menu'] {
  width: 36px;
  height: 36px;
  margin-inline: auto;
  padding: 0;
  justify-content: center;
  gap: 0;
  border-inline: 0;
  background-clip: border-box;
}

${ze} button[aria-haspopup='menu'] > span:not(:first-child) {
  display: none;
}

/* Footer actions (DS Bot's "Back to DS Bot") share the foot area with the
   account launcher. Lifting the launcher into the icon column left them in the
   sidebar flow below the full-height workspace region, i.e. off screen. Pin them
   into the column just above the account button, and push the additive session
   actions (import) up one slot to make room. */
${Re} > div > div:has(button.bt-return):not(:has([data-slot='sidebar.settings'])) {
  position: absolute;
  z-index: 2;
  bottom: 52px;
  /* Same band centre as the account launcher: (46 - 40) / 2 = 3px. */
  inset-inline-start: 3px;
  width: 40px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  margin: 0;
  padding: 0;
}

${Re}:has(button.bt-return) > div:has(> [data-slot='sidebar.session.action']) {
  inset-block-end: 92px;
}

/* Brand row and New Session keep clear of the icon column. */
${ts} {
  padding-inline-start: 46px;
}

/* Expanded: lift the New Session row out of the sidebar head into the icon
   column, matching the collapsed rail. The row spans the column (top to just
   above the account button) without intercepting clicks; its real New Session
   button takes the second slot (y=48, the band the nav already reserves) and
   additive actions such as DeepSeek chat import stack at the column foot. */
${ve} {
  position: absolute;
  z-index: 2;
  inset-block: 0 52px;
  /* Center the 40px row in the 46px band: (46 - 40) / 2 = 3px. The New Session
     button inside sits at +2px, so its 36px box keeps the same centre. */
  inset-inline-start: 3px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: center;
  width: 40px;
  /* Override the host's (0,4,0) Windows rule on .newSessionRow (margin-top: 6px)
     so the row's padding box starts at y=0 and its New Session button
     (inset-block-start: 48px) aligns with the collapsed rail. */
  margin: 0 !important;
  padding: 0;
  pointer-events: none;
}

${ve} > [data-slot='sidebar.session.action'] {
  position: static;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  width: 40px;
}

${ve} > [data-slot='sidebar.session.action'] > *,
${ve} > :not([data-slot='sidebar.session.action']) {
  pointer-events: auto;
}

${ve} > [data-slot='sidebar.session.action'] > button:first-child {
  position: absolute;
  inset-block-start: 48px;
  inset-inline-start: 2px;
  width: 36px;
  height: 36px;
  min-height: 36px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-md, 12px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  cursor: pointer;
}

${ve} > [data-slot='sidebar.session.action'] > button:first-child:hover {
  background-color: var(--dsw-alias-interactive-bg-hover);
}

${ve} > [data-slot='sidebar.session.action'] > button:first-child:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}

${ve} > [data-slot='sidebar.session.action'] > button:first-child > span {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  min-width: 0;
  overflow: visible;
  mask-image: none;
}

${ve} > [data-slot='sidebar.session.action'] > button:first-child > span > span {
  width: auto;
  gap: 0;
  justify-content: center;
}

${ve} > [data-slot='sidebar.session.action'] > button:first-child > span > span > span,
${ve} > [data-slot='sidebar.session.action'] > button:first-child > span + span {
  display: none;
}

/* Additive session actions (for example DeepSeek chat import) sit at the foot
   of the icon column in both states. The host renders them as a 38px bordered
   elevated card with a 14px glyph when expanded vs a flat 36px transparent
   rail icon with an 18px glyph when collapsed; match the rail look in wide
   mode so toggling keeps the button's size, chrome, and position identical. */
${ve} > [data-slot='sidebar.session.action'] > button:not(:first-child) {
  width: 36px;
  height: 36px;
  min-height: 36px;
  padding: 0;
  border: 0.5px solid transparent;
  border-radius: var(--dsw-radius-md, 12px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
}

${ve} > [data-slot='sidebar.session.action'] > button:not(:first-child):hover {
  background: var(--dsw-alias-interactive-bg-hover);
}

${Be} {
  width: 36px;
  height: 36px;
  min-height: 36px;
  padding: 0;
  border: 0.5px solid transparent;
  border-radius: var(--dsw-radius-md, 12px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
}

${Be}:hover {
  background: var(--dsw-alias-interactive-bg-hover);
}

/* DS Bot's "Back to DS Bot" footer action (rendered only outside DS-Bot mode)
   ships its own pill: 999px radius, tinted fill, label + swap glyph and a
   scale-down press. Reuse the activity-bar icon look above instead: an icon-only
   36px square, the same hover fill, no press transform, and the shared focus
   ring. Its accessible name and title still carry the label. */
${Be} {
  justify-content: center;
  gap: 0;
  font: inherit;
  transition: background-color 0.12s ease;
}

${Be}:active {
  transform: none;
}

${Be}:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}

${Be} > .bt-return-name,
${Be} > .bt-return-swap {
  display: none;
}

${Be} > .bt-mark {
  width: 18px !important;
  height: 18px !important;
}

${ve} > [data-slot='sidebar.session.action'] > button:not(:first-child) svg,
${ur} > [data-slot='sidebar.session.action'] > button:not(:first-child) svg {
  width: 18px;
  height: 18px;
}

${kt} [data-slot='sidebar'] [data-sidebar-scrollport] > div:has(> [data-slot='sidebar.workspaces']) {
  height: 100%;
  min-height: 0;
}

${kt} [data-slot='sidebar'] [data-sidebar-scrollport] > div > [data-slot='sidebar.workspaces'] > * {
  flex: 1 1 0%;
  height: 100%;
  max-height: 100%;
  min-height: 0;
}

${kt} [data-slot='sidebar'] [data-sidebar-scrollport] [data-slot='sidebar.workspaces'] [data-sidebar-list-area] {
  overflow-y: auto;
}

/* Windows caption collapse: AppFrame computes a zero-width sidebar track and
   SidebarRoot hides panelList/footArea with CSS-module selectors. Give the
   existing sidebar column a visible 56px box instead of changing the frame's
   inline grid tracks (the third track belongs to the live right panel). The
   centre's stretch size subtracts this margin, moving BOTH its normal-flow
   header and its content clear of the rail. Its selector must look through the
   MainPanel wrapper: the frame child is CenterColumn, while [data-slot=main]
   is its grandchild, not its direct child. */
${ns} {
  box-sizing: border-box;
  width: 56px;
  overflow: visible;
  background: var(--dsw-specific-sidebar-fill);
  border-inline-end: 0.5px solid var(--dsw-alias-border-l3);
}

${ac} {
  margin-inline-start: 56px;
}

${Je} {
  position: relative;
  box-sizing: border-box;
  width: 56px;
  height: 100%;
  padding: 0;
}

/* The expanded activity bar's first control sits at y=48-84 and the panel list
   starts at y=88. Windows instead fixes the same chat/collapse toggle in the
   caption (y=2-38), so collapsing moved the whole navigation up by 46px. Put
   the toggle back into the rail's first 36px slot in both states. The 20px
   mask compensates for the chat glyph's narrower drawn bounds, matching the
   visible size of the 18px panel icons. */
${vn} {
  flex: none;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  box-sizing: border-box;
  width: 56px;
  height: 44px;
  margin: 0;
  padding: 8px 0 0;
  overflow: visible;
}

${bn} {
  position: static;
  flex: none;
  width: 36px;
  height: 36px;
  margin: 0;
  border-radius: var(--dsw-radius-md, 12px);
  color: var(--dsw-alias-label-primary);
}

${bn}::before {
  width: 20px;
  height: 20px;
  -webkit-mask-size: 20px 20px;
  mask-size: 20px 20px;
}

/* Windows fixes the New Session button in the caption. Move that real button
   into the rail's second slot, directly below the chat/collapse toggle; its
   handlers and label travel with it. The row itself stays at the foot so
   additive actions (for example DeepSeek chat import) remain reachable above
   the account button without sitting between the rail's navigation controls. */
${Fe} {
  position: absolute;
  z-index: 31;
  inset-block-start: 48px;
  inset-inline-start: 10px;
  width: 36px;
  height: 36px;
  min-height: 36px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-md, 12px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  cursor: pointer;
}

/* Match the rail's panel rows (.collapsed .panelRow): hover fill and inset
   focus ring. */
/* Keep the New Session glyph at one size in both sidebar states, matching the
   panel icons: the host passes a different size while expanded/collapsed. */
${ve} > [data-slot='sidebar.session.action'] > button:first-child svg,
${Fe} svg {
  width: 18px;
  height: 18px;
}

${Fe}:hover {
  background-color: var(--dsw-alias-interactive-bg-hover);
}

${Fe}:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}

/* The host keeps the bar's label layout in the rail: a 100cqw content row with
   a 6px gap before the zero-width label, plus a shortcut hint that appears on
   hover. Both push the glyph off-centre. Centre the glyph alone, as
   .panelGlyph does, and keep the hint and label out of the 36px box. */
${Fe} > span {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  min-width: 0;
  overflow: visible;
  mask-image: none;
}

${Fe} > span > span {
  width: auto;
  gap: 0;
  justify-content: center;
}

${Fe} > span > span > span,
${Fe} > span + span {
  display: none;
}

${ur} {
  order: 2;
  flex: none;
  align-items: center;
  box-sizing: border-box;
  width: 56px;
  margin: 0 0 52px;
}

${Je}:has(button.bt-return) > div:has(> [data-slot='sidebar.session.action']) {
  margin-bottom: 92px;
}

/* The workspace region stays hidden by the host's collapsed layout. Its top
   edge clears the chat toggle and the New Session slot above, so the panel
   navigation starts at the same y=128 as it does in the expanded column. */
${pr} {
  order: 1;
  position: static;
  flex: 1 1 auto;
  min-height: 0;
  margin-top: 44px;
}

${pr} > div {
  flex: 1 1 auto;
  min-height: 0;
}

${pr} > span[aria-hidden='true'] {
  display: none;
}

${Ge} {
  position: static;
  box-sizing: border-box;
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  width: 56px;
  min-height: 0;
  margin: 0;
  padding: 0 10px 52px;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
}

${Ge}::-webkit-scrollbar {
  display: none;
}

${Ge} > div {
  position: relative;
  flex: none;
  width: 36px;
  margin: 0;
  border-inline: 0;
}

${Ge} button {
  width: 36px;
  height: 36px;
  min-height: 36px;
  margin: 0;
  padding: 0;
  justify-content: center;
  gap: 0;
  border-inline: 0;
  background-clip: border-box;
}

${Ge} > div:has(button[aria-current='page'])::before {
  content: '';
  position: absolute;
  inset-block: 9px;
  inset-inline-start: -2px;
  width: 2px;
  border-radius: 1px;
  background: var(--dsw-alias-state-business-primary);
  pointer-events: none;
}

/* Restore the footer that the Windows collapsed host hides, and pin the real
   settings/account launcher (plus any additive footer actions) to the rail. */
${hr} {
  position: absolute;
  z-index: 31;
  inset-inline: 0;
  bottom: 8px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 56px;
}

${dr} {
  display: flex;
  justify-content: center;
  width: 36px;
}

/* Host SettingsRoot sets different vertical margins on .triggerRow in wide
   (4px 0) vs collapsed rail (8px 0 10px), shifting the account button by 6px
   on toggle and crowding it against the 52px import action while collapsed.
   Pin both states to 4px 0 so the 36x36 account button stays fixed at
   bottom: 12px with a uniform 4px gap below the import action. */
${ze} > [data-slot='sidebar.settings'] > div,
${dr} > [data-slot='sidebar.settings'] > div {
  margin: 4px 0;
}

/* When AccountMenu is unavailable in Classic Agent mode, DS Bot's SettingsShell
   renders button.bt-settings-trigger inside .bt-settings-row; match the 36x36
   activity-bar icon square in both wide and rail states. */
${ze} button.bt-settings-trigger,
${dr} button.bt-settings-trigger {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  margin-inline: auto;
  padding: 0;
  gap: 0;
}

${ze} button.bt-settings-trigger > .bt-settings-trigger-label,
${dr} button.bt-settings-trigger > .bt-settings-trigger-label {
  display: none;
}

/* The host fades and slides the collapsed rail's controls in (.railIn:
   opacity 0 plus a 49px translation). The activity bar now occupies the same
   coordinates in both states, so that entry animation reads as the navigation
   blinking out and back in. Keep the controls visually stable and let only the
   column track animate. */
${ke},
${Ge},
${vn},
${bn},
${ur} > [data-slot='sidebar.session.action'] > *,
${hr},
${hr} * {
  animation: none !important;
}

/* The centre column is drawn above the sidebar while the frame's grid track
   animates from 0 to the expanded width. Before the track passes 56px, that
   white window edge therefore covers the rail instead of being covered by it.
   The sidebar toggle is a discrete state swap: suppress only the track and root
   width transitions for that commit, so the rail and the centre change place
   atomically. Other frame transitions (right panel, fold, viewport) keep their
   animation. */
html[data-windows-titlebar][${Et}] [data-animating] {
  transition: none !important;
}

html[data-windows-titlebar][${Et}] [data-slot='sidebar'] > div {
  transition: none !important;
}
`;var Q=le(require("react"),1),fs=require("react");var ce=le(require("react"),1),ss=require("react-dom");function lc({label:e,position:t,id:r}){let n=(0,ce.useRef)(null),[o,a]=(0,ce.useState)({left:0,top:0,visibility:"hidden"});return(0,ce.useLayoutEffect)(()=>{if(t===null||n.current===null||typeof window>"u")return;let s=n.current.getBoundingClientRect(),i=8,l=s.width/2,c=Math.max(i+l,Math.min(t.left,window.innerWidth-i-l)),p=t.side==="bottom",u=t.bottom+8+s.height<=window.innerHeight-i,f=t.top-8-s.height>=i,h=p&&u||!f;a({left:c,top:h?t.bottom+8:t.top-8,transform:h?"translate(-50%, 0)":"translate(-50%, -100%)",visibility:"visible"})},[e,t]),t===null||!e||typeof document>"u"||!document.body?null:(0,ss.createPortal)(ce.default.createElement("div",{ref:n,id:r,role:"tooltip",className:"dsh-mr-tooltip",style:o},e),document.body)}function Xe({className:e,label:t,side:r="bottom",disabled:n=!1,busy:o=!1,onClick:a,children:s,"data-recall-trigger":i}){let[l,c]=(0,ce.useState)(null),p=(0,ce.useId)(),u=(0,ce.useCallback)(h=>{if(typeof h?.currentTarget?.getBoundingClientRect!="function")return;let d=h.currentTarget.getBoundingClientRect();c({left:d.left+d.width/2,top:d.top,bottom:d.bottom,side:r})},[r]),f=(0,ce.useCallback)(()=>{c(null)},[]);return(0,ce.useEffect)(()=>{if(l===null||typeof window>"u")return;let h=()=>{c(null)},d=g=>{g.key==="Escape"&&c(null)};return window.addEventListener("scroll",h,!0),window.addEventListener("resize",h),window.addEventListener("keydown",d),()=>{window.removeEventListener("scroll",h,!0),window.removeEventListener("resize",h),window.removeEventListener("keydown",d)}},[l]),ce.default.createElement(ce.default.Fragment,null,ce.default.createElement("button",{type:"button",className:e,"aria-label":t,"aria-describedby":l===null?void 0:p,"aria-disabled":n||void 0,"aria-busy":o||void 0,"data-recall-trigger":i,onClick:n?void 0:h=>{c(null),a?.(h)},onMouseEnter:u,onMouseLeave:f,onFocus:u,onBlur:f},s),ce.default.createElement(lc,{label:t,position:l,id:p}))}var fr=require("react");function is(e){return String(e).padStart(2,"0")}function ls(e,t,r=Date.now()){if(typeof e!="number"||!Number.isFinite(e))return"";let n=new Date(e),o=new Date(r),a=`${is(n.getHours())}:${is(n.getMinutes())}`;if(n.getFullYear()===o.getFullYear()&&n.getMonth()===o.getMonth()&&n.getDate()===o.getDate())return a;let s={y:n.getFullYear(),m:n.getMonth()+1,d:n.getDate()};return`${n.getFullYear()===o.getFullYear()?t("clock.md",s):t("clock.ymd",s)} ${a}`}function cs(){let[e,t]=(0,fr.useState)(()=>{let r=new Date;return r.setHours(0,0,0,0),r.getTime()});return(0,fr.useEffect)(()=>{let r=new Date;r.setHours(24,0,0,0);let n=Math.max(r.getTime()-Date.now(),1e3),o=setTimeout(()=>{let a=new Date;a.setHours(0,0,0,0),t(a.getTime())},n);return()=>{clearTimeout(o)}},[e]),e}var ds=Object.freeze({}),us=Object.freeze([]),st=()=>!0,ps=()=>!1,hs=()=>!0;function gr(e){let t=Array.isArray(e)?e:[],r=[],n=[],o=[];for(let a of t){if(!a||typeof a!="object"){o.push(a);continue}a.type==="text"&&typeof a.text=="string"?r.push(a.text):a.type==="image"&&a.attachment!==void 0?n.push({type:"image",image:{attachment:a.attachment}}):a.type==="file"&&a.attachment!==void 0?n.push({type:"file",file:a.attachment}):o.push(a)}return{text:r.join(""),attachments:n,extraBlocks:o}}function ms(e){if(e.defaultPrevented||e.isComposing)return!0;let r=(typeof document<"u"?document.activeElement:null)||e.target;if(!r||typeof r!="object")return!1;if(r.isContentEditable)return!0;let n=typeof r.tagName=="string"?r.tagName.toUpperCase():"";return!!(n==="INPUT"||n==="TEXTAREA"||n==="SELECT"||typeof r.closest=="function"&&r.closest('[contenteditable="true"], [contenteditable=""], [role="dialog"], [role="menu"], [role="listbox"]'))}var Ct=(0,Q.memo)(function({sessionId:t,node:r,renderFactorySlot:n,loadImage:o,renderSlotChain:a,ownsBeforeSlot:s=!1,useSession:i,useChat:l,useAccess:c,recallStore:p,onRecallMessage:u,t:f}){let h=r.data,d=(0,Q.useMemo)(()=>gr(h.content),[h.content]),g=(0,Q.useMemo)(()=>({text:d.text,attachments:d.attachments,extraBlocks:d.extraBlocks,...h.referenceLabels===void 0?{}:{referenceLabels:h.referenceLabels}}),[d,h.referenceLabels]),m=(0,Q.useMemo)(()=>({...ds,...h.referenceLabels===void 0?{}:{sessionLabels:h.referenceLabels},...h.skillNames===void 0?{}:{skillNames:h.skillNames}}),[h.referenceLabels,h.skillNames]),w=i(Z=>Z.subagent),T=i(Z=>Z.removed),N=typeof c=="function"?c:st,v=N("session/fork"),A=N("session/prompt"),R=(typeof l=="function"?l:hs)(Z=>{let U=Z?.order,ae=Z?.nodes;if(!Array.isArray(U)||!ae)return!0;for(let se=U.length-1;se>=0;se-=1){let L=ae.get(U[se]);if(L&&(L.kind==="user"||L.kind==="steering")&&L.data?.source?.kind==="user")return L.data.seq===h.seq}return!0}),k=h.source?.kind==="user"&&Number.isSafeInteger(h.seq)&&w===null&&!T&&v!==!1&&A!==!1,E=(0,fs.useSyncExternalStore)(Z=>p.subscribe(Z),()=>p.getSnapshot()),S=`seq:${h.seq}`,P=E.busySessionId===t&&E.busyTargetKey===S,j=E.busySessionId!==null||E.undoing,[W,V]=(0,Q.useState)(!1),I=(0,Q.useRef)(null);(0,Q.useEffect)(()=>()=>{I.current!==null&&clearTimeout(I.current)},[]);let q=(0,Q.useCallback)(()=>{let Z=g.text;typeof navigator>"u"||typeof navigator.clipboard?.writeText!="function"||Promise.resolve(navigator.clipboard.writeText(Z)).then(()=>{V(!0),I.current!==null&&clearTimeout(I.current),I.current=setTimeout(()=>{V(!1)},1600)},()=>{})},[g.text]),$=cs(),F=ls(h.time,f,$),J=P?f("recalling"):j?f("error.busy"):r.kind==="steering"?f(R?"recall.steeringTooltip":"recall.steeringTooltipWithLater"):f(R?"recall.tooltip":"recall.tooltipWithLater");return Q.default.createElement("div",{className:"dsh-mr-user-row","data-chat-steering-batch":r.kind==="steering"&&h.batchStart===!0?"start":void 0},s&&typeof a=="function"?a("conversation.chat.user.before",{source:h.source,kind:r.kind},{fallback:null}):null,n("conversation.chat.user.content",{content:g,loadImage:o,facts:m,interactive:!0}),Q.default.createElement("div",{className:"dsh-mr-actions","data-busy":P?"true":void 0},F!==""?Q.default.createElement("span",{className:"dsh-mr-time"},F):null,Q.default.createElement(Xe,{className:"dsh-mr-action",label:f(W?"copied":"copy"),side:"bottom",onClick:q},Q.default.createElement(W?cr:Ja)),k?Q.default.createElement(Xe,{className:"dsh-mr-action",label:J,side:"bottom",disabled:j,busy:P,"data-recall-trigger":"message",onClick:()=>{u(t,h.seq)}},P?Q.default.createElement("span",{className:"dsh-mr-spinner"},Q.default.createElement(Ze)):Q.default.createElement($e)):null))});var me=le(require("react"),1),gs=require("react");var cc=Object.freeze({collapseWhitespace:!0,trimWhitespace:!0});function yn({sessionId:e,renderFactorySlot:t,useSession:r,useProjection:n,useAccess:o,recallStore:a,onRecallPending:s,t:i}){let l=n("inbox"),c=r(m=>m.subagent),p=r(m=>m.removed),f=(typeof o=="function"?o:st)("session/prompt"),h=(0,me.useMemo)(()=>{let m=l?.["next-step"];return!Array.isArray(m)||m.length===0?us:m.filter(w=>w?.source?.kind==="user")},[l]),d=(0,gs.useSyncExternalStore)(m=>a.subscribe(m),()=>a.getSnapshot());if(c!==null||p||f===!1||h.length===0)return null;let g=d.busySessionId!==null||d.undoing;return me.default.createElement("div",{className:"dsh-mr-dock","data-message-recall-pending-dock":""},me.default.createElement("div",{className:"dsh-mr-dock-panel"},me.default.createElement("ul",{className:"dsh-mr-dock-list","aria-label":i("pending.count",{n:h.length})},h.map(m=>{let w=gr(m.content),T=w.text.replace(/\s+/g," ").trim(),N=w.attachments.length,v=N===1?i("pending.withAttachmentsOne"):N>1?i("pending.withAttachments",{n:N}):"",A=N<=1?i("pending.attachmentOnlyOne"):i("pending.attachmentOnly",{n:N}),x=T!==""?`${T}${v}`:A,R=T!==""&&typeof t=="function"?me.default.createElement(me.default.Fragment,null,t("conversation.user.text",{text:w.text,facts:cc,interactive:!1,ellipsis:!0}),v!==""?me.default.createElement("span",null,v):null):x,y=`item:${m.id}`,k=d.busySessionId===e&&d.busyTargetKey===y;return me.default.createElement("li",{key:m.id,className:"dsh-mr-dock-row"},me.default.createElement("span",{className:"dsh-mr-dock-badge"},i("pending.label")),me.default.createElement("span",{className:"dsh-mr-dock-preview",title:x},R),me.default.createElement("button",{type:"button",className:"dsh-mr-dock-btn","aria-disabled":g||void 0,"aria-busy":k||void 0,"aria-label":`${i("pending.recall")}: ${x}`,"data-recall-trigger":"pending-steering",onClick:g?void 0:()=>{s(e,String(m.id))}},k?me.default.createElement("span",{className:"dsh-mr-spinner"},me.default.createElement(Ze)):me.default.createElement($e),me.default.createElement("span",null,i(k?"recalling":"pending.recall"))))}))))}var Qe=le(require("react"),1),bs=require("react");function xn({sessionId:e,useSession:t,useProjection:r,useChat:n,useAccess:o,recallStore:a,onRecallLatest:s,t:i}){let l=t(x=>x.subagent),c=t(x=>x.removed),p=r("inbox"),u=typeof o=="function"?o:st,f=u("session/fork"),h=u("session/prompt"),g=(typeof n=="function"?n:ps)(x=>{let R=x?.order,y=x?.nodes;if(!Array.isArray(R)||!y)return!1;for(let k=R.length-1;k>=0;k-=1){let E=y.get(R[k]);if(E&&(E.kind==="user"||E.kind==="steering")&&E.data?.source?.kind==="user")return!0}return!1}),m=(0,Qe.useMemo)(()=>{let x=p?.["next-step"],R=p?.["next-turn"];return Array.isArray(x)&&x.some(y=>y?.source?.kind==="user")||Array.isArray(R)&&R.some(y=>y?.source?.kind==="user")},[p]),w=(0,bs.useSyncExternalStore)(x=>a.subscribe(x),()=>a.getSnapshot());if(!(l===null&&!c&&f!==!1&&h!==!1&&(g||m)))return null;let N=w.busySessionId===e&&w.busyTargetKey==="latest",v=w.busySessionId!==null||w.undoing,A=i(N?"recalling":v?"error.busy":m?"header.recallPending":"header.recallLast");return Qe.default.createElement(Xe,{className:"dsh-mr-header-btn",label:A,side:"bottom",disabled:v,busy:N,"data-recall-trigger":"header-latest",onClick:()=>{s(e)}},N?Qe.default.createElement("span",{className:"dsh-mr-spinner"},Qe.default.createElement(Ze)):Qe.default.createElement($e))}var Ee=le(require("react"),1);function dc(){return Ee.default.createElement("svg",{viewBox:"0 0 16 16",width:15,height:15,fill:"none","aria-hidden":!0},Ee.default.createElement("path",{d:"M2.6 13L5.4 4.4L8.2 13",stroke:"currentColor",strokeWidth:1.4,strokeLinecap:"round",strokeLinejoin:"round"}),Ee.default.createElement("path",{d:"M3.6 10.2H7.2",stroke:"currentColor",strokeWidth:1.3,strokeLinecap:"round"}),Ee.default.createElement("path",{d:"M10.4 4.6H14.2",stroke:"currentColor",strokeWidth:1.3,strokeLinecap:"round"}),Ee.default.createElement("circle",{cx:12.3,cy:3.2,r:.7,fill:"currentColor"}),Ee.default.createElement("path",{d:"M11.1 6.4L13.6 8.8M13.6 6.4L11.1 8.8",stroke:"currentColor",strokeWidth:1.3,strokeLinecap:"round"}))}function wn({t:e}){let t=(0,Ee.useSyncExternalStore)(at,we,we),r=t.enabled===!1?e("chatZh.toggleOff"):t.mode==="zh"?e("chatZh.toggleZh"):e("chatZh.toggleBilingual");return Ee.default.createElement(Xe,{className:"dsh-mr-header-btn",label:r,side:"bottom",onClick:()=>{let n=er(t);Ie({enabled:n.enabled,mode:n.mode,target:t.target,dict:t.dict}),Qt({chatZh:n.enabled,chatZhMode:n.mode}).then(o=>{o===!1&&Ie({enabled:t.enabled,mode:t.mode,target:t.target,dict:t.dict})})}},Ee.default.createElement(dc))}var X=le(require("react"),1),vs=require("react");function Sn(e,t){if(e.kind==="error")return{title:t(e.errorKey||"error.failed"),subtitle:"",warning:""};if(e.kind==="restored")return{title:t("toast.restored"),subtitle:"",warning:""};let r,n=Math.max(0,(e.removedMessageCount??1)-1);e.kind==="pending-recalled"?r=t("toast.pendingRecalled"):n===1?r=t("toast.recalledMultipleOne"):n>1?r=t("toast.recalledMultiple",{n}):r=t("toast.recalledSingle");let o=[];e.draftStatus==="filled"?o.push(t("toast.backfilled")):e.draftStatus==="preserved"&&o.push(t("toast.draftPreserved"));let a=e.attachmentCount??0;a===1?o.push(t("toast.attachmentsNoteOne")):a>1&&o.push(t("toast.attachmentsNote",{n:a}));let s=e.lostDraftAttachmentCount??0;return s===1?o.push(t("toast.lostDraftAttachmentsOne")):s>1&&o.push(t("toast.lostDraftAttachments",{n:s})),e.archiveWarning&&o.push(t("toast.archiveWarning")),{title:r,subtitle:o.join(" \xB7 "),warning:e.hadToolCalls?t("toast.toolsWarning"):""}}function kn({recallStore:e,onUndo:t,onReplaceDraft:r,onDismiss:n,t:o}){let a=(0,vs.useSyncExternalStore)(T=>e.subscribe(T),()=>e.getSnapshot()),{toast:s,undoing:i}=a,[l,c]=(0,X.useState)(!1),p=s?.id??null,u=s?.durationMs??2e3;if((0,X.useEffect)(()=>{c(!1)},[p]),(0,X.useEffect)(()=>{if(p===null||l||i)return;let T=setTimeout(()=>{n()},u);return()=>{clearTimeout(T)}},[p,u,l,i,n]),(0,X.useEffect)(()=>{if(p===null||i||typeof window>"u")return;let T=N=>{N.key==="Escape"&&(ms(N)||n())};return window.addEventListener("keydown",T),()=>{window.removeEventListener("keydown",T)}},[p,i,n]),!s)return null;let{title:f,subtitle:h,warning:d}=Sn(s,o),g=s.tone??"success",m=s.draftStatus==="preserved"&&(!!s.pendingDraftText||Array.isArray(s.pendingAttachments)&&s.pendingAttachments.length>0),w=!!s.canUndo;return X.default.createElement("div",{className:"dsh-mr-overlay","data-message-recall-overlay":""},X.default.createElement("div",{className:"dsh-mr-toast","data-tone":g,"data-paused":l||i?"true":void 0,role:g==="error"?"alert":"status","aria-live":g==="error"?"assertive":"polite","aria-atomic":!0,onMouseEnter:()=>{c(!0)},onMouseLeave:()=>{c(!1)},onFocusCapture:()=>{c(!0)},onBlurCapture:T=>{T.currentTarget.contains(T.relatedTarget)||c(!1)}},X.default.createElement("span",{className:"dsh-mr-toast-icon","aria-hidden":!0},X.default.createElement(g==="success"?cr:Xa)),X.default.createElement("div",{className:"dsh-mr-toast-body"},X.default.createElement("span",{className:"dsh-mr-toast-title"},f),h!==""?X.default.createElement("span",{className:"dsh-mr-toast-sub"},h):null,d!==""?X.default.createElement("span",{className:"dsh-mr-toast-warn"},d):null),X.default.createElement("div",{className:"dsh-mr-toast-actions"},m?X.default.createElement("button",{type:"button",className:"dsh-mr-toast-btn",disabled:i,onClick:r},o("toast.replaceDraft")):null,w?X.default.createElement("button",{type:"button",className:"dsh-mr-toast-btn","data-primary":"true",disabled:i,onClick:()=>{t()}},i?X.default.createElement("span",{className:"dsh-mr-spinner"},X.default.createElement(Ze)):X.default.createElement($e),X.default.createElement("span",null,o(i?"toast.undoing":"toast.undo"))):null,X.default.createElement("button",{type:"button",className:"dsh-mr-toast-close","aria-label":o("toast.close"),disabled:i,onClick:n},X.default.createElement(Qa))),X.default.createElement("span",{className:"dsh-mr-toast-progress","aria-hidden":!0,style:{animationDuration:`${u}ms`}})))}function En(){if(typeof document>"u"||typeof MutationObserver!="function"||!document.body)return()=>{};let e=document.documentElement,t=null,r=()=>{t!==null&&(clearTimeout(t),t=null),e.removeAttribute(Et)},n=new MutationObserver(o=>{o.some(a=>a.type==="attributes"&&a.attributeName==="data-sidebar-collapsed")&&(e.setAttribute(Et,""),t!==null&&clearTimeout(t),t=setTimeout(r,250))});return n.observe(document.body,{attributes:!0,subtree:!0,attributeFilter:["data-sidebar-collapsed"]}),()=>{n.disconnect(),r()}}function Tn(){if(typeof window>"u"||typeof window.addEventListener!="function")return()=>{};let e=t=>{if(t.defaultPrevented||t.ctrlKey)return;let r=Number(t.deltaX??0),n=Number(t.deltaY??0);if(n===0||Math.abs(r)>Math.abs(n))return;let o=t.target,a=o&&typeof o=="object"?typeof o.closest=="function"?o:o.parentElement:null;if(!a||typeof a.closest!="function")return;let s=a.closest(os);if(!s)return;let i=(s.scrollHeight??0)-(s.clientHeight??0);if(i<1)return;let l=s.scrollTop??0,c=n>0&&l<i-.5,p=n<0&&l>.5;(c||p)&&t.stopPropagation()};return window.addEventListener("wheel",e,{capture:!0,passive:!0}),()=>{window.removeEventListener("wheel",e,{capture:!0})}}function Cn(){if(typeof document>"u"||typeof document.addEventListener!="function")return()=>{};let e=new Set,t=r=>{let n=r.target,o=n&&typeof n=="object"?typeof n.closest=="function"?n:n.parentElement:null;if(!o||typeof o.closest!="function")return;let a=o.closest(as);if(!a)return;let s=a.getAttribute("aria-label");!s||a.getAttribute("title")===s||(a.setAttribute("title",s),e.add(a))};return document.addEventListener("pointerover",t,!0),document.addEventListener("focusin",t,!0),()=>{document.removeEventListener("pointerover",t,!0),document.removeEventListener("focusin",t,!0);for(let r of e)r.removeAttribute("title");e.clear()}}var uc=6;function Rn(){if(typeof document>"u"||typeof document.addEventListener!="function"||typeof MutationObserver!="function")return()=>{};let e=null,t=null,r=()=>{if(!e||!e.isConnected)return;let s=e.getAttribute("aria-label");if(!s)return;let i=e.getBoundingClientRect();for(let l of document.body.querySelectorAll("[data-side]")){if(l===e||l.contains(e)||(l.textContent?.trim()??"")!==s.trim())continue;let c=l.offsetWidth,p=12,u=Math.max(p,window.innerWidth-c-p),f=Math.min(Math.max(p,i.left),u),h=Math.max(p,i.top-uc),d=`${f}px`,g=`${h}px`;l.style.left!==d&&(l.style.left=d),l.style.top!==g&&(l.style.top=g),l.style.transform!=="none"&&(l.style.transform="none")}},n=()=>{t?.disconnect(),t=null,e=null},o=s=>{let i=s.target,l=i&&typeof i=="object"&&typeof i.closest=="function"?i:i?.parentElement;if(!l||typeof l.closest!="function")return;let c=l.closest("[data-slot='sidebar'] [data-slot='sidebar.session.action'] button[aria-label]");!c||c===e||(n(),e=c,t=new MutationObserver(r),t.observe(document.body,{childList:!0,subtree:!0,attributes:!0,attributeFilter:["style","data-side"]}),r())},a=s=>{if(!e)return;let i=s.relatedTarget;i&&typeof i=="object"&&e.contains(i)||n()};return document.addEventListener("pointerover",o,!0),document.addEventListener("focusin",o,!0),document.addEventListener("pointerout",a,!0),document.addEventListener("focusout",a,!0),()=>{document.removeEventListener("pointerover",o,!0),document.removeEventListener("focusin",o,!0),document.removeEventListener("pointerout",a,!0),document.removeEventListener("focusout",a,!0),n()}}var br=le(require("react"),1),Nn="sidebarPanel",pc="chat-toolbox/panel-unpin",yr="chat-toolbox.panel-unpin",it="data-chat-toolbox-panel-menu",An="[data-context-menu]",hc="data-chat-toolbox-panel-menu-styles",Ln=`
[${it}] {
  min-width: 0 !important;
}
`,mc=10,xs="[data-slot='sidebar']",ws="data-sidebar-scrollport",fc="M9.96976 1.70572L13.1554 3.93629L10.9019 8.12317L11.5158 11.605L10.7192 12.7427L2.52767 7.00693L3.3243 5.86922L6.80612 5.25528L9.96976 1.70572Z",gc="M6.05285 9.47511C6.27284 9.16094 6.70586 9.08458 7.02003 9.30457C7.3342 9.52455 7.41055 9.95757 7.19057 10.2717L3.98587 14.4708L3.21223 13.9291L6.05285 9.47511Z";function Pn({size:e=16}){return br.default.createElement("svg",{xmlns:"http://www.w3.org/2000/svg",viewBox:"0 0 16 16",width:e,height:e,fill:"none",strokeWidth:1,"aria-hidden":"true",focusable:"false"},br.default.createElement("path",{d:fc,fill:"currentColor",stroke:"currentColor",strokeLinejoin:"round"}),br.default.createElement("path",{d:gc,fill:"currentColor"}))}function In(e,t=yr){return!e||typeof e.inject!="function"||typeof e.register!="function"?()=>{}:e.inject("contextMenu.icon",()=>e.register({name:"contextMenu.icon",key:t},Pn))}function bc(e){if(e===null||typeof e!="object")return null;if(typeof e.closest=="function")return e;let t=e.parentElement;return t&&typeof t.closest=="function"?t:null}function lt(e){let r=bc(e)?.closest("button[aria-label]");if(!r||typeof r.parentElement?.closest!="function")return null;let n=r.parentElement.closest("nav");if(!n||typeof n.closest!="function"||!n.closest(xs))return null;let o=n.parentElement;if(!o||typeof o.hasAttribute!="function"||!o.hasAttribute(ws))return null;let a=r;for(;a.parentElement&&a.parentElement!==n;)a=a.parentElement;return a.parentElement===n?a:null}function et(e){if(!e||typeof e.querySelectorAll!="function")return null;let t=e.querySelectorAll("button");if(!t||t.length<2)return null;let r=t[t.length-1];return r===t[0]||typeof r.getAttribute=="function"&&r.getAttribute("aria-haspopup")?null:r}function vr(e){let t=lt(e);if(!t||!et(t))return null;let r=_n(t);return r===""?null:{label:r,nav:t.parentElement,row:t}}function _n(e){return e?.querySelector?.("button[aria-label]")?.getAttribute?.("aria-label")??""}function On(){return typeof document>"u"||!document.body||typeof document.body.querySelector!="function"?null:document.body.querySelector(`${xs} [${ws}] > nav`)}function Mn(e){if(typeof e!="string"||e==="")return null;let t=On();return t?Ss(t,e):null}function Ss(e,t){let r=e&&e.isConnected!==!1?e:typeof document>"u"?null:document;if(!r||typeof r.querySelectorAll!="function")return null;for(let n of r.querySelectorAll("button[aria-label]")){if(n.getAttribute?.("aria-label")!==t)continue;let o=lt(n);if(o)return o}return null}function vc(){if(typeof document>"u"||!document.head||typeof document.createElement!="function")return()=>{};let e=document.createElement("style");return e.setAttribute(hc,""),e.textContent=Ln,document.head.appendChild(e),()=>{e.remove()}}function ys(e=it){if(typeof document>"u"||!document.body||typeof document.body.querySelectorAll!="function")return!1;let t=!1;for(let r of document.body.querySelectorAll(An))typeof r.hasAttribute=="function"&&r.hasAttribute(e)||(r.setAttribute(e,""),t=!0);return t}function yc(e=it){if(!(typeof document>"u"||!document.body||typeof document.body.querySelectorAll!="function"))for(let t of document.body.querySelectorAll(`[${e}]`))typeof t.removeAttribute=="function"&&t.removeAttribute(e)}function xc(e,t,r=it){if(typeof document>"u"||typeof MutationObserver!="function"||!document.body)return()=>{};let n=e?.active;if(!n||typeof n.subscribe!="function"||typeof n.getSnapshot!="function")return()=>{};let o=null,a=()=>{ys(r),!o&&(o=new MutationObserver(l=>{l.some(p=>[...p.addedNodes??[]].some(u=>u?.nodeType===1&&(u.matches?.(An)===!0||u.querySelector?.(An)!=null)))&&ys(r)}),o.observe(document.body,{childList:!0,subtree:!0}))},s=()=>{o?.disconnect(),o=null,yc(r)},i=n.subscribe(()=>{let l=n.getSnapshot();l!=null&&l.kind===t?a():s()});return()=>{i?.(),s()}}function Dn({contextMenus:e,t,kind:r=Nn,id:n=pc,order:o=mc,iconKey:a=yr}){if(!e||typeof e.register!="function"||typeof e.open!="function")return()=>{};if(typeof document>"u"||typeof document.addEventListener!="function")return()=>{};let s=typeof t=="function"?t:d=>d,i;try{i=e.register({id:n,target:r,order:o,resolve:d=>{let g=d?.row?.isConnected===!1?Ss(d.nav,d.label):d?.row,m=et(g);return m?[{id:"unpin",label:s("panel.unpin"),icon:{key:a},run:()=>{m.click()}}]:[]}})}catch{return()=>{}}let l=(d,g,m)=>{d.preventDefault(),d.stopPropagation(),e.open({kind:r,value:g},m)},c=(d,g,m)=>{if(g||m)return{x:g,y:m};let w=d.row?.getBoundingClientRect?.();return{x:w?.left??0,y:w?.bottom??0}},p=d=>{if(!d||d.defaultPrevented||typeof d.button=="number"&&d.button!==2)return;let g=vr(d.target);g&&l(d,g,c(g,d.clientX,d.clientY))},u=d=>{if(!d||d.defaultPrevented||d.repeat||d.ctrlKey||d.altKey||d.metaKey||!(d.key==="ContextMenu"||d.key==="F10"&&d.shiftKey))return;let g=vr(d.target);g&&l(d,g,c(g,0,0))},f=vc(),h=xc(e,r);return document.addEventListener("contextmenu",p,!0),document.addEventListener("keydown",u,!0),()=>{document.removeEventListener("contextmenu",p,!0),document.removeEventListener("keydown",u,!0),h(),f();try{i()}catch{}}}var wr="panelPins",jn=50,wc=80,Sc=400,kc=150,Ec=2e3;function Rt(e){if(!Array.isArray(e))return[];let t=new Set;for(let r of e)typeof r!="string"||r===""||t.add(r);return[...t]}function xr(e){try{return Rt(e?.getSnapshot?.()?.value?.[wr])}catch{return[]}}async function $n(e,t){let r=Rt(t);try{return await e?.mutate?.([{op:"set",path:[wr],value:r}])===!1?null:r}catch{return null}}function Zn(e){if(typeof document>"u"||typeof document.addEventListener!="function")return()=>{};let t=xr(e),r=!1,n=null,o=!1,a=null,s=null,i=null,l=null,c=null,p=Promise.resolve(),u=new Set,f=x=>{t=x,p=p.then(()=>$n(e,x)).then(()=>{},()=>{})},h=x=>{typeof x!="string"||x===""||t.includes(x)||f([...t,x])},d=x=>{t.includes(x)&&f(t.filter(R=>R!==x))},g=x=>{let R=x?.target,k=(R&&typeof R.closest=="function"?R:R?.parentElement)?.closest?.("button[aria-label]");if(!k)return;let E=lt(k);!E||et(E)!==k||h(_n(E))};document.addEventListener("click",g,!0);let m=typeof document.activeElement=="object"?document.activeElement:null,w=()=>{r||c||typeof MutationObserver!="function"||!document.body||(c=new MutationObserver(()=>{r||t.length===0||(l!==null&&clearTimeout(l),l=setTimeout(()=>{if(l=null,!r)for(let x of[...t])Mn(x)&&d(x)},kc))}),c.observe(document.body,{childList:!0,subtree:!0}))},T=()=>{if(r)return;let x=document.activeElement;x&&x!==m&&typeof x.closest=="function"&&x.closest("[data-slot='sidebar']")!==null&&(m&&typeof m.focus=="function"?m.focus({preventScroll:!0}):typeof x.blur=="function"&&x.blur()),i=setTimeout(w,Sc)},N=0,v=()=>{if(s=null,r)return;if(t.length===0||N>=wc){T();return}if(N+=1,On()===null){s=setTimeout(v,jn);return}let x=t.filter(R=>!u.has(R));for(let R of x){let y=Mn(R);if(!y){u.add(R);continue}let k=et(y);if(u.add(R),!!k){k.click(),s=setTimeout(v,jn);return}}T()},A=()=>{r||o||(o=!0,a=null,t=Rt([...t,...xr(e)]),s=setTimeout(v,jn))};return ks(e)?A():typeof e?.subscribe=="function"?(n=e.subscribe(()=>{ks(e)&&(n?.(),n=null,A())}),a=setTimeout(A,Ec)):A(),()=>{r=!0,n?.(),n=null,document.removeEventListener("click",g,!0),s!==null&&clearTimeout(s),i!==null&&clearTimeout(i),l!==null&&clearTimeout(l),a!==null&&clearTimeout(a),c?.disconnect(),c=null}}function ks(e){try{let t=e?.getSnapshot?.()?.value;return typeof t=="object"&&t!==null}catch{return!1}}var Sr=`
.dsh-chat-zh-line{display:block;flex-basis:100%;min-width:0;margin:2px 0 0 22px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;white-space:normal;word-break:break-word}
`;var Tc="data-dsh-message-recall-styles",Cc=`${lr}${Tt}${Sr}`;function Fn(){if(typeof document>"u"||!document.head)return()=>{};let e=document.createElement("style");return e.setAttribute(Tc,""),e.textContent=Cc,document.head.appendChild(e),()=>{e.remove()}}function Rc(e){return/[\s\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]/.test(e)}var Ac=/^[A-Za-z0-9][A-Za-z0-9_-]*$/;function At(e,t,r){let n=[];for(let i of e)i.hasSvg||i.hasKbd||n.push(String(i.text??"").trim());if(n.length===0)return null;if(n.length===1)return{name:n[0],descriptionIndex:-1};if(n.length>=3){let i=n[1];return n[n.length-1].toLowerCase()===i.toLowerCase()?{name:i,descriptionIndex:-1}:{name:i,descriptionIndex:n.length-1}}let o=n[0],a=n[1];if(a.toLowerCase()===o.toLowerCase())return{name:o,descriptionIndex:-1};let s=r!=null&&(r[`${t}:${o}`]!==void 0||r[o]!==void 0);return t==="command"&&(Rc(o)||Ac.test(a)&&!s)?{name:a,descriptionIndex:-1}:{name:o,descriptionIndex:1}}var Nc=new Set(["skill","command"]),Bn="[data-trigger-menu]",Lc=/^dsh-slash-option-(.+)-(\d+)$/;function kr(e=xe){if(typeof document>"u"||typeof MutationObserver!="function"||!document.body)return()=>{};let t=new WeakMap,r=new Set,n=null,o=!1,a=(f,h)=>{let d=Lc.exec(f.id??"");if(!d)return;let g=d[1];if(!Nc.has(g))return;let m=[],w=[];for(let R of f.children)R.tagName==="SPAN"&&(m.push(R),w.push({text:R.textContent??"",hasSvg:typeof R.querySelector=="function"&&R.querySelector("svg")!==null,hasKbd:typeof R.querySelector=="function"&&R.querySelector("kbd")!==null}));let T=m.filter((R,y)=>!w[y].hasSvg&&!w[y].hasKbd),N=At(w,g,h);if(!N||N.descriptionIndex<0||g==="command"&&We(N.name))return;let v=T[N.descriptionIndex];if(!v)return;let A=v.textContent??"",x=xt(g,N.name,A,h);x===null||x===A||(t.has(v)||t.set(v,A),r.add(v),v.textContent=x)},s=()=>{for(let f of r)if(f.isConnected!==!1&&t.has(f))try{f.textContent=t.get(f)}catch{}r.clear()},i=()=>{if(o)return;let f=e();if(!f||f.enabled===!1){s();return}let h=f.dict??{},d;try{d=document.body.querySelectorAll(Bn)}catch{return}for(let g of d){let m;try{m=g.querySelectorAll('button[role="option"]')}catch{continue}for(let w of m)try{a(w,h)}catch{}}for(let g of r)g.isConnected===!1&&(r.delete(g),t.delete(g))},l=()=>{o||n!==null||(n=setTimeout(()=>{n=null,i()},0))},c=f=>{if(!f)return!1;let h=f.nodeType===1?f:f.parentElement;return h?!!(typeof h.closest=="function"&&h.closest(Bn)||typeof h.querySelector=="function"&&h.querySelector(Bn)):!1},p=new MutationObserver(f=>{for(let h of f){if(c(h.target)){l();return}for(let d of h.addedNodes??[])if(c(d)){l();return}}});p.observe(document.body,{childList:!0,subtree:!0,characterData:!0});let u=nn(i);return i(),()=>{o=!0,u(),p.disconnect(),n!==null&&(clearTimeout(n),n=null),s()}}var Pc=/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/,Ic=/[A-Za-z]/,_c=/^(?:[a-z][a-z0-9+.-]*:\/\/|www\.)/i,Oc=/^(?:[A-Za-z]:[\\/]|\\\\|\/|~[\\/]|\.{1,2}[\\/])/,Mc=/^(?:--?[A-Za-z]|-[A-Za-z]\b)/,Dc=/^[A-Za-z0-9_./\\-]+\.[A-Za-z0-9]+$/,jc=/^[A-Za-z0-9_$@#.:\\/-]+$/,$c=/[`"{}[\]<>|$=]/,Zc=/\*/,Fc=/(?:^|\s)--?[A-Za-z][\w-]*/,Bc=/\b[A-Z][A-Z0-9]+_[A-Z0-9_]+\b/,zc=/^[\w.$-]+:\s*[A-Z][A-Z0-9_]*$/,qc=/^(?:npm|npx|pnpm|yarn|bun|node|deno|python[23]?|pip[23]?|uv|git|gh|ls|ll|cd|cat|grep|rg|rm|rmdir|mv|cp|mkdir|touch|echo|export|curl|wget|tar|docker|sudo|chmod|chown|cmake|cargo|rustc|tsc|pytest|jest|vitest|esbuild|vite|pwsh|powershell|bash|sh|zsh|brew|apt|apt-get|choco|winget|scoop|sed|awk|xargs)\s/,Uc=/\s+·\s+/,zn=1200;function qn(e){let t=typeof e=="string"?e.trim():"";return t===""?"empty":t.length<4?"short":t.length>zn?"long":_c.test(t)?"url":Oc.test(t)?"path":Mc.test(t)?"flag":Ic.test(t)?Pc.test(t)?"cjk":Dc.test(t)?"file":$c.test(t)?"code":Zc.test(t)?"glob":Bc.test(t)||zc.test(t)?"identifier":Fc.test(t)?"flag":qc.test(t)?"command":null:"no-latin"}function Nt(e,t){if(Ke(e,t)!==null)return"dict";if(qn(e)!==null)return"skip";let r=e.trim();return jc.test(r)?"skip":"translate"}function Er(e){return typeof e!="string"||e===""?[]:e.split(Uc).map(t=>t.trim()).filter(t=>t!=="")}function Tr(e){if(typeof e!="string")return null;let t=/^(error|错误)\s*[:：]\s*([\s\S]+)$/i.exec(e.trim());if(!t)return null;let r=t[2].trim();return r===""?null:{prefix:t[1],prefixZh:"\u9519\u8BEF\uFF1A",rest:r}}var Un=Object.freeze([15e3,6e4,3e5,9e5,36e5]),Hn=6,Wn=6e4,Hc=3;function Wc(e){if(Array.isArray(e))return e;if(!e||typeof e!="object")return[];if("ok"in e){if(e.ok!==!0){let t=e.error?.code??e.error?.message??"unavailable",r=new Error("translation request rejected");throw r.code=String(t),r}return e.value?.translations??[]}return e.translations??[]}function Yn(e){let t=typeof e?.code=="string"?e.code:"",r=typeof e?.message=="string"?e.message:"";return/TRANSLATION_TIMEOUT|TIMEOUT|ABORT/i.test(t)||/timeout|timed out/i.test(r)?"timeout":/TRANSLATION_UNAVAILABLE|UNAVAILABLE|SESSION_INACTIVE/i.test(t)||/unavailable|not configured|not available|fetch failed|ENOTFOUND|ECONN/i.test(r)?"unavailable":"failed"}function Cr(e={}){let{translate:t,onResult:r=()=>{},debounceMs:n=350,batchSize:o=20,concurrency:a=2,maxPerMinute:s=8,cacheLimit:i=2e3,retryDelays:l=Un,maxAttempts:c=Hn,breakerMs:p=Wn,now:u=()=>Date.now(),setTimer:f=(L,z)=>setTimeout(L,z),clearTimer:h=L=>clearTimeout(L)}=e,d=new Map,g=new Set,m=new Set,w=new Map,T=new Map,N=new Set,v=[],A=0,x=0,R=0,y=null,k=null,E=null,S=0,P=0,j=!1,W=!1,V=L=>d.get(L),I=(L,z)=>{for(w.delete(L),T.delete(L),d.has(L)&&d.delete(L),d.set(L,z);d.size>i;){let re=d.keys().next().value;d.delete(re)}},q=()=>{let L=u()-6e4;for(;v.length>0&&v[0]<=L;)v.shift();return v.length<s?0:Math.max(250,v[0]+6e4-u())},$=L=>{j||y!==null||(y=f(()=>{y=null,se()},L??n))},F=L=>{let z=(w.get(L)??0)+1;w.set(L,z),T.set(L,z>=c?1/0:u()+l[Math.min(z,l.length)-1]),Z()},J=()=>{k!==null&&(h(k),k=null),E=null},Z=()=>{if(j)return;let L=u(),z=x>L?x:1/0;for(let re of T.values())re>L&&re<z&&(z=re);if(z===1/0){J();return}k!==null&&E<=z||(J(),E=z,k=f(()=>{k=null,E=null,U()},Math.max(0,z-L)))},U=()=>{if(j)return;let L=u();if(x>L){Z();return}x=0;for(let[z,re]of[...T])re>L||(T.delete(z),!d.has(z)&&!m.has(z)&&g.add(z));Z(),$()},ae=async(L,z)=>{let re=typeof AbortController=="function"?new AbortController:null;re&&N.add(re);try{let Ae=await t(L,re?.signal);if(z!==A)return;R=0;let Ne=new Map;for(let pe of Wc(Ae))!pe||typeof pe.text!="string"||Ne.set(pe.text,pe);for(let pe of L){if(j)return;let M=Ne.get(pe),he=M&&typeof M.zh=="string"?M.zh.trim():"";he!==""?(I(pe,he),r(pe,he,null)):(F(pe),r(pe,null,M?.error??"failed"))}}catch(Ae){if(!j&&!W){let Ne=Yn(Ae);(Ne==="unavailable"||++R>=Hc)&&(x=u()+p);for(let pe of L)F(pe),r(pe,null,Ne)}}finally{re&&N.delete(re);for(let Ae of L)m.delete(Ae);S=Math.max(0,S-1),S===0&&(W=!1),j||(Z(),se())}};function se(){if(!j){if(x>u()){Z();return}for(;S<a&&g.size>0;){let L=q();if(L>0){$(L);return}let z=[...g].slice(0,o);for(let re of z)g.delete(re),m.add(re);v.push(u()),P+=1,S+=1,ae(z,A)}}}return{enqueue(L){if(j||typeof L!="string"||L===""||d.has(L)||g.has(L)||m.has(L))return;let z=T.get(L);if(!(z!==void 0&&z>u())){if(z!==void 0&&T.delete(L),x>u()){T.set(L,0),Z();return}g.add(L),$()}},get:V,flush(){j||(y!==null&&(h(y),y=null),U(),se())},stats(){return{requests:P,cached:d.size,pending:g.size,inflight:m.size,active:S,parked:T.size,breaker:x>u()}},cancel(){y!==null&&(h(y),y=null),g.clear(),w.clear(),T.clear(),J(),W=N.size>0;for(let L of N)try{L.abort()}catch{}},clear(){A+=1,d.clear(),w.clear(),T.clear(),x=0,R=0,J()},reset(){x=0,R=0;for(let L of T.keys())!d.has(L)&&!m.has(L)&&g.add(L);w.clear(),T.clear(),J(),$()},dispose(){j=!0,y!==null&&(h(y),y=null),J(),g.clear(),w.clear(),T.clear();for(let L of N)try{L.abort()}catch{}N.clear()}}}var ct="data-dsh-zh-line",Kn="dsh-chat-zh-line";function Es(e,t){let r=e?.parentElement?.closest?.("[data-shimmer]");if(!r||typeof r.querySelectorAll!="function")return null;let n;try{n=r.querySelectorAll("[data-shimmer-text]")}catch{return null}let o=typeof t=="string"?t.trim():"",a=(e.nodeValue??"").trim();for(let s of n){let i=s.getAttribute?.("data-shimmer-text");if(i===o||i===a)return s}return null}function Rr(e){let t=new Map,r=new Map,n=o=>{if(o)try{typeof o.remove=="function"?o.remove():o.parentNode?.removeChild?.(o)}catch{}};return{showLine(o,a){let s=typeof a=="string"?a.trim():"";if(!s){this.hideLine(o);return}let i=t.get(o);if(i)if(i.isConnected===!1)t.delete(o);else{i.textContent!==s&&(i.textContent=s);return}if(!e||typeof e.createElement!="function"||typeof o?.appendChild!="function")return;let l=e.createElement("span");l.setAttribute(ct,""),l.className=Kn,l.textContent=s,o.appendChild(l),t.set(o,l)},hideLine(o){let a=t.get(o);a!==void 0&&(n(a),t.delete(o))},hideAllLines(){for(let o of t.values())n(o);t.clear()},rows(){return[...t.keys()]},applyText(o,a,s){if(!o||typeof a!="string"||a==="")return;let i=r.get(o),l=typeof s=="string"?s:i?.original;l!==void 0&&r.set(o,{original:l,applied:a});let c=Es(o,l);o.nodeValue=a,c?.setAttribute("data-shimmer-text",a.trim())},forgetText(o){r.delete(o)},rewritten(){return[...r.keys()]},restoreText(o){let a=r.get(o);if(a===void 0)return;r.delete(o);let s=o?.nodeValue;if(a.applied!==null&&s!==a.applied)return;let i=Es(o);try{o.nodeValue=a.original}catch{}i?.setAttribute("data-shimmer-text",a.original.trim())},restoreAllTexts(){for(let o of[...r.keys()])this.restoreText(o)},lineCount(){return t.size},textCount(){return r.size},dispose(){this.hideAllLines(),this.restoreAllTexts()}}}var Ts="[data-variant][data-state]",Cs="[data-context-source], [data-context-summary]",Yc='[data-chat-flow-kind="turn-error"], [data-chat-flow-kind="model-retry"]',Kc=`${Ts}, ${Cs}, ${Yc}`,Vc="[data-disclosure-header]",Gc=["pre","code","kbd","svg","input","textarea","[data-text-interaction-source]","[data-shimmer-decoration]","[data-context-injection-body]","[data-step-process-body]","[data-system-prompt-body]",`[${ct}]`].join(", "),Jc=new Set(["PRE","CODE","KBD","SVG","INPUT","TEXTAREA","SCRIPT","STYLE"]),Xc=["data-preview","data-open","data-expanded"];function Qc(e,t){let r=/^(\s*)([\s\S]*?)(\s*)$/.exec(e);return r?`${r[1]}${t}${r[3]}`:t}function ed(e){let t=new Set,r=[];for(let n of e){let o=typeof n=="string"?n.trim():"";o===""||t.has(o)||(t.add(o),r.push(o))}return r.join(" \xB7 ")}function td(e){return typeof e?.getAttribute!="function"||typeof e.hasAttribute!="function"?!1:e.getAttribute("data-variant")==="think"&&!e.hasAttribute("data-preview")}function Vn(e={}){let t=e.document??(typeof document>"u"?void 0:document),r=e.MutationObserver??(typeof MutationObserver=="function"?MutationObserver:void 0),n=e.getState??we;if(!t||!t.body||typeof r!="function")return()=>{};let o=Rr(t),a=new Map,s=new Set,i=!1,l=!1,c=null,p=!1,u,f=!1,h=Cr({translate:e.translate??(async()=>({translations:[]})),onResult:(y,k,E)=>{if(E&&!s.has(E)){s.add(E);try{console.warn(`chat-toolbox: chat zh translation failed (${E})`)}catch{}}v()},debounceMs:e.debounceMs}),d=y=>{if(typeof y?.querySelector!="function")return y;try{return y.querySelector(Vc)??y}catch{}return y},g=(y,k,E)=>{let S=typeof y=="string"?y.trim():"";if(S==="")return null;let P=Ke(S,k);if(P!==null)return P;let j=Tr(S);if(j!==null){let I=g(j.rest,k,E);return I===null?null:`${j.prefixZh}${I}`}let W=I=>{let q=h.get(I);return q!==void 0?q:(E&&h.enqueue(I),null)},V=Er(S);if(V.length>1){let I=!1,q=V.map($=>{let F=Ke($,k);if(F!==null)return I=!0,F;if(Nt($,k)!=="translate")return $;let J=W($);return J===null?$:(I=!0,J)});return I?q.join(" \xB7 "):null}return Nt(S,k)!=="translate"?null:W(S)},m=(y,k)=>{let E=y?.childNodes;if(!(!E||typeof E[Symbol.iterator]!="function"))for(let S of E){if(!S)continue;if(S.nodeType===3){k.push(S);continue}if(S.nodeType!==1)continue;let P=typeof S.tagName=="string"?S.tagName.toUpperCase():"";if(!Jc.has(P)){if(typeof S.matches=="function")try{if(S.matches(Gc))continue}catch{}m(S,k)}}},w=y=>{if(typeof y?.closest!="function")return y?.parentElement??null;try{let k=y.closest(Ts);if(k)return k;let E=y.closest(Cs);if(E)return E.parentElement??E}catch{}return y.parentElement??null},T=y=>{if(typeof y?.closest=="function")try{let k=y.closest("[data-chat-node-key]");if(k)return k}catch{}return w(y)},N=()=>{if(l)return;let y=n()??{};if(y.enabled===!1||y.ready===!1){o.hideAllLines(),o.restoreAllTexts(),a.clear(),p&&h.cancel(),p=!1;return}let k=!p;p=!0;let E=y.dict??De,S=y.mode==="zh"?"zh":"bilingual",P=y.translator!==!1;if(y.target!==u&&(u=y.target,h.clear()),(k||P&&!f)&&h.reset(),f=P,S==="bilingual"&&o.textCount()>0){o.restoreAllTexts();for(let I of a.values())I.applied=void 0}let j;try{j=t.body.querySelectorAll(Kc)}catch{return}if(!i){i=!0;try{j.length===0&&t.body.querySelector("[data-chat-flow]")&&console.warn("chat-toolbox: chat zh row anchors not found; the guard stays passive")}catch{}}let W=new Map,V=new Set;for(let I of j){if(td(I))continue;let q=T(I);if(!q)continue;let $=[];m(d(I),$);for(let F of $){let J=F.nodeValue??"";if(J.trim()==="")continue;V.add(F);let Z=a.get(F);Z===void 0?(Z={original:J},a.set(F,Z)):Z.applied!==void 0&&J===Z.applied||Z.original!==J&&(Z.original=J,Z.applied=void 0,o.forgetText(F));let ae=Z.applied!==void 0&&J===Z.applied?Z.original:J,se=g(ae,E,P);if(se!==null)if(S==="zh")o.applyText(F,Qc(ae,se),ae),Z.applied=F.nodeValue??void 0;else{let L=W.get(q);L===void 0?W.set(q,[se]):L.push(se)}}}if(S==="zh"){o.hideAllLines();for(let I of o.rewritten())V.has(I)||o.restoreText(I)}else{for(let I of o.rows())W.has(I)||o.hideLine(I);for(let[I,q]of W)o.showLine(I,ed(q))}for(let I of a.keys())I.isConnected===!1&&(a.delete(I),o.restoreText(I))},v=()=>{l||c!==null||(c=setTimeout(()=>{c=null,N()},0))},A=y=>y?.nodeType===1&&typeof y.hasAttribute=="function"&&y.hasAttribute(ct),x=new r(y=>{for(let k of y){if(k?.type==="attributes"){v();return}if(k?.type==="characterData"){let S=k.target,P=S?a.get(S):void 0;if(P?.applied!==void 0&&S.nodeValue===P.applied)continue;v();return}let E=k?.addedNodes?[...k.addedNodes]:[];if(!(E.length>0&&E.every(A))){v();return}}});x.observe(t.body,{childList:!0,subtree:!0,characterData:!0,attributes:!0,attributeFilter:Xc});let R=Jt(N);return N(),()=>{l=!0,R(),x.disconnect(),c!==null&&(clearTimeout(c),c=null),h.dispose(),o.dispose(),a.clear()}}var _e="chat-toolbox",rd=15e3,nd=1e3,od="data-dsh-chat-toolbox-activity-bar";var Rs=Object.freeze({sidebarActivityBar:!0,slashMenuZh:!0,slashZhOverrides:{},chatZh:!0,chatZhMode:"bilingual",chatZhTarget:"zh-CN",chatZhDict:{},chatZhTranslator:void 0});function Gn(e){if(!(e===null||typeof e!="object"))return"ok"in e?e.ok===!0?e.value:void 0:"value"in e?e.value:e}function As(e){if(e===null||typeof e!="object")return null;if("ok"in e&&e.ok===!1){let n=e.error;return{error:String(n?.code??n?.message??"rejected")}}let t=Gn(e);return t===null||typeof t!="object"?null:Object.keys(Rs).some(n=>n in t)?{value:t}:null}function Ns(e){let t=e?.slashZhOverrides,r=e?.chatZhDict,n=e?.chatZhTarget;return{sidebarActivityBar:e?.sidebarActivityBar!==!1,slashMenuZh:e?.slashMenuZh!==!1,slashZhOverrides:t&&typeof t=="object"?t:{},chatZh:e?.chatZh!==!1,chatZhMode:e?.chatZhMode==="zh"?"zh":"bilingual",chatZhTarget:typeof n=="string"&&n.trim()!==""?n.trim():"zh-CN",chatZhTranslator:typeof e?.chatZhTranslator=="boolean"?e.chatZhTranslator:void 0,chatZhDict:r&&typeof r=="object"?r:{}}}function Ls(e,t,r){let n=!1,o=null,a=null,s=!1,i=!1,l=null,c=null,p=h=>{if(typeof r=="function")try{r(h)}catch{}},u=(h,d)=>{try{t(h,d)}catch(g){p({event:"apply-failed",error:String(g?.message??g)});try{console.warn(`chat-toolbox: applying ui options failed: ${g?.message??g}`)}catch{}}},f=async()=>{if(n)return;let h=a??{...Rs};try{let m=As(await e.uiOptions({},void 0));m?.value!==void 0?(h=Ns(m.value),a=h,s=!0,c!==null&&(c=null,p({event:"ui-options",ok:!0}))):m?.error!==void 0&&c!==m.error&&(c=m.error,p({event:"ui-options",ok:!1,error:m.error}))}catch(m){let w=String(m?.code??m?.message??m);c!==w&&(c=w,p({event:"ui-options",ok:!1,error:w}))}let d=h===a,g=JSON.stringify(h);(g!==o||d&&!i)&&(o=g,p({event:"ui-options-apply",bytes:g.length}),u(h,d),d&&(i=!0)),n||(l=setTimeout(f,s?rd:nd))};return f(),()=>{n=!0,l!==null&&clearTimeout(l)}}var ad=["remote","slots","locale","sessions","workspaces","uiWorkspace","conversation"];async function sd(e){let t=await e.remote.$mount(wo),r=e.inject(["remote.chatToolbox","remote.promptEnhancer","slots","locale","sessions","workspaces","uiWorkspace","conversation"],n=>{n.effect(()=>n.locale.register(_e,{zh:{...Gr,...Ya},en:{...Jr,...Ka}}),"chat-toolbox: dictionaries"),n.effect(()=>Fn(),"chat-toolbox: stylesheet"),Za(n,n.remote.promptEnhancer);let o=[],a=c=>{for(let u of o.splice(0))try{u()}catch{}if(!c||typeof document>"u"||!document.head)return;o=[En(),Tn(),Cn(),Rn()];let p=document.createElement("style");p.setAttribute(od,""),p.textContent=Tt,document.head.appendChild(p),o.push(()=>{p.remove()})};n.inject(["contextMenus"],c=>{c.effect(()=>In(n.slots),"chat-toolbox: panel menu icon"),c.effect(()=>Dn({contextMenus:c.contextMenus,t:n.locale.bind(_e)}),"chat-toolbox: panel context menu")}),n.effect(()=>kr(),"chat-toolbox: slash-menu zh guard"),n.effect(()=>Vn({translate:(c,p)=>n.remote.chatToolbox.translateChat({texts:c},p)}),"chat-toolbox: chat zh guard"),n.effect(()=>{let c=!1;return(async()=>{try{let p=await n.remote.chatToolbox.scanSlash({},void 0),u=Gn(p)?.overrides;!c&&u&&typeof u=="object"&&Ce(xe().enabled,Me(u))}catch{}})(),()=>{c=!0}},"chat-toolbox: slash dictionary restore");let s=(c,p=!0)=>{if(p)try{Ie({ready:!0,enabled:c.chatZh!==!1,mode:c.chatZhMode,target:c.chatZhTarget,translator:c.chatZhTranslator,dict:an(c.chatZhDict??{})})}catch(u){console.warn(`chat-toolbox: chat zh state failed: ${u?.message??u}`)}try{let u=Object.keys(c.slashZhOverrides).length>0?Me(c.slashZhOverrides):xe().dict;Ce(c.slashMenuZh!==!1,u)}catch(u){console.warn(`chat-toolbox: slash zh state failed: ${u?.message??u}`)}a(c.sidebarActivityBar!==!1)};n.effect(()=>Ls({uiOptions:(c,p)=>n.remote.chatToolbox.uiOptions(c,p)},s,c=>{n.remote.chatToolbox.translateChat({texts:[`probe:${JSON.stringify(c)}`]},void 0).catch?.(()=>{})}),"chat-toolbox: ui options tracker"),n.effect(()=>()=>{for(let c of o.splice(0))try{c()}catch{}},"chat-toolbox: activity bar disposal");let i=To({remote:{recall:(c,p)=>n.remote.chatToolbox.recall(c,p),finalizeArchive:(c,p)=>n.remote.chatToolbox.finalizeArchive(c,p),undoRecall:(c,p)=>n.remote.chatToolbox.undoRecall(c,p),archiveChild:(c,p)=>n.remote.chatToolbox.archiveChild(c,p)},sessions:n.sessions,workspaces:n.workspaces,uiWorkspace:n.uiWorkspace,conversation:n.conversation});n.effect(()=>()=>{i.dispose()},"chat-toolbox: controller lifecycle"),n.inject(["configForms"],c=>{let p=null;try{p=c.configForms.get("chat-toolbox")??null}catch(u){console.warn(`chat-toolbox: settings page unavailable: ${u?.message??u}`)}if(p){c.effect(()=>(Xt(u=>p.mutate([{op:"set",path:["chatZh"],value:u?.chatZh!==!1},{op:"set",path:["chatZhMode"],value:u?.chatZhMode==="zh"?"zh":"bilingual"}])),()=>Xt(null)),"chat-toolbox: chat zh config writer"),c.effect(()=>{let u="",f=()=>{let d;try{let w=p.getSnapshot();if(w?.value===void 0||w?.value===null||typeof w.value!="object")return;d=nr(w.value)}catch{return}let g=`${d.enabled}|${d.mode}|${d.target}`;if(g===u)return;u=g;let m=we();m.ready!==!1&&d.enabled===m.enabled&&d.mode===m.mode&&d.target===m.target||Ie({ready:!0,enabled:d.enabled,mode:d.mode,target:wt(d.target)??"zh-CN"})},h=()=>{};try{let d=p.subscribe(f);typeof d=="function"&&(h=d)}catch{}return f(),()=>{try{h()}catch{}}},"chat-toolbox: chat zh config sync"),c.effect(()=>Zn(p),"chat-toolbox: launcher pin persistence");try{Ga(n,p)}catch(u){console.warn(`chat-toolbox: settings page unavailable: ${u?.message??u}`)}}});let l={recallStore:i.store,onRecallMessage:i.recallMessage,onRecallPending:i.recallPending,onRecallLatest:i.recallLatest,onUndo:i.undoRecall,onReplaceDraft:i.replaceDraftFromToast,onDismiss:i.dismissToast};n.slots.inject("conversation.chat.node",()=>{let c=[];try{c.push(n.slots.register({name:"conversation.chat.node",key:"user",priority:-10,locale:_e,children:{"conversation.chat.user.before":{kind:"chain",scope:"session"}},inject:()=>({...l,ownsBeforeSlot:!0})},Ct))}catch{c.push(n.slots.register({name:"conversation.chat.node",key:"user",priority:-10,locale:_e,inject:()=>({...l,ownsBeforeSlot:!1,renderSlotChain:()=>null})},Ct))}return c.push(n.slots.register({name:"conversation.chat.node",key:"steering",priority:-10,locale:_e,inject:()=>({...l,ownsBeforeSlot:!1,renderSlotChain:()=>null})},Ct)),()=>{for(let p=c.length-1;p>=0;p-=1)c[p]()}}),n.slots.inject("conversation.input.dock",()=>n.slots.register({name:"conversation.input.dock",id:"chat-toolbox-pending-steering",order:15,locale:_e,inject:()=>l},yn)),n.slots.inject("conversation.session.header.utilities",()=>n.slots.register({name:"conversation.session.header.utilities",id:"chat-toolbox-latest",order:40,locale:_e,inject:()=>l},xn)),n.slots.inject("conversation.session.header.utilities",()=>n.slots.register({name:"conversation.session.header.utilities",id:"chat-toolbox-chat-zh",order:45,locale:_e,inject:()=>({})},wn)),n.slots.inject("shell.overlay",()=>n.slots.register({name:"shell.overlay",id:"chat-toolbox-toast",order:20,locale:_e,inject:()=>l},kn))});try{await r}catch(n){throw await r.dispose(),await t(),n}return async()=>{await r.dispose(),await t()}}

return module.exports;}});
