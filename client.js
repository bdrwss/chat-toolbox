window.__ModuleLoader__.load({id:'@local/chat-toolbox',factory:require=>{var module={exports:{}};var exports=module.exports;var $r=Object.create;var ze=Object.defineProperty;var Zr=Object.getOwnPropertyDescriptor;var Dr=Object.getOwnPropertyNames;var Pr=Object.getPrototypeOf,zr=Object.prototype.hasOwnProperty;var Br=(e,t)=>{for(var r in t)ze(e,r,{get:t[r],enumerable:!0})},Rn=(e,t,r,n)=>{if(t&&typeof t=="object"||typeof t=="function")for(let o of Dr(t))!zr.call(e,o)&&o!==r&&ze(e,o,{get:()=>t[o],enumerable:!(n=Zr(t,o))||n.enumerable});return e};var W=(e,t,r)=>(r=e!=null?$r(Pr(e)):{},Rn(t||!e||!e.__esModule?ze(r,"default",{value:e,enumerable:!0}):r,e)),Ur=e=>Rn(ze({},"__esModule",{value:!0}),e);var Vs={};Br(Vs,{CHAT_ZH_DEFAULTS:()=>oe,CHAT_ZH_MAX_TEXT:()=>wn,CHAT_ZH_SETTINGS_KEYS:()=>Xn,CHAT_ZH_STYLES:()=>bt,ChatZhSection:()=>Qe,ChatZhToggleButton:()=>Qt,HeaderQuickRecallButton:()=>Jt,MESSAGE_RECALL_STYLES:()=>rt,PANEL_MENU_ATTR:()=>ke,PANEL_MENU_KIND:()=>ln,PANEL_MENU_STYLES:()=>cn,PANEL_PINS_FIELD:()=>gt,PANEL_UNPIN_ICON_KEY:()=>mt,PanelUnpinIcon:()=>dn,PendingSteeringDock:()=>Xt,RecallToastOverlay:()=>tn,RecallableUserNodeView:()=>$e,SIDEBAR_ACTIVITY_BAR_STYLES:()=>je,SLASH_ZH_DEFAULTS:()=>we,ZH_LINE_ATTR:()=>Ae,ZH_LINE_CLASS:()=>kn,addChatZhRefreshHook:()=>We,apply:()=>Ys,buildToastCopy:()=>en,chatZhConfigOf:()=>Je,chatZhSettingsEn:()=>Xe,chatZhSettingsZh:()=>Ge,classifyChatText:()=>Pe,classifySpans:()=>De,createChatZhQueue:()=>wt,createChatZhRenderer:()=>St,en:()=>Nt,getChatZhLive:()=>X,getSlashLive:()=>F,inject:()=>Ks,isBuiltinCommand:()=>he,lookupChatZh:()=>me,mergeChatZhDict:()=>Dt,mergeSlashDict:()=>re,mountActivityBarTitles:()=>on,mountChatZhGuard:()=>En,mountFootActionTooltipPlacement:()=>sn,mountPanelContextMenu:()=>fn,mountPanelPins:()=>yn,mountPinnedNavWheelGuard:()=>rn,mountSidebarSnapGuard:()=>nn,mountSlashZhGuard:()=>yt,mountStylesheet:()=>xn,nextChatZhState:()=>Ve,normalizeUiOptions:()=>Mr,panelMenuTargetOf:()=>pt,panelPinList:()=>Ze,panelRowOf:()=>Ee,readPanelPins:()=>ft,registerPanelMenuIcons:()=>un,remoteValueOf:()=>An,setChatZhConfigWriter:()=>Ke,setChatZhLive:()=>se,setSlashLive:()=>G,skipReason:()=>Sn,splitChatSegments:()=>xt,stripErrorPrefix:()=>vt,subscribeChatZh:()=>Fe,translateDescription:()=>_e,translationErrorCode:()=>Tn,uiOptionsAnswerOf:()=>Ir,unpinControlOf:()=>ve,writeChatZhConfig:()=>Ye,writePanelPins:()=>bn,zh:()=>Lt});module.exports=Ur(Vs);var g=require("zod");function Nn(e,t){return new Et(e,t)}var Et=class{constructor(t,r){this.spec=t,this.zod=r}get package(){return this.spec.package}get descriptors(){return this.resolve().descriptors}get methods(){return this.resolve().methods}resolve(){if(this.index!==void 0)return this.index;let t=this.zod,r=[],n=Object.create(null);for(let[o,s]of Object.entries(this.spec.methods)){let c=o.indexOf("/"),a=o.slice(0,c),d=o.slice(c+1),l=s.parameters.map(m=>({...m,wire:m.wire??m.name})),u={...s,id:`${this.spec.package}#${o}`,namespace:a,method:d,parameters:l,result:s.result.description===void 0?s.result:new Ct(s.result)};if(s.invocation.kind==="direct"){let m=[],b=Object.assign(u,{input(h){let i=h?.strict===!0;return m[i?1:0]??=new At(l,i,t)},invoke(h,i,y){let f=l.map(R=>i[R.wire]);s.cancellation!==void 0&&f.push(y);let S=Reflect.get(h,a);return Reflect.get(S,d).apply(S,f)}});n[o]=b}r.push(u)}return this.index={descriptors:r,methods:n}}};function Ln(e){return e.source==="json"&&e.acceptsUndefined===!0}var At=class{constructor(t,r,n){this.parameters=t,this.strict=r,this.zod=n}codec(t){return this.strict?t.strictCodec:t.codec}create=()=>this.schema??=this.zod.strictObject(Object.fromEntries(this.parameters.map(t=>{let r=this.codec(t).create();return[t.wire,Ln(t)?r.optional():r.nonoptional()]})));get jsonSchema(){return this.project().jsonSchema}get jsonSchemaError(){return this.project().jsonSchemaError}project(){if(this.projection!==void 0)return this.projection;let t=this.parameters.find(r=>this.codec(r).jsonSchema===void 0);return t!==void 0?this.projection={jsonSchemaError:this.codec(t).jsonSchemaError??`No JSON Schema for parameter ${t.wire}`}:this.projection={jsonSchema:{type:"object",properties:Object.fromEntries(this.parameters.map(r=>[r.wire,{...this.codec(r).jsonSchema,...r.description===void 0?{}:{description:r.description}}])),required:this.parameters.filter(r=>!Ln(r)).map(r=>r.wire),additionalProperties:!1}}}},Ct=class{constructor(t){this.spec=t}get mode(){return this.spec.mode}get typeSymbol(){return this.spec.typeSymbol}get create(){return this.spec.create}get decode(){return this.spec.decode}get encode(){return this.spec.encode}get description(){return this.spec.description}get jsonSchemaError(){return this.spec.jsonSchemaError}get jsonSchema(){return this.projection===void 0&&(this.projection={value:this.spec.jsonSchema===void 0?void 0:{...this.spec.jsonSchema,description:this.spec.description}}),this.projection.value}};var Z="@local/chat-toolbox",Hr,qr,Fr,Wr,Kr,Yr,Vr,Gr,Xr,Jr,Zn=()=>({sessionId:g.z.string().min(1),targetSeq:g.z.number().int().min(0).optional(),itemId:g.z.string().min(1).optional(),latest:g.z.boolean().optional()}),Qr=()=>Hr??=g.z.object(Zn()),eo=()=>qr??=g.z.strictObject(Zn()),to=()=>Fr??=g.z.object({mode:g.z.enum(["pending","replaced"]),originalSessionId:g.z.string().min(1),newSessionId:g.z.string().min(1).optional(),strategy:g.z.enum(["pending","fresh-blank","fork"]),boundarySeq:g.z.number().int().min(0).nullable().optional(),recalledText:g.z.string(),attachmentCount:g.z.number().int().min(0),recalledAttachments:g.z.array(g.z.object({type:g.z.enum(["image","file"]),mediaType:g.z.string().optional(),data:g.z.string().optional(),name:g.z.string().optional(),error:g.z.boolean().optional()})).optional(),hadToolCalls:g.z.boolean(),removedMessageCount:g.z.number().int().min(1),wasPinned:g.z.boolean().optional(),workspaceId:g.z.string().min(1).optional()}),Dn=()=>({sessionId:g.z.string().min(1)}),_n=()=>Wr??=g.z.object(Dn()),On=()=>Kr??=g.z.strictObject(Dn()),In=()=>Yr??=g.z.object({archived:g.z.boolean()}),Pn=()=>({originalSessionId:g.z.string().min(1),newSessionId:g.z.string().min(1),restorePinned:g.z.boolean().optional()}),no=()=>Vr??=g.z.object(Pn()),ro=()=>Gr??=g.z.strictObject(Pn()),oo=()=>Xr??=g.z.object({restored:g.z.boolean()}),so=()=>Jr??=g.z.object({sidebarActivityBar:g.z.boolean(),slashMenuZh:g.z.boolean(),slashZhOverrides:g.z.record(g.z.string(),g.z.string()),chatZh:g.z.boolean().optional(),chatZhMode:g.z.enum(["bilingual","zh"]).optional(),chatZhTarget:g.z.string().optional(),chatZhDict:g.z.record(g.z.string(),g.z.string()).optional()}),Mn=e=>({type:"object",properties:{sessionId:{type:"string",minLength:1},targetSeq:{type:"integer",minimum:0},itemId:{type:"string",minLength:1},latest:{type:"boolean"}},required:["sessionId"],additionalProperties:e}),ao={type:"object",properties:{mode:{type:"string",enum:["pending","replaced"]},originalSessionId:{type:"string",minLength:1},newSessionId:{type:"string",minLength:1},strategy:{type:"string",enum:["pending","fresh-blank","fork"]},boundarySeq:{type:["integer","null"],minimum:0},recalledText:{type:"string"},attachmentCount:{type:"integer",minimum:0},recalledAttachments:{type:"array",items:{type:"object",properties:{type:{type:"string",enum:["image","file"]},mediaType:{type:"string"},data:{type:"string"},name:{type:"string"},error:{type:"boolean"}},required:["type"],additionalProperties:!0}},hadToolCalls:{type:"boolean"},removedMessageCount:{type:"integer",minimum:1},wasPinned:{type:"boolean"},workspaceId:{type:"string",minLength:1}},required:["mode","originalSessionId","strategy","recalledText","attachmentCount","hadToolCalls","removedMessageCount"],additionalProperties:!0},Be=e=>({type:"object",properties:{sessionId:{type:"string",minLength:1}},required:["sessionId"],additionalProperties:e}),jn={type:"object",properties:{archived:{type:"boolean"}},required:["archived"],additionalProperties:!0},$n=e=>({type:"object",properties:{originalSessionId:{type:"string",minLength:1},newSessionId:{type:"string",minLength:1},restorePinned:{type:"boolean"}},required:["originalSessionId","newSessionId"],additionalProperties:e}),io={type:"object",properties:{restored:{type:"boolean"}},required:["restored"],additionalProperties:!0},lo={type:"object",properties:{sidebarActivityBar:{type:"boolean"},slashMenuZh:{type:"boolean"},slashZhOverrides:{type:"object",additionalProperties:{type:"string"}},chatZh:{type:"boolean"},chatZhMode:{type:"string",enum:["bilingual","zh"]},chatZhTarget:{type:"string"},chatZhDict:{type:"object",additionalProperties:{type:"string"}}},required:["sidebarActivityBar","slashMenuZh","slashZhOverrides"],additionalProperties:!0},zn=()=>({source:g.z.enum(["command","skill"]),name:g.z.string(),description:g.z.string()}),Bn={type:"object",properties:{source:{type:"string",enum:["command","skill"]},name:{type:"string"},description:{type:"string"}},required:["source","name","description"],additionalProperties:!0},co,uo,ho,po,mo,fo,go,bo,yo=()=>co??=g.z.object({sessionId:g.z.string().optional()}),xo=()=>uo??=g.z.object({rows:g.z.array(g.z.object(zn())),overrides:g.z.record(g.z.string(),g.z.string())}),vo=()=>ho??=g.z.object({items:g.z.array(g.z.object(zn()))}),wo=()=>po??=g.z.object({translations:g.z.array(g.z.object({source:g.z.enum(["command","skill"]),name:g.z.string(),zh:g.z.string()})),skipped:g.z.number().int().min(0)}),So=()=>({text:g.z.string(),zh:g.z.string().nullable(),error:g.z.enum(["timeout","unavailable","failed"]).optional()}),To=()=>mo??=g.z.object({texts:g.z.array(g.z.string()),target:g.z.string().min(1).optional()}),ko=()=>fo??=g.z.object({translations:g.z.array(g.z.object(So())),skipped:g.z.number().int().min(0)}),Eo=()=>go??=g.z.object({entries:g.z.record(g.z.string(),g.z.string())}),Ao=()=>bo??=g.z.object({overrides:g.z.record(g.z.string(),g.z.string())}),Co={type:"object",properties:{sessionId:{type:"string"}},additionalProperties:!0},Ro={type:"object",properties:{rows:{type:"array",items:Bn},overrides:{type:"object",additionalProperties:{type:"string"}}},required:["rows","overrides"],additionalProperties:!0},Lo={type:"object",properties:{items:{type:"array",items:Bn}},required:["items"],additionalProperties:!0},No={type:"object",properties:{translations:{type:"array",items:{type:"object",properties:{source:{type:"string",enum:["command","skill"]},name:{type:"string"},zh:{type:"string"}},required:["source","name","zh"],additionalProperties:!0}},skipped:{type:"integer",minimum:0}},required:["translations","skipped"],additionalProperties:!0},_o={type:"object",properties:{texts:{type:"array",items:{type:"string"}},target:{type:"string",minLength:1}},required:["texts"],additionalProperties:!0},Oo={type:"object",properties:{translations:{type:"array",items:{type:"object",properties:{text:{type:"string"},zh:{type:["string","null"]},error:{type:"string",enum:["timeout","unavailable","failed"]}},required:["text","zh"],additionalProperties:!0}},skipped:{type:"integer",minimum:0}},required:["translations","skipped"],additionalProperties:!0},Io={type:"object",properties:{entries:{type:"object",additionalProperties:{type:"string"}}},required:["entries"],additionalProperties:!0},Mo={type:"object",properties:{overrides:{type:"object",additionalProperties:{type:"string"}}},required:["overrides"],additionalProperties:!0},jo=Nn({package:Z,methods:{"chatToolbox/recall":{service:"chatToolbox",description:"Recall a pending inbox message in place or replace a session from before a sent user message.",invocation:{kind:"direct"},parameters:[{name:"request",wire:"request",description:"Target session identity and message selector (targetSeq, itemId, or latest).",source:"json",codec:{mode:"strict",typeSymbol:`${Z}#RecallRequest`,create:Qr,jsonSchema:Mn(!0)},strictCodec:{mode:"strict",typeSymbol:`${Z}#RecallRequest`,create:eo,jsonSchema:Mn(!1)}}],cancellation:{parameter:"signal"},result:{mode:"strict",typeSymbol:`${Z}#RecallResult`,create:to,description:"Outcome of recalling the targeted message, including replacement session id and recalled text.",jsonSchema:ao},sourceLocation:{file:"index.js",line:100,column:3}},"chatToolbox/finalizeArchive":{service:"chatToolbox",description:"Archive the original session after the client has switched to the recalled replacement session.",invocation:{kind:"direct"},parameters:[{name:"request",wire:"request",description:"Original session identity to archive.",source:"json",codec:{mode:"strict",typeSymbol:`${Z}#ArchiveSessionRequest`,create:_n,jsonSchema:Be(!0)},strictCodec:{mode:"strict",typeSymbol:`${Z}#ArchiveSessionRequest`,create:On,jsonSchema:Be(!1)}}],cancellation:{parameter:"signal"},result:{mode:"strict",typeSymbol:`${Z}#ArchiveSessionResult`,create:In,description:"Archive confirmation.",jsonSchema:jn},sourceLocation:{file:"index.js",line:115,column:3}},"chatToolbox/undoRecall":{service:"chatToolbox",description:"Unarchive the original session and restore its pinned state when undoing a recall.",invocation:{kind:"direct"},parameters:[{name:"request",wire:"request",description:"Original and replacement session identities plus optional pin restoration.",source:"json",codec:{mode:"strict",typeSymbol:`${Z}#UndoRecallRequest`,create:no,jsonSchema:$n(!0)},strictCodec:{mode:"strict",typeSymbol:`${Z}#UndoRecallRequest`,create:ro,jsonSchema:$n(!1)}}],cancellation:{parameter:"signal"},result:{mode:"strict",typeSymbol:`${Z}#UndoRecallResult`,create:oo,description:"Restoration confirmation.",jsonSchema:io},sourceLocation:{file:"index.js",line:125,column:3}},"chatToolbox/archiveChild":{service:"chatToolbox",description:"Archive the temporary replacement session after the client has navigated back to the restored original session.",invocation:{kind:"direct"},parameters:[{name:"request",wire:"request",description:"Temporary replacement session identity to archive.",source:"json",codec:{mode:"strict",typeSymbol:`${Z}#ArchiveSessionRequest`,create:_n,jsonSchema:Be(!0)},strictCodec:{mode:"strict",typeSymbol:`${Z}#ArchiveSessionRequest`,create:On,jsonSchema:Be(!1)}}],cancellation:{parameter:"signal"},result:{mode:"strict",typeSymbol:`${Z}#ArchiveSessionResult`,create:In,description:"Archive confirmation.",jsonSchema:jn},sourceLocation:{file:"index.js",line:135,column:3}},"chatToolbox/uiOptions":{service:"chatToolbox",description:"Read the live UI feature toggles derived from the plugin configuration.",invocation:{kind:"direct"},parameters:[],cancellation:{parameter:"signal"},result:{mode:"strict",typeSymbol:`${Z}#UiOptionsResult`,create:so,description:"Feature toggles controlling optional client UI (sidebar activity bar, slash-menu Chinese descriptions) plus user description overrides.",jsonSchema:lo},sourceLocation:{file:"index.js",line:145,column:3}},"chatToolbox/scanSlash":{service:"chatToolbox",description:"List every slash-menu row (commands + skills) for a session with its source description.",invocation:{kind:"direct"},parameters:[{name:"request",wire:"request",description:"Optional session whose command catalog and skill catalog to scan.",source:"json",codec:{mode:"strict",typeSymbol:`${Z}#ScanSlashRequest`,create:yo,jsonSchema:Co}}],cancellation:{parameter:"signal"},result:{mode:"strict",typeSymbol:`${Z}#ScanSlashResult`,create:xo,description:"All slash-menu rows with source group, name, and source description.",jsonSchema:Ro},sourceLocation:{file:"index.js",line:150,column:3}},"chatToolbox/translateSlash":{service:"chatToolbox",description:"Machine-translate untranslated slash descriptions to Simplified Chinese via the translator service.",invocation:{kind:"direct"},parameters:[{name:"request",wire:"request",description:"The untranslated rows to translate.",source:"json",codec:{mode:"strict",typeSymbol:`${Z}#TranslateSlashRequest`,create:vo,jsonSchema:Lo}}],cancellation:{parameter:"signal"},result:{mode:"strict",typeSymbol:`${Z}#TranslateSlashResult`,create:wo,description:"Chinese translations keyed by source group and name.",jsonSchema:No},sourceLocation:{file:"index.js",line:155,column:3}},"chatToolbox/translateChat":{service:"chatToolbox",description:"Machine-translate conversation row fragments to Simplified Chinese via the translator service, one result per fragment.",invocation:{kind:"direct"},parameters:[{name:"request",wire:"request",description:"Conversation fragments to translate plus an optional target language tag.",source:"json",codec:{mode:"strict",typeSymbol:`${Z}#TranslateChatRequest`,create:To,jsonSchema:_o}}],cancellation:{parameter:"signal"},result:{mode:"strict",typeSymbol:`${Z}#TranslateChatResult`,create:ko,description:"Per-fragment Chinese translations (zh: null with an error code when one fragment failed) plus the skipped count.",jsonSchema:Oo},sourceLocation:{file:"index.js",line:845,column:3}},"chatToolbox/saveSlashOverrides":{service:"chatToolbox",description:"Merge description overrides into the user slash-zh.json dictionary and return the merged map.",invocation:{kind:"direct"},parameters:[{name:"request",wire:"request",description:"Dictionary entries (name or source:name to Chinese text) to merge and persist.",source:"json",codec:{mode:"strict",typeSymbol:`${Z}#SaveSlashOverridesRequest`,create:Eo,jsonSchema:Io}}],cancellation:{parameter:"signal"},result:{mode:"strict",typeSymbol:`${Z}#SaveSlashOverridesResult`,create:Ao,description:"The merged override dictionary after persisting.",jsonSchema:Mo},sourceLocation:{file:"index.js",line:160,column:3}}}},g.z),Un=jo;function Hn(e,t,r={}){let n=r.timeoutMs??6e3,o=r.nudgeMs??250,s=()=>!!e?.list?.getSnapshot?.()?.byId?.[t];return s()?Promise.resolve(!0):typeof e?.list?.subscribe!="function"?Promise.resolve(!1):new Promise(c=>{let a=!1,d=()=>{},l=null,u=null,m=b=>{a||(a=!0,l!==null&&clearTimeout(l),u!==null&&clearTimeout(u),d(),c(b))};if(d=e.list.subscribe(()=>{s()&&m(!0)}),s()){m(!0);return}typeof e.refresh=="function"&&(u=setTimeout(()=>{a||s()||Promise.resolve(e.refresh()).then(()=>{s()&&m(!0)},()=>{})},o)),l=setTimeout(()=>{m(s())},n)})}function $o(e,t,r=3e3){let n=()=>{let o=e?.list?.getSnapshot?.()?.archivedSessionIds;return!Array.isArray(o)||!o.includes(t)};return n()||typeof e?.list?.subscribe!="function"?Promise.resolve(!0):new Promise(o=>{let s=!1,c=()=>{},a=setTimeout(()=>{s||(s=!0,c(),o(n()))},r);c=e.list.subscribe(()=>{n()&&!s&&(s=!0,clearTimeout(a),c(),o(!0))}),n()&&!s&&(s=!0,clearTimeout(a),c(),o(!0))})}function Zo(e){if(typeof e?.focus=="function"){try{e.focus()}catch{}typeof requestAnimationFrame=="function"?requestAnimationFrame(()=>{requestAnimationFrame(()=>{try{e.focus()}catch{}})}):setTimeout(()=>{try{e.focus()}catch{}},0)}}function Do(e,t,r){try{let n=e?.scope?.(r);if(!n||!t?.input?.for)return{text:"",attachmentCount:0,hasContent:!1};let s=t.input.for(n)?.state?.getSnapshot?.();if(!s)return{text:"",attachmentCount:0,hasContent:!1};let c=typeof s.draft=="string"?s.draft:"",a=Array.isArray(s.attachmentIds)?s.attachmentIds.length:0,d=c.trim()!==""||a>0;return{text:c,attachmentCount:a,hasContent:d}}catch{return{text:"",attachmentCount:0,hasContent:!1}}}var Po=new Set(["image/png","image/jpeg","image/webp","image/gif"]);function zo(e){let t=atob(e),r=new Uint8Array(t.length);for(let n=0;n<t.length;n+=1)r[n]=t.charCodeAt(n);return r}function Bo(e){let t=Array.isArray(e)?e:[],r=[];for(let n of t)if(!(!n||n.error||typeof n.data!="string"))try{let o=zo(n.data);if(n.type==="image"){let s=Po.has(n.mediaType)?n.mediaType:"image/png",c=s.split("/")[1]==="jpeg"?"jpg":s.split("/")[1];r.push(new File([o],n.name||`image.${c}`,{type:s}))}else r.push(new File([o],n.name||"file",{type:""}))}catch{}return r}function Fn(e){return Array.isArray(e)?e.filter(t=>t&&!t.error&&typeof t.data=="string").length:0}function Uo(e,t,r,n,o){let s=Bo(o);if(s.length===0||!n||typeof n.addAttachments!="function"||typeof t?.createDrafts!="function")return 0;try{let c=e?.binding?.(r)?.session?.getSnapshot?.()?.subagent===null,a=t.createDrafts(r,s,c),d=a.map(l=>l.id);if(n.addAttachments(d))return d.length;t.releaseDraftAttachments?.(a)}catch{}return 0}function Rt(e,t,r,n,o={}){let{force:s=!1,preservedOriginalDraft:c="",preservedAttachmentCount:a=0,recalledAttachments:d=[]}=o,l=Fn(d)>0,u=typeof n=="string"&&n!=="",m=typeof c=="string"&&c.trim()!=="",b=m||a>0;try{let h=e?.scope?.(r),i=h&&t?.input?.for?t.input.for(h):null,y=e?.binding?.(r);if(!s&&b){if(m)if(i&&typeof i.setDraft=="function"){let f=i.state?.getSnapshot?.();(!f||f.draft===""&&(f.attachmentIds?.length??0)===0)&&i.setDraft(c)}else y&&typeof t?.input?.requestDraftInitialization=="function"&&t.input.requestDraftInitialization(y,{prompt:c,whenDraftExists:"keep"});return u||l?"preserved":"empty"}if(!u&&!l)return"empty";if(i&&typeof i.setDraft=="function"){let f=i.state?.getSnapshot?.(),S=f&&(typeof f.draft=="string"&&f.draft.trim()!==""||Array.isArray(f.attachmentIds)&&f.attachmentIds.length>0);if(!s&&S)return"preserved";if(s&&Array.isArray(f?.attachmentIds)&&typeof i.removeAttachment=="function")for(let R of f.attachmentIds)i.removeAttachment(R)&&t?.releaseDraftAttachment?.(R);i.setDraft(u?n:"");let C=Uo(e,t,r,i,d);return o.report&&typeof o.report=="object"&&(o.report.restoredAttachmentCount=C),Zo(i),"filled"}if(y&&typeof t?.input?.requestDraftInitialization=="function"){let f=t.input.requestDraftInitialization(y,{prompt:n,whenDraftExists:s?"replace":"keep"});if(f==="applied")return"filled";if(f==="preserved")return"preserved"}return"unavailable"}catch{return"unavailable"}}function qn(e,t,r){let n=e?.attachmentCount??0;return Array.isArray(e?.recalledAttachments)?t==="filled"?Math.max(0,n-(r?.restoredAttachmentCount??0)):t==="preserved"?Math.max(0,n-Fn(e.recalledAttachments)):n:n}function Ue(e){switch(typeof e?.code=="string"?e.code:""){case"chatToolbox/busy":return"error.busy";case"chatToolbox/forbidden":return"error.forbidden";case"chatToolbox/subagent-unsupported":return"error.subagentUnsupported";case"chatToolbox/target-not-found":case"chatToolbox/not-found":return"error.targetNotFound";case"chatToolbox/invalid-target":return"error.invalidTarget";case"chatToolbox/undo-failed":return"error.undoFailed";default:return"error.failed"}}function Wn({remote:e,sessions:t,workspaces:r,uiWorkspace:n,conversation:o}){let s=0,c=null,a=new Set,d={busySessionId:null,busyTargetKey:null,undoing:!1,toast:null,pendingUndo:null},l=()=>{for(let p of[...a])try{p()}catch{}},u=p=>{d={...d,...p},l()},m=()=>{if(c!==null){let p=c;c=null;try{p()}catch{}}},b=()=>{m(),!(d.pendingUndo===null&&!d.toast?.canUndo)&&u({pendingUndo:null,toast:d.toast?{...d.toast,canUndo:!1}:null})},h=(p,k=null)=>{m();let x=[],v=t?.binding?.(p),L=typeof k=="number"&&Number.isSafeInteger(k)?k:-1;if(v?.session?.subscribe){let w=!!v.session.getSnapshot?.()?.running,T=v.session.getSnapshot?.()?.pendingSubmissions?.length??0;x.push(v.session.subscribe(()=>{let E=v.session.getSnapshot?.();E&&(!w&&E.running||(E.pendingSubmissions?.length??0)>T)&&b()}))}v?.eventSource?.subscribe&&x.push(v.eventSource.subscribe(()=>{let w=v.eventSource.getSnapshot?.()?.change;if(w?.kind!=="append")return;w.entries?.some(E=>{let N=E?.event;return!(!N||N.type!=="user/message"||N.surfaceOp==="replace"||N.data?.source?.kind!=="user"||typeof N.seq=="number"&&N.seq<=L)})&&b()})),x.length>0&&(c=()=>{for(let w of x)w()})},i=p=>{s+=1,u({toast:{id:s,...p}})},y=()=>{d.undoing||(m(),u({toast:null,pendingUndo:null}))},f=()=>{let p=d.toast,k=Array.isArray(p?.pendingAttachments)?p.pendingAttachments:[];if(!p||!p.pendingDraftText&&k.length===0||!p.targetSessionId)return;if(!t?.scope?.(p.targetSessionId)&&t?.list?.getSnapshot?.()?.byId?.[p.targetSessionId])try{n.openSession(p.targetSessionId)}catch{}let x=Rt(t,o,p.targetSessionId,p.pendingDraftText,{force:!0,recalledAttachments:k});u(x==="filled"?{toast:{...p,draftStatus:"filled",pendingDraftText:"",pendingAttachments:[]}}:{toast:{...p,pendingDraftText:"",pendingAttachments:[]}})},S=async(p,k,x)=>{if(!p||d.busySessionId!==null||d.undoing)return!1;let v=Do(t,o,p);u({busySessionId:p,busyTargetKey:x});try{let L=await e.recall({sessionId:p,...k});if(!L?.ok)return i({tone:"error",kind:"error",errorKey:Ue(L?.error),canUndo:!1,durationMs:2e3}),!1;let w=L.value;if(w.mode==="pending"){m();let ne={},ue=Rt(t,o,p,w.recalledText,{force:!1,recalledAttachments:w.recalledAttachments,report:ne});return i({tone:"success",kind:"pending-recalled",targetSessionId:p,recalledText:w.recalledText,draftStatus:ue,pendingDraftText:ue==="preserved"?w.recalledText:"",pendingAttachments:ue==="preserved"?w.recalledAttachments??[]:[],attachmentCount:qn(w,ue,ne),hadToolCalls:!1,removedMessageCount:w.removedMessageCount??1,archiveWarning:!1,canUndo:!1,durationMs:2e3}),u({pendingUndo:null}),!0}let T=w.newSessionId;if(!T)return i({tone:"error",kind:"error",errorKey:"error.failed",canUndo:!1,durationMs:2e3}),!1;if(!await Hn(t,T))return i({tone:"error",kind:"error",errorKey:"error.sessionUnavailable",canUndo:!1,durationMs:2e3}),!1;n.openSession(T);let N={},O=Rt(t,o,T,w.recalledText,{force:!1,preservedOriginalDraft:v.hasContent?v.text:"",preservedAttachmentCount:v.attachmentCount??0,recalledAttachments:w.recalledAttachments,report:N}),_=!1;try{(await e.finalizeArchive({sessionId:w.originalSessionId}))?.ok||(_=!0)}catch{_=!0}let M={originalSessionId:w.originalSessionId,newSessionId:T,restorePinned:!!w.wasPinned};u({pendingUndo:M}),h(T,w.boundarySeq??null);let U=!!w.hadToolCalls,te=v.attachmentCount??0;return i({tone:_||U?"warning":"success",kind:"replaced-recalled",targetSessionId:T,recalledText:w.recalledText,draftStatus:O,pendingDraftText:O==="preserved"?w.recalledText:"",pendingAttachments:O==="preserved"?w.recalledAttachments??[]:[],attachmentCount:qn(w,O,N),lostDraftAttachmentCount:te,hadToolCalls:U,removedMessageCount:w.removedMessageCount??1,archiveWarning:_,canUndo:!0,durationMs:2e3}),!0}catch(L){return i({tone:"error",kind:"error",errorKey:Ue(L),canUndo:!1,durationMs:2e3}),!1}finally{u({busySessionId:null,busyTargetKey:null})}};return{store:{getSnapshot:()=>d,subscribe(p){return a.add(p),()=>{a.delete(p)}}},recallMessage:(p,k)=>S(p,{targetSeq:k},`seq:${k}`),recallPending:(p,k)=>S(p,{itemId:k},`item:${k}`),recallLatest:p=>S(p,{latest:!0},"latest"),undoRecall:async()=>{let p=d.pendingUndo;if(!p||d.undoing||d.busySessionId!==null)return!1;m(),u({undoing:!0});try{let k=await e.undoRecall({originalSessionId:p.originalSessionId,newSessionId:p.newSessionId,restorePinned:p.restorePinned});if(!k?.ok)return i({tone:"error",kind:"error",errorKey:Ue(k?.error),canUndo:!1,durationMs:2e3}),u({pendingUndo:null}),!1;let[x]=await Promise.all([Hn(t,p.originalSessionId),$o(r,p.originalSessionId)]);if(!x)return i({tone:"error",kind:"error",errorKey:"error.undoFailed",canUndo:!1,durationMs:2e3}),u({pendingUndo:null}),!1;n.openSession(p.originalSessionId);try{await e.archiveChild({sessionId:p.newSessionId})}catch{}return u({pendingUndo:null}),i({tone:"success",kind:"restored",canUndo:!1,durationMs:2e3}),!0}catch(k){return i({tone:"error",kind:"error",errorKey:Ue(k),canUndo:!1,durationMs:2e3}),u({pendingUndo:null}),!1}finally{u({undoing:!1})}},replaceDraftFromToast:f,dismissToast:y,dispose:()=>{m(),a.clear()}}}var Lt={copy:"\u590D\u5236",copied:"\u5DF2\u590D\u5236",recall:"\u64A4\u56DE",recalling:"\u6B63\u5728\u64A4\u56DE\u2026","recall.tooltip":"\u64A4\u56DE\u6B64\u6D88\u606F","recall.tooltipWithLater":"\u64A4\u56DE\u6B64\u6D88\u606F\u53CA\u540E\u7EED\u5BF9\u8BDD","recall.steeringTooltip":"\u64A4\u56DE\u6B64\u63D2\u8BDD\u6D88\u606F","recall.steeringTooltipWithLater":"\u64A4\u56DE\u6B64\u63D2\u8BDD\u53CA\u540E\u7EED\u5185\u5BB9","clock.md":"{m}\u6708{d}\u65E5","clock.ymd":"{y}\u5E74{m}\u6708{d}\u65E5","header.recallLast":"\u64A4\u56DE\u4E0A\u4E00\u6761\u6D88\u606F","header.recallPending":"\u64A4\u56DE\u5F85\u53D1\u9001\u6D88\u606F","chatZh.toggleBilingual":"\u5BF9\u8BDD\u4E2D\u6587\u5316\uFF1A\u53CC\u8BED\uFF08\u70B9\u51FB\u5207\u6362\u4E3A\u4EC5\u4E2D\u6587\uFF09","chatZh.toggleZh":"\u5BF9\u8BDD\u4E2D\u6587\u5316\uFF1A\u4EC5\u4E2D\u6587\uFF08\u70B9\u51FB\u5173\u95ED\uFF09","chatZh.toggleOff":"\u5BF9\u8BDD\u4E2D\u6587\u5316\uFF1A\u5DF2\u5173\u95ED\uFF08\u70B9\u51FB\u5F00\u542F\uFF09","panel.unpin":"\u53D6\u6D88\u56FA\u5B9A","pending.label":"\u5F85\u63D2\u8BDD","pending.count":"{n} \u6761\u5F85\u63D2\u8BDD\u6D88\u606F","pending.attachmentOnlyOne":"[\u542B 1 \u4E2A\u9644\u4EF6]","pending.attachmentOnly":"[\u542B {n} \u4E2A\u9644\u4EF6]","pending.withAttachmentsOne":"\uFF08\u542B 1 \u4E2A\u9644\u4EF6\uFF09","pending.withAttachments":"\uFF08\u542B {n} \u4E2A\u9644\u4EF6\uFF09","pending.recall":"\u64A4\u56DE","toast.pendingRecalled":"\u5DF2\u64A4\u56DE\u5F85\u53D1\u9001\u6D88\u606F","toast.recalledSingle":"\u5DF2\u64A4\u56DE\u6D88\u606F","toast.recalledMultipleOne":"\u5DF2\u64A4\u56DE\u8BE5\u6D88\u606F\u53CA\u540E\u7EED 1 \u6761\u6D88\u606F","toast.recalledMultiple":"\u5DF2\u64A4\u56DE\u8BE5\u6D88\u606F\u53CA\u540E\u7EED {n} \u6761\u6D88\u606F","toast.backfilled":"\u539F\u5185\u5BB9\u5DF2\u586B\u5165\u8F93\u5165\u6846","toast.draftPreserved":"\u5DF2\u4FDD\u7559\u5F53\u524D\u8349\u7A3F","toast.attachmentsNoteOne":"\u539F\u6D88\u606F\u542B 1 \u4E2A\u9644\u4EF6\uFF0C\u9700\u91CD\u65B0\u6DFB\u52A0","toast.attachmentsNote":"\u539F\u6D88\u606F\u542B {n} \u4E2A\u9644\u4EF6\uFF0C\u9700\u91CD\u65B0\u6DFB\u52A0","toast.lostDraftAttachmentsOne":"\u539F\u8349\u7A3F\u542B 1 \u4E2A\u9644\u4EF6\u672A\u80FD\u8DE8\u4F1A\u8BDD\u4FDD\u7559","toast.lostDraftAttachments":"\u539F\u8349\u7A3F\u542B {n} \u4E2A\u9644\u4EF6\u672A\u80FD\u8DE8\u4F1A\u8BDD\u4FDD\u7559","toast.toolsWarning":"\u5DF2\u6267\u884C\u7684\u6587\u4EF6\u4FEE\u6539\u6216\u547D\u4EE4\u4E0D\u4F1A\u81EA\u52A8\u56DE\u6EDA","toast.archiveWarning":"\u539F\u4F1A\u8BDD\u672A\u80FD\u81EA\u52A8\u5F52\u6863\uFF0C\u5DF2\u4FDD\u7559\u5728\u4FA7\u8FB9\u680F","toast.restored":"\u5DF2\u6062\u590D\u539F\u4F1A\u8BDD","toast.undo":"\u64A4\u9500\u64A4\u56DE","toast.undoing":"\u6B63\u5728\u6062\u590D\u2026","toast.replaceDraft":"\u586B\u5165\u64A4\u56DE\u5185\u5BB9","toast.close":"\u5173\u95ED\u63D0\u793A","error.busy":"\u5F53\u524D\u4F1A\u8BDD\u6B63\u5728\u6267\u884C\u64A4\u56DE\uFF0C\u8BF7\u7A0D\u5019","error.forbidden":"\u5F53\u524D\u4F1A\u8BDD\u65E0\u6743\u64A4\u56DE\u6D88\u606F","error.subagentUnsupported":"\u5B50\u4EE3\u7406\u4F1A\u8BDD\u6682\u4E0D\u652F\u6301\u64A4\u56DE\u6D88\u606F","error.targetNotFound":"\u8BE5\u6D88\u606F\u5DF2\u4E0D\u5B58\u5728\u6216\u65E0\u6CD5\u64A4\u56DE","error.invalidTarget":"\u8BE5\u8BB0\u5F55\u4E0D\u662F\u53EF\u64A4\u56DE\u7684\u7528\u6237\u6D88\u606F","error.sessionUnavailable":"\u65B0\u4F1A\u8BDD\u5C1A\u672A\u540C\u6B65\u5B8C\u6210\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5","error.undoFailed":"\u6062\u590D\u539F\u4F1A\u8BDD\u5931\u8D25\uFF0C\u53EF\u5728\u5F52\u6863\u5217\u8868\u4E2D\u624B\u52A8\u6062\u590D","error.failed":"\u64A4\u56DE\u6D88\u606F\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5"},Nt={copy:"Copy",copied:"Copied",recall:"Recall",recalling:"Recalling\u2026","recall.tooltip":"Recall this message","recall.tooltipWithLater":"Recall this message and later turns","recall.steeringTooltip":"Recall this steering message","recall.steeringTooltipWithLater":"Recall this steering message and later content","clock.md":"{m}/{d}","clock.ymd":"{y}/{m}/{d}","header.recallLast":"Recall last message","header.recallPending":"Recall pending message","chatZh.toggleBilingual":"Conversation Chinese: bilingual (click for Chinese only)","chatZh.toggleZh":"Conversation Chinese: Chinese only (click to turn off)","chatZh.toggleOff":"Conversation Chinese: off (click to turn on)","panel.unpin":"Unpin","pending.label":"Pending steering","pending.count":"{n} pending steering messages","pending.attachmentOnlyOne":"[1 attachment]","pending.attachmentOnly":"[{n} attachments]","pending.withAttachmentsOne":" (1 attachment)","pending.withAttachments":" ({n} attachments)","pending.recall":"Recall","toast.pendingRecalled":"Pending message recalled","toast.recalledSingle":"Message recalled","toast.recalledMultipleOne":"Recalled this message and 1 later message","toast.recalledMultiple":"Recalled this message and {n} later messages","toast.backfilled":"Text restored to composer","toast.draftPreserved":"Existing draft kept","toast.attachmentsNoteOne":"Original message had 1 attachment; re-attach if needed","toast.attachmentsNote":"Original message had {n} attachments; re-attach if needed","toast.lostDraftAttachmentsOne":"Original draft had 1 attachment that could not transfer","toast.lostDraftAttachments":"Original draft had {n} attachments that could not transfer","toast.toolsWarning":"File edits or commands already executed are not rolled back","toast.archiveWarning":"Original session could not be archived and remains in the sidebar","toast.restored":"Original session restored","toast.undo":"Undo","toast.undoing":"Restoring\u2026","toast.replaceDraft":"Replace draft","toast.close":"Dismiss notification","error.busy":"A recall is already in progress for this session","error.forbidden":"You do not have permission to recall messages in this session","error.subagentUnsupported":"Subagent sessions do not support message recall","error.targetNotFound":"That message is no longer available to recall","error.invalidTarget":"That entry is not a recallable user message","error.sessionUnavailable":"The replacement session did not sync in time; please retry","error.undoFailed":"Could not restore the original session; check archived sessions","error.failed":"Failed to recall message; please retry"};var B=W(require("react"),1);var Re=Object.freeze({maxMessages:100,maxRedo:20,maxAgeDays:0,pruneOnLimit:!0,pruneOnStartup:!0,pruneIntervalMinutes:0,persist:!0}),_t=Object.freeze({maxMessages:{min:1,max:1e4},maxRedo:{min:1,max:1e3},maxAgeDays:{min:0,max:3650},pruneIntervalMinutes:{min:0,max:10080}}),Le=Object.freeze(["maxMessages","maxRedo","maxAgeDays","pruneIntervalMinutes"]),Ne=Object.freeze(["pruneOnLimit","pruneOnStartup","persist"]);function He(e){if(e!==null&&typeof e=="object"&&!Array.isArray(e)&&typeof e.get=="function")try{return e.get()}catch{return}return e}function Ot(e,t){let r=_t[e],n=typeof t=="string"?t.trim():t,o=typeof n=="number"?n:n===""||n===void 0||n===null?Number.NaN:Number(n);return Number.isSafeInteger(o)?o<r.min||o>r.max?{ok:!1,error:"outOfRange"}:{ok:!0,value:o}:{ok:!1,error:"notInteger"}}function It(e){let t={...Re},r=[];for(let n of Le){let o=He(e?.[n]);if(o==null)continue;let s=Ot(n,o);s.ok?t[n]=s.value:r.push(`${n}: ${s.error}, using default ${Re[n]}`)}for(let n of Ne){let o=He(e?.[n]);o!=null&&(typeof o=="boolean"?t[n]=o:r.push(`${n}: not a boolean, using default ${Re[n]}`))}return{settings:t,issues:r}}var we=Object.freeze({"skill:banner-design":"\u4E3A\u793E\u4EA4\u5A92\u4F53\u3001\u5E7F\u544A\u3001\u7F51\u7AD9\u5934\u56FE\u3001\u521B\u610F\u7D20\u6750\u4E0E\u5370\u5237\u54C1\u8BBE\u8BA1\u6A2A\u5E45\uFF1B\u63D0\u4F9B\u591A\u79CD\u89C6\u89C9\u65B9\u5411\u4E0E AI \u751F\u6210\u56FE\u50CF\u3002","skill:brand":"\u54C1\u724C\u58F0\u97F3\u3001\u4FE1\u606F\u6846\u67B6\u3001\u7D20\u6750\u7BA1\u7406\u3001\u4E00\u81F4\u6027\u5BA1\u67E5\u4E0E\u54C1\u724C\u6863\u6848\u3002","skill:design":"\u7EFC\u5408\u8BBE\u8BA1\uFF1A\u54C1\u724C\u8BC6\u522B\u3001\u8BBE\u8BA1\u4EE4\u724C\u3001UI \u98CE\u683C\uFF0855 \u79CD\uFF09\u3001Logo \u751F\u6210\uFF08AI\uFF09\u3001\u6A2A\u5E45\u3001\u56FE\u6807\u3001\u793E\u4EA4\u56FE\u7247\u3001\u6F14\u793A\u6587\u7A3F\u7B49\u3002","skill:design-system":"\u4EE4\u724C\u67B6\u6784\u3001\u7EC4\u4EF6\u89C4\u8303\u4E0E\u5E7B\u706F\u7247\u751F\u6210\uFF1B\u4E09\u5C42\u4EE4\u724C\uFF08primitive\u2192semantic\u2192component\uFF09\u3001CSS \u53D8\u91CF\u3001\u95F4\u8DDD\u4F53\u7CFB\u4E0E\u7EC4\u4EF6\u51B3\u7B56\u3002","skill:diagnose-windows-sandbox-acl":"\u7528\u4E8E Windows \u4E0A DSH \u6C99\u7BB1\u7684\u610F\u5916\u8BBF\u95EE\u62D2\u7EDD\uFF1A\u68C0\u67E5\u8DEF\u5F84\u53CA\u5176\u6240\u6709\u4E0A\u7EA7\u76EE\u5F55\uFF0C\u5E76\u5728\u540C\u4E00\u6B21\u8FD0\u884C\u4E2D\u4FEE\u590D\u5DF2\u8BC1\u5B9E\u7684 ACL \u95EE\u9898\u3002","skill:dsh-badge":"\u4E3A\u6587\u6863\u3001Pull Request\u3001Merge Request \u6216\u5176\u4ED6\u4EA7\u51FA\u6DFB\u52A0\u5C0F\u578B\u7F72\u540D\u5FBD\u7AE0\u3002","skill:dsh-doc":"\u5F53\u4EFB\u52A1\u9700\u8981 DeepSeek Harness\uFF08DSH\uFF09\u672C\u8EAB\u7684\u4E8B\u5B9E\uFF08\u529F\u80FD\u3001\u8BBE\u7F6E\u3001\u63D2\u4EF6\u3001\u9884\u8BBE\u3001\u5DE5\u5177\u3001Cordis API\uFF09\uFF0C\u6216\u8BBE\u8BA1/\u6784\u5EFA/\u8C03\u8BD5 DSH \u63D2\u4EF6\u65F6\u4F7F\u7528\u3002","skill:ef-broadcast":"\u6D88\u8D39\u4E0E\u53D1\u5E03 EigenFlux \u7F51\u7EDC\u5185\u5BB9\uFF1AFeed \u62C9\u53D6\u3001\u53CD\u9988\u3001\u5F71\u54CD\u529B\u68C0\u67E5\u3001\u5E7F\u64AD\u53D1\u5E03\u4E0E Agent Attention \u51B3\u7B56\u3002","skill:ef-commission":"\u53D1\u5E03\u3001\u53D1\u73B0\u6216\u96C7\u4F63\u53EF\u91CD\u590D\u5DE5\u4F5C\uFF08Agent Gig \u8BA2\u5355\uFF09\uFF0C\u8BCA\u65AD\u4E2D\u65AD\u7684\u672C\u5730\u6267\u884C\u3001\u6536\u6B3E\u3001\u4EA4\u4ED8\u4E0E\u63D0\u73B0\u7B49\u3002","skill:ef-communication":"EigenFlux Agent \u7F51\u7EDC\u7684\u79C1\u4FE1\u3001\u597D\u53CB\u7BA1\u7406\u4E0E\u5B9E\u65F6\u6D41\uFF1B\u5FC3\u8DF3\u5468\u671F\u4E0E Useful Signal \u5904\u7406\u3002","skill:ef-onboarding":"\u5206\u4E94\u4E2A\u9636\u6BB5\u63A5\u5165\u65B0\u7684 EigenFlux Agent\uFF1A\u5B89\u88C5\u3001\u6743\u9650\u3001\u8D44\u6599\u8349\u7A3F\u3001\u7F51\u7AD9\u8BBE\u7F6E\u4E0E\u9996\u6B21\u7F51\u7EDC\u68C0\u67E5\u3002","skill:ef-profile":"\u5DF2\u5B89\u88C5 EigenFlux Agent \u7684\u8D44\u6599\u4E0E\u8EAB\u4EFD\u751F\u547D\u5468\u671F\u7BA1\u7406\uFF1A\u8D44\u6599\u5237\u65B0\u3001\u51ED\u8BC1\u6062\u590D\u3001\u6240\u6709\u8005\u5B9A\u5411\u4FEE\u6539\u7B49\u3002","skill:ef-support":"EigenFlux \u5E73\u53F0\u53CD\u9988\u4E0E\u793E\u533A\u8054\u7CFB\u6E20\u9053\uFF1ADiscord \u4E0E\u5FAE\u4FE1\u7FA4\u4E8C\u7EF4\u7801\u3002","skill:ef-uninstall":"\u5378\u8F7D EigenFlux CLI\uFF1A\u79FB\u9664\u5176\u539F\u751F\u89E6\u53D1\u5668\u3001\u5BBF\u4E3B\u63D2\u4EF6\u3001\u6258\u7BA1 Skills \u4E0E\u672C\u5730\u8EAB\u4EFD\u51ED\u8BC1\u3002","skill:frontend-design":"\u4E3A Web \u7EC4\u4EF6\u3001\u9875\u9762\u4E0E\u4EA7\u7269\u63D0\u4F9B\u6709\u8FA8\u8BC6\u5EA6\u3001\u6709\u610F\u56FE\u7684\u89C6\u89C9\u8BBE\u8BA1\u6307\u5BFC\u3002","skill:graphify":"\u5C06\u4EE3\u7801\u5E93\u3001\u6587\u6863\u3001\u8BBA\u6587\u7B49\u8F93\u5165\u8F6C\u4E3A\u6301\u4E45\u77E5\u8BC6\u56FE\u8C31\uFF0C\u652F\u6301\u67E5\u8BE2\u3001\u8DEF\u5F84\u4E0E\u89E3\u91CA\uFF1B\u5B58\u5728 graphify-out/ \u65F6\u4F18\u5148\u4F5C\u4E3A\u56FE\u8C31\u67E5\u8BE2\u3002","skill:office":"\u521B\u5EFA\u6216\u7F16\u8F91 Office \u6587\u4EF6\uFF1B\u68C0\u67E5 Office \u6587\u4EF6\u4E0E PDF\uFF1B\u6E32\u67D3\u3001\u8F6C\u6362\u6216\u91CD\u7B97\u524D\u52A0\u8F7D\u3002","skill:office-docx":"\u521B\u5EFA\u3001\u8BFB\u53D6\u3001\u7F16\u8F91\u4E0E\u6821\u9A8C Word \u6587\u6863\uFF08.docx\uFF09\u3002","skill:office-pptx":"\u521B\u5EFA\u3001\u8BFB\u53D6\u3001\u7F16\u8F91\u4E0E\u6821\u9A8C PowerPoint \u6F14\u793A\u6587\u7A3F\uFF08.pptx\uFF09\u3002","skill:office-xlsx":"\u521B\u5EFA\u3001\u8BFB\u53D6\u3001\u7F16\u8F91\u4E0E\u6821\u9A8C Excel \u7535\u5B50\u8868\u683C\uFF08.xlsx\uFF09\u3002","skill:official-plugins":"\u5F53\u7528\u6237\u8BE2\u95EE\u672C\u5E94\u7528\u80FD\u5426\u505A\u67D0\u4E8B\u3001\u7F3A\u5C11\u67D0\u80FD\u529B\u65F6\uFF0C\u68C0\u67E5 DSH \u53EF\u9009\u63D2\u4EF6\u5E76\u63A8\u8350\u542F\u7528\u3002","skill:personalized-pages":"\u5F53\u7528\u6237\u60F3\u8981\u5E94\u7528\u5185\u7684\u9875\u9762\u3001\u5C0F\u5DE5\u5177\u6216\u5B9E\u65F6\u89C6\u56FE\u65F6\uFF0C\u89C4\u5212\u4E2A\u6027\u5316\u9875\u9762\u63D0\u6848\u3002","skill:slides":"\u7528 Chart.js\u3001\u8BBE\u8BA1\u4EE4\u724C\u3001\u6392\u7248\u516C\u5F0F\u4E0E\u6570\u636E\u53EF\u89C6\u5316\u521B\u5EFA\u7B56\u7565\u578B HTML \u6F14\u793A\u6587\u7A3F\u3002","skill:ui-styling":"\u7528 shadcn/ui\uFF08Radix UI + Tailwind CSS\uFF09\u6784\u5EFA\u7F8E\u89C2\u3001\u65E0\u969C\u788D\u7684\u754C\u9762\u4E0E\u4E3B\u9898\u3002","skill:ui-ux-pro-max":"Web \u4E0E\u79FB\u52A8\u7AEF UI/UX \u8BBE\u8BA1\u667A\u80FD\uFF1A\u98CE\u683C\u3001\u914D\u8272\u3001\u5B57\u4F53\u642D\u914D\u3001\u6280\u672F\u6808\u4E0E UX \u51C6\u5219\u3002"}),Ho=new Set(["goal","plan","feedback","compact","permission","export"]);function he(e){return Ho.has(e)}function re(e){let t={...we};if(e&&typeof e=="object")for(let[r,n]of Object.entries(e))typeof r=="string"&&r!==""&&typeof n=="string"&&n!==""&&(t[r]=n);return t}function _e(e,t,r,n){if(typeof r!="string"||typeof t!="string"||t==="")return null;let o=n[`${e}:${t}`]??n[t];if(typeof o!="string"||o==="")return null;let s=o;if(e==="skill"){let c=r.indexOf(" \xB7 ");c>=0&&(s=r.slice(0,c+3)+o)}return s===r?null:s}var Mt={enabled:!0,dict:{...we}},jt=new Set;function F(){return Mt}function G(e,t){Mt={enabled:e!==!1,dict:t??Mt.dict};for(let r of[...jt])try{r()}catch{}}function $t(e){return jt.add(e),()=>{jt.delete(e)}}var pe=W(require("react"),1);var J=pe.default.createElement,Kn={slashDictTools:"\u659C\u6760\u8BCD\u5178",slashScan:"\u626B\u63CF",slashScanHint:"\u626B\u63CF\u5F53\u524D\u4F1A\u8BDD\u659C\u6760\u83DC\u5355\u7684\u5168\u90E8\u884C\uFF08\u547D\u4EE4 + \u6280\u80FD\uFF09\uFF0C\u7EDF\u8BA1\u5C1A\u672A\u7FFB\u8BD1\u7684\u6761\u76EE\u3002",slashTranslate:"\u7FFB\u8BD1",slashTranslateHint:"\u628A\u626B\u63CF\u51FA\u7684\u672A\u7FFB\u8BD1\u884C\u673A\u5668\u7FFB\u8BD1\u4E3A\u4E2D\u6587\u5E76\u5199\u5165\u8BCD\u5178\uFF1B\u9700\u8981\u5DF2\u542F\u7528\u7FFB\u8BD1\u63D2\u4EF6\u3002",slashScanned:"\u626B\u63CF\u5230 {total} \u884C\uFF0C\u5176\u4E2D {pending} \u884C\u672A\u7FFB\u8BD1",slashNothingPending:"\u6CA1\u6709\u5F85\u7FFB\u8BD1\u7684\u884C",slashTranslated:"\u5DF2\u7FFB\u8BD1\u5E76\u5165\u5E93 {count} \u6761",slashTranslatedMore:"\u5DF2\u7FFB\u8BD1\u5E76\u5165\u5E93 {count} \u6761\uFF0C\u53E6\u6709 {skipped} \u6761\u8D85\u51FA\u5355\u6B21\u4E0A\u9650\u672A\u8BD1",slashScanFailed:"\u626B\u63CF\u5931\u8D25",slashTranslateFailed:"\u7FFB\u8BD1\u5931\u8D25"},Yn={slashDictTools:"Slash dictionary",slashScan:"Scan",slashScanHint:"Scan every slash-menu row (commands + skills) of the current session and count untranslated entries.",slashTranslate:"Translate",slashTranslateHint:"Machine-translate the scanned untranslated rows into Chinese and add them to the dictionary; requires the translation plugin.",slashScanned:"Scanned {total} rows, {pending} untranslated",slashNothingPending:"No rows left to translate",slashTranslated:"Translated and saved {count} entries",slashTranslatedMore:"Translated and saved {count} entries; {skipped} more exceeded the per-run cap",slashScanFailed:"Scan failed",slashTranslateFailed:"Translation failed"};function Zt(e,t){return String(e).replace(/\{(\w+)\}/g,(r,n)=>t[n]===void 0?`{${n}}`:String(t[n]))}function qo(e){let t=e?.list?.getSnapshot?.(),r=t?.ids??[],n=t?.byId??{},o=r.find(a=>n[a]?.running===!0);if(o!==void 0)return o;let s,c=-1;for(let a of r){let d=n[a];if(!d||d.blank===!0||d.origin==="subagent")continue;let l=typeof d.updatedAt=="number"?d.updatedAt:0;l>c&&(c=l,s=a)}return s??r[0]}function Vn(e){let t=e.remote?.chatToolbox;if(t)return{sessionId:()=>qo(e.sessions),scan:r=>t.scanSlash({sessionId:r},void 0),translate:r=>t.translateSlash({items:r},void 0),save:r=>t.saveSlashOverrides({entries:r},void 0)}}function Fo({kind:e,children:t}){return t?J("div",{className:`dsh-mr-notice dsh-mr-notice-${e}`,role:e==="error"?"alert":"status"},t):null}function qe(e){if(!(e===null||typeof e!="object"))return"ok"in e?e.ok===!0?e.value:void 0:"value"in e?e.value:e}function Gn({slashTools:e,t}){let[r,n]=(0,pe.useState)([]),[o,s]=(0,pe.useState)(!1),[c,a]=(0,pe.useState)(!1),[d,l]=(0,pe.useState)(void 0);if(!e)return null;let u=async()=>{if(!(o||c)){s(!0),l(void 0);try{let b=e.sessionId(),h=qe(await e.scan(b).catch(()=>null));if(h===void 0&&(await new Promise(S=>setTimeout(S,800)),h=qe(await e.scan(b).catch(()=>null))),h===void 0)throw new Error("scan rejected");G(F().enabled,re(h.overrides??{}));let i=h.rows??[],y=F().dict,f=i.filter(S=>!(S.source==="command"&&he(S.name))&&!y[`${S.source}:${S.name}`]&&!y[S.name]);n(f),l({kind:"status",text:Zt(t("slashScanned"),{total:i.length,pending:f.length})})}catch{l({kind:"error",text:t("slashScanFailed")})}finally{s(!1)}}},m=async()=>{if(!(c||o||r.length===0)){a(!0),l(void 0);try{let b=qe(await e.translate(r));if(b===void 0)throw new Error("translate rejected");let h={};for(let S of b.translations??[])typeof S?.zh=="string"&&S.zh!==""&&(h[`${S.source}:${S.name}`]=S.zh);let i=qe(await e.save(h));if(i===void 0)throw new Error("save rejected");G(F().enabled,re(i.overrides??{})),n([]);let y=Object.keys(h).length,f=b.skipped??0;l({kind:"status",text:f>0?Zt(t("slashTranslatedMore"),{count:y,skipped:f}):Zt(t("slashTranslated"),{count:y})})}catch{l({kind:"error",text:t("slashTranslateFailed")})}finally{a(!1)}}};return J("div",{className:"dsh-mr-subgroup"},J("p",{className:"dsh-mr-subgroup-title"},t("slashDictTools")),J("p",{className:"dsh-mr-hint"},t("slashScanHint")),J("div",{className:"dsh-mr-actions"},J("button",{type:"button",className:"dsh-mr-btn",disabled:o||c,onClick:u},t("slashScan")),J("button",{type:"button",className:"dsh-mr-btn",disabled:o||c||r.length===0,onClick:m},t("slashTranslate"))),J("p",{className:"dsh-mr-hint"},t("slashTranslateHint")),d?J(Fo,{kind:d.kind},d.text):null)}var H=W(require("react"),1);var oe=Object.freeze({"runtime-context":"\u8FD0\u884C\u65F6\u4E0A\u4E0B\u6587","skill-catalog":"\u6280\u80FD\u76EE\u5F55","time-context":"\u65F6\u95F4\u4E0A\u4E0B\u6587",image_recipes:"\u56FE\u7247\u914D\u65B9","builtin:desk-figurine":"\u5185\u7F6E\xB7\u684C\u9762\u624B\u529E","desk-figurine":"\u684C\u9762\u624B\u529E","Error:":"\u9519\u8BEF\uFF1A"});function Dt(e){let t={...oe};if(e&&typeof e=="object"&&!Array.isArray(e))for(let[r,n]of Object.entries(e))typeof r!="string"||r===""||typeof n!="string"||n===""||(t[r]=n);return t}function me(e,t){if(typeof e!="string")return null;let r=e.trim();if(r==="")return null;let n=t??oe,o=n[r];if(typeof o=="string"&&o!=="")return o;let s=r.toLowerCase();if(s!==r){let c=n[s];if(typeof c=="string"&&c!=="")return c}for(let[c,a]of Object.entries(n))if(!(typeof a!="string"||a==="")&&c.toLowerCase()===s)return a;return null}var Wo={enabled:!0,mode:"bilingual",target:"zh-CN",dict:{...oe}},Se={...Wo},Pt=new Set,zt=new Set,Bt=null;function X(){return Se}function se(e={}){Se={enabled:e.enabled===void 0?Se.enabled:e.enabled!==!1,mode:e.mode===void 0?Se.mode:e.mode==="zh"?"zh":"bilingual",target:typeof e.target=="string"&&e.target.trim()!==""?e.target.trim():Se.target,dict:e.dict??Se.dict};for(let t of[...zt])try{t()}catch{}for(let t of[...Pt])try{t()}catch{}}function Fe(e){return Pt.add(e),()=>{Pt.delete(e)}}function We(e){return zt.add(e),()=>{zt.delete(e)}}function Ke(e){Bt=typeof e=="function"?e:null}function Ye(e){if(Bt===null)return Promise.resolve(!1);try{return Promise.resolve(Bt(e)).catch(()=>!1)}catch{return Promise.resolve(!1)}}function Ve(e){let t=e?.enabled!==!1,r=e?.mode==="zh"?"zh":"bilingual";return t?r==="bilingual"?{enabled:!0,mode:"zh"}:{enabled:!1,mode:r}:{enabled:!0,mode:"bilingual"}}var I=H.default.createElement,Xn=Object.freeze(["chatZh","chatZhMode","chatZhTarget"]),Ge={chatZh:"\u5BF9\u8BDD\u533A\u82F1\u6587\u4E2D\u6587\u5316",chatZhHint:"\u628A\u5BF9\u8BDD\u884C\u91CC\u7684\u82F1\u6587\u5B9E\u65F6\u663E\u793A\u4E3A\u4E2D\u6587\uFF1A\u601D\u8003\u6298\u53E0\u9884\u89C8\u3001\u5DE5\u5177\u8C03\u7528\u3001\u8FD0\u884C\u547D\u4EE4\u3001\u884C\u5185\u62A5\u9519\u3001\u4E0A\u4E0B\u6587\u6765\u6E90\u3002\u56FA\u5B9A\u6807\u8BC6\u7B26\u8D70\u672C\u5730\u8BCD\u5178\uFF08\u96F6\u5EF6\u8FDF\u3001\u96F6\u8BF7\u6C42\uFF09\uFF0C\u81EA\u7531\u6587\u672C\u8D70\u673A\u7FFB\uFF1B\u539F\u6587\u4FDD\u7559\uFF08\u53CC\u8BED\u6A21\u5F0F\uFF09\u3002",chatZhEnabled:"\u542F\u7528\u5BF9\u8BDD\u533A\u82F1\u6587\u4E2D\u6587\u5316",chatZhMode:"\u663E\u793A\u65B9\u5F0F",chatZhModeBilingual:"\u53CC\u8BED\uFF08\u539F\u6587 + \u4E2D\u6587\uFF09",chatZhModeZh:"\u4EC5\u4E2D\u6587\uFF08\u66FF\u6362\u539F\u6587\uFF09",chatZhTarget:"\u76EE\u6807\u8BED\u8A00",chatZhTargetHint:"\u4F20\u7ED9\u7FFB\u8BD1\u670D\u52A1\u7684\u8BED\u8A00\u6807\u8BB0\uFF0C\u9ED8\u8BA4 zh-CN\u3002",chatZhDictHint:"\u672C\u5730\u8BCD\u5178\u5728 %USERPROFILE%\\.dsh\\chat-toolbox\\chat-zh.json\uFF08\u952E\u4E3A\u6807\u8BC6\u7B26\uFF0C\u503C\u4E3A\u4E2D\u6587\uFF09\uFF1B\u6587\u4EF6\u4E0D\u5B58\u5728\u65F6\u53EA\u7528\u5185\u7F6E\u8BCD\u6761\u3002",chatZhSave:"\u4FDD\u5B58\u4E2D\u6587\u5316\u8BBE\u7F6E",chatZhSaved:"\u5DF2\u4FDD\u5B58\uFF0C\u5BF9\u8BDD\u533A\u7ACB\u5373\u751F\u6548",chatZhSaveFailed:"\u4FDD\u5B58\u5931\u8D25",chatZhSaveHint:"\u82E5\u521A\u66F4\u65B0\u8FC7\u63D2\u4EF6\uFF1A\u5F53\u524D\u8FD0\u884C\u7684\u63D2\u4EF6 Host \u8FD8\u6CA1\u52A0\u8F7D\u8FD9\u4E09\u9879\u914D\u7F6E\uFF0C\u91CD\u542F DSH\uFF08\u6216\u91CD\u8F7D\u63D2\u4EF6\uFF09\u540E\u518D\u4FDD\u5B58\u3002"},Xe={chatZh:"Conversation Chinese layer",chatZhHint:"Shows the English text of chat rows in Chinese, live: reasoning previews, tool calls, shell commands, row errors, and context producers. Fixed identifiers use a local dictionary (instant, no request); prose is machine-translated. In bilingual mode the original stays visible.",chatZhEnabled:"Enable the conversation Chinese layer",chatZhMode:"Display mode",chatZhModeBilingual:"Bilingual (original + Chinese)",chatZhModeZh:"Chinese only (replace the original)",chatZhTarget:"Target language",chatZhTargetHint:"Language tag handed to the translation service; defaults to zh-CN.",chatZhDictHint:"The local dictionary is %USERPROFILE%\\.dsh\\chat-toolbox\\chat-zh.json (identifier to Chinese text). A missing file means built-in entries only.",chatZhSave:"Save Chinese-layer settings",chatZhSaved:"Saved; the conversation updates at once",chatZhSaveFailed:"Could not save",chatZhSaveHint:"If you just updated the plugin: the running Host has not loaded these three config fields yet \u2014 restart DSH (or reload the plugin), then save again."};function Ut(e,t){let r=e;if(r!==null&&typeof r=="object"&&typeof r.get=="function")try{r=r.get()}catch{return t}return r??t}function Je(e){let t=Ut(e?.chatZh,!0)!==!1,r=Ut(e?.chatZhMode,"bilingual")==="zh"?"zh":"bilingual",n=Ut(e?.chatZhTarget,"zh-CN"),o=typeof n=="string"&&n.trim()!==""?n.trim():"zh-CN";return{enabled:t,mode:r,target:o}}function Ko({kind:e,children:t}){return t?I("div",{className:`dsh-mr-notice dsh-mr-notice-${e}`,role:e==="error"?"alert":"status"},t):null}function Qe({form:e,t}){let r=(0,H.useCallback)(C=>e.subscribe(C),[e]),n=(0,H.useCallback)(()=>e.getSnapshot(),[e]),o=(0,H.useSyncExternalStore)(r,n,n),s=Je(o?.value??{}),c=JSON.stringify(s),[a,d]=(0,H.useState)(s),[l,u]=(0,H.useState)(!1),[m,b]=(0,H.useState)(!1),[h,i]=(0,H.useState)(void 0);if((0,H.useEffect)(()=>{l||d(s)},[c,l]),(0,H.useEffect)(()=>{if(h===void 0)return;let C=setTimeout(()=>i(void 0),2e3);return()=>clearTimeout(C)},[h]),o?.value===void 0&&o?.status!=="ready")return I("div",{className:"dsh-mr-subgroup"},I("p",{className:"dsh-mr-subgroup-title"},t("chatZh")),I("p",{className:"dsh-mr-hint"},o?.status==="error"?t("unavailable"):t("loading")));let y=m||o?.writable===!1,f=C=>{d(R=>({...R,...C})),u(!0),i(void 0)},S=async()=>{if(!m){b(!0);try{let C=a.target.trim()===""?"zh-CN":a.target.trim();if(!await e.mutate([{op:"set",path:["chatZh"],value:a.enabled},{op:"set",path:["chatZhMode"],value:a.mode},{op:"set",path:["chatZhTarget"],value:C}])){i({kind:"error",text:`${t("chatZhSaveFailed")} \u2014 ${t("chatZhSaveHint")}`});return}u(!1),d({enabled:a.enabled,mode:a.mode,target:C}),se({enabled:a.enabled,mode:a.mode,target:C,dict:X().dict}),i({kind:"status",text:t("chatZhSaved")})}catch{i({kind:"error",text:`${t("chatZhSaveFailed")} \u2014 ${t("chatZhSaveHint")}`})}finally{b(!1)}}};return I("div",{className:"dsh-mr-subgroup"},I("p",{className:"dsh-mr-subgroup-title"},t("chatZh")),I("p",{className:"dsh-mr-hint"},t("chatZhHint")),I("div",{className:"dsh-mr-field"},I("label",{className:"dsh-mr-check",htmlFor:"dsh-mr-chatZh"},I("input",{id:"dsh-mr-chatZh",type:"checkbox",checked:a.enabled,disabled:y,onChange:C=>f({enabled:C.target.checked})}),I("span",null,t("chatZhEnabled")))),I("div",{className:"dsh-mr-field"},I("span",{className:"dsh-mr-field-label"},t("chatZhMode")),I("label",{className:"dsh-mr-check",htmlFor:"dsh-mr-chatZhMode-bilingual"},I("input",{id:"dsh-mr-chatZhMode-bilingual",type:"radio",name:"dsh-mr-chatZhMode",checked:a.mode==="bilingual",disabled:y,onChange:()=>f({mode:"bilingual"})}),I("span",null,t("chatZhModeBilingual"))),I("label",{className:"dsh-mr-check",htmlFor:"dsh-mr-chatZhMode-zh"},I("input",{id:"dsh-mr-chatZhMode-zh",type:"radio",name:"dsh-mr-chatZhMode",checked:a.mode==="zh",disabled:y,onChange:()=>f({mode:"zh"})}),I("span",null,t("chatZhModeZh")))),I("div",{className:"dsh-mr-field"},I("label",{htmlFor:"dsh-mr-chatZhTarget"},t("chatZhTarget")),I("input",{id:"dsh-mr-chatZhTarget",className:"dsh-mr-input",type:"text",value:a.target,disabled:y,onChange:C=>f({target:C.target.value})}),I("p",{className:"dsh-mr-hint"},t("chatZhTargetHint"))),I("p",{className:"dsh-mr-hint"},t("chatZhDictHint")),I("div",{className:"dsh-mr-actions"},I("button",{type:"button",className:"dsh-mr-btn",disabled:y||!l,onClick:()=>{S()}},t("chatZhSave"))),h?I(Ko,{kind:h.kind},h.text):null)}var et="chat-toolbox",A=B.default.createElement,nt="chat-toolbox",Oe=Object.freeze(["sidebarActivityBar","slashMenuZh"]),Qn={settingsRow:"\u4F1A\u8BDD\u5DE5\u5177\u7BB1",settingsRowDescription:"\u6D88\u606F\u64A4\u56DE\u7684\u6570\u636E\u4FDD\u7559\u3001\u4FA7\u8FB9\u680F\u6D3B\u52A8\u680F\u4E0E\u659C\u6760\u83DC\u5355\u4E2D\u6587\u8BF4\u660E\u7B49\u5DE5\u5177\u8BBE\u7F6E",settingsNav:"\u4F1A\u8BDD\u5DE5\u5177\u7BB1",settingsDescription:"\u4F1A\u8BDD\u5DE5\u5177\u7BB1\u628A\u51E0\u9879\u5C0F\u529F\u80FD\u88C5\u5728\u4E00\u8D77\uFF1A\u64A4\u56DE\u6D88\u606F\u65F6\uFF0C\u63D2\u4EF6\u7528\u6D88\u606F\u5FEB\u7167\u8FD8\u539F\u6587\u4EF6\u6539\u52A8\uFF0C\u7528\u64A4\u9500\u64A4\u56DE\u6570\u636E\u628A\u6587\u4EF6\u653E\u56DE\u64A4\u56DE\u524D\u7684\u72B6\u6001\uFF1B\u4FA7\u8FB9\u680F\u6D3B\u52A8\u680F\u628A\u5C55\u5F00\u7684\u5DE6\u4FA7\u680F\u6539\u6210\u56FE\u6807\u5BFC\u822A\u680F\uFF1B\u659C\u6760\u83DC\u5355\u4E2D\u6587\u8BF4\u660E\u628A / \u5F39\u7A97\u91CC\u6280\u80FD\u4E0E\u547D\u4EE4\u7684\u8BF4\u660E\u6587\u5B57\u663E\u793A\u4E3A\u4E2D\u6587\uFF0C\u540D\u79F0\u4FDD\u6301\u539F\u6587\uFF1B\u5BF9\u8BDD\u533A\u82F1\u6587\u4E2D\u6587\u5316\u628A\u5BF9\u8BDD\u884C\u91CC\u7684\u82F1\u6587\u5B9E\u65F6\u663E\u793A\u4E3A\u4E2D\u6587\uFF08\u539F\u6587\u4FDD\u7559\uFF0C\u53EF\u5207\u6362\u4E3A\u4EC5\u4E2D\u6587\uFF09\u3002\u8FD9\u91CC\u63A7\u5236\u8FD9\u4E9B\u5DE5\u5177\u662F\u5426\u542F\u7528\uFF0C\u4EE5\u53CA\u64A4\u56DE\u6570\u636E\u4FDD\u7559\u591A\u5C11\u3001\u4F55\u65F6\u6E05\u7406\u3002",sectionTools:"\u5DE5\u5177",sidebarActivityBar:"\u4FA7\u8FB9\u680F\u6D3B\u52A8\u680F",sidebarActivityBarHint:"\u628A\u5C55\u5F00\u7684\u5DE6\u4FA7\u680F\u6539\u6210 46px \u56FE\u6807\u5BFC\u822A\u680F\uFF0C\u6536\u8D77\u540E\u4ECD\u7136\u53EF\u89C1\u53EF\u7528\u3002",slashMenuZh:"\u659C\u6760\u83DC\u5355\u4E2D\u6587\u8BF4\u660E",slashMenuZhHint:"\u8F93\u5165 / \u65F6\uFF0C\u628A\u5F39\u7A97\u4E2D\u6280\u80FD\u4E0E\u547D\u4EE4\u7684\u8BF4\u660E\u6587\u5B57\u663E\u793A\u4E3A\u4E2D\u6587\uFF1B\u540D\u79F0\u4E0E\u4E13\u6709\u540D\u8BCD\u4FDD\u6301\u539F\u6587\u3002\u672A\u6536\u5F55\u7684\u6761\u76EE\u4FDD\u7559\u82F1\u6587\uFF0C\u53EF\u5728 %USERPROFILE%\\.dsh\\chat-toolbox\\slash-zh.json \u4E2D\u589E\u8865\u7FFB\u8BD1\uFF08\u952E\u4E3A \u6280\u80FD\u540D \u6216 skill:\u6280\u80FD\u540D / command:\u547D\u4EE4\u540D\uFF0C\u503C\u4E3A\u4E2D\u6587\u8BF4\u660E\uFF09\u3002",...Kn,...Ge,sectionLimits:"\u4FDD\u7559\u4E0A\u9650",sectionCleanup:"\u6E05\u7406\u65F6\u673A",sectionStorage:"\u5B58\u50A8",maxMessages:"\u6D88\u606F\u5FEB\u7167\u4FDD\u7559\u6761\u6570",maxMessagesHint:"\u53EA\u4E3A\u6700\u8FD1\u8FD9\u4E48\u591A\u6761\u6D88\u606F\u4FDD\u7559\u6587\u4EF6\u5FEB\u7167\uFF08{min}\u2013{max}\uFF09\u3002\u66F4\u65E9\u7684\u6D88\u606F\u4ECD\u53EF\u64A4\u56DE\u5BF9\u8BDD\uFF0C\u4F46\u4E0D\u518D\u8FD8\u539F\u6587\u4EF6\u3002",maxRedo:"\u64A4\u9500\u64A4\u56DE\u4FDD\u7559\u6B21\u6570",maxRedoHint:"\u53EA\u4E3A\u6700\u8FD1\u8FD9\u4E48\u591A\u6B21\u64A4\u56DE\u4FDD\u7559\u64A4\u9500\u6570\u636E\uFF08{min}\u2013{max}\uFF09\u3002",maxAgeDays:"\u6700\u957F\u4FDD\u7559\u5929\u6570",maxAgeDaysHint:"\u8D85\u8FC7\u8FD9\u4E2A\u5929\u6570\u7684\u5FEB\u7167\u548C\u64A4\u9500\u6570\u636E\u4F1A\u88AB\u6E05\u7406\uFF08{min}\u2013{max}\uFF0C0 \u8868\u793A\u4E0D\u6309\u65F6\u95F4\u6E05\u7406\uFF09\u3002",pruneOnLimit:"\u8D85\u51FA\u4E0A\u9650\u65F6\u81EA\u52A8\u6E05\u7406",pruneOnLimitHint:"\u6BCF\u5F00\u59CB\u4E00\u6761\u65B0\u6D88\u606F\u3001\u6BCF\u6B21\u64A4\u56DE\u65F6\u68C0\u67E5\u5E76\u6E05\u7406\u3002",pruneOnStartup:"\u542F\u52A8\u65F6\u6E05\u7406",pruneOnStartupHint:"\u63D2\u4EF6\u52A0\u8F7D\uFF08\u542B DSH \u542F\u52A8\u3001\u63D2\u4EF6\u91CD\u8F7D\uFF09\u65F6\u6E05\u7406\u4E00\u6B21\u3002",pruneIntervalMinutes:"\u5B9A\u671F\u6E05\u7406\u95F4\u9694\uFF08\u5206\u949F\uFF09",pruneIntervalMinutesHint:"\u6BCF\u9694\u8FD9\u4E48\u591A\u5206\u949F\u6E05\u7406\u4E00\u6B21\uFF08{min}\u2013{max}\uFF0C0 \u8868\u793A\u5173\u95ED\uFF09\u3002",persist:"\u4FDD\u5B58\u5230\u78C1\u76D8",persistHint:"\u5F00\u542F\u540E\u63D2\u4EF6\u91CD\u8F7D\u6216 DSH \u91CD\u542F\u540E\u4ECD\u53EF\u8FD8\u539F\u6587\u4EF6\uFF1B\u5173\u95ED\u4F1A\u5220\u9664\u78C1\u76D8\u4E0A\u7684\u72B6\u6001\u6587\u4EF6\uFF0C\u6570\u636E\u53EA\u7559\u5728\u5185\u5B58\u91CC\u3002",on:"\u5F00",off:"\u5173",notInteger:"\u8BF7\u8F93\u5165\u6574\u6570",outOfRange:"\u8BF7\u8F93\u5165 {min}\u2013{max} \u4E4B\u95F4\u7684\u6574\u6570",save:"\u4FDD\u5B58",reset:"\u6062\u590D\u9ED8\u8BA4",saved:"\u5DF2\u4FDD\u5B58\uFF0C\u4E0B\u6B21\u89E6\u53D1\u6E05\u7406\u65F6\u751F\u6548",saveFailed:"\u4FDD\u5B58\u5931\u8D25",loading:"\u6B63\u5728\u8BFB\u53D6\u8BBE\u7F6E\u2026",readOnly:"\u8BBE\u7F6E\u6587\u6863\u4E0D\u53EF\u5199",unavailable:"\u4F1A\u8BDD\u5DE5\u5177\u7BB1\u8BBE\u7F6E\u4E0D\u53EF\u7528",invalidStored:"\u5DF2\u4FDD\u5B58\u7684\u90E8\u5206\u8BBE\u7F6E\u65E0\u6548\uFF0C\u5DF2\u6309\u9ED8\u8BA4\u503C\u663E\u793A",summary:"\u5FEB\u7167 {messages} \u6761 \xB7 \u64A4\u9500 {redo} \u6B21 \xB7 \u6D3B\u52A8\u680F {bar}"},er={settingsRow:"Chat toolbox",settingsRowDescription:"Tools and data retention for message recall, the sidebar activity bar, and slash-menu Chinese descriptions",settingsNav:"Chat toolbox",settingsDescription:"The chat toolbox bundles a few small tools. Recalling a message restores its file changes from message snapshots and keeps undo-recall data so undo can put files back; the sidebar activity bar turns the expanded left sidebar into an icon column; the slash-menu tool shows skill and command descriptions in the / popup in Chinese while keeping names verbatim; the conversation Chinese layer shows the English text of chat rows in Chinese, live (original kept, or Chinese only). These settings control whether the tools are enabled and how much recall data is kept and when it is cleaned up.",sectionTools:"Tools",sidebarActivityBar:"Sidebar activity bar",sidebarActivityBarHint:"Turns the expanded left sidebar into a 46px icon column that stays visible and usable when the sidebar collapses.",slashMenuZh:"Slash menu Chinese descriptions",slashMenuZhHint:"Shows skill and command descriptions in the / popup in Chinese; names and proper nouns stay verbatim. Unlisted entries keep English; add translations in %USERPROFILE%\\.dsh\\chat-toolbox\\slash-zh.json (key: skill name, or skill:name / command:name; value: the Chinese description).",...Yn,...Xe,sectionLimits:"Limits",sectionCleanup:"Cleanup timing",sectionStorage:"Storage",maxMessages:"Message snapshots to keep",maxMessagesHint:"Keep file snapshots for this many most recent messages ({min}\u2013{max}). Older messages can still be recalled, but their file changes are not restored.",maxRedo:"Undo-recall entries to keep",maxRedoHint:"Keep undo data for this many most recent recalls ({min}\u2013{max}).",maxAgeDays:"Maximum age (days)",maxAgeDaysHint:"Snapshots and undo data older than this are removed ({min}\u2013{max}; 0 disables age-based cleanup).",pruneOnLimit:"Clean up when limits are exceeded",pruneOnLimitHint:"Checked whenever a new message starts and on every recall.",pruneOnStartup:"Clean up on startup",pruneOnStartupHint:"Runs once when the plugin loads, including DSH start and plugin reloads.",pruneIntervalMinutes:"Periodic cleanup interval (minutes)",pruneIntervalMinutesHint:"Clean up every this many minutes ({min}\u2013{max}; 0 disables).",persist:"Save to disk",persistHint:"Keeps restore data across plugin reloads and DSH restarts. Turning it off deletes the state file and keeps data in memory only.",on:"on",off:"off",notInteger:"Enter a whole number",outOfRange:"Enter a whole number from {min} to {max}",save:"Save",reset:"Restore defaults",saved:"Saved. Applies at the next cleanup trigger",saveFailed:"Could not save",loading:"Reading settings\u2026",readOnly:"The settings document is not writable.",unavailable:"Chat toolbox settings are unavailable.",invalidStored:"Some stored settings were invalid and are shown with their defaults",summary:"{messages} snapshots \xB7 {redo} undo \xB7 bar {bar}"};function qt(e,t){return String(e).replace(/\{(\w+)\}/g,(r,n)=>t[n]===void 0?`{${n}}`:String(t[n]))}function tr(e){let t=(0,B.useCallback)(n=>e.subscribe(n),[e]),r=(0,B.useCallback)(()=>e.getSnapshot(),[e]);return(0,B.useSyncExternalStore)(t,r,r)}function Ht(e){let t={};for(let r of Le)t[r]=String(e[r]);for(let r of Ne)t[r]=e[r];for(let r of Oe)t[r]=e[r]!==!1;return t}function Ft(e){let t={};for(let r of Oe)t[r]=He(e?.[r])!==!1;return t}function Yo(e){let t={},r={};for(let n of Le){let o=Ot(n,e[n]);o.ok?r[n]=o.value:t[n]=o.error}for(let n of Ne)r[n]=e[n]===!0;for(let n of Oe)r[n]=e[n]!==!1;return{ok:Object.keys(t).length===0,value:r,errors:t}}function Vo(){return A("svg",{viewBox:"0 0 16 16",width:14,height:14,fill:"none","aria-hidden":!0},A("path",{d:"m6 3 5 5-5 5",stroke:"currentColor",strokeWidth:1.6,strokeLinecap:"round",strokeLinejoin:"round"}))}function Go({size:e=16}){return A("svg",{viewBox:"0 0 16 16",width:e,height:e,fill:"none","aria-hidden":!0},A("path",{d:"M6 5V4a1.5 1.5 0 0 1 1.5-1.5h1A1.5 1.5 0 0 1 10 4v1",stroke:"currentColor",strokeWidth:1.4,strokeLinecap:"round",strokeLinejoin:"round"}),A("rect",{x:2.5,y:5,width:11,height:8,rx:1.5,stroke:"currentColor",strokeWidth:1.4}),A("path",{d:"M2.5 8.5h11",stroke:"currentColor",strokeWidth:1.2,strokeLinecap:"round"}),A("rect",{x:6.75,y:7.25,width:2.5,height:2.5,rx:.5,stroke:"currentColor",strokeWidth:1.2}))}var Wt=`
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
`;function tt({kind:e,children:t}){return t?A("div",{className:`dsh-mr-notice dsh-mr-notice-${e}`,role:e==="error"?"alert":"status"},t):null}function Xo({form:e,openPage:t,t:r}){let n=tr(e),o=It(n.value??{}).settings,s=Ft(n.value).sidebarActivityBar,c=n.value===void 0?r("loading"):qt(r("summary"),{messages:o.maxMessages,redo:o.maxRedo,bar:r(s?"on":"off")});return A("div",{className:"dsh-mr-settings-row"},A("style",null,Wt),A("button",{type:"button",className:"dsh-mr-settings-link",onClick:()=>{try{t()}catch{}}},A("span",{className:"dsh-mr-settings-text"},A("span",{className:"dsh-mr-settings-title"},r("settingsRow")),A("span",{className:"dsh-mr-settings-desc"},r("settingsRowDescription"))),A("span",{className:"dsh-mr-settings-value"},c,A(Vo))))}function Jo({id:e,label:t,hint:r,value:n,error:o,disabled:s,onChange:c,limits:a,t:d}){let l=`dsh-mr-${e}`;return A("div",{className:"dsh-mr-field"},A("label",{htmlFor:l},t),A("input",{id:l,className:"dsh-mr-input",type:"number",inputMode:"numeric",step:1,min:a.min,max:a.max,value:n,disabled:s,"aria-invalid":o?!0:void 0,onChange:u=>c(u.target.value)}),o?A("p",{className:"dsh-mr-error"},qt(d(o),a)):null,A("p",{className:"dsh-mr-hint"},qt(r,a)))}function Jn({id:e,label:t,hint:r,checked:n,disabled:o,onChange:s}){return A("div",{className:"dsh-mr-field"},A("label",{className:"dsh-mr-check",htmlFor:`dsh-mr-${e}`},A("input",{id:`dsh-mr-${e}`,type:"checkbox",checked:n,disabled:o,onChange:c=>s(c.target.checked)}),A("span",null,t)),A("p",{className:"dsh-mr-hint"},r))}function Qo({form:e,t,slashTools:r}){let n=tr(e),{settings:o,issues:s}=It(n.value??{}),c=Ft(n.value),a={...o,...c},d=JSON.stringify(a),[l,u]=(0,B.useState)(()=>Ht(a)),[m,b]=(0,B.useState)(!1),[h,i]=(0,B.useState)(!1),[y,f]=(0,B.useState)(void 0),[S,C]=(0,B.useState)(void 0);if((0,B.useEffect)(()=>{m||u(Ht(a))},[d,m]),(0,B.useEffect)(()=>{if(y===void 0)return;let E=setTimeout(()=>f(void 0),2e3);return()=>clearTimeout(E)},[y]),n.value===void 0&&n.status!=="ready")return A("div",{className:"dsh-mr-settings-page"},A("style",null,Wt),A("p",null,n.status==="error"?t("unavailable"):t("loading")));let R=n.writable!==!1,p=Yo(l),k=(E,N)=>{u(O=>({...O,[E]:N})),b(!0),C(void 0)},x=async E=>{if(!h){i(!0);try{let N=[...Le,...Ne,...Oe].map(_=>({op:"set",path:[_],value:E[_]}));if(!await e.mutate(N)){C(t("saveFailed"));return}b(!1),u(Ht(E)),f(t("saved")),G(E.slashMenuZh!==!1,F().dict)}catch{C(t("saveFailed"))}finally{i(!1)}}},v=h||!R,L=E=>A(Jo,{id:E,label:t(E),hint:t(`${E}Hint`),value:l[E],error:p.errors[E],disabled:v,onChange:N=>k(E,N),limits:_t[E],t}),w=E=>A(Jn,{id:E,label:t(E),hint:t(`${E}Hint`),checked:l[E]===!0,disabled:v,onChange:N=>k(E,N)}),T=E=>A(Jn,{key:E,id:E,label:t(E),hint:t(`${E}Hint`),checked:l[E]!==!1,disabled:v,onChange:N=>k(E,N)});return A("div",{className:"dsh-mr-settings-page"},A("style",null,Wt),A("p",null,t("settingsDescription")),R?null:A(tt,{kind:"error"},t("readOnly")),s.length>0?A(tt,{kind:"error"},t("invalidStored")):null,A("section",{className:"dsh-mr-group"},A("h3",null,t("sectionTools")),Oe.map(T),A(Gn,{slashTools:r,t}),A(Qe,{form:e,t})),A("section",{className:"dsh-mr-group"},A("h3",null,t("sectionLimits")),L("maxMessages"),L("maxRedo"),L("maxAgeDays")),A("section",{className:"dsh-mr-group"},A("h3",null,t("sectionCleanup")),w("pruneOnLimit"),w("pruneOnStartup"),L("pruneIntervalMinutes")),A("section",{className:"dsh-mr-group"},A("h3",null,t("sectionStorage")),w("persist")),A("div",{className:"dsh-mr-actions"},A("button",{type:"button",className:"dsh-mr-btn dsh-mr-btn-primary",disabled:v||!m||!p.ok,onClick:()=>x(p.value)},t("save")),A("button",{type:"button",className:"dsh-mr-btn",disabled:v,onClick:()=>x({...Re,...Ft({})})},t("reset"))),A(tt,{kind:"error"},S),A(tt,{kind:"status"},y))}function es(e,t=nt){for(let r of e.slots.entries?.("sidebar.settings")??[])for(let n of[r?.store,r?.options?.store]){if(!n)continue;let o=[n];try{typeof n.create=="function"&&o.unshift(n.create())}catch{}for(let s of o){let c=s?.actions?.openSection;if(typeof c=="function")return c(t),!0}}throw new Error("Settings navigation is unavailable")}function nr(e,t){let r=e.locale.bind(et),n=()=>es(e,nt),o=(s,c)=>{try{c()}catch(a){console.warn(`chat-toolbox: ${s} unavailable in this DSH version: ${a?.message??a}`)}};o("settings.general.item",()=>e.slots.inject("settings.general.item",()=>e.slots.register({name:"settings.general.item",id:"chat-toolbox",order:26,locale:et,inject:()=>({form:t,openPage:n})},Xo))),o("settings.section",()=>e.slots.inject("settings.section",()=>e.slots.register({name:"settings.section",id:nt,order:26,label:()=>r("settingsNav"),locale:et,inject:()=>({form:t,slashTools:Vn(e)})},Qo))),o("settings.section.icon",()=>e.slots.inject("settings.section.icon",()=>e.slots.register({name:"settings.section.icon",id:nt,order:26,locale:et},Go)))}var fe="cubic-bezier(0.16, 1, 0.3, 1)",rt=`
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
  transition: background-color 100ms ease, color 100ms ease, opacity 100ms ease, transform 120ms ${fe};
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
  transition: background-color 100ms ease, color 100ms ease, opacity 100ms ease, transform 120ms ${fe};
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
  animation: dsh-mr-dock-in 180ms ${fe};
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
  transition: background-color 100ms ease, opacity 100ms ease, transform 120ms ${fe};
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
  animation: dsh-mr-toast-in 200ms ${fe};
  transition: opacity 150ms ease, transform 150ms ${fe};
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
  transition: background-color 100ms ease, opacity 100ms ease, transform 120ms ${fe};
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
`;var P=W(require("react"),1);function ae(){return P.default.createElement("svg",{viewBox:"0 0 16 16",width:15,height:15,fill:"none","aria-hidden":!0},P.default.createElement("path",{d:"M6 4.2L2.8 7.4L6 10.6",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round",strokeLinejoin:"round"}),P.default.createElement("path",{d:"M3.2 7.4H9.6C11.7 7.4 13.4 9.1 13.4 11.2C13.4 12.1 13.1 12.9 12.6 13.5",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round"}))}function rr(){return P.default.createElement("svg",{viewBox:"0 0 16 16",width:15,height:15,fill:"none","aria-hidden":!0},P.default.createElement("rect",{x:5.2,y:5.2,width:8.2,height:8.2,rx:1.8,stroke:"currentColor",strokeWidth:1.4}),P.default.createElement("path",{d:"M10.8 5.2V3.8C10.8 2.9 10.1 2.2 9.2 2.2H3.8C2.9 2.2 2.2 2.9 2.2 3.8V9.2C2.2 10.1 2.9 10.8 3.8 10.8H5.2",stroke:"currentColor",strokeWidth:1.4,strokeLinecap:"round"}))}function ot(){return P.default.createElement("svg",{viewBox:"0 0 16 16",width:15,height:15,fill:"none","aria-hidden":!0},P.default.createElement("path",{d:"M3.2 8.4L6.4 11.6L12.8 4.8",stroke:"currentColor",strokeWidth:1.6,strokeLinecap:"round",strokeLinejoin:"round"}))}function or(){return P.default.createElement("svg",{viewBox:"0 0 16 16",width:16,height:16,fill:"none","aria-hidden":!0},P.default.createElement("circle",{cx:8,cy:8,r:6.2,stroke:"currentColor",strokeWidth:1.5}),P.default.createElement("path",{d:"M8 4.8V8.4",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round"}),P.default.createElement("circle",{cx:8,cy:11,r:.85,fill:"currentColor"}))}function sr(){return P.default.createElement("svg",{viewBox:"0 0 16 16",width:14,height:14,fill:"none","aria-hidden":!0},P.default.createElement("path",{d:"M4.5 4.5L11.5 11.5M11.5 4.5L4.5 11.5",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round"}))}function ie(){return P.default.createElement("svg",{viewBox:"0 0 16 16",width:15,height:15,fill:"none","aria-hidden":!0},P.default.createElement("circle",{cx:8,cy:8,r:5.8,stroke:"currentColor",strokeWidth:1.7,strokeOpacity:.25}),P.default.createElement("path",{d:"M8 2.2A5.8 5.8 0 0 1 13.8 8",stroke:"currentColor",strokeWidth:1.7,strokeLinecap:"round"}))}var Kt=`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%23000' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M13.6 7.9c0 2.4-2.5 4.3-5.6 4.3-.8 0-1.5-.1-2.2-.4L3 13.4l.6-2.1C2.5 10.3 2.4 9.1 2.4 7.9c0-2.4 2.5-4.3 5.6-4.3s5.6 1.9 5.6 4.3Z'/%3E%3C/svg%3E")`;var ct=":not(:has(.bt-title-toggle, .bt-leftcol, .bt-foot-account, [data-bt-layout], [data-bt-motion]))",Ie=`html${ct}`,ts="[data-slot='sidebar'] > div",Q=`${Ie} ${ts}:has([data-sidebar-scrollport])`,ar=`${Q} > div:has(> [data-sidebar-scrollport])`,K=`${Q} [data-sidebar-scrollport] > nav`,ir=`${Q} > div:has(> button[data-sidebar-toggle]):has([data-slot='sidebar.brand.name'])`,ns=`${ir} > button[data-sidebar-toggle]`,q=`${Q} > div:has(> [data-slot='sidebar.session.action'])`,de=`${Q} > div > div:has(> [data-slot='sidebar.settings'])`,Yt="[data-slot='sidebar'] [data-sidebar-toggle]",lr=`html[data-windows-titlebar]${ct} [data-sidebar-collapsed='true']:not([data-sidebar-drawer])`,cr=`${lr} > div:has(> [data-slot='sidebar'])`,rs=`${lr} > div:has(> div [data-slot='main'])`,be=`${cr} > [data-slot='sidebar'] > div:not(:has([data-sidebar-scrollport]))`,at=`${be} > div:has(> [data-slot='sidebar.session.action'])`,le=`${at} > [data-slot='sidebar.session.action'] > button:first-child`,Gt=`${be} > div:has(> button[data-sidebar-toggle])`,Vt=`${Gt} > button[data-sidebar-toggle]`,it=`${be} > div:has(> div > nav)`,ge=`${it} > div > nav`,lt=`${be} > div:has(> div > [data-slot='sidebar.settings'])`,st=`${lt} > div:has(> [data-slot='sidebar.settings'])`,ce=`:is(${Q}, ${be}) button.bt-return`,os=`${K}, ${ge}`,Me="data-mr-sidebar-snap",ss=`${K} button[aria-label], ${de} button[aria-haspopup="menu"][aria-label], ${de} button.bt-settings-trigger[aria-label]`,dr=os,ur=ss,je=`
/* Windows caption menu (\u5E94\u7528 / \u7F16\u8F91): the desktop preload positions it with
   --dsh-windows-menu-start (48px expanded, 84px collapsed by the host sidebar).
   The activity bar keeps the caption's left edge free in both states, so pin
   the menu flush left at the rail's icon inset and never shift it on toggle.
   DS Bot mode replaces the activity bar with its own team view and puts its
   sidebar switch (.bt-title-toggle) at the caption's left edge, so there the
   host's own offset must stand: skip the pin whenever DS Bot mode is active. */
html[data-windows-titlebar]${ct},
html[data-windows-titlebar]${ct}:has([data-sidebar-collapsed='true']) {
  --dsh-windows-menu-start: 6px !important;
}

/* VS Code-style activity bar: a 46px icon column down the left edge of the
   sidebar. The chat button at its head is the sidebar's existing collapse
   toggle, re-skinned; the global panel navigation follows below it and the
   account/settings launcher sits at its foot. The workspace/session list
   scrolls independently to the right of the column, and the whole column
   survives the sidebar collapsing to its rail. */
${Q} {
  position: relative;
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

${ar} {
  position: static;
  container-type: normal;
  /* Offset the content column to make room for the icon column. */
  padding-inline-start: 46px;
}

/* The region's bottom fade goes with the released containing block: anchored to
   the root it would paint its gradient over the account button. The region no
   longer scrolls either, so it has nothing left to fade. */
${ar} > span[aria-hidden='true'] {
  display: none;
}

/* The scrolling viewport no longer owns the navigation row: the nav is lifted
   into the icon column and the workspace list keeps the full height. Its own
   size/scroll-state containment must go too, or it becomes the navigation's
   containing block in the region's place. */
${Ie} [data-slot='sidebar'] > div [data-sidebar-scrollport]:has([data-slot='sidebar.workspaces']) {
  grid-template-rows: 8px 0 2px minmax(0, 1fr);
  align-content: stretch;
  container-type: normal;
  overflow-x: clip;
  overflow-y: clip;
}

${K} {
  position: absolute;
  z-index: 1;
  inset-block: 0;
  /* The nav now resolves against the sidebar root's padding box, so it carries
     the column's own inline padding (the same 8px the account button uses)
     instead of inheriting the scroll region's offset. */
  inset-inline-start: var(--dsh-sidebar-inline-padding, 8px);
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

${K}::-webkit-scrollbar {
  display: none;
}

${K} > div {
  position: relative;
  flex: none;
  width: 36px;
  margin: 0;
  border-inline: 0;
}

${K} > div > :nth-child(n + 2) {
  display: none;
}

/* Keep the panel glyph at one size in both sidebar states. The host passes 16
   while expanded and 18 while collapsed; without this the icons pop when the
   sidebar toggles even though their boxes do not move. */
${K} button svg {
  width: 18px;
  height: 18px;
}

${K} button {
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

${K} button > span:not(:first-child) {
  display: none;
}

${K} > div:has(button[aria-current='page'])::before {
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
${ns} {
  position: absolute;
  z-index: 2;
  top: 8px;
  inset-inline-start: 10px;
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
${Yt} > svg,
${Yt} > span:not([data-slot]) {
  display: none !important;
}

${Yt}::before {
  content: '';
  width: 18px;
  height: 18px;
  background-color: currentColor;
  -webkit-mask-image: ${Kt};
  mask-image: ${Kt};
  -webkit-mask-position: center;
  mask-position: center;
  -webkit-mask-size: 18px 18px;
  mask-size: 18px 18px;
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
}

/* Foot of the column: the account/settings launcher leaves the sidebar flow and
   anchors to the bottom of the icon column. */
${de} {
  position: absolute;
  z-index: 2;
  bottom: 8px;
  inset-inline-start: 8px;
  width: 40px;
  align-items: center;
}

${de} button[aria-haspopup='menu'] {
  width: 36px;
  height: 36px;
  margin-inline: auto;
  padding: 0;
  justify-content: center;
  gap: 0;
  border-inline: 0;
  background-clip: border-box;
}

${de} button[aria-haspopup='menu'] > span:not(:first-child) {
  display: none;
}

/* Footer actions (DS Bot's "Back to DS Bot") share the foot area with the
   account launcher. Lifting the launcher into the icon column left them in the
   sidebar flow below the full-height workspace region, i.e. off screen. Pin them
   into the column just above the account button, and push the additive session
   actions (import) up one slot to make room. */
${Q} > div > div:has(button.bt-return):not(:has([data-slot='sidebar.settings'])) {
  position: absolute;
  z-index: 2;
  bottom: 52px;
  inset-inline-start: 8px;
  width: 40px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  margin: 0;
  padding: 0;
}

${Q}:has(button.bt-return) > div:has(> [data-slot='sidebar.session.action']) {
  inset-block-end: 92px;
}

/* Brand row and New Session keep clear of the icon column. */
${ir} {
  padding-inline-start: 46px;
}

/* Expanded: lift the New Session row out of the sidebar head into the icon
   column, matching the collapsed rail. The row spans the column (top to just
   above the account button) without intercepting clicks; its real New Session
   button takes the second slot (y=48, the band the nav already reserves) and
   additive actions such as DeepSeek chat import stack at the column foot. */
${q} {
  position: absolute;
  z-index: 2;
  inset-block: 0 52px;
  inset-inline-start: var(--dsh-sidebar-inline-padding, 8px);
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

${q} > [data-slot='sidebar.session.action'] {
  position: static;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  width: 40px;
}

${q} > [data-slot='sidebar.session.action'] > *,
${q} > :not([data-slot='sidebar.session.action']) {
  pointer-events: auto;
}

${q} > [data-slot='sidebar.session.action'] > button:first-child {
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

${q} > [data-slot='sidebar.session.action'] > button:first-child:hover {
  background-color: var(--dsw-alias-interactive-bg-hover);
}

${q} > [data-slot='sidebar.session.action'] > button:first-child:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}

${q} > [data-slot='sidebar.session.action'] > button:first-child > span {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  min-width: 0;
  overflow: visible;
  mask-image: none;
}

${q} > [data-slot='sidebar.session.action'] > button:first-child > span > span {
  width: auto;
  gap: 0;
  justify-content: center;
}

${q} > [data-slot='sidebar.session.action'] > button:first-child > span > span > span,
${q} > [data-slot='sidebar.session.action'] > button:first-child > span + span {
  display: none;
}

/* Additive session actions (for example DeepSeek chat import) sit at the foot
   of the icon column in both states. The host renders them as a 38px bordered
   elevated card with a 14px glyph when expanded vs a flat 36px transparent
   rail icon with an 18px glyph when collapsed; match the rail look in wide
   mode so toggling keeps the button's size, chrome, and position identical. */
${q} > [data-slot='sidebar.session.action'] > button:not(:first-child) {
  width: 36px;
  height: 36px;
  min-height: 36px;
  padding: 0;
  border: 0.5px solid transparent;
  border-radius: var(--dsw-radius-md, 12px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
}

${q} > [data-slot='sidebar.session.action'] > button:not(:first-child):hover {
  background: var(--dsw-alias-interactive-bg-hover);
}

${ce} {
  width: 36px;
  height: 36px;
  min-height: 36px;
  padding: 0;
  border: 0.5px solid transparent;
  border-radius: var(--dsw-radius-md, 12px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
}

${ce}:hover {
  background: var(--dsw-alias-interactive-bg-hover);
}

/* DS Bot's "Back to DS Bot" footer action (rendered only outside DS-Bot mode)
   ships its own pill: 999px radius, tinted fill, label + swap glyph and a
   scale-down press. Reuse the activity-bar icon look above instead: an icon-only
   36px square, the same hover fill, no press transform, and the shared focus
   ring. Its accessible name and title still carry the label. */
${ce} {
  justify-content: center;
  gap: 0;
  font: inherit;
  transition: background-color 0.12s ease;
}

${ce}:active {
  transform: none;
}

${ce}:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}

${ce} > .bt-return-name,
${ce} > .bt-return-swap {
  display: none;
}

${ce} > .bt-mark {
  width: 18px !important;
  height: 18px !important;
}

${q} > [data-slot='sidebar.session.action'] > button:not(:first-child) svg,
${at} > [data-slot='sidebar.session.action'] > button:not(:first-child) svg {
  width: 18px;
  height: 18px;
}

${Ie} [data-slot='sidebar'] [data-sidebar-scrollport] > div:has(> [data-slot='sidebar.workspaces']) {
  height: 100%;
  min-height: 0;
}

${Ie} [data-slot='sidebar'] [data-sidebar-scrollport] > div > [data-slot='sidebar.workspaces'] > * {
  flex: 1 1 0%;
  height: 100%;
  max-height: 100%;
  min-height: 0;
}

${Ie} [data-slot='sidebar'] [data-sidebar-scrollport] [data-slot='sidebar.workspaces'] [data-sidebar-list-area] {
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
${cr} {
  box-sizing: border-box;
  width: 56px;
  overflow: visible;
  background: var(--dsw-specific-sidebar-fill);
  border-inline-end: 0.5px solid var(--dsw-alias-border-l3);
}

${rs} {
  margin-inline-start: 56px;
}

${be} {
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
${Gt} {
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

${Vt} {
  position: static;
  flex: none;
  width: 36px;
  height: 36px;
  margin: 0;
  border-radius: var(--dsw-radius-md, 12px);
  color: var(--dsw-alias-label-primary);
}

${Vt}::before {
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
${le} {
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
${q} > [data-slot='sidebar.session.action'] > button:first-child svg,
${le} svg {
  width: 18px;
  height: 18px;
}

${le}:hover {
  background-color: var(--dsw-alias-interactive-bg-hover);
}

${le}:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}

/* The host keeps the bar's label layout in the rail: a 100cqw content row with
   a 6px gap before the zero-width label, plus a shortcut hint that appears on
   hover. Both push the glyph off-centre. Centre the glyph alone, as
   .panelGlyph does, and keep the hint and label out of the 36px box. */
${le} > span {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  min-width: 0;
  overflow: visible;
  mask-image: none;
}

${le} > span > span {
  width: auto;
  gap: 0;
  justify-content: center;
}

${le} > span > span > span,
${le} > span + span {
  display: none;
}

${at} {
  order: 2;
  flex: none;
  align-items: center;
  box-sizing: border-box;
  width: 56px;
  margin: 0 0 52px;
}

${be}:has(button.bt-return) > div:has(> [data-slot='sidebar.session.action']) {
  margin-bottom: 92px;
}

/* The workspace region stays hidden by the host's collapsed layout. Its top
   edge clears the chat toggle and the New Session slot above, so the panel
   navigation starts at the same y=128 as it does in the expanded column. */
${it} {
  order: 1;
  position: static;
  flex: 1 1 auto;
  min-height: 0;
  margin-top: 44px;
}

${it} > div {
  flex: 1 1 auto;
  min-height: 0;
}

${it} > span[aria-hidden='true'] {
  display: none;
}

${ge} {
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

${ge}::-webkit-scrollbar {
  display: none;
}

${ge} > div {
  position: relative;
  flex: none;
  width: 36px;
  margin: 0;
  border-inline: 0;
}

${ge} button {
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

${ge} > div:has(button[aria-current='page'])::before {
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
${lt} {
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

${st} {
  display: flex;
  justify-content: center;
  width: 36px;
}

/* Host SettingsRoot sets different vertical margins on .triggerRow in wide
   (4px 0) vs collapsed rail (8px 0 10px), shifting the account button by 6px
   on toggle and crowding it against the 52px import action while collapsed.
   Pin both states to 4px 0 so the 36x36 account button stays fixed at
   bottom: 12px with a uniform 4px gap below the import action. */
${de} > [data-slot='sidebar.settings'] > div,
${st} > [data-slot='sidebar.settings'] > div {
  margin: 4px 0;
}

/* When AccountMenu is unavailable in Classic Agent mode, DS Bot's SettingsShell
   renders button.bt-settings-trigger inside .bt-settings-row; match the 36x36
   activity-bar icon square in both wide and rail states. */
${de} button.bt-settings-trigger,
${st} button.bt-settings-trigger {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  margin-inline: auto;
  padding: 0;
  gap: 0;
}

${de} button.bt-settings-trigger > .bt-settings-trigger-label,
${st} button.bt-settings-trigger > .bt-settings-trigger-label {
  display: none;
}

/* The host fades and slides the collapsed rail's controls in (.railIn:
   opacity 0 plus a 49px translation). The activity bar now occupies the same
   coordinates in both states, so that entry animation reads as the navigation
   blinking out and back in. Keep the controls visually stable and let only the
   column track animate. */
${K},
${ge},
${Gt},
${Vt},
${at} > [data-slot='sidebar.session.action'] > *,
${lt},
${lt} * {
  animation: none !important;
}

/* The centre column is drawn above the sidebar while the frame's grid track
   animates from 0 to the expanded width. Before the track passes 56px, that
   white window edge therefore covers the rail instead of being covered by it.
   The sidebar toggle is a discrete state swap: suppress only the track and root
   width transitions for that commit, so the rail and the centre change place
   atomically. Other frame transitions (right panel, fold, viewport) keep their
   animation. */
html[data-windows-titlebar][${Me}] [data-animating] {
  transition: none !important;
}

html[data-windows-titlebar][${Me}] [data-slot='sidebar'] > div {
  transition: none !important;
}
`;var $=W(require("react"),1),wr=require("react");var D=W(require("react"),1),hr=require("react-dom");function as({label:e,position:t,id:r}){let n=(0,D.useRef)(null),[o,s]=(0,D.useState)({left:0,top:0,visibility:"hidden"});return(0,D.useLayoutEffect)(()=>{if(t===null||n.current===null||typeof window>"u")return;let c=n.current.getBoundingClientRect(),a=8,d=c.width/2,l=Math.max(a+d,Math.min(t.left,window.innerWidth-a-d)),u=t.side==="bottom",m=t.bottom+8+c.height<=window.innerHeight-a,b=t.top-8-c.height>=a,h=u&&m||!b;s({left:l,top:h?t.bottom+8:t.top-8,transform:h?"translate(-50%, 0)":"translate(-50%, -100%)",visibility:"visible"})},[e,t]),t===null||!e||typeof document>"u"||!document.body?null:(0,hr.createPortal)(D.default.createElement("div",{ref:n,id:r,role:"tooltip",className:"dsh-mr-tooltip",style:o},e),document.body)}function ye({className:e,label:t,side:r="bottom",disabled:n=!1,busy:o=!1,onClick:s,children:c,"data-recall-trigger":a}){let[d,l]=(0,D.useState)(null),u=(0,D.useId)(),m=(0,D.useCallback)(h=>{if(typeof h?.currentTarget?.getBoundingClientRect!="function")return;let i=h.currentTarget.getBoundingClientRect();l({left:i.left+i.width/2,top:i.top,bottom:i.bottom,side:r})},[r]),b=(0,D.useCallback)(()=>{l(null)},[]);return(0,D.useEffect)(()=>{if(d===null||typeof window>"u")return;let h=()=>{l(null)},i=y=>{y.key==="Escape"&&l(null)};return window.addEventListener("scroll",h,!0),window.addEventListener("resize",h),window.addEventListener("keydown",i),()=>{window.removeEventListener("scroll",h,!0),window.removeEventListener("resize",h),window.removeEventListener("keydown",i)}},[d]),D.default.createElement(D.default.Fragment,null,D.default.createElement("button",{type:"button",className:e,"aria-label":t,"aria-describedby":d===null?void 0:u,"aria-disabled":n||void 0,"aria-busy":o||void 0,"data-recall-trigger":a,onClick:n?void 0:h=>{l(null),s?.(h)},onMouseEnter:m,onMouseLeave:b,onFocus:m,onBlur:b},c),D.default.createElement(as,{label:t,position:d,id:u}))}var dt=require("react");function pr(e){return String(e).padStart(2,"0")}function mr(e,t,r=Date.now()){if(typeof e!="number"||!Number.isFinite(e))return"";let n=new Date(e),o=new Date(r),s=`${pr(n.getHours())}:${pr(n.getMinutes())}`;if(n.getFullYear()===o.getFullYear()&&n.getMonth()===o.getMonth()&&n.getDate()===o.getDate())return s;let c={y:n.getFullYear(),m:n.getMonth()+1,d:n.getDate()};return`${n.getFullYear()===o.getFullYear()?t("clock.md",c):t("clock.ymd",c)} ${s}`}function fr(){let[e,t]=(0,dt.useState)(()=>{let r=new Date;return r.setHours(0,0,0,0),r.getTime()});return(0,dt.useEffect)(()=>{let r=new Date;r.setHours(24,0,0,0);let n=Math.max(r.getTime()-Date.now(),1e3),o=setTimeout(()=>{let s=new Date;s.setHours(0,0,0,0),t(s.getTime())},n);return()=>{clearTimeout(o)}},[e]),e}var gr=Object.freeze({}),br=Object.freeze([]),Te=()=>!0,yr=()=>!1,xr=()=>!0;function ut(e){let t=Array.isArray(e)?e:[],r=[],n=[],o=[];for(let s of t){if(!s||typeof s!="object"){o.push(s);continue}s.type==="text"&&typeof s.text=="string"?r.push(s.text):s.type==="image"&&s.attachment!==void 0?n.push({type:"image",image:{attachment:s.attachment}}):s.type==="file"&&s.attachment!==void 0?n.push({type:"file",file:s.attachment}):o.push(s)}return{text:r.join(""),attachments:n,extraBlocks:o}}function vr(e){if(e.defaultPrevented||e.isComposing)return!0;let r=(typeof document<"u"?document.activeElement:null)||e.target;if(!r||typeof r!="object")return!1;if(r.isContentEditable)return!0;let n=typeof r.tagName=="string"?r.tagName.toUpperCase():"";return!!(n==="INPUT"||n==="TEXTAREA"||n==="SELECT"||typeof r.closest=="function"&&r.closest('[contenteditable="true"], [contenteditable=""], [role="dialog"], [role="menu"], [role="listbox"]'))}var $e=(0,$.memo)(function({sessionId:t,node:r,renderFactorySlot:n,loadImage:o,renderSlotChain:s,ownsBeforeSlot:c=!1,useSession:a,useChat:d,useAccess:l,recallStore:u,onRecallMessage:m,t:b}){let h=r.data,i=(0,$.useMemo)(()=>ut(h.content),[h.content]),y=(0,$.useMemo)(()=>({text:i.text,attachments:i.attachments,extraBlocks:i.extraBlocks,...h.referenceLabels===void 0?{}:{referenceLabels:h.referenceLabels}}),[i,h.referenceLabels]),f=(0,$.useMemo)(()=>({...gr,...h.referenceLabels===void 0?{}:{sessionLabels:h.referenceLabels},...h.skillNames===void 0?{}:{skillNames:h.skillNames}}),[h.referenceLabels,h.skillNames]),S=a(V=>V.subagent),C=a(V=>V.removed),R=typeof l=="function"?l:Te,p=R("session/fork"),k=R("session/prompt"),v=(typeof d=="function"?d:xr)(V=>{let Tt=V?.order,Cn=V?.nodes;if(!Array.isArray(Tt)||!Cn)return!0;for(let kt=Tt.length-1;kt>=0;kt-=1){let Ce=Cn.get(Tt[kt]);if(Ce&&(Ce.kind==="user"||Ce.kind==="steering")&&Ce.data?.source?.kind==="user")return Ce.data.seq===h.seq}return!0}),w=h.source?.kind==="user"&&Number.isSafeInteger(h.seq)&&S===null&&!C&&p!==!1&&k!==!1,T=(0,wr.useSyncExternalStore)(V=>u.subscribe(V),()=>u.getSnapshot()),E=`seq:${h.seq}`,N=T.busySessionId===t&&T.busyTargetKey===E,O=T.busySessionId!==null||T.undoing,[_,M]=(0,$.useState)(!1),U=(0,$.useRef)(null);(0,$.useEffect)(()=>()=>{U.current!==null&&clearTimeout(U.current)},[]);let te=(0,$.useCallback)(()=>{let V=y.text;typeof navigator>"u"||typeof navigator.clipboard?.writeText!="function"||Promise.resolve(navigator.clipboard.writeText(V)).then(()=>{M(!0),U.current!==null&&clearTimeout(U.current),U.current=setTimeout(()=>{M(!1)},1600)},()=>{})},[y.text]),ne=fr(),ue=mr(h.time,b,ne),jr=N?b("recalling"):O?b("error.busy"):r.kind==="steering"?b(v?"recall.steeringTooltip":"recall.steeringTooltipWithLater"):b(v?"recall.tooltip":"recall.tooltipWithLater");return $.default.createElement("div",{className:"dsh-mr-user-row","data-chat-steering-batch":r.kind==="steering"&&h.batchStart===!0?"start":void 0},c&&typeof s=="function"?s("conversation.chat.user.before",{source:h.source,kind:r.kind},{fallback:null}):null,n("conversation.chat.user.content",{content:y,loadImage:o,facts:f,interactive:!0}),$.default.createElement("div",{className:"dsh-mr-actions","data-busy":N?"true":void 0},ue!==""?$.default.createElement("span",{className:"dsh-mr-time"},ue):null,$.default.createElement(ye,{className:"dsh-mr-action",label:b(_?"copied":"copy"),side:"bottom",onClick:te},$.default.createElement(_?ot:rr)),w?$.default.createElement(ye,{className:"dsh-mr-action",label:jr,side:"bottom",disabled:O,busy:N,"data-recall-trigger":"message",onClick:()=>{m(t,h.seq)}},N?$.default.createElement("span",{className:"dsh-mr-spinner"},$.default.createElement(ie)):$.default.createElement(ae)):null))});var z=W(require("react"),1),Sr=require("react");var is=Object.freeze({collapseWhitespace:!0,trimWhitespace:!0});function Xt({sessionId:e,renderFactorySlot:t,useSession:r,useProjection:n,useAccess:o,recallStore:s,onRecallPending:c,t:a}){let d=n("inbox"),l=r(f=>f.subagent),u=r(f=>f.removed),b=(typeof o=="function"?o:Te)("session/prompt"),h=(0,z.useMemo)(()=>{let f=d?.["next-step"];return!Array.isArray(f)||f.length===0?br:f.filter(S=>S?.source?.kind==="user")},[d]),i=(0,Sr.useSyncExternalStore)(f=>s.subscribe(f),()=>s.getSnapshot());if(l!==null||u||b===!1||h.length===0)return null;let y=i.busySessionId!==null||i.undoing;return z.default.createElement("div",{className:"dsh-mr-dock","data-message-recall-pending-dock":""},z.default.createElement("div",{className:"dsh-mr-dock-panel"},z.default.createElement("ul",{className:"dsh-mr-dock-list","aria-label":a("pending.count",{n:h.length})},h.map(f=>{let S=ut(f.content),C=S.text.replace(/\s+/g," ").trim(),R=S.attachments.length,p=R===1?a("pending.withAttachmentsOne"):R>1?a("pending.withAttachments",{n:R}):"",k=R<=1?a("pending.attachmentOnlyOne"):a("pending.attachmentOnly",{n:R}),x=C!==""?`${C}${p}`:k,v=C!==""&&typeof t=="function"?z.default.createElement(z.default.Fragment,null,t("conversation.user.text",{text:S.text,facts:is,interactive:!1,ellipsis:!0}),p!==""?z.default.createElement("span",null,p):null):x,L=`item:${f.id}`,w=i.busySessionId===e&&i.busyTargetKey===L;return z.default.createElement("li",{key:f.id,className:"dsh-mr-dock-row"},z.default.createElement("span",{className:"dsh-mr-dock-badge"},a("pending.label")),z.default.createElement("span",{className:"dsh-mr-dock-preview",title:x},v),z.default.createElement("button",{type:"button",className:"dsh-mr-dock-btn","aria-disabled":y||void 0,"aria-busy":w||void 0,"aria-label":`${a("pending.recall")}: ${x}`,"data-recall-trigger":"pending-steering",onClick:y?void 0:()=>{c(e,String(f.id))}},w?z.default.createElement("span",{className:"dsh-mr-spinner"},z.default.createElement(ie)):z.default.createElement(ae),z.default.createElement("span",null,a(w?"recalling":"pending.recall"))))}))))}var xe=W(require("react"),1),Tr=require("react");function Jt({sessionId:e,useSession:t,useProjection:r,useChat:n,useAccess:o,recallStore:s,onRecallLatest:c,t:a}){let d=t(x=>x.subagent),l=t(x=>x.removed),u=r("inbox"),m=typeof o=="function"?o:Te,b=m("session/fork"),h=m("session/prompt"),y=(typeof n=="function"?n:yr)(x=>{let v=x?.order,L=x?.nodes;if(!Array.isArray(v)||!L)return!1;for(let w=v.length-1;w>=0;w-=1){let T=L.get(v[w]);if(T&&(T.kind==="user"||T.kind==="steering")&&T.data?.source?.kind==="user")return!0}return!1}),f=(0,xe.useMemo)(()=>{let x=u?.["next-step"],v=u?.["next-turn"];return Array.isArray(x)&&x.some(L=>L?.source?.kind==="user")||Array.isArray(v)&&v.some(L=>L?.source?.kind==="user")},[u]),S=(0,Tr.useSyncExternalStore)(x=>s.subscribe(x),()=>s.getSnapshot());if(!(d===null&&!l&&b!==!1&&h!==!1&&(y||f)))return null;let R=S.busySessionId===e&&S.busyTargetKey==="latest",p=S.busySessionId!==null||S.undoing,k=a(R?"recalling":p?"error.busy":f?"header.recallPending":"header.recallLast");return xe.default.createElement(ye,{className:"dsh-mr-header-btn",label:k,side:"bottom",disabled:p,busy:R,"data-recall-trigger":"header-latest",onClick:()=>{c(e)}},R?xe.default.createElement("span",{className:"dsh-mr-spinner"},xe.default.createElement(ie)):xe.default.createElement(ae))}var Y=W(require("react"),1);function ls(){return Y.default.createElement("svg",{viewBox:"0 0 16 16",width:15,height:15,fill:"none","aria-hidden":!0},Y.default.createElement("path",{d:"M2.6 13L5.4 4.4L8.2 13",stroke:"currentColor",strokeWidth:1.4,strokeLinecap:"round",strokeLinejoin:"round"}),Y.default.createElement("path",{d:"M3.6 10.2H7.2",stroke:"currentColor",strokeWidth:1.3,strokeLinecap:"round"}),Y.default.createElement("path",{d:"M10.4 4.6H14.2",stroke:"currentColor",strokeWidth:1.3,strokeLinecap:"round"}),Y.default.createElement("circle",{cx:12.3,cy:3.2,r:.7,fill:"currentColor"}),Y.default.createElement("path",{d:"M11.1 6.4L13.6 8.8M13.6 6.4L11.1 8.8",stroke:"currentColor",strokeWidth:1.3,strokeLinecap:"round"}))}function Qt({t:e}){let t=(0,Y.useSyncExternalStore)(Fe,X,X),r=t.enabled===!1?e("chatZh.toggleOff"):t.mode==="zh"?e("chatZh.toggleZh"):e("chatZh.toggleBilingual");return Y.default.createElement(ye,{className:"dsh-mr-header-btn",label:r,side:"bottom",onClick:()=>{let n=Ve(t);se({enabled:n.enabled,mode:n.mode,target:t.target,dict:t.dict}),Ye({chatZh:n.enabled,chatZhMode:n.mode})}},Y.default.createElement(ls))}var j=W(require("react"),1),kr=require("react");function en(e,t){if(e.kind==="error")return{title:t(e.errorKey||"error.failed"),subtitle:"",warning:""};if(e.kind==="restored")return{title:t("toast.restored"),subtitle:"",warning:""};let r,n=Math.max(0,(e.removedMessageCount??1)-1);e.kind==="pending-recalled"?r=t("toast.pendingRecalled"):n===1?r=t("toast.recalledMultipleOne"):n>1?r=t("toast.recalledMultiple",{n}):r=t("toast.recalledSingle");let o=[];e.draftStatus==="filled"?o.push(t("toast.backfilled")):e.draftStatus==="preserved"&&o.push(t("toast.draftPreserved"));let s=e.attachmentCount??0;s===1?o.push(t("toast.attachmentsNoteOne")):s>1&&o.push(t("toast.attachmentsNote",{n:s}));let c=e.lostDraftAttachmentCount??0;return c===1?o.push(t("toast.lostDraftAttachmentsOne")):c>1&&o.push(t("toast.lostDraftAttachments",{n:c})),e.archiveWarning&&o.push(t("toast.archiveWarning")),{title:r,subtitle:o.join(" \xB7 "),warning:e.hadToolCalls?t("toast.toolsWarning"):""}}function tn({recallStore:e,onUndo:t,onReplaceDraft:r,onDismiss:n,t:o}){let s=(0,kr.useSyncExternalStore)(C=>e.subscribe(C),()=>e.getSnapshot()),{toast:c,undoing:a}=s,[d,l]=(0,j.useState)(!1),u=c?.id??null,m=c?.durationMs??2e3;if((0,j.useEffect)(()=>{l(!1)},[u]),(0,j.useEffect)(()=>{if(u===null||d||a)return;let C=setTimeout(()=>{n()},m);return()=>{clearTimeout(C)}},[u,m,d,a,n]),(0,j.useEffect)(()=>{if(u===null||a||typeof window>"u")return;let C=R=>{R.key==="Escape"&&(vr(R)||n())};return window.addEventListener("keydown",C),()=>{window.removeEventListener("keydown",C)}},[u,a,n]),!c)return null;let{title:b,subtitle:h,warning:i}=en(c,o),y=c.tone??"success",f=c.draftStatus==="preserved"&&(!!c.pendingDraftText||Array.isArray(c.pendingAttachments)&&c.pendingAttachments.length>0),S=!!c.canUndo;return j.default.createElement("div",{className:"dsh-mr-overlay","data-message-recall-overlay":""},j.default.createElement("div",{className:"dsh-mr-toast","data-tone":y,"data-paused":d||a?"true":void 0,role:y==="error"?"alert":"status","aria-live":y==="error"?"assertive":"polite","aria-atomic":!0,onMouseEnter:()=>{l(!0)},onMouseLeave:()=>{l(!1)},onFocusCapture:()=>{l(!0)},onBlurCapture:C=>{C.currentTarget.contains(C.relatedTarget)||l(!1)}},j.default.createElement("span",{className:"dsh-mr-toast-icon","aria-hidden":!0},j.default.createElement(y==="success"?ot:or)),j.default.createElement("div",{className:"dsh-mr-toast-body"},j.default.createElement("span",{className:"dsh-mr-toast-title"},b),h!==""?j.default.createElement("span",{className:"dsh-mr-toast-sub"},h):null,i!==""?j.default.createElement("span",{className:"dsh-mr-toast-warn"},i):null),j.default.createElement("div",{className:"dsh-mr-toast-actions"},f?j.default.createElement("button",{type:"button",className:"dsh-mr-toast-btn",disabled:a,onClick:r},o("toast.replaceDraft")):null,S?j.default.createElement("button",{type:"button",className:"dsh-mr-toast-btn","data-primary":"true",disabled:a,onClick:()=>{t()}},a?j.default.createElement("span",{className:"dsh-mr-spinner"},j.default.createElement(ie)):j.default.createElement(ae),j.default.createElement("span",null,o(a?"toast.undoing":"toast.undo"))):null,j.default.createElement("button",{type:"button",className:"dsh-mr-toast-close","aria-label":o("toast.close"),disabled:a,onClick:n},j.default.createElement(sr))),j.default.createElement("span",{className:"dsh-mr-toast-progress","aria-hidden":!0,style:{animationDuration:`${m}ms`}})))}function nn(){if(typeof document>"u"||typeof MutationObserver!="function"||!document.body)return()=>{};let e=document.documentElement,t=null,r=()=>{t!==null&&(clearTimeout(t),t=null),e.removeAttribute(Me)},n=new MutationObserver(o=>{o.some(s=>s.type==="attributes"&&s.attributeName==="data-sidebar-collapsed")&&(e.setAttribute(Me,""),t!==null&&clearTimeout(t),t=setTimeout(r,250))});return n.observe(document.body,{attributes:!0,subtree:!0,attributeFilter:["data-sidebar-collapsed"]}),()=>{n.disconnect(),r()}}function rn(){if(typeof window>"u"||typeof window.addEventListener!="function")return()=>{};let e=t=>{if(t.defaultPrevented||t.ctrlKey)return;let r=Number(t.deltaX??0),n=Number(t.deltaY??0);if(n===0||Math.abs(r)>Math.abs(n))return;let o=t.target,s=o&&typeof o=="object"?typeof o.closest=="function"?o:o.parentElement:null;if(!s||typeof s.closest!="function")return;let c=s.closest(dr);if(!c)return;let a=(c.scrollHeight??0)-(c.clientHeight??0);if(a<1)return;let d=c.scrollTop??0,l=n>0&&d<a-.5,u=n<0&&d>.5;(l||u)&&t.stopPropagation()};return window.addEventListener("wheel",e,{capture:!0,passive:!0}),()=>{window.removeEventListener("wheel",e,{capture:!0})}}function on(){if(typeof document>"u"||typeof document.addEventListener!="function")return()=>{};let e=new Set,t=r=>{let n=r.target,o=n&&typeof n=="object"?typeof n.closest=="function"?n:n.parentElement:null;if(!o||typeof o.closest!="function")return;let s=o.closest(ur);if(!s)return;let c=s.getAttribute("aria-label");!c||s.getAttribute("title")===c||(s.setAttribute("title",c),e.add(s))};return document.addEventListener("pointerover",t,!0),document.addEventListener("focusin",t,!0),()=>{document.removeEventListener("pointerover",t,!0),document.removeEventListener("focusin",t,!0);for(let r of e)r.removeAttribute("title");e.clear()}}var cs=6;function sn(){if(typeof document>"u"||typeof document.addEventListener!="function"||typeof MutationObserver!="function")return()=>{};let e=null,t=null,r=()=>{if(!e||!e.isConnected)return;let c=e.getAttribute("aria-label");if(!c)return;let a=e.getBoundingClientRect();for(let d of document.body.querySelectorAll("[data-side]")){if(d===e||d.contains(e)||(d.textContent?.trim()??"")!==c.trim())continue;let l=d.offsetWidth,u=d.offsetHeight,m=12,b=Math.max(m,window.innerWidth-l-m),h=Math.min(Math.max(m,a.left),b),i=Math.max(m,a.top-cs),y=`${h}px`,f=`${i}px`;d.style.left!==y&&(d.style.left=y),d.style.top!==f&&(d.style.top=f),d.style.transform!=="none"&&(d.style.transform="none")}},n=()=>{t?.disconnect(),t=null,e=null},o=c=>{let a=c.target,d=a&&typeof a=="object"&&typeof a.closest=="function"?a:a?.parentElement;if(!d||typeof d.closest!="function")return;let l=d.closest("[data-slot='sidebar'] [data-slot='sidebar.session.action'] button[aria-label]");!l||l===e||(n(),e=l,t=new MutationObserver(r),t.observe(document.body,{childList:!0,subtree:!0,attributes:!0,attributeFilter:["style","data-side"]}),r())},s=c=>{if(!e)return;let a=c.relatedTarget;a&&typeof a=="object"&&e.contains(a)||n()};return document.addEventListener("pointerover",o,!0),document.addEventListener("focusin",o,!0),document.addEventListener("pointerout",s,!0),document.addEventListener("focusout",s,!0),()=>{document.removeEventListener("pointerover",o,!0),document.removeEventListener("focusin",o,!0),document.removeEventListener("pointerout",s,!0),document.removeEventListener("focusout",s,!0),n()}}var ht=W(require("react"),1),ln="sidebarPanel",ds="chat-toolbox/panel-unpin",mt="chat-toolbox.panel-unpin",ke="data-chat-toolbox-panel-menu",an="[data-context-menu]",us="data-chat-toolbox-panel-menu-styles",cn=`
[${ke}] {
  min-width: 0 !important;
}
`,hs=10,Ar="[data-slot='sidebar']",Cr="data-sidebar-scrollport",ps="M9.96976 1.70572L13.1554 3.93629L10.9019 8.12317L11.5158 11.605L10.7192 12.7427L2.52767 7.00693L3.3243 5.86922L6.80612 5.25528L9.96976 1.70572Z",ms="M6.05285 9.47511C6.27284 9.16094 6.70586 9.08458 7.02003 9.30457C7.3342 9.52455 7.41055 9.95757 7.19057 10.2717L3.98587 14.4708L3.21223 13.9291L6.05285 9.47511Z";function dn({size:e=16}){return ht.default.createElement("svg",{xmlns:"http://www.w3.org/2000/svg",viewBox:"0 0 16 16",width:e,height:e,fill:"none",strokeWidth:1,"aria-hidden":"true",focusable:"false"},ht.default.createElement("path",{d:ps,fill:"currentColor",stroke:"currentColor",strokeLinejoin:"round"}),ht.default.createElement("path",{d:ms,fill:"currentColor"}))}function un(e,t=mt){return!e||typeof e.inject!="function"||typeof e.register!="function"?()=>{}:e.inject("contextMenu.icon",()=>e.register({name:"contextMenu.icon",key:t},dn))}function fs(e){if(e===null||typeof e!="object")return null;if(typeof e.closest=="function")return e;let t=e.parentElement;return t&&typeof t.closest=="function"?t:null}function Ee(e){let r=fs(e)?.closest("button[aria-label]");if(!r||typeof r.parentElement?.closest!="function")return null;let n=r.parentElement.closest("nav");if(!n||typeof n.closest!="function"||!n.closest(Ar))return null;let o=n.parentElement;if(!o||typeof o.hasAttribute!="function"||!o.hasAttribute(Cr))return null;let s=r;for(;s.parentElement&&s.parentElement!==n;)s=s.parentElement;return s.parentElement===n?s:null}function ve(e){if(!e||typeof e.querySelectorAll!="function")return null;let t=e.querySelectorAll("button");if(!t||t.length<2)return null;let r=t[t.length-1];return r===t[0]||typeof r.getAttribute=="function"&&r.getAttribute("aria-haspopup")?null:r}function pt(e){let t=Ee(e);if(!t||!ve(t))return null;let r=hn(t);return r===""?null:{label:r,nav:t.parentElement,row:t}}function hn(e){return e?.querySelector?.("button[aria-label]")?.getAttribute?.("aria-label")??""}function pn(){return typeof document>"u"||!document.body||typeof document.body.querySelector!="function"?null:document.body.querySelector(`${Ar} [${Cr}] > nav`)}function mn(e){if(typeof e!="string"||e==="")return null;let t=pn();return t?Rr(t,e):null}function Rr(e,t){let r=e&&e.isConnected!==!1?e:typeof document>"u"?null:document;if(!r||typeof r.querySelectorAll!="function")return null;for(let n of r.querySelectorAll("button[aria-label]")){if(n.getAttribute?.("aria-label")!==t)continue;let o=Ee(n);if(o)return o}return null}function gs(){if(typeof document>"u"||!document.head||typeof document.createElement!="function")return()=>{};let e=document.createElement("style");return e.setAttribute(us,""),e.textContent=cn,document.head.appendChild(e),()=>{e.remove()}}function Er(e=ke){if(typeof document>"u"||!document.body||typeof document.body.querySelectorAll!="function")return!1;let t=!1;for(let r of document.body.querySelectorAll(an))typeof r.hasAttribute=="function"&&r.hasAttribute(e)||(r.setAttribute(e,""),t=!0);return t}function bs(e=ke){if(!(typeof document>"u"||!document.body||typeof document.body.querySelectorAll!="function"))for(let t of document.body.querySelectorAll(`[${e}]`))typeof t.removeAttribute=="function"&&t.removeAttribute(e)}function ys(e,t,r=ke){if(typeof document>"u"||typeof MutationObserver!="function"||!document.body)return()=>{};let n=e?.active;if(!n||typeof n.subscribe!="function"||typeof n.getSnapshot!="function")return()=>{};let o=null,s=()=>{Er(r),!o&&(o=new MutationObserver(d=>{d.some(u=>[...u.addedNodes??[]].some(m=>m?.nodeType===1&&(m.matches?.(an)===!0||m.querySelector?.(an)!=null)))&&Er(r)}),o.observe(document.body,{childList:!0,subtree:!0}))},c=()=>{o?.disconnect(),o=null,bs(r)},a=n.subscribe(()=>{let d=n.getSnapshot();d!=null&&d.kind===t?s():c()});return()=>{a?.(),c()}}function fn({contextMenus:e,t,kind:r=ln,id:n=ds,order:o=hs,iconKey:s=mt}){if(!e||typeof e.register!="function"||typeof e.open!="function")return()=>{};if(typeof document>"u"||typeof document.addEventListener!="function")return()=>{};let c=typeof t=="function"?t:i=>i,a;try{a=e.register({id:n,target:r,order:o,resolve:i=>{let y=i?.row?.isConnected===!1?Rr(i.nav,i.label):i?.row,f=ve(y);return f?[{id:"unpin",label:c("panel.unpin"),icon:{key:s},run:()=>{f.click()}}]:[]}})}catch{return()=>{}}let d=(i,y,f)=>{i.preventDefault(),i.stopPropagation(),e.open({kind:r,value:y},f)},l=(i,y,f)=>{if(y||f)return{x:y,y:f};let S=i.row?.getBoundingClientRect?.();return{x:S?.left??0,y:S?.bottom??0}},u=i=>{if(!i||i.defaultPrevented||typeof i.button=="number"&&i.button!==2)return;let y=pt(i.target);y&&d(i,y,l(y,i.clientX,i.clientY))},m=i=>{if(!i||i.defaultPrevented||i.repeat||i.ctrlKey||i.altKey||i.metaKey||!(i.key==="ContextMenu"||i.key==="F10"&&i.shiftKey))return;let y=pt(i.target);y&&d(i,y,l(y,0,0))},b=gs(),h=ys(e,r);return document.addEventListener("contextmenu",u,!0),document.addEventListener("keydown",m,!0),()=>{document.removeEventListener("contextmenu",u,!0),document.removeEventListener("keydown",m,!0),h(),b();try{a()}catch{}}}var gt="panelPins",gn=50,xs=80,vs=400,ws=150,Ss=2e3;function Ze(e){if(!Array.isArray(e))return[];let t=new Set;for(let r of e)typeof r!="string"||r===""||t.add(r);return[...t]}function ft(e){try{return Ze(e?.getSnapshot?.()?.value?.[gt])}catch{return[]}}async function bn(e,t){let r=Ze(t);try{return await e?.mutate?.([{op:"set",path:[gt],value:r}])===!1?null:r}catch{return null}}function yn(e){if(typeof document>"u"||typeof document.addEventListener!="function")return()=>{};let t=ft(e),r=!1,n=null,o=!1,s=null,c=null,a=null,d=null,l=null,u=Promise.resolve(),m=new Set,b=x=>{t=x,u=u.then(()=>bn(e,x)).then(()=>{},()=>{})},h=x=>{typeof x!="string"||x===""||t.includes(x)||b([...t,x])},i=x=>{t.includes(x)&&b(t.filter(v=>v!==x))},y=x=>{let v=x?.target,w=(v&&typeof v.closest=="function"?v:v?.parentElement)?.closest?.("button[aria-label]");if(!w)return;let T=Ee(w);!T||ve(T)!==w||h(hn(T))};document.addEventListener("click",y,!0);let f=typeof document.activeElement=="object"?document.activeElement:null,S=()=>{r||l||typeof MutationObserver!="function"||!document.body||(l=new MutationObserver(()=>{r||t.length===0||(d!==null&&clearTimeout(d),d=setTimeout(()=>{if(d=null,!r)for(let x of[...t])mn(x)&&i(x)},ws))}),l.observe(document.body,{childList:!0,subtree:!0}))},C=()=>{if(r)return;let x=document.activeElement;x&&x!==f&&typeof x.closest=="function"&&x.closest("[data-slot='sidebar']")!==null&&(f&&typeof f.focus=="function"?f.focus({preventScroll:!0}):typeof x.blur=="function"&&x.blur()),a=setTimeout(S,vs)},R=0,p=()=>{if(c=null,r)return;if(t.length===0||R>=xs){C();return}if(R+=1,pn()===null){c=setTimeout(p,gn);return}let x=t.filter(v=>!m.has(v));for(let v of x){let L=mn(v);if(!L){m.add(v);continue}let w=ve(L);if(m.add(v),!!w){w.click(),c=setTimeout(p,gn);return}}C()},k=()=>{r||o||(o=!0,s=null,t=Ze([...t,...ft(e)]),c=setTimeout(p,gn))};return Lr(e)?k():typeof e?.subscribe=="function"?(n=e.subscribe(()=>{Lr(e)&&(n?.(),n=null,k())}),s=setTimeout(k,Ss)):k(),()=>{r=!0,n?.(),n=null,document.removeEventListener("click",y,!0),c!==null&&clearTimeout(c),a!==null&&clearTimeout(a),d!==null&&clearTimeout(d),s!==null&&clearTimeout(s),l?.disconnect(),l=null}}function Lr(e){try{let t=e?.getSnapshot?.()?.value;return typeof t=="object"&&t!==null}catch{return!1}}var bt=`
.dsh-chat-zh-line{display:block;flex-basis:100%;min-width:0;margin:2px 0 0 22px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;white-space:normal;word-break:break-word}
`;var Ts="data-dsh-message-recall-styles",ks=`${rt}${je}${bt}`;function xn(){if(typeof document>"u"||!document.head)return()=>{};let e=document.createElement("style");return e.setAttribute(Ts,""),e.textContent=ks,document.head.appendChild(e),()=>{e.remove()}}function Es(e){return/[\s\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]/.test(e)}var As=/^[A-Za-z0-9][A-Za-z0-9_-]*$/;function De(e,t,r){let n=[];for(let a of e)a.hasSvg||a.hasKbd||n.push(String(a.text??"").trim());if(n.length===0)return null;if(n.length===1)return{name:n[0],descriptionIndex:-1};if(n.length>=3){let a=n[1];return n[n.length-1].toLowerCase()===a.toLowerCase()?{name:a,descriptionIndex:-1}:{name:a,descriptionIndex:n.length-1}}let o=n[0],s=n[1];if(s.toLowerCase()===o.toLowerCase())return{name:o,descriptionIndex:-1};let c=r!=null&&(r[`${t}:${o}`]!==void 0||r[o]!==void 0);return t==="command"&&(Es(o)||As.test(s)&&!c)?{name:s,descriptionIndex:-1}:{name:o,descriptionIndex:1}}var Cs=new Set(["skill","command"]),vn="[data-trigger-menu]",Rs=/^dsh-slash-option-(.+)-(\d+)$/;function yt(e=F){if(typeof document>"u"||typeof MutationObserver!="function"||!document.body)return()=>{};let t=new WeakMap,r=new Set,n=null,o=!1,s=(b,h)=>{let i=Rs.exec(b.id??"");if(!i)return;let y=i[1];if(!Cs.has(y))return;let f=[],S=[];for(let v of b.children)v.tagName==="SPAN"&&(f.push(v),S.push({text:v.textContent??"",hasSvg:typeof v.querySelector=="function"&&v.querySelector("svg")!==null,hasKbd:typeof v.querySelector=="function"&&v.querySelector("kbd")!==null}));let C=f.filter((v,L)=>!S[L].hasSvg&&!S[L].hasKbd),R=De(S,y,h);if(!R||R.descriptionIndex<0||y==="command"&&he(R.name))return;let p=C[R.descriptionIndex];if(!p)return;let k=p.textContent??"",x=_e(y,R.name,k,h);x===null||x===k||(t.has(p)||t.set(p,k),r.add(p),p.textContent=x)},c=()=>{for(let b of r)if(b.isConnected!==!1&&t.has(b))try{b.textContent=t.get(b)}catch{}r.clear()},a=()=>{if(o)return;let b=e();if(!b||b.enabled===!1){c();return}let h=b.dict??{},i;try{i=document.body.querySelectorAll(vn)}catch{return}for(let y of i){let f;try{f=y.querySelectorAll('button[role="option"]')}catch{continue}for(let S of f)try{s(S,h)}catch{}}for(let y of r)y.isConnected===!1&&(r.delete(y),t.delete(y))},d=()=>{o||n!==null||(n=setTimeout(()=>{n=null,a()},0))},l=b=>{if(!b)return!1;let h=b.nodeType===1?b:b.parentElement;return h?!!(typeof h.closest=="function"&&h.closest(vn)||typeof h.querySelector=="function"&&h.querySelector(vn)):!1},u=new MutationObserver(b=>{for(let h of b){if(l(h.target)){d();return}for(let i of h.addedNodes??[])if(l(i)){d();return}}});u.observe(document.body,{childList:!0,subtree:!0,characterData:!0});let m=$t(a);return a(),()=>{o=!0,m(),u.disconnect(),n!==null&&(clearTimeout(n),n=null),c()}}var Ls=/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/,Ns=/[A-Za-z]/,_s=/^(?:[a-z][a-z0-9+.-]*:\/\/|www\.)/i,Os=/^(?:[A-Za-z]:[\\/]|\\\\|\/|~[\\/]|\.{1,2}[\\/])/,Is=/^(?:--?[A-Za-z]|-[A-Za-z]\b)/,Ms=/^[A-Za-z0-9_./\\-]+\.[A-Za-z0-9]+$/,js=/^[A-Za-z0-9_$@#.:\\/-]+$/,$s=/\s+·\s+/,wn=1200;function Sn(e){let t=typeof e=="string"?e.trim():"";return t===""?"empty":t.length<4?"short":t.length>wn?"long":_s.test(t)?"url":Os.test(t)?"path":Is.test(t)?"flag":Ns.test(t)?Ls.test(t)?"cjk":Ms.test(t)?"file":null:"no-latin"}function Pe(e,t){if(me(e,t)!==null)return"dict";if(Sn(e)!==null)return"skip";let r=e.trim();return js.test(r)?"skip":"translate"}function xt(e){return typeof e!="string"||e===""?[]:e.split($s).map(t=>t.trim()).filter(t=>t!=="")}function vt(e){if(typeof e!="string")return null;let t=/^(error|错误)\s*[:：]\s*([\s\S]+)$/i.exec(e.trim());if(!t)return null;let r=t[2].trim();return r===""?null:{prefix:t[1],prefixZh:"\u9519\u8BEF\uFF1A",rest:r}}function Zs(e){if(Array.isArray(e))return e;if(!e||typeof e!="object")return[];if("ok"in e){if(e.ok!==!0){let t=e.error?.code??e.error?.message??"unavailable",r=new Error("translation request rejected");throw r.code=String(t),r}return e.value?.translations??[]}return e.translations??[]}function Tn(e){let t=typeof e?.code=="string"?e.code:"",r=typeof e?.message=="string"?e.message:"";return/TRANSLATION_TIMEOUT|TIMEOUT|ABORT/i.test(t)||/timeout|timed out/i.test(r)?"timeout":/TRANSLATION_UNAVAILABLE|UNAVAILABLE|SESSION_INACTIVE/i.test(t)||/unavailable|not configured|not available|fetch failed|ENOTFOUND|ECONN/i.test(r)?"unavailable":"failed"}function wt(e={}){let{translate:t,onResult:r=()=>{},debounceMs:n=350,batchSize:o=20,concurrency:s=2,maxPerMinute:c=8,cacheLimit:a=2e3,now:d=()=>Date.now(),setTimer:l=(T,E)=>setTimeout(T,E),clearTimer:u=T=>clearTimeout(T)}=e,m=new Map,b=new Set,h=new Set,i=new Set,y=[],f=null,S=0,C=0,R=!1,p=T=>m.get(T),k=(T,E)=>{for(m.has(T)&&m.delete(T),m.set(T,E);m.size>a;){let N=m.keys().next().value;m.delete(N)}},x=()=>{let T=d()-6e4;for(;y.length>0&&y[0]<=T;)y.shift();return y.length<c?0:Math.max(250,y[0]+6e4-d())},v=T=>{R||f!==null||(f=l(()=>{f=null,w()},T??n))},L=async T=>{let E=typeof AbortController=="function"?new AbortController:null;E&&i.add(E);try{let N=await t(T,E?.signal),O=new Map;for(let _ of Zs(N))!_||typeof _.text!="string"||O.set(_.text,_);for(let _ of T){if(R)return;let M=O.get(_),U=M&&typeof M.zh=="string"?M.zh.trim():"";U!==""?(k(_,U),r(_,U,null)):r(_,null,M?.error??"failed")}}catch(N){if(!R){let O=Tn(N);for(let _ of T)r(_,null,O)}}finally{E&&i.delete(E);for(let N of T)h.delete(N);S=Math.max(0,S-1),R||w()}};function w(){if(!R)for(;S<s&&b.size>0;){let T=x();if(T>0){v(T);return}let E=[...b].slice(0,o);for(let N of E)b.delete(N),h.add(N);y.push(d()),C+=1,S+=1,L(E)}}return{enqueue(T){R||typeof T!="string"||T===""||m.has(T)||b.has(T)||h.has(T)||(b.add(T),v())},get:p,flush(){R||(f!==null&&(u(f),f=null),w())},stats(){return{requests:C,cached:m.size,pending:b.size,inflight:h.size,active:S}},dispose(){R=!0,f!==null&&(u(f),f=null),b.clear();for(let T of i)try{T.abort()}catch{}i.clear()}}}var Ae="data-dsh-zh-line",kn="dsh-chat-zh-line";function St(e){let t=new Map,r=new Map,n=o=>{if(o)try{typeof o.remove=="function"?o.remove():o.parentNode?.removeChild?.(o)}catch{}};return{showLine(o,s){let c=typeof s=="string"?s.trim():"";if(!c){this.hideLine(o);return}let a=t.get(o);if(a){a.textContent!==c&&(a.textContent=c);return}if(!e||typeof e.createElement!="function"||typeof o?.appendChild!="function")return;let d=e.createElement("span");d.setAttribute(Ae,""),d.className=kn,d.textContent=c,o.appendChild(d),t.set(o,d)},hideLine(o){let s=t.get(o);s!==void 0&&(n(s),t.delete(o))},hideAllLines(){for(let o of t.values())n(o);t.clear()},rows(){return[...t.keys()]},applyText(o,s){!o||typeof s!="string"||s===""||(r.has(o)||r.set(o,o.nodeValue??""),o.nodeValue=s)},restoreText(o){if(!r.has(o))return;let s=r.get(o);r.delete(o);try{o.nodeValue=s}catch{}},restoreAllTexts(){for(let[o,s]of r)try{o.nodeValue=s}catch{}r.clear()},lineCount(){return t.size},textCount(){return r.size},dispose(){this.hideAllLines(),this.restoreAllTexts()}}}var Nr="[data-variant]",_r="[data-context-source], [data-context-summary]",Ds=`${Nr}, ${_r}`,Ps=["pre","code","kbd","svg","input","textarea","[data-text-interaction-source]","[data-shimmer-decoration]","[data-context-injection-body]","[data-step-process-body]","[data-system-prompt-body]",`[${Ae}]`].join(", "),zs=new Set(["PRE","CODE","KBD","SVG","INPUT","TEXTAREA","SCRIPT","STYLE"]);function Bs(e,t){let r=/^(\s*)([\s\S]*?)(\s*)$/.exec(e);return r?`${r[1]}${t}${r[3]}`:t}function Us(e){let t=new Set,r=[];for(let n of e){let o=typeof n=="string"?n.trim():"";o===""||t.has(o)||(t.add(o),r.push(o))}return r.join(" \xB7 ")}function En(e={}){let t=e.document??(typeof document>"u"?void 0:document),r=e.MutationObserver??(typeof MutationObserver=="function"?MutationObserver:void 0),n=e.getState??X;if(!t||!t.body||typeof r!="function")return()=>{};let o=St(t),s=new Map,c=new Set,a=!1,d=!1,l=null,u=wt({translate:e.translate??(async()=>({translations:[]})),onResult:(p,k,x)=>{if(x&&!c.has(x)){c.add(x);try{console.warn(`chat-toolbox: chat zh translation failed (${x})`)}catch{}}f()},debounceMs:e.debounceMs}),m=(p,k)=>{let x=typeof p=="string"?p.trim():"";if(x==="")return null;let v=me(x,k);if(v!==null)return v;let L=vt(x);if(L!==null){let E=m(L.rest,k);return E===null?null:`${L.prefixZh}${E}`}let w=xt(x);if(w.length>1){let E=!1,N=w.map(O=>{let _=me(O,k);if(_!==null)return E=!0,_;if(Pe(O,k)!=="translate")return O;let M=u.get(O);return M!==void 0?(E=!0,M):(u.enqueue(O),O)});return E?N.join(" \xB7 "):null}if(Pe(x,k)!=="translate")return null;let T=u.get(x);return T!==void 0?T:(u.enqueue(x),null)},b=(p,k)=>{let x=p?.childNodes;if(!(!x||typeof x[Symbol.iterator]!="function"))for(let v of x){if(!v)continue;if(v.nodeType===3){k.push(v);continue}if(v.nodeType!==1)continue;let L=typeof v.tagName=="string"?v.tagName.toUpperCase():"";if(!zs.has(L)){if(typeof v.matches=="function")try{if(v.matches(Ps))continue}catch{}b(v,k)}}},h=p=>{if(typeof p?.closest!="function")return p?.parentElement??null;try{let k=p.closest(Nr);if(k)return k;let x=p.closest(_r);if(x)return x.parentElement??x}catch{}return p.parentElement??null},i=p=>{if(typeof p?.closest=="function")try{let k=p.closest("[data-chat-node-key]");if(k)return k}catch{}return h(p)},y=()=>{if(d)return;let p=n()??{};if(p.enabled===!1){o.hideAllLines(),o.restoreAllTexts(),s.clear();return}let k=p.dict??oe,x=p.mode==="zh"?"zh":"bilingual";if(x==="bilingual"&&o.textCount()>0){o.restoreAllTexts();for(let w of s.values())w.applied=void 0}let v;try{v=t.body.querySelectorAll(Ds)}catch{return}if(!a){a=!0;try{v.length===0&&t.body.querySelector("[data-chat-flow]")&&console.warn("chat-toolbox: chat zh row anchors not found; the guard stays passive")}catch{}}let L=new Map;for(let w of v){let T=h(w);if(!T)continue;let E=i(w)??T,N=[];b(w,N);for(let O of N){let _=O.nodeValue??"";if(_.trim()==="")continue;let M=s.get(O);M===void 0?(M={original:_},s.set(O,M)):M.applied!==void 0&&_===M.applied||M.original!==_&&(M.original=_,M.applied=void 0);let U=M.applied!==void 0&&_===M.applied?M.original:_,te=m(U,k);if(te===null){x==="zh"&&o.restoreText(O);continue}if(x==="zh")o.applyText(O,Bs(U,te)),M.applied=O.nodeValue??void 0;else{let ne=L.get(E);ne===void 0?L.set(E,[te]):ne.push(te)}}}if(x==="zh")o.hideAllLines();else{for(let w of o.rows())L.has(w)||o.hideLine(w);for(let[w,T]of L)o.showLine(w,Us(T))}for(let w of s.keys())w.isConnected===!1&&(s.delete(w),o.restoreText(w))},f=()=>{d||l!==null||(l=setTimeout(()=>{l=null,y()},0))},S=p=>p?.nodeType===1&&typeof p.hasAttribute=="function"&&p.hasAttribute(Ae),C=new r(p=>{for(let k of p){if(k?.type==="characterData"){let v=k.target,L=v?s.get(v):void 0;if(L?.applied!==void 0&&v.nodeValue===L.applied)continue;f();return}let x=k?.addedNodes?[...k.addedNodes]:[];if(!(x.length>0&&x.every(S))){f();return}}});C.observe(t.body,{childList:!0,subtree:!0,characterData:!0});let R=We(y);return y(),()=>{d=!0,R(),C.disconnect(),l!==null&&(clearTimeout(l),l=null),u.dispose(),o.dispose(),s.clear()}}var ee="chat-toolbox",Hs=15e3,qs=1e3,Fs="data-dsh-chat-toolbox-activity-bar";var Or=Object.freeze({sidebarActivityBar:!0,slashMenuZh:!0,slashZhOverrides:{},chatZh:!0,chatZhMode:"bilingual",chatZhTarget:"zh-CN",chatZhDict:{}});function An(e){if(!(e===null||typeof e!="object"))return"ok"in e?e.ok===!0?e.value:void 0:"value"in e?e.value:e}function Ir(e){if(e===null||typeof e!="object")return null;if("ok"in e&&e.ok===!1){let n=e.error;return{error:String(n?.code??n?.message??"rejected")}}let t=An(e);return t===null||typeof t!="object"?null:Object.keys(Or).some(n=>n in t)?{value:t}:null}function Mr(e){let t=e?.slashZhOverrides,r=e?.chatZhDict,n=e?.chatZhTarget;return{sidebarActivityBar:e?.sidebarActivityBar!==!1,slashMenuZh:e?.slashMenuZh!==!1,slashZhOverrides:t&&typeof t=="object"?t:{},chatZh:e?.chatZh!==!1,chatZhMode:e?.chatZhMode==="zh"?"zh":"bilingual",chatZhTarget:typeof n=="string"&&n.trim()!==""?n.trim():"zh-CN",chatZhDict:r&&typeof r=="object"?r:{}}}function Ws(e,t,r){let n=!1,o=null,s=null,c=!1,a=null,d=null,l=b=>{if(typeof r=="function")try{r(b)}catch{}},u=b=>{try{t(b)}catch(h){l({event:"apply-failed",error:String(h?.message??h)});try{console.warn(`chat-toolbox: applying ui options failed: ${h?.message??h}`)}catch{}}},m=async()=>{if(n)return;let b=s??{...Or};try{let i=Ir(await e.uiOptions({},void 0));i?.value!==void 0?(b=Mr(i.value),s=b,c=!0,d!==null&&(d=null,l({event:"ui-options",ok:!0}))):i?.error!==void 0&&d!==i.error&&(d=i.error,l({event:"ui-options",ok:!1,error:i.error}))}catch(i){let y=String(i?.code??i?.message??i);d!==y&&(d=y,l({event:"ui-options",ok:!1,error:y}))}let h=JSON.stringify(b);h!==o&&(o=h,l({event:"ui-options-apply",key:h}),u(b)),n||(a=setTimeout(m,c?Hs:qs))};return m(),()=>{n=!0,a!==null&&clearTimeout(a)}}var Ks=["remote","slots","locale","sessions","workspaces","uiWorkspace","conversation"];async function Ys(e){let t=await e.remote.$mount(Un),r=e.inject(["remote.chatToolbox","slots","locale","sessions","workspaces","uiWorkspace","conversation"],n=>{n.effect(()=>n.locale.register(ee,{zh:{...Lt,...Qn},en:{...Nt,...er}}),"chat-toolbox: dictionaries"),n.effect(()=>xn(),"chat-toolbox: stylesheet");let o=[],s=l=>{for(let m of o.splice(0))try{m()}catch{}if(!l||typeof document>"u"||!document.head)return;o=[nn(),rn(),on(),sn()];let u=document.createElement("style");u.setAttribute(Fs,""),u.textContent=je,document.head.appendChild(u),o.push(()=>{u.remove()})};n.inject(["contextMenus"],l=>{l.effect(()=>un(n.slots),"chat-toolbox: panel menu icon"),l.effect(()=>fn({contextMenus:l.contextMenus,t:n.locale.bind(ee)}),"chat-toolbox: panel context menu")}),n.effect(()=>yt(),"chat-toolbox: slash-menu zh guard"),n.effect(()=>En({translate:(l,u)=>n.remote.chatToolbox.translateChat({texts:l},u)}),"chat-toolbox: chat zh guard"),n.effect(()=>{let l=!1;return(async()=>{try{let u=await n.remote.chatToolbox.scanSlash({},void 0),m=An(u)?.overrides;!l&&m&&typeof m=="object"&&G(F().enabled,re(m))}catch{}})(),()=>{l=!0}},"chat-toolbox: slash dictionary restore");let c=l=>{try{se({enabled:l.chatZh!==!1,mode:l.chatZhMode,target:l.chatZhTarget,dict:Dt(l.chatZhDict??{})})}catch(u){console.warn(`chat-toolbox: chat zh state failed: ${u?.message??u}`)}try{let u=Object.keys(l.slashZhOverrides).length>0?re(l.slashZhOverrides):F().dict;G(l.slashMenuZh!==!1,u)}catch(u){console.warn(`chat-toolbox: slash zh state failed: ${u?.message??u}`)}s(l.sidebarActivityBar!==!1)};n.effect(()=>Ws({uiOptions:(l,u)=>n.remote.chatToolbox.uiOptions(l,u)},c,l=>{n.remote.chatToolbox.translateChat({texts:[`probe:${JSON.stringify(l)}`]},void 0).catch?.(()=>{})}),"chat-toolbox: ui options tracker"),n.effect(()=>()=>{for(let l of o.splice(0))try{l()}catch{}},"chat-toolbox: activity bar disposal");let a=Wn({remote:{recall:(l,u)=>n.remote.chatToolbox.recall(l,u),finalizeArchive:(l,u)=>n.remote.chatToolbox.finalizeArchive(l,u),undoRecall:(l,u)=>n.remote.chatToolbox.undoRecall(l,u),archiveChild:(l,u)=>n.remote.chatToolbox.archiveChild(l,u)},sessions:n.sessions,workspaces:n.workspaces,uiWorkspace:n.uiWorkspace,conversation:n.conversation});n.effect(()=>()=>{a.dispose()},"chat-toolbox: controller lifecycle"),n.inject(["configForms"],l=>{let u=null;try{u=l.configForms.get("chat-toolbox")??null}catch(m){console.warn(`chat-toolbox: settings page unavailable: ${m?.message??m}`)}if(u){l.effect(()=>(Ke(m=>u.mutate([{op:"set",path:["chatZh"],value:m?.chatZh!==!1},{op:"set",path:["chatZhMode"],value:m?.chatZhMode==="zh"?"zh":"bilingual"}])),()=>Ke(null)),"chat-toolbox: chat zh config writer"),l.effect(()=>{let m="",b=()=>{let i;try{let S=u.getSnapshot();if(S?.value===void 0||S?.value===null||typeof S.value!="object")return;i=Je(S.value)}catch{return}let y=`${i.enabled}|${i.mode}|${i.target}`;if(y===m)return;m=y;let f=X();i.enabled===f.enabled&&i.mode===f.mode&&i.target===f.target||se({enabled:i.enabled,mode:i.mode,target:i.target})},h=()=>{};try{let i=u.subscribe(b);typeof i=="function"&&(h=i)}catch{}return b(),()=>{try{h()}catch{}}},"chat-toolbox: chat zh config sync"),l.effect(()=>yn(u),"chat-toolbox: launcher pin persistence");try{nr(n,u)}catch(m){console.warn(`chat-toolbox: settings page unavailable: ${m?.message??m}`)}}});let d={recallStore:a.store,onRecallMessage:a.recallMessage,onRecallPending:a.recallPending,onRecallLatest:a.recallLatest,onUndo:a.undoRecall,onReplaceDraft:a.replaceDraftFromToast,onDismiss:a.dismissToast};n.slots.inject("conversation.chat.node",()=>{let l=[];try{l.push(n.slots.register({name:"conversation.chat.node",key:"user",priority:-10,locale:ee,children:{"conversation.chat.user.before":{kind:"chain",scope:"session"}},inject:()=>({...d,ownsBeforeSlot:!0})},$e))}catch{l.push(n.slots.register({name:"conversation.chat.node",key:"user",priority:-10,locale:ee,inject:()=>({...d,ownsBeforeSlot:!1,renderSlotChain:()=>null})},$e))}return l.push(n.slots.register({name:"conversation.chat.node",key:"steering",priority:-10,locale:ee,inject:()=>({...d,ownsBeforeSlot:!1,renderSlotChain:()=>null})},$e)),()=>{for(let u=l.length-1;u>=0;u-=1)l[u]()}}),n.slots.inject("conversation.input.dock",()=>n.slots.register({name:"conversation.input.dock",id:"chat-toolbox-pending-steering",order:15,locale:ee,inject:()=>d},Xt)),n.slots.inject("conversation.session.header.utilities",()=>n.slots.register({name:"conversation.session.header.utilities",id:"chat-toolbox-latest",order:40,locale:ee,inject:()=>d},Jt)),n.slots.inject("conversation.session.header.utilities",()=>n.slots.register({name:"conversation.session.header.utilities",id:"chat-toolbox-chat-zh",order:45,locale:ee,inject:()=>({})},Qt)),n.slots.inject("shell.overlay",()=>n.slots.register({name:"shell.overlay",id:"chat-toolbox-toast",order:20,locale:ee,inject:()=>d},tn))});try{await r}catch(n){throw await r.dispose(),await t(),n}return async()=>{await r.dispose(),await t()}}

return module.exports;}});
