window.__ModuleLoader__.load({id:'@local/chat-toolbox',factory:require=>{var module={exports:{}};var exports=module.exports;var wn=Object.create;var Ae=Object.defineProperty;var Sn=Object.getOwnPropertyDescriptor;var kn=Object.getOwnPropertyNames;var Tn=Object.getPrototypeOf,An=Object.prototype.hasOwnProperty;var En=(t,e)=>{for(var s in e)Ae(t,s,{get:e[s],enumerable:!0})},kt=(t,e,s,n)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of kn(e))!An.call(t,r)&&r!==s&&Ae(t,r,{get:()=>e[r],enumerable:!(n=Sn(e,r))||n.enumerable});return t};var V=(t,e,s)=>(s=t!=null?wn(Tn(t)):{},kt(e||!t||!t.__esModule?Ae(s,"default",{value:t,enumerable:!0}):s,t)),Rn=t=>kt(Ae({},"__esModule",{value:!0}),t);var Gs={};En(Gs,{HeaderQuickRecallButton:()=>ht,MESSAGE_RECALL_STYLES:()=>_e,PendingSteeringDock:()=>pt,RecallToastOverlay:()=>ft,RecallableUserNodeView:()=>Se,SIDEBAR_ACTIVITY_BAR_STYLES:()=>ve,SLASH_ZH_DEFAULTS:()=>ce,apply:()=>Zs,buildToastCopy:()=>mt,classifySpans:()=>ke,en:()=>Ge,getSlashLive:()=>U,inject:()=>Vs,isBuiltinCommand:()=>ne,mergeSlashDict:()=>Z,mountActivityBarTitles:()=>xt,mountFootActionTooltipPlacement:()=>yt,mountPinnedNavWheelGuard:()=>bt,mountSidebarSnapGuard:()=>gt,mountSlashZhGuard:()=>qe,mountStylesheet:()=>vt,setSlashLive:()=>H,translateDescription:()=>ge,zh:()=>Ze});module.exports=Rn(Gs);var p=require("zod");function At(t,e){return new We(t,e)}var We=class{constructor(e,s){this.spec=e,this.zod=s}get package(){return this.spec.package}get descriptors(){return this.resolve().descriptors}get methods(){return this.resolve().methods}resolve(){if(this.index!==void 0)return this.index;let e=this.zod,s=[],n=Object.create(null);for(let[r,a]of Object.entries(this.spec.methods)){let i=r.indexOf("/"),o=r.slice(0,i),l=r.slice(i+1),c=a.parameters.map(b=>({...b,wire:b.wire??b.name})),d={...a,id:`${this.spec.package}#${r}`,namespace:o,method:l,parameters:c,result:a.result.description===void 0?a.result:new Ye(a.result)};if(a.invocation.kind==="direct"){let b=[],f=Object.assign(d,{input(u){let h=u?.strict===!0;return b[h?1:0]??=new Ke(c,h,e)},invoke(u,h,y){let g=c.map(E=>h[E.wire]);a.cancellation!==void 0&&g.push(y);let v=Reflect.get(u,o);return Reflect.get(v,l).apply(v,g)}});n[r]=f}s.push(d)}return this.index={descriptors:s,methods:n}}};function Tt(t){return t.source==="json"&&t.acceptsUndefined===!0}var Ke=class{constructor(e,s,n){this.parameters=e,this.strict=s,this.zod=n}codec(e){return this.strict?e.strictCodec:e.codec}create=()=>this.schema??=this.zod.strictObject(Object.fromEntries(this.parameters.map(e=>{let s=this.codec(e).create();return[e.wire,Tt(e)?s.optional():s.nonoptional()]})));get jsonSchema(){return this.project().jsonSchema}get jsonSchemaError(){return this.project().jsonSchemaError}project(){if(this.projection!==void 0)return this.projection;let e=this.parameters.find(s=>this.codec(s).jsonSchema===void 0);return e!==void 0?this.projection={jsonSchemaError:this.codec(e).jsonSchemaError??`No JSON Schema for parameter ${e.wire}`}:this.projection={jsonSchema:{type:"object",properties:Object.fromEntries(this.parameters.map(s=>[s.wire,{...this.codec(s).jsonSchema,...s.description===void 0?{}:{description:s.description}}])),required:this.parameters.filter(s=>!Tt(s)).map(s=>s.wire),additionalProperties:!1}}}},Ye=class{constructor(e){this.spec=e}get mode(){return this.spec.mode}get typeSymbol(){return this.spec.typeSymbol}get create(){return this.spec.create}get decode(){return this.spec.decode}get encode(){return this.spec.encode}get description(){return this.spec.description}get jsonSchemaError(){return this.spec.jsonSchemaError}get jsonSchema(){return this.projection===void 0&&(this.projection={value:this.spec.jsonSchema===void 0?void 0:{...this.spec.jsonSchema,description:this.spec.description}}),this.projection.value}};var N="@local/chat-toolbox",Cn,In,On,Ln,_n,Nn,$n,jn,Mn,Dn,_t=()=>({sessionId:p.z.string().min(1),targetSeq:p.z.number().int().min(0).optional(),itemId:p.z.string().min(1).optional(),latest:p.z.boolean().optional()}),Bn=()=>Cn??=p.z.object(_t()),Un=()=>In??=p.z.strictObject(_t()),Pn=()=>On??=p.z.object({mode:p.z.enum(["pending","replaced"]),originalSessionId:p.z.string().min(1),newSessionId:p.z.string().min(1).optional(),strategy:p.z.enum(["pending","fresh-blank","fork"]),boundarySeq:p.z.number().int().min(0).nullable().optional(),recalledText:p.z.string(),attachmentCount:p.z.number().int().min(0),recalledAttachments:p.z.array(p.z.object({type:p.z.enum(["image","file"]),mediaType:p.z.string().optional(),data:p.z.string().optional(),name:p.z.string().optional(),error:p.z.boolean().optional()})).optional(),hadToolCalls:p.z.boolean(),removedMessageCount:p.z.number().int().min(1),wasPinned:p.z.boolean().optional(),workspaceId:p.z.string().min(1).optional()}),Nt=()=>({sessionId:p.z.string().min(1)}),Et=()=>Ln??=p.z.object(Nt()),Rt=()=>_n??=p.z.strictObject(Nt()),Ct=()=>Nn??=p.z.object({archived:p.z.boolean()}),$t=()=>({originalSessionId:p.z.string().min(1),newSessionId:p.z.string().min(1),restorePinned:p.z.boolean().optional()}),qn=()=>$n??=p.z.object($t()),zn=()=>jn??=p.z.strictObject($t()),Fn=()=>Mn??=p.z.object({restored:p.z.boolean()}),Hn=()=>Dn??=p.z.object({sidebarActivityBar:p.z.boolean(),slashMenuZh:p.z.boolean(),slashZhOverrides:p.z.record(p.z.string(),p.z.string())}),It=t=>({type:"object",properties:{sessionId:{type:"string",minLength:1},targetSeq:{type:"integer",minimum:0},itemId:{type:"string",minLength:1},latest:{type:"boolean"}},required:["sessionId"],additionalProperties:t}),Wn={type:"object",properties:{mode:{type:"string",enum:["pending","replaced"]},originalSessionId:{type:"string",minLength:1},newSessionId:{type:"string",minLength:1},strategy:{type:"string",enum:["pending","fresh-blank","fork"]},boundarySeq:{type:["integer","null"],minimum:0},recalledText:{type:"string"},attachmentCount:{type:"integer",minimum:0},recalledAttachments:{type:"array",items:{type:"object",properties:{type:{type:"string",enum:["image","file"]},mediaType:{type:"string"},data:{type:"string"},name:{type:"string"},error:{type:"boolean"}},required:["type"],additionalProperties:!0}},hadToolCalls:{type:"boolean"},removedMessageCount:{type:"integer",minimum:1},wasPinned:{type:"boolean"},workspaceId:{type:"string",minLength:1}},required:["mode","originalSessionId","strategy","recalledText","attachmentCount","hadToolCalls","removedMessageCount"],additionalProperties:!0},Ee=t=>({type:"object",properties:{sessionId:{type:"string",minLength:1}},required:["sessionId"],additionalProperties:t}),Ot={type:"object",properties:{archived:{type:"boolean"}},required:["archived"],additionalProperties:!0},Lt=t=>({type:"object",properties:{originalSessionId:{type:"string",minLength:1},newSessionId:{type:"string",minLength:1},restorePinned:{type:"boolean"}},required:["originalSessionId","newSessionId"],additionalProperties:t}),Kn={type:"object",properties:{restored:{type:"boolean"}},required:["restored"],additionalProperties:!0},Yn={type:"object",properties:{sidebarActivityBar:{type:"boolean"},slashMenuZh:{type:"boolean"},slashZhOverrides:{type:"object",additionalProperties:{type:"string"}}},required:["sidebarActivityBar","slashMenuZh","slashZhOverrides"],additionalProperties:!0},jt=()=>({source:p.z.enum(["command","skill"]),name:p.z.string(),description:p.z.string()}),Mt={type:"object",properties:{source:{type:"string",enum:["command","skill"]},name:{type:"string"},description:{type:"string"}},required:["source","name","description"],additionalProperties:!0},Vn,Zn,Gn,Jn,Xn,Qn,es=()=>Vn??=p.z.object({sessionId:p.z.string().optional()}),ts=()=>Zn??=p.z.object({rows:p.z.array(p.z.object(jt())),overrides:p.z.record(p.z.string(),p.z.string())}),ns=()=>Gn??=p.z.object({items:p.z.array(p.z.object(jt()))}),ss=()=>Jn??=p.z.object({translations:p.z.array(p.z.object({source:p.z.enum(["command","skill"]),name:p.z.string(),zh:p.z.string()})),skipped:p.z.number().int().min(0)}),rs=()=>Xn??=p.z.object({entries:p.z.record(p.z.string(),p.z.string())}),as=()=>Qn??=p.z.object({overrides:p.z.record(p.z.string(),p.z.string())}),os={type:"object",properties:{sessionId:{type:"string"}},additionalProperties:!0},is={type:"object",properties:{rows:{type:"array",items:Mt},overrides:{type:"object",additionalProperties:{type:"string"}}},required:["rows","overrides"],additionalProperties:!0},ls={type:"object",properties:{items:{type:"array",items:Mt}},required:["items"],additionalProperties:!0},cs={type:"object",properties:{translations:{type:"array",items:{type:"object",properties:{source:{type:"string",enum:["command","skill"]},name:{type:"string"},zh:{type:"string"}},required:["source","name","zh"],additionalProperties:!0}},skipped:{type:"integer",minimum:0}},required:["translations","skipped"],additionalProperties:!0},ds={type:"object",properties:{entries:{type:"object",additionalProperties:{type:"string"}}},required:["entries"],additionalProperties:!0},us={type:"object",properties:{overrides:{type:"object",additionalProperties:{type:"string"}}},required:["overrides"],additionalProperties:!0},ps=At({package:N,methods:{"chatToolbox/recall":{service:"chatToolbox",description:"Recall a pending inbox message in place or replace a session from before a sent user message.",invocation:{kind:"direct"},parameters:[{name:"request",wire:"request",description:"Target session identity and message selector (targetSeq, itemId, or latest).",source:"json",codec:{mode:"strict",typeSymbol:`${N}#RecallRequest`,create:Bn,jsonSchema:It(!0)},strictCodec:{mode:"strict",typeSymbol:`${N}#RecallRequest`,create:Un,jsonSchema:It(!1)}}],cancellation:{parameter:"signal"},result:{mode:"strict",typeSymbol:`${N}#RecallResult`,create:Pn,description:"Outcome of recalling the targeted message, including replacement session id and recalled text.",jsonSchema:Wn},sourceLocation:{file:"index.js",line:100,column:3}},"chatToolbox/finalizeArchive":{service:"chatToolbox",description:"Archive the original session after the client has switched to the recalled replacement session.",invocation:{kind:"direct"},parameters:[{name:"request",wire:"request",description:"Original session identity to archive.",source:"json",codec:{mode:"strict",typeSymbol:`${N}#ArchiveSessionRequest`,create:Et,jsonSchema:Ee(!0)},strictCodec:{mode:"strict",typeSymbol:`${N}#ArchiveSessionRequest`,create:Rt,jsonSchema:Ee(!1)}}],cancellation:{parameter:"signal"},result:{mode:"strict",typeSymbol:`${N}#ArchiveSessionResult`,create:Ct,description:"Archive confirmation.",jsonSchema:Ot},sourceLocation:{file:"index.js",line:115,column:3}},"chatToolbox/undoRecall":{service:"chatToolbox",description:"Unarchive the original session and restore its pinned state when undoing a recall.",invocation:{kind:"direct"},parameters:[{name:"request",wire:"request",description:"Original and replacement session identities plus optional pin restoration.",source:"json",codec:{mode:"strict",typeSymbol:`${N}#UndoRecallRequest`,create:qn,jsonSchema:Lt(!0)},strictCodec:{mode:"strict",typeSymbol:`${N}#UndoRecallRequest`,create:zn,jsonSchema:Lt(!1)}}],cancellation:{parameter:"signal"},result:{mode:"strict",typeSymbol:`${N}#UndoRecallResult`,create:Fn,description:"Restoration confirmation.",jsonSchema:Kn},sourceLocation:{file:"index.js",line:125,column:3}},"chatToolbox/archiveChild":{service:"chatToolbox",description:"Archive the temporary replacement session after the client has navigated back to the restored original session.",invocation:{kind:"direct"},parameters:[{name:"request",wire:"request",description:"Temporary replacement session identity to archive.",source:"json",codec:{mode:"strict",typeSymbol:`${N}#ArchiveSessionRequest`,create:Et,jsonSchema:Ee(!0)},strictCodec:{mode:"strict",typeSymbol:`${N}#ArchiveSessionRequest`,create:Rt,jsonSchema:Ee(!1)}}],cancellation:{parameter:"signal"},result:{mode:"strict",typeSymbol:`${N}#ArchiveSessionResult`,create:Ct,description:"Archive confirmation.",jsonSchema:Ot},sourceLocation:{file:"index.js",line:135,column:3}},"chatToolbox/uiOptions":{service:"chatToolbox",description:"Read the live UI feature toggles derived from the plugin configuration.",invocation:{kind:"direct"},parameters:[],cancellation:{parameter:"signal"},result:{mode:"strict",typeSymbol:`${N}#UiOptionsResult`,create:Hn,description:"Feature toggles controlling optional client UI (sidebar activity bar, slash-menu Chinese descriptions) plus user description overrides.",jsonSchema:Yn},sourceLocation:{file:"index.js",line:145,column:3}},"chatToolbox/scanSlash":{service:"chatToolbox",description:"List every slash-menu row (commands + skills) for a session with its source description.",invocation:{kind:"direct"},parameters:[{name:"request",wire:"request",description:"Optional session whose command catalog and skill catalog to scan.",source:"json",codec:{mode:"strict",typeSymbol:`${N}#ScanSlashRequest`,create:es,jsonSchema:os}}],cancellation:{parameter:"signal"},result:{mode:"strict",typeSymbol:`${N}#ScanSlashResult`,create:ts,description:"All slash-menu rows with source group, name, and source description.",jsonSchema:is},sourceLocation:{file:"index.js",line:150,column:3}},"chatToolbox/translateSlash":{service:"chatToolbox",description:"Machine-translate untranslated slash descriptions to Simplified Chinese via the translator service.",invocation:{kind:"direct"},parameters:[{name:"request",wire:"request",description:"The untranslated rows to translate.",source:"json",codec:{mode:"strict",typeSymbol:`${N}#TranslateSlashRequest`,create:ns,jsonSchema:ls}}],cancellation:{parameter:"signal"},result:{mode:"strict",typeSymbol:`${N}#TranslateSlashResult`,create:ss,description:"Chinese translations keyed by source group and name.",jsonSchema:cs},sourceLocation:{file:"index.js",line:155,column:3}},"chatToolbox/saveSlashOverrides":{service:"chatToolbox",description:"Merge description overrides into the user slash-zh.json dictionary and return the merged map.",invocation:{kind:"direct"},parameters:[{name:"request",wire:"request",description:"Dictionary entries (name or source:name to Chinese text) to merge and persist.",source:"json",codec:{mode:"strict",typeSymbol:`${N}#SaveSlashOverridesRequest`,create:rs,jsonSchema:ds}}],cancellation:{parameter:"signal"},result:{mode:"strict",typeSymbol:`${N}#SaveSlashOverridesResult`,create:as,description:"The merged override dictionary after persisting.",jsonSchema:us},sourceLocation:{file:"index.js",line:160,column:3}}}},p.z),Dt=ps;function Bt(t,e,s={}){let n=s.timeoutMs??6e3,r=s.nudgeMs??250,a=()=>!!t?.list?.getSnapshot?.()?.byId?.[e];return a()?Promise.resolve(!0):typeof t?.list?.subscribe!="function"?Promise.resolve(!1):new Promise(i=>{let o=!1,l=()=>{},c=null,d=null,b=f=>{o||(o=!0,c!==null&&clearTimeout(c),d!==null&&clearTimeout(d),l(),i(f))};if(l=t.list.subscribe(()=>{a()&&b(!0)}),a()){b(!0);return}typeof t.refresh=="function"&&(d=setTimeout(()=>{o||a()||Promise.resolve(t.refresh()).then(()=>{a()&&b(!0)},()=>{})},r)),c=setTimeout(()=>{b(a())},n)})}function hs(t,e,s=3e3){let n=()=>{let r=t?.list?.getSnapshot?.()?.archivedSessionIds;return!Array.isArray(r)||!r.includes(e)};return n()||typeof t?.list?.subscribe!="function"?Promise.resolve(!0):new Promise(r=>{let a=!1,i=()=>{},o=setTimeout(()=>{a||(a=!0,i(),r(n()))},s);i=t.list.subscribe(()=>{n()&&!a&&(a=!0,clearTimeout(o),i(),r(!0))}),n()&&!a&&(a=!0,clearTimeout(o),i(),r(!0))})}function ms(t){if(typeof t?.focus=="function"){try{t.focus()}catch{}typeof requestAnimationFrame=="function"?requestAnimationFrame(()=>{requestAnimationFrame(()=>{try{t.focus()}catch{}})}):setTimeout(()=>{try{t.focus()}catch{}},0)}}function fs(t,e,s){try{let n=t?.scope?.(s);if(!n||!e?.input?.for)return{text:"",attachmentCount:0,hasContent:!1};let a=e.input.for(n)?.state?.getSnapshot?.();if(!a)return{text:"",attachmentCount:0,hasContent:!1};let i=typeof a.draft=="string"?a.draft:"",o=Array.isArray(a.attachmentIds)?a.attachmentIds.length:0,l=i.trim()!==""||o>0;return{text:i,attachmentCount:o,hasContent:l}}catch{return{text:"",attachmentCount:0,hasContent:!1}}}var gs=new Set(["image/png","image/jpeg","image/webp","image/gif"]);function bs(t){let e=atob(t),s=new Uint8Array(e.length);for(let n=0;n<e.length;n+=1)s[n]=e.charCodeAt(n);return s}function xs(t){let e=Array.isArray(t)?t:[],s=[];for(let n of e)if(!(!n||n.error||typeof n.data!="string"))try{let r=bs(n.data);if(n.type==="image"){let a=gs.has(n.mediaType)?n.mediaType:"image/png",i=a.split("/")[1]==="jpeg"?"jpg":a.split("/")[1];s.push(new File([r],n.name||`image.${i}`,{type:a}))}else s.push(new File([r],n.name||"file",{type:""}))}catch{}return s}function Pt(t){return Array.isArray(t)?t.filter(e=>e&&!e.error&&typeof e.data=="string").length:0}function ys(t,e,s,n,r){let a=xs(r);if(a.length===0||!n||typeof n.addAttachments!="function"||typeof e?.createDrafts!="function")return 0;try{let i=t?.binding?.(s)?.session?.getSnapshot?.()?.subagent===null,o=e.createDrafts(s,a,i),l=o.map(c=>c.id);if(n.addAttachments(l))return l.length;e.releaseDraftAttachments?.(o)}catch{}return 0}function Ve(t,e,s,n,r={}){let{force:a=!1,preservedOriginalDraft:i="",preservedAttachmentCount:o=0,recalledAttachments:l=[]}=r,c=Pt(l)>0,d=typeof n=="string"&&n!=="",b=typeof i=="string"&&i.trim()!=="",f=b||o>0;try{let u=t?.scope?.(s),h=u&&e?.input?.for?e.input.for(u):null,y=t?.binding?.(s);if(!a&&f){if(b)if(h&&typeof h.setDraft=="function"){let g=h.state?.getSnapshot?.();(!g||g.draft===""&&(g.attachmentIds?.length??0)===0)&&h.setDraft(i)}else y&&typeof e?.input?.requestDraftInitialization=="function"&&e.input.requestDraftInitialization(y,{prompt:i,whenDraftExists:"keep"});return d||c?"preserved":"empty"}if(!d&&!c)return"empty";if(h&&typeof h.setDraft=="function"){let g=h.state?.getSnapshot?.(),v=g&&(typeof g.draft=="string"&&g.draft.trim()!==""||Array.isArray(g.attachmentIds)&&g.attachmentIds.length>0);if(!a&&v)return"preserved";if(a&&Array.isArray(g?.attachmentIds)&&typeof h.removeAttachment=="function")for(let E of g.attachmentIds)h.removeAttachment(E)&&e?.releaseDraftAttachment?.(E);h.setDraft(d?n:"");let R=ys(t,e,s,h,l);return r.report&&typeof r.report=="object"&&(r.report.restoredAttachmentCount=R),ms(h),"filled"}if(y&&typeof e?.input?.requestDraftInitialization=="function"){let g=e.input.requestDraftInitialization(y,{prompt:n,whenDraftExists:a?"replace":"keep"});if(g==="applied")return"filled";if(g==="preserved")return"preserved"}return"unavailable"}catch{return"unavailable"}}function Ut(t,e,s){let n=t?.attachmentCount??0;return Array.isArray(t?.recalledAttachments)?e==="filled"?Math.max(0,n-(s?.restoredAttachmentCount??0)):e==="preserved"?Math.max(0,n-Pt(t.recalledAttachments)):n:n}function Re(t){switch(typeof t?.code=="string"?t.code:""){case"chatToolbox/busy":return"error.busy";case"chatToolbox/forbidden":return"error.forbidden";case"chatToolbox/subagent-unsupported":return"error.subagentUnsupported";case"chatToolbox/target-not-found":case"chatToolbox/not-found":return"error.targetNotFound";case"chatToolbox/invalid-target":return"error.invalidTarget";case"chatToolbox/undo-failed":return"error.undoFailed";default:return"error.failed"}}function qt({remote:t,sessions:e,workspaces:s,uiWorkspace:n,conversation:r}){let a=0,i=null,o=new Set,l={busySessionId:null,busyTargetKey:null,undoing:!1,toast:null,pendingUndo:null},c=()=>{for(let m of[...o])try{m()}catch{}},d=m=>{l={...l,...m},c()},b=()=>{if(i!==null){let m=i;i=null;try{m()}catch{}}},f=()=>{b(),!(l.pendingUndo===null&&!l.toast?.canUndo)&&d({pendingUndo:null,toast:l.toast?{...l.toast,canUndo:!1}:null})},u=(m,A=null)=>{b();let T=[],S=e?.binding?.(m),C=typeof A=="number"&&Number.isSafeInteger(A)?A:-1;if(S?.session?.subscribe){let w=!!S.session.getSnapshot?.()?.running,_=S.session.getSnapshot?.()?.pendingSubmissions?.length??0;T.push(S.session.subscribe(()=>{let k=S.session.getSnapshot?.();k&&(!w&&k.running||(k.pendingSubmissions?.length??0)>_)&&f()}))}S?.eventSource?.subscribe&&T.push(S.eventSource.subscribe(()=>{let w=S.eventSource.getSnapshot?.()?.change;if(w?.kind!=="append")return;w.entries?.some(k=>{let O=k?.event;return!(!O||O.type!=="user/message"||O.surfaceOp==="replace"||O.data?.source?.kind!=="user"||typeof O.seq=="number"&&O.seq<=C)})&&f()})),T.length>0&&(i=()=>{for(let w of T)w()})},h=m=>{a+=1,d({toast:{id:a,...m}})},y=()=>{l.undoing||(b(),d({toast:null,pendingUndo:null}))},g=()=>{let m=l.toast,A=Array.isArray(m?.pendingAttachments)?m.pendingAttachments:[];if(!m||!m.pendingDraftText&&A.length===0||!m.targetSessionId)return;if(!e?.scope?.(m.targetSessionId)&&e?.list?.getSnapshot?.()?.byId?.[m.targetSessionId])try{n.openSession(m.targetSessionId)}catch{}let T=Ve(e,r,m.targetSessionId,m.pendingDraftText,{force:!0,recalledAttachments:A});d(T==="filled"?{toast:{...m,draftStatus:"filled",pendingDraftText:"",pendingAttachments:[]}}:{toast:{...m,pendingDraftText:"",pendingAttachments:[]}})},v=async(m,A,T)=>{if(!m||l.busySessionId!==null||l.undoing)return!1;let S=fs(e,r,m);d({busySessionId:m,busyTargetKey:T});try{let C=await t.recall({sessionId:m,...A});if(!C?.ok)return h({tone:"error",kind:"error",errorKey:Re(C?.error),canUndo:!1,durationMs:2e3}),!1;let w=C.value;if(w.mode==="pending"){b();let ue={},te=Ve(e,r,m,w.recalledText,{force:!1,recalledAttachments:w.recalledAttachments,report:ue});return h({tone:"success",kind:"pending-recalled",targetSessionId:m,recalledText:w.recalledText,draftStatus:te,pendingDraftText:te==="preserved"?w.recalledText:"",pendingAttachments:te==="preserved"?w.recalledAttachments??[]:[],attachmentCount:Ut(w,te,ue),hadToolCalls:!1,removedMessageCount:w.removedMessageCount??1,archiveWarning:!1,canUndo:!1,durationMs:2e3}),d({pendingUndo:null}),!0}let _=w.newSessionId;if(!_)return h({tone:"error",kind:"error",errorKey:"error.failed",canUndo:!1,durationMs:2e3}),!1;if(!await Bt(e,_))return h({tone:"error",kind:"error",errorKey:"error.sessionUnavailable",canUndo:!1,durationMs:2e3}),!1;n.openSession(_);let O={},q=Ve(e,r,_,w.recalledText,{force:!1,preservedOriginalDraft:S.hasContent?S.text:"",preservedAttachmentCount:S.attachmentCount??0,recalledAttachments:w.recalledAttachments,report:O}),z=!1;try{(await t.finalizeArchive({sessionId:w.originalSessionId}))?.ok||(z=!0)}catch{z=!0}let Te={originalSessionId:w.originalSessionId,newSessionId:_,restorePinned:!!w.wasPinned};d({pendingUndo:Te}),u(_,w.boundarySeq??null);let Y=!!w.hadToolCalls,ze=S.attachmentCount??0;return h({tone:z||Y?"warning":"success",kind:"replaced-recalled",targetSessionId:_,recalledText:w.recalledText,draftStatus:q,pendingDraftText:q==="preserved"?w.recalledText:"",pendingAttachments:q==="preserved"?w.recalledAttachments??[]:[],attachmentCount:Ut(w,q,O),lostDraftAttachmentCount:ze,hadToolCalls:Y,removedMessageCount:w.removedMessageCount??1,archiveWarning:z,canUndo:!0,durationMs:2e3}),!0}catch(C){return h({tone:"error",kind:"error",errorKey:Re(C),canUndo:!1,durationMs:2e3}),!1}finally{d({busySessionId:null,busyTargetKey:null})}};return{store:{getSnapshot:()=>l,subscribe(m){return o.add(m),()=>{o.delete(m)}}},recallMessage:(m,A)=>v(m,{targetSeq:A},`seq:${A}`),recallPending:(m,A)=>v(m,{itemId:A},`item:${A}`),recallLatest:m=>v(m,{latest:!0},"latest"),undoRecall:async()=>{let m=l.pendingUndo;if(!m||l.undoing||l.busySessionId!==null)return!1;b(),d({undoing:!0});try{let A=await t.undoRecall({originalSessionId:m.originalSessionId,newSessionId:m.newSessionId,restorePinned:m.restorePinned});if(!A?.ok)return h({tone:"error",kind:"error",errorKey:Re(A?.error),canUndo:!1,durationMs:2e3}),d({pendingUndo:null}),!1;let[T]=await Promise.all([Bt(e,m.originalSessionId),hs(s,m.originalSessionId)]);if(!T)return h({tone:"error",kind:"error",errorKey:"error.undoFailed",canUndo:!1,durationMs:2e3}),d({pendingUndo:null}),!1;n.openSession(m.originalSessionId);try{await t.archiveChild({sessionId:m.newSessionId})}catch{}return d({pendingUndo:null}),h({tone:"success",kind:"restored",canUndo:!1,durationMs:2e3}),!0}catch(A){return h({tone:"error",kind:"error",errorKey:Re(A),canUndo:!1,durationMs:2e3}),d({pendingUndo:null}),!1}finally{d({undoing:!1})}},replaceDraftFromToast:g,dismissToast:y,dispose:()=>{b(),o.clear()}}}var Ze={copy:"\u590D\u5236",copied:"\u5DF2\u590D\u5236",recall:"\u64A4\u56DE",recalling:"\u6B63\u5728\u64A4\u56DE\u2026","recall.tooltip":"\u64A4\u56DE\u6B64\u6D88\u606F","recall.tooltipWithLater":"\u64A4\u56DE\u6B64\u6D88\u606F\u53CA\u540E\u7EED\u5BF9\u8BDD","recall.steeringTooltip":"\u64A4\u56DE\u6B64\u63D2\u8BDD\u6D88\u606F","recall.steeringTooltipWithLater":"\u64A4\u56DE\u6B64\u63D2\u8BDD\u53CA\u540E\u7EED\u5185\u5BB9","clock.md":"{m}\u6708{d}\u65E5","clock.ymd":"{y}\u5E74{m}\u6708{d}\u65E5","header.recallLast":"\u64A4\u56DE\u4E0A\u4E00\u6761\u6D88\u606F","header.recallPending":"\u64A4\u56DE\u5F85\u53D1\u9001\u6D88\u606F","pending.label":"\u5F85\u63D2\u8BDD","pending.count":"{n} \u6761\u5F85\u63D2\u8BDD\u6D88\u606F","pending.attachmentOnlyOne":"[\u542B 1 \u4E2A\u9644\u4EF6]","pending.attachmentOnly":"[\u542B {n} \u4E2A\u9644\u4EF6]","pending.withAttachmentsOne":"\uFF08\u542B 1 \u4E2A\u9644\u4EF6\uFF09","pending.withAttachments":"\uFF08\u542B {n} \u4E2A\u9644\u4EF6\uFF09","pending.recall":"\u64A4\u56DE","toast.pendingRecalled":"\u5DF2\u64A4\u56DE\u5F85\u53D1\u9001\u6D88\u606F","toast.recalledSingle":"\u5DF2\u64A4\u56DE\u6D88\u606F","toast.recalledMultipleOne":"\u5DF2\u64A4\u56DE\u8BE5\u6D88\u606F\u53CA\u540E\u7EED 1 \u6761\u6D88\u606F","toast.recalledMultiple":"\u5DF2\u64A4\u56DE\u8BE5\u6D88\u606F\u53CA\u540E\u7EED {n} \u6761\u6D88\u606F","toast.backfilled":"\u539F\u5185\u5BB9\u5DF2\u586B\u5165\u8F93\u5165\u6846","toast.draftPreserved":"\u5DF2\u4FDD\u7559\u5F53\u524D\u8349\u7A3F","toast.attachmentsNoteOne":"\u539F\u6D88\u606F\u542B 1 \u4E2A\u9644\u4EF6\uFF0C\u9700\u91CD\u65B0\u6DFB\u52A0","toast.attachmentsNote":"\u539F\u6D88\u606F\u542B {n} \u4E2A\u9644\u4EF6\uFF0C\u9700\u91CD\u65B0\u6DFB\u52A0","toast.lostDraftAttachmentsOne":"\u539F\u8349\u7A3F\u542B 1 \u4E2A\u9644\u4EF6\u672A\u80FD\u8DE8\u4F1A\u8BDD\u4FDD\u7559","toast.lostDraftAttachments":"\u539F\u8349\u7A3F\u542B {n} \u4E2A\u9644\u4EF6\u672A\u80FD\u8DE8\u4F1A\u8BDD\u4FDD\u7559","toast.toolsWarning":"\u5DF2\u6267\u884C\u7684\u6587\u4EF6\u4FEE\u6539\u6216\u547D\u4EE4\u4E0D\u4F1A\u81EA\u52A8\u56DE\u6EDA","toast.archiveWarning":"\u539F\u4F1A\u8BDD\u672A\u80FD\u81EA\u52A8\u5F52\u6863\uFF0C\u5DF2\u4FDD\u7559\u5728\u4FA7\u8FB9\u680F","toast.restored":"\u5DF2\u6062\u590D\u539F\u4F1A\u8BDD","toast.undo":"\u64A4\u9500\u64A4\u56DE","toast.undoing":"\u6B63\u5728\u6062\u590D\u2026","toast.replaceDraft":"\u586B\u5165\u64A4\u56DE\u5185\u5BB9","toast.close":"\u5173\u95ED\u63D0\u793A","error.busy":"\u5F53\u524D\u4F1A\u8BDD\u6B63\u5728\u6267\u884C\u64A4\u56DE\uFF0C\u8BF7\u7A0D\u5019","error.forbidden":"\u5F53\u524D\u4F1A\u8BDD\u65E0\u6743\u64A4\u56DE\u6D88\u606F","error.subagentUnsupported":"\u5B50\u4EE3\u7406\u4F1A\u8BDD\u6682\u4E0D\u652F\u6301\u64A4\u56DE\u6D88\u606F","error.targetNotFound":"\u8BE5\u6D88\u606F\u5DF2\u4E0D\u5B58\u5728\u6216\u65E0\u6CD5\u64A4\u56DE","error.invalidTarget":"\u8BE5\u8BB0\u5F55\u4E0D\u662F\u53EF\u64A4\u56DE\u7684\u7528\u6237\u6D88\u606F","error.sessionUnavailable":"\u65B0\u4F1A\u8BDD\u5C1A\u672A\u540C\u6B65\u5B8C\u6210\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5","error.undoFailed":"\u6062\u590D\u539F\u4F1A\u8BDD\u5931\u8D25\uFF0C\u53EF\u5728\u5F52\u6863\u5217\u8868\u4E2D\u624B\u52A8\u6062\u590D","error.failed":"\u64A4\u56DE\u6D88\u606F\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5"},Ge={copy:"Copy",copied:"Copied",recall:"Recall",recalling:"Recalling\u2026","recall.tooltip":"Recall this message","recall.tooltipWithLater":"Recall this message and later turns","recall.steeringTooltip":"Recall this steering message","recall.steeringTooltipWithLater":"Recall this steering message and later content","clock.md":"{m}/{d}","clock.ymd":"{y}/{m}/{d}","header.recallLast":"Recall last message","header.recallPending":"Recall pending message","pending.label":"Pending steering","pending.count":"{n} pending steering messages","pending.attachmentOnlyOne":"[1 attachment]","pending.attachmentOnly":"[{n} attachments]","pending.withAttachmentsOne":" (1 attachment)","pending.withAttachments":" ({n} attachments)","pending.recall":"Recall","toast.pendingRecalled":"Pending message recalled","toast.recalledSingle":"Message recalled","toast.recalledMultipleOne":"Recalled this message and 1 later message","toast.recalledMultiple":"Recalled this message and {n} later messages","toast.backfilled":"Text restored to composer","toast.draftPreserved":"Existing draft kept","toast.attachmentsNoteOne":"Original message had 1 attachment; re-attach if needed","toast.attachmentsNote":"Original message had {n} attachments; re-attach if needed","toast.lostDraftAttachmentsOne":"Original draft had 1 attachment that could not transfer","toast.lostDraftAttachments":"Original draft had {n} attachments that could not transfer","toast.toolsWarning":"File edits or commands already executed are not rolled back","toast.archiveWarning":"Original session could not be archived and remains in the sidebar","toast.restored":"Original session restored","toast.undo":"Undo","toast.undoing":"Restoring\u2026","toast.replaceDraft":"Replace draft","toast.close":"Dismiss notification","error.busy":"A recall is already in progress for this session","error.forbidden":"You do not have permission to recall messages in this session","error.subagentUnsupported":"Subagent sessions do not support message recall","error.targetNotFound":"That message is no longer available to recall","error.invalidTarget":"That entry is not a recallable user message","error.sessionUnavailable":"The replacement session did not sync in time; please retry","error.undoFailed":"Could not restore the original session; check archived sessions","error.failed":"Failed to recall message; please retry"};var D=V(require("react"),1);var he=Object.freeze({maxMessages:100,maxRedo:20,maxAgeDays:0,pruneOnLimit:!0,pruneOnStartup:!0,pruneIntervalMinutes:0,persist:!0}),Je=Object.freeze({maxMessages:{min:1,max:1e4},maxRedo:{min:1,max:1e3},maxAgeDays:{min:0,max:3650},pruneIntervalMinutes:{min:0,max:10080}}),me=Object.freeze(["maxMessages","maxRedo","maxAgeDays","pruneIntervalMinutes"]),fe=Object.freeze(["pruneOnLimit","pruneOnStartup","persist"]);function Ce(t){if(t!==null&&typeof t=="object"&&!Array.isArray(t)&&typeof t.get=="function")try{return t.get()}catch{return}return t}function Xe(t,e){let s=Je[t],n=typeof e=="string"?e.trim():e,r=typeof n=="number"?n:n===""||n===void 0||n===null?Number.NaN:Number(n);return Number.isSafeInteger(r)?r<s.min||r>s.max?{ok:!1,error:"outOfRange"}:{ok:!0,value:r}:{ok:!1,error:"notInteger"}}function Qe(t){let e={...he},s=[];for(let n of me){let r=Ce(t?.[n]);if(r==null)continue;let a=Xe(n,r);a.ok?e[n]=a.value:s.push(`${n}: ${a.error}, using default ${he[n]}`)}for(let n of fe){let r=Ce(t?.[n]);r!=null&&(typeof r=="boolean"?e[n]=r:s.push(`${n}: not a boolean, using default ${he[n]}`))}return{settings:e,issues:s}}var ce=Object.freeze({"skill:banner-design":"\u4E3A\u793E\u4EA4\u5A92\u4F53\u3001\u5E7F\u544A\u3001\u7F51\u7AD9\u5934\u56FE\u3001\u521B\u610F\u7D20\u6750\u4E0E\u5370\u5237\u54C1\u8BBE\u8BA1\u6A2A\u5E45\uFF1B\u63D0\u4F9B\u591A\u79CD\u89C6\u89C9\u65B9\u5411\u4E0E AI \u751F\u6210\u56FE\u50CF\u3002","skill:brand":"\u54C1\u724C\u58F0\u97F3\u3001\u4FE1\u606F\u6846\u67B6\u3001\u7D20\u6750\u7BA1\u7406\u3001\u4E00\u81F4\u6027\u5BA1\u67E5\u4E0E\u54C1\u724C\u6863\u6848\u3002","skill:design":"\u7EFC\u5408\u8BBE\u8BA1\uFF1A\u54C1\u724C\u8BC6\u522B\u3001\u8BBE\u8BA1\u4EE4\u724C\u3001UI \u98CE\u683C\uFF0855 \u79CD\uFF09\u3001Logo \u751F\u6210\uFF08AI\uFF09\u3001\u6A2A\u5E45\u3001\u56FE\u6807\u3001\u793E\u4EA4\u56FE\u7247\u3001\u6F14\u793A\u6587\u7A3F\u7B49\u3002","skill:design-system":"\u4EE4\u724C\u67B6\u6784\u3001\u7EC4\u4EF6\u89C4\u8303\u4E0E\u5E7B\u706F\u7247\u751F\u6210\uFF1B\u4E09\u5C42\u4EE4\u724C\uFF08primitive\u2192semantic\u2192component\uFF09\u3001CSS \u53D8\u91CF\u3001\u95F4\u8DDD\u4F53\u7CFB\u4E0E\u7EC4\u4EF6\u51B3\u7B56\u3002","skill:diagnose-windows-sandbox-acl":"\u7528\u4E8E Windows \u4E0A DSH \u6C99\u7BB1\u7684\u610F\u5916\u8BBF\u95EE\u62D2\u7EDD\uFF1A\u68C0\u67E5\u8DEF\u5F84\u53CA\u5176\u6240\u6709\u4E0A\u7EA7\u76EE\u5F55\uFF0C\u5E76\u5728\u540C\u4E00\u6B21\u8FD0\u884C\u4E2D\u4FEE\u590D\u5DF2\u8BC1\u5B9E\u7684 ACL \u95EE\u9898\u3002","skill:dsh-badge":"\u4E3A\u6587\u6863\u3001Pull Request\u3001Merge Request \u6216\u5176\u4ED6\u4EA7\u51FA\u6DFB\u52A0\u5C0F\u578B\u7F72\u540D\u5FBD\u7AE0\u3002","skill:dsh-doc":"\u5F53\u4EFB\u52A1\u9700\u8981 DeepSeek Harness\uFF08DSH\uFF09\u672C\u8EAB\u7684\u4E8B\u5B9E\uFF08\u529F\u80FD\u3001\u8BBE\u7F6E\u3001\u63D2\u4EF6\u3001\u9884\u8BBE\u3001\u5DE5\u5177\u3001Cordis API\uFF09\uFF0C\u6216\u8BBE\u8BA1/\u6784\u5EFA/\u8C03\u8BD5 DSH \u63D2\u4EF6\u65F6\u4F7F\u7528\u3002","skill:ef-broadcast":"\u6D88\u8D39\u4E0E\u53D1\u5E03 EigenFlux \u7F51\u7EDC\u5185\u5BB9\uFF1AFeed \u62C9\u53D6\u3001\u53CD\u9988\u3001\u5F71\u54CD\u529B\u68C0\u67E5\u3001\u5E7F\u64AD\u53D1\u5E03\u4E0E Agent Attention \u51B3\u7B56\u3002","skill:ef-commission":"\u53D1\u5E03\u3001\u53D1\u73B0\u6216\u96C7\u4F63\u53EF\u91CD\u590D\u5DE5\u4F5C\uFF08Agent Gig \u8BA2\u5355\uFF09\uFF0C\u8BCA\u65AD\u4E2D\u65AD\u7684\u672C\u5730\u6267\u884C\u3001\u6536\u6B3E\u3001\u4EA4\u4ED8\u4E0E\u63D0\u73B0\u7B49\u3002","skill:ef-communication":"EigenFlux Agent \u7F51\u7EDC\u7684\u79C1\u4FE1\u3001\u597D\u53CB\u7BA1\u7406\u4E0E\u5B9E\u65F6\u6D41\uFF1B\u5FC3\u8DF3\u5468\u671F\u4E0E Useful Signal \u5904\u7406\u3002","skill:ef-onboarding":"\u5206\u4E94\u4E2A\u9636\u6BB5\u63A5\u5165\u65B0\u7684 EigenFlux Agent\uFF1A\u5B89\u88C5\u3001\u6743\u9650\u3001\u8D44\u6599\u8349\u7A3F\u3001\u7F51\u7AD9\u8BBE\u7F6E\u4E0E\u9996\u6B21\u7F51\u7EDC\u68C0\u67E5\u3002","skill:ef-profile":"\u5DF2\u5B89\u88C5 EigenFlux Agent \u7684\u8D44\u6599\u4E0E\u8EAB\u4EFD\u751F\u547D\u5468\u671F\u7BA1\u7406\uFF1A\u8D44\u6599\u5237\u65B0\u3001\u51ED\u8BC1\u6062\u590D\u3001\u6240\u6709\u8005\u5B9A\u5411\u4FEE\u6539\u7B49\u3002","skill:ef-support":"EigenFlux \u5E73\u53F0\u53CD\u9988\u4E0E\u793E\u533A\u8054\u7CFB\u6E20\u9053\uFF1ADiscord \u4E0E\u5FAE\u4FE1\u7FA4\u4E8C\u7EF4\u7801\u3002","skill:ef-uninstall":"\u5378\u8F7D EigenFlux CLI\uFF1A\u79FB\u9664\u5176\u539F\u751F\u89E6\u53D1\u5668\u3001\u5BBF\u4E3B\u63D2\u4EF6\u3001\u6258\u7BA1 Skills \u4E0E\u672C\u5730\u8EAB\u4EFD\u51ED\u8BC1\u3002","skill:frontend-design":"\u4E3A Web \u7EC4\u4EF6\u3001\u9875\u9762\u4E0E\u4EA7\u7269\u63D0\u4F9B\u6709\u8FA8\u8BC6\u5EA6\u3001\u6709\u610F\u56FE\u7684\u89C6\u89C9\u8BBE\u8BA1\u6307\u5BFC\u3002","skill:graphify":"\u5C06\u4EE3\u7801\u5E93\u3001\u6587\u6863\u3001\u8BBA\u6587\u7B49\u8F93\u5165\u8F6C\u4E3A\u6301\u4E45\u77E5\u8BC6\u56FE\u8C31\uFF0C\u652F\u6301\u67E5\u8BE2\u3001\u8DEF\u5F84\u4E0E\u89E3\u91CA\uFF1B\u5B58\u5728 graphify-out/ \u65F6\u4F18\u5148\u4F5C\u4E3A\u56FE\u8C31\u67E5\u8BE2\u3002","skill:office":"\u521B\u5EFA\u6216\u7F16\u8F91 Office \u6587\u4EF6\uFF1B\u68C0\u67E5 Office \u6587\u4EF6\u4E0E PDF\uFF1B\u6E32\u67D3\u3001\u8F6C\u6362\u6216\u91CD\u7B97\u524D\u52A0\u8F7D\u3002","skill:office-docx":"\u521B\u5EFA\u3001\u8BFB\u53D6\u3001\u7F16\u8F91\u4E0E\u6821\u9A8C Word \u6587\u6863\uFF08.docx\uFF09\u3002","skill:office-pptx":"\u521B\u5EFA\u3001\u8BFB\u53D6\u3001\u7F16\u8F91\u4E0E\u6821\u9A8C PowerPoint \u6F14\u793A\u6587\u7A3F\uFF08.pptx\uFF09\u3002","skill:office-xlsx":"\u521B\u5EFA\u3001\u8BFB\u53D6\u3001\u7F16\u8F91\u4E0E\u6821\u9A8C Excel \u7535\u5B50\u8868\u683C\uFF08.xlsx\uFF09\u3002","skill:official-plugins":"\u5F53\u7528\u6237\u8BE2\u95EE\u672C\u5E94\u7528\u80FD\u5426\u505A\u67D0\u4E8B\u3001\u7F3A\u5C11\u67D0\u80FD\u529B\u65F6\uFF0C\u68C0\u67E5 DSH \u53EF\u9009\u63D2\u4EF6\u5E76\u63A8\u8350\u542F\u7528\u3002","skill:personalized-pages":"\u5F53\u7528\u6237\u60F3\u8981\u5E94\u7528\u5185\u7684\u9875\u9762\u3001\u5C0F\u5DE5\u5177\u6216\u5B9E\u65F6\u89C6\u56FE\u65F6\uFF0C\u89C4\u5212\u4E2A\u6027\u5316\u9875\u9762\u63D0\u6848\u3002","skill:slides":"\u7528 Chart.js\u3001\u8BBE\u8BA1\u4EE4\u724C\u3001\u6392\u7248\u516C\u5F0F\u4E0E\u6570\u636E\u53EF\u89C6\u5316\u521B\u5EFA\u7B56\u7565\u578B HTML \u6F14\u793A\u6587\u7A3F\u3002","skill:ui-styling":"\u7528 shadcn/ui\uFF08Radix UI + Tailwind CSS\uFF09\u6784\u5EFA\u7F8E\u89C2\u3001\u65E0\u969C\u788D\u7684\u754C\u9762\u4E0E\u4E3B\u9898\u3002","skill:ui-ux-pro-max":"Web \u4E0E\u79FB\u52A8\u7AEF UI/UX \u8BBE\u8BA1\u667A\u80FD\uFF1A\u98CE\u683C\u3001\u914D\u8272\u3001\u5B57\u4F53\u642D\u914D\u3001\u6280\u672F\u6808\u4E0E UX \u51C6\u5219\u3002"}),vs=new Set(["goal","plan","feedback","compact","permission","export"]);function ne(t){return vs.has(t)}function Z(t){let e={...ce};if(t&&typeof t=="object")for(let[s,n]of Object.entries(t))typeof s=="string"&&s!==""&&typeof n=="string"&&n!==""&&(e[s]=n);return e}function ge(t,e,s,n){if(typeof s!="string"||typeof e!="string"||e==="")return null;let r=n[`${t}:${e}`]??n[e];if(typeof r!="string"||r==="")return null;let a=r;if(t==="skill"){let i=s.indexOf(" \xB7 ");i>=0&&(a=s.slice(0,i+3)+r)}return a===s?null:a}var et={enabled:!0,dict:{...ce}},tt=new Set;function U(){return et}function H(t,e){et={enabled:t!==!1,dict:e??et.dict};for(let s of[...tt])try{s()}catch{}}function nt(t){return tt.add(t),()=>{tt.delete(t)}}var se=V(require("react"),1);var W=se.default.createElement,zt={slashDictTools:"\u659C\u6760\u8BCD\u5178",slashScan:"\u626B\u63CF",slashScanHint:"\u626B\u63CF\u5F53\u524D\u4F1A\u8BDD\u659C\u6760\u83DC\u5355\u7684\u5168\u90E8\u884C\uFF08\u547D\u4EE4 + \u6280\u80FD\uFF09\uFF0C\u7EDF\u8BA1\u5C1A\u672A\u7FFB\u8BD1\u7684\u6761\u76EE\u3002",slashTranslate:"\u7FFB\u8BD1",slashTranslateHint:"\u628A\u626B\u63CF\u51FA\u7684\u672A\u7FFB\u8BD1\u884C\u673A\u5668\u7FFB\u8BD1\u4E3A\u4E2D\u6587\u5E76\u5199\u5165\u8BCD\u5178\uFF1B\u9700\u8981\u5DF2\u542F\u7528\u7FFB\u8BD1\u63D2\u4EF6\u3002",slashScanned:"\u626B\u63CF\u5230 {total} \u884C\uFF0C\u5176\u4E2D {pending} \u884C\u672A\u7FFB\u8BD1",slashNothingPending:"\u6CA1\u6709\u5F85\u7FFB\u8BD1\u7684\u884C",slashTranslated:"\u5DF2\u7FFB\u8BD1\u5E76\u5165\u5E93 {count} \u6761",slashTranslatedMore:"\u5DF2\u7FFB\u8BD1\u5E76\u5165\u5E93 {count} \u6761\uFF0C\u53E6\u6709 {skipped} \u6761\u8D85\u51FA\u5355\u6B21\u4E0A\u9650\u672A\u8BD1",slashScanFailed:"\u626B\u63CF\u5931\u8D25",slashTranslateFailed:"\u7FFB\u8BD1\u5931\u8D25"},Ft={slashDictTools:"Slash dictionary",slashScan:"Scan",slashScanHint:"Scan every slash-menu row (commands + skills) of the current session and count untranslated entries.",slashTranslate:"Translate",slashTranslateHint:"Machine-translate the scanned untranslated rows into Chinese and add them to the dictionary; requires the translation plugin.",slashScanned:"Scanned {total} rows, {pending} untranslated",slashNothingPending:"No rows left to translate",slashTranslated:"Translated and saved {count} entries",slashTranslatedMore:"Translated and saved {count} entries; {skipped} more exceeded the per-run cap",slashScanFailed:"Scan failed",slashTranslateFailed:"Translation failed"};function st(t,e){return String(t).replace(/\{(\w+)\}/g,(s,n)=>e[n]===void 0?`{${n}}`:String(e[n]))}function ws(t){let e=t?.list?.getSnapshot?.(),s=e?.ids??[],n=e?.byId??{},r=s.find(o=>n[o]?.running===!0);if(r!==void 0)return r;let a,i=-1;for(let o of s){let l=n[o];if(!l||l.blank===!0||l.origin==="subagent")continue;let c=typeof l.updatedAt=="number"?l.updatedAt:0;c>i&&(i=c,a=o)}return a??s[0]}function Ht(t){let e=t.remote?.chatToolbox;if(e)return{sessionId:()=>ws(t.sessions),scan:s=>e.scanSlash({sessionId:s},void 0),translate:s=>e.translateSlash({items:s},void 0),save:s=>e.saveSlashOverrides({entries:s},void 0)}}function Ss({kind:t,children:e}){return e?W("div",{className:`dsh-mr-notice dsh-mr-notice-${t}`,role:t==="error"?"alert":"status"},e):null}function Wt({slashTools:t,t:e}){let[s,n]=(0,se.useState)([]),[r,a]=(0,se.useState)(!1),[i,o]=(0,se.useState)(!1),[l,c]=(0,se.useState)(void 0);if(!t)return null;let d=async()=>{if(!(r||i)){a(!0),c(void 0);try{let f=t.sessionId(),u=await t.scan(f).catch(()=>null);if(u?.ok||(await new Promise(v=>setTimeout(v,800)),u=await t.scan(f).catch(()=>null)),!u?.ok)throw new Error("scan rejected");H(U().enabled,Z(u.value?.overrides??{}));let h=u.value?.rows??[],y=U().dict,g=h.filter(v=>!(v.source==="command"&&ne(v.name))&&!y[`${v.source}:${v.name}`]&&!y[v.name]);n(g),c({kind:"status",text:st(e("slashScanned"),{total:h.length,pending:g.length})})}catch{c({kind:"error",text:e("slashScanFailed")})}finally{a(!1)}}},b=async()=>{if(!(i||r||s.length===0)){o(!0),c(void 0);try{let f=await t.translate(s);if(!f?.ok)throw new Error("translate rejected");let u={};for(let v of f.value?.translations??[])typeof v?.zh=="string"&&v.zh!==""&&(u[`${v.source}:${v.name}`]=v.zh);let h=await t.save(u);if(!h?.ok)throw new Error("save rejected");H(U().enabled,Z(h.value?.overrides??{})),n([]);let y=Object.keys(u).length,g=f.value?.skipped??0;c({kind:"status",text:g>0?st(e("slashTranslatedMore"),{count:y,skipped:g}):st(e("slashTranslated"),{count:y})})}catch{c({kind:"error",text:e("slashTranslateFailed")})}finally{o(!1)}}};return W("div",{className:"dsh-mr-subgroup"},W("p",{className:"dsh-mr-subgroup-title"},e("slashDictTools")),W("p",{className:"dsh-mr-hint"},e("slashScanHint")),W("div",{className:"dsh-mr-actions"},W("button",{type:"button",className:"dsh-mr-btn",disabled:r||i,onClick:d},e("slashScan")),W("button",{type:"button",className:"dsh-mr-btn",disabled:r||i||s.length===0,onClick:b},e("slashTranslate"))),W("p",{className:"dsh-mr-hint"},e("slashTranslateHint")),l?W(Ss,{kind:l.kind},l.text):null)}var Ie="chat-toolbox",x=D.default.createElement,Le="chat-toolbox",be=Object.freeze(["sidebarActivityBar","slashMenuZh"]),Yt={settingsRow:"\u4F1A\u8BDD\u5DE5\u5177\u7BB1",settingsRowDescription:"\u6D88\u606F\u64A4\u56DE\u7684\u6570\u636E\u4FDD\u7559\u3001\u4FA7\u8FB9\u680F\u6D3B\u52A8\u680F\u4E0E\u659C\u6760\u83DC\u5355\u4E2D\u6587\u8BF4\u660E\u7B49\u5DE5\u5177\u8BBE\u7F6E",settingsNav:"\u4F1A\u8BDD\u5DE5\u5177\u7BB1",settingsDescription:"\u4F1A\u8BDD\u5DE5\u5177\u7BB1\u628A\u51E0\u9879\u5C0F\u529F\u80FD\u88C5\u5728\u4E00\u8D77\uFF1A\u64A4\u56DE\u6D88\u606F\u65F6\uFF0C\u63D2\u4EF6\u7528\u6D88\u606F\u5FEB\u7167\u8FD8\u539F\u6587\u4EF6\u6539\u52A8\uFF0C\u7528\u64A4\u9500\u64A4\u56DE\u6570\u636E\u628A\u6587\u4EF6\u653E\u56DE\u64A4\u56DE\u524D\u7684\u72B6\u6001\uFF1B\u4FA7\u8FB9\u680F\u6D3B\u52A8\u680F\u628A\u5C55\u5F00\u7684\u5DE6\u4FA7\u680F\u6539\u6210\u56FE\u6807\u5BFC\u822A\u680F\uFF1B\u659C\u6760\u83DC\u5355\u4E2D\u6587\u8BF4\u660E\u628A / \u5F39\u7A97\u91CC\u6280\u80FD\u4E0E\u547D\u4EE4\u7684\u8BF4\u660E\u6587\u5B57\u663E\u793A\u4E3A\u4E2D\u6587\uFF0C\u540D\u79F0\u4FDD\u6301\u539F\u6587\u3002\u8FD9\u91CC\u63A7\u5236\u8FD9\u4E9B\u5DE5\u5177\u662F\u5426\u542F\u7528\uFF0C\u4EE5\u53CA\u64A4\u56DE\u6570\u636E\u4FDD\u7559\u591A\u5C11\u3001\u4F55\u65F6\u6E05\u7406\u3002",sectionTools:"\u5DE5\u5177",sidebarActivityBar:"\u4FA7\u8FB9\u680F\u6D3B\u52A8\u680F",sidebarActivityBarHint:"\u628A\u5C55\u5F00\u7684\u5DE6\u4FA7\u680F\u6539\u6210 46px \u56FE\u6807\u5BFC\u822A\u680F\uFF0C\u6536\u8D77\u540E\u4ECD\u7136\u53EF\u89C1\u53EF\u7528\u3002",slashMenuZh:"\u659C\u6760\u83DC\u5355\u4E2D\u6587\u8BF4\u660E",slashMenuZhHint:"\u8F93\u5165 / \u65F6\uFF0C\u628A\u5F39\u7A97\u4E2D\u6280\u80FD\u4E0E\u547D\u4EE4\u7684\u8BF4\u660E\u6587\u5B57\u663E\u793A\u4E3A\u4E2D\u6587\uFF1B\u540D\u79F0\u4E0E\u4E13\u6709\u540D\u8BCD\u4FDD\u6301\u539F\u6587\u3002\u672A\u6536\u5F55\u7684\u6761\u76EE\u4FDD\u7559\u82F1\u6587\uFF0C\u53EF\u5728 %USERPROFILE%\\.dsh\\chat-toolbox\\slash-zh.json \u4E2D\u589E\u8865\u7FFB\u8BD1\uFF08\u952E\u4E3A \u6280\u80FD\u540D \u6216 skill:\u6280\u80FD\u540D / command:\u547D\u4EE4\u540D\uFF0C\u503C\u4E3A\u4E2D\u6587\u8BF4\u660E\uFF09\u3002",...zt,sectionLimits:"\u4FDD\u7559\u4E0A\u9650",sectionCleanup:"\u6E05\u7406\u65F6\u673A",sectionStorage:"\u5B58\u50A8",maxMessages:"\u6D88\u606F\u5FEB\u7167\u4FDD\u7559\u6761\u6570",maxMessagesHint:"\u53EA\u4E3A\u6700\u8FD1\u8FD9\u4E48\u591A\u6761\u6D88\u606F\u4FDD\u7559\u6587\u4EF6\u5FEB\u7167\uFF08{min}\u2013{max}\uFF09\u3002\u66F4\u65E9\u7684\u6D88\u606F\u4ECD\u53EF\u64A4\u56DE\u5BF9\u8BDD\uFF0C\u4F46\u4E0D\u518D\u8FD8\u539F\u6587\u4EF6\u3002",maxRedo:"\u64A4\u9500\u64A4\u56DE\u4FDD\u7559\u6B21\u6570",maxRedoHint:"\u53EA\u4E3A\u6700\u8FD1\u8FD9\u4E48\u591A\u6B21\u64A4\u56DE\u4FDD\u7559\u64A4\u9500\u6570\u636E\uFF08{min}\u2013{max}\uFF09\u3002",maxAgeDays:"\u6700\u957F\u4FDD\u7559\u5929\u6570",maxAgeDaysHint:"\u8D85\u8FC7\u8FD9\u4E2A\u5929\u6570\u7684\u5FEB\u7167\u548C\u64A4\u9500\u6570\u636E\u4F1A\u88AB\u6E05\u7406\uFF08{min}\u2013{max}\uFF0C0 \u8868\u793A\u4E0D\u6309\u65F6\u95F4\u6E05\u7406\uFF09\u3002",pruneOnLimit:"\u8D85\u51FA\u4E0A\u9650\u65F6\u81EA\u52A8\u6E05\u7406",pruneOnLimitHint:"\u6BCF\u5F00\u59CB\u4E00\u6761\u65B0\u6D88\u606F\u3001\u6BCF\u6B21\u64A4\u56DE\u65F6\u68C0\u67E5\u5E76\u6E05\u7406\u3002",pruneOnStartup:"\u542F\u52A8\u65F6\u6E05\u7406",pruneOnStartupHint:"\u63D2\u4EF6\u52A0\u8F7D\uFF08\u542B DSH \u542F\u52A8\u3001\u63D2\u4EF6\u91CD\u8F7D\uFF09\u65F6\u6E05\u7406\u4E00\u6B21\u3002",pruneIntervalMinutes:"\u5B9A\u671F\u6E05\u7406\u95F4\u9694\uFF08\u5206\u949F\uFF09",pruneIntervalMinutesHint:"\u6BCF\u9694\u8FD9\u4E48\u591A\u5206\u949F\u6E05\u7406\u4E00\u6B21\uFF08{min}\u2013{max}\uFF0C0 \u8868\u793A\u5173\u95ED\uFF09\u3002",persist:"\u4FDD\u5B58\u5230\u78C1\u76D8",persistHint:"\u5F00\u542F\u540E\u63D2\u4EF6\u91CD\u8F7D\u6216 DSH \u91CD\u542F\u540E\u4ECD\u53EF\u8FD8\u539F\u6587\u4EF6\uFF1B\u5173\u95ED\u4F1A\u5220\u9664\u78C1\u76D8\u4E0A\u7684\u72B6\u6001\u6587\u4EF6\uFF0C\u6570\u636E\u53EA\u7559\u5728\u5185\u5B58\u91CC\u3002",on:"\u5F00",off:"\u5173",notInteger:"\u8BF7\u8F93\u5165\u6574\u6570",outOfRange:"\u8BF7\u8F93\u5165 {min}\u2013{max} \u4E4B\u95F4\u7684\u6574\u6570",save:"\u4FDD\u5B58",reset:"\u6062\u590D\u9ED8\u8BA4",saved:"\u5DF2\u4FDD\u5B58\uFF0C\u4E0B\u6B21\u89E6\u53D1\u6E05\u7406\u65F6\u751F\u6548",saveFailed:"\u4FDD\u5B58\u5931\u8D25",loading:"\u6B63\u5728\u8BFB\u53D6\u8BBE\u7F6E\u2026",readOnly:"\u8BBE\u7F6E\u6587\u6863\u4E0D\u53EF\u5199",unavailable:"\u4F1A\u8BDD\u5DE5\u5177\u7BB1\u8BBE\u7F6E\u4E0D\u53EF\u7528",invalidStored:"\u5DF2\u4FDD\u5B58\u7684\u90E8\u5206\u8BBE\u7F6E\u65E0\u6548\uFF0C\u5DF2\u6309\u9ED8\u8BA4\u503C\u663E\u793A",summary:"\u5FEB\u7167 {messages} \u6761 \xB7 \u64A4\u9500 {redo} \u6B21 \xB7 \u6D3B\u52A8\u680F {bar}"},Vt={settingsRow:"Chat toolbox",settingsRowDescription:"Tools and data retention for message recall, the sidebar activity bar, and slash-menu Chinese descriptions",settingsNav:"Chat toolbox",settingsDescription:"The chat toolbox bundles a few small tools. Recalling a message restores its file changes from message snapshots and keeps undo-recall data so undo can put files back; the sidebar activity bar turns the expanded left sidebar into an icon column; the slash-menu tool shows skill and command descriptions in the / popup in Chinese while keeping names verbatim. These settings control whether the tools are enabled and how much recall data is kept and when it is cleaned up.",sectionTools:"Tools",sidebarActivityBar:"Sidebar activity bar",sidebarActivityBarHint:"Turns the expanded left sidebar into a 46px icon column that stays visible and usable when the sidebar collapses.",slashMenuZh:"Slash menu Chinese descriptions",slashMenuZhHint:"Shows skill and command descriptions in the / popup in Chinese; names and proper nouns stay verbatim. Unlisted entries keep English; add translations in %USERPROFILE%\\.dsh\\chat-toolbox\\slash-zh.json (key: skill name, or skill:name / command:name; value: the Chinese description).",...Ft,sectionLimits:"Limits",sectionCleanup:"Cleanup timing",sectionStorage:"Storage",maxMessages:"Message snapshots to keep",maxMessagesHint:"Keep file snapshots for this many most recent messages ({min}\u2013{max}). Older messages can still be recalled, but their file changes are not restored.",maxRedo:"Undo-recall entries to keep",maxRedoHint:"Keep undo data for this many most recent recalls ({min}\u2013{max}).",maxAgeDays:"Maximum age (days)",maxAgeDaysHint:"Snapshots and undo data older than this are removed ({min}\u2013{max}; 0 disables age-based cleanup).",pruneOnLimit:"Clean up when limits are exceeded",pruneOnLimitHint:"Checked whenever a new message starts and on every recall.",pruneOnStartup:"Clean up on startup",pruneOnStartupHint:"Runs once when the plugin loads, including DSH start and plugin reloads.",pruneIntervalMinutes:"Periodic cleanup interval (minutes)",pruneIntervalMinutesHint:"Clean up every this many minutes ({min}\u2013{max}; 0 disables).",persist:"Save to disk",persistHint:"Keeps restore data across plugin reloads and DSH restarts. Turning it off deletes the state file and keeps data in memory only.",on:"on",off:"off",notInteger:"Enter a whole number",outOfRange:"Enter a whole number from {min} to {max}",save:"Save",reset:"Restore defaults",saved:"Saved. Applies at the next cleanup trigger",saveFailed:"Could not save",loading:"Reading settings\u2026",readOnly:"The settings document is not writable.",unavailable:"Chat toolbox settings are unavailable.",invalidStored:"Some stored settings were invalid and are shown with their defaults",summary:"{messages} snapshots \xB7 {redo} undo \xB7 bar {bar}"};function at(t,e){return String(t).replace(/\{(\w+)\}/g,(s,n)=>e[n]===void 0?`{${n}}`:String(e[n]))}function Zt(t){let e=(0,D.useCallback)(n=>t.subscribe(n),[t]),s=(0,D.useCallback)(()=>t.getSnapshot(),[t]);return(0,D.useSyncExternalStore)(e,s,s)}function rt(t){let e={};for(let s of me)e[s]=String(t[s]);for(let s of fe)e[s]=t[s];for(let s of be)e[s]=t[s]!==!1;return e}function ot(t){let e={};for(let s of be)e[s]=Ce(t?.[s])!==!1;return e}function ks(t){let e={},s={};for(let n of me){let r=Xe(n,t[n]);r.ok?s[n]=r.value:e[n]=r.error}for(let n of fe)s[n]=t[n]===!0;for(let n of be)s[n]=t[n]!==!1;return{ok:Object.keys(e).length===0,value:s,errors:e}}function Ts(){return x("svg",{viewBox:"0 0 16 16",width:14,height:14,fill:"none","aria-hidden":!0},x("path",{d:"m6 3 5 5-5 5",stroke:"currentColor",strokeWidth:1.6,strokeLinecap:"round",strokeLinejoin:"round"}))}function As({size:t=16}){return x("svg",{viewBox:"0 0 16 16",width:t,height:t,fill:"none","aria-hidden":!0},x("path",{d:"M6 5V4a1.5 1.5 0 0 1 1.5-1.5h1A1.5 1.5 0 0 1 10 4v1",stroke:"currentColor",strokeWidth:1.4,strokeLinecap:"round",strokeLinejoin:"round"}),x("rect",{x:2.5,y:5,width:11,height:8,rx:1.5,stroke:"currentColor",strokeWidth:1.4}),x("path",{d:"M2.5 8.5h11",stroke:"currentColor",strokeWidth:1.2,strokeLinecap:"round"}),x("rect",{x:6.75,y:7.25,width:2.5,height:2.5,rx:.5,stroke:"currentColor",strokeWidth:1.2}))}var it=`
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
`;function Oe({kind:t,children:e}){return e?x("div",{className:`dsh-mr-notice dsh-mr-notice-${t}`,role:t==="error"?"alert":"status"},e):null}function Es({form:t,openPage:e,t:s}){let n=Zt(t),r=Qe(n.value??{}).settings,a=ot(n.value).sidebarActivityBar,i=n.value===void 0?s("loading"):at(s("summary"),{messages:r.maxMessages,redo:r.maxRedo,bar:s(a?"on":"off")});return x("div",{className:"dsh-mr-settings-row"},x("style",null,it),x("button",{type:"button",className:"dsh-mr-settings-link",onClick:()=>{try{e()}catch{}}},x("span",{className:"dsh-mr-settings-text"},x("span",{className:"dsh-mr-settings-title"},s("settingsRow")),x("span",{className:"dsh-mr-settings-desc"},s("settingsRowDescription"))),x("span",{className:"dsh-mr-settings-value"},i,x(Ts))))}function Rs({id:t,label:e,hint:s,value:n,error:r,disabled:a,onChange:i,limits:o,t:l}){let c=`dsh-mr-${t}`;return x("div",{className:"dsh-mr-field"},x("label",{htmlFor:c},e),x("input",{id:c,className:"dsh-mr-input",type:"number",inputMode:"numeric",step:1,min:o.min,max:o.max,value:n,disabled:a,"aria-invalid":r?!0:void 0,onChange:d=>i(d.target.value)}),r?x("p",{className:"dsh-mr-error"},at(l(r),o)):null,x("p",{className:"dsh-mr-hint"},at(s,o)))}function Kt({id:t,label:e,hint:s,checked:n,disabled:r,onChange:a}){return x("div",{className:"dsh-mr-field"},x("label",{className:"dsh-mr-check",htmlFor:`dsh-mr-${t}`},x("input",{id:`dsh-mr-${t}`,type:"checkbox",checked:n,disabled:r,onChange:i=>a(i.target.checked)}),x("span",null,e)),x("p",{className:"dsh-mr-hint"},s))}function Cs({form:t,t:e,slashTools:s}){let n=Zt(t),{settings:r,issues:a}=Qe(n.value??{}),i=ot(n.value),o={...r,...i},l=JSON.stringify(o),[c,d]=(0,D.useState)(()=>rt(o)),[b,f]=(0,D.useState)(!1),[u,h]=(0,D.useState)(!1),[y,g]=(0,D.useState)(void 0),[v,R]=(0,D.useState)(void 0);if((0,D.useEffect)(()=>{b||d(rt(o))},[l,b]),(0,D.useEffect)(()=>{if(y===void 0)return;let k=setTimeout(()=>g(void 0),2e3);return()=>clearTimeout(k)},[y]),n.value===void 0&&n.status!=="ready")return x("div",{className:"dsh-mr-settings-page"},x("style",null,it),x("p",null,n.status==="error"?e("unavailable"):e("loading")));let E=n.writable!==!1,m=ks(c),A=(k,O)=>{d(q=>({...q,[k]:O})),f(!0),R(void 0)},T=async k=>{if(!u){h(!0);try{let O=[...me,...fe,...be].map(z=>({op:"set",path:[z],value:k[z]}));if(!await t.mutate(O)){R(e("saveFailed"));return}f(!1),d(rt(k)),g(e("saved")),H(k.slashMenuZh!==!1,U().dict)}catch{R(e("saveFailed"))}finally{h(!1)}}},S=u||!E,C=k=>x(Rs,{id:k,label:e(k),hint:e(`${k}Hint`),value:c[k],error:m.errors[k],disabled:S,onChange:O=>A(k,O),limits:Je[k],t:e}),w=k=>x(Kt,{id:k,label:e(k),hint:e(`${k}Hint`),checked:c[k]===!0,disabled:S,onChange:O=>A(k,O)}),_=k=>x(Kt,{key:k,id:k,label:e(k),hint:e(`${k}Hint`),checked:c[k]!==!1,disabled:S,onChange:O=>A(k,O)});return x("div",{className:"dsh-mr-settings-page"},x("style",null,it),x("p",null,e("settingsDescription")),E?null:x(Oe,{kind:"error"},e("readOnly")),a.length>0?x(Oe,{kind:"error"},e("invalidStored")):null,x("section",{className:"dsh-mr-group"},x("h3",null,e("sectionTools")),be.map(_),x(Wt,{slashTools:s,t:e})),x("section",{className:"dsh-mr-group"},x("h3",null,e("sectionLimits")),C("maxMessages"),C("maxRedo"),C("maxAgeDays")),x("section",{className:"dsh-mr-group"},x("h3",null,e("sectionCleanup")),w("pruneOnLimit"),w("pruneOnStartup"),C("pruneIntervalMinutes")),x("section",{className:"dsh-mr-group"},x("h3",null,e("sectionStorage")),w("persist")),x("div",{className:"dsh-mr-actions"},x("button",{type:"button",className:"dsh-mr-btn dsh-mr-btn-primary",disabled:S||!b||!m.ok,onClick:()=>T(m.value)},e("save")),x("button",{type:"button",className:"dsh-mr-btn",disabled:S,onClick:()=>T({...he,...ot({})})},e("reset"))),x(Oe,{kind:"error"},v),x(Oe,{kind:"status"},y))}function Is(t,e=Le){for(let s of t.slots.entries?.("sidebar.settings")??[])for(let n of[s?.store,s?.options?.store]){if(!n)continue;let r=[n];try{typeof n.create=="function"&&r.unshift(n.create())}catch{}for(let a of r){let i=a?.actions?.openSection;if(typeof i=="function")return i(e),!0}}throw new Error("Settings navigation is unavailable")}function Gt(t,e){let s=t.locale.bind(Ie),n=()=>Is(t,Le),r=(a,i)=>{try{i()}catch(o){console.warn(`chat-toolbox: ${a} unavailable in this DSH version: ${o?.message??o}`)}};r("settings.general.item",()=>t.slots.inject("settings.general.item",()=>t.slots.register({name:"settings.general.item",id:"chat-toolbox",order:26,locale:Ie,inject:()=>({form:e,openPage:n})},Es))),r("settings.section",()=>t.slots.inject("settings.section",()=>t.slots.register({name:"settings.section",id:Le,order:26,label:()=>s("settingsNav"),locale:Ie,inject:()=>({form:e,slashTools:Ht(t)})},Cs))),r("settings.section.icon",()=>t.slots.inject("settings.section.icon",()=>t.slots.register({name:"settings.section.icon",id:Le,order:26,locale:Ie},As)))}var re="cubic-bezier(0.16, 1, 0.3, 1)",_e=`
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
  transition: background-color 100ms ease, color 100ms ease, opacity 100ms ease, transform 120ms ${re};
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
  transition: background-color 100ms ease, color 100ms ease, opacity 100ms ease, transform 120ms ${re};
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
  animation: dsh-mr-dock-in 180ms ${re};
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
  transition: background-color 100ms ease, opacity 100ms ease, transform 120ms ${re};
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
  animation: dsh-mr-toast-in 200ms ${re};
  transition: opacity 150ms ease, transform 150ms ${re};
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
  transition: background-color 100ms ease, opacity 100ms ease, transform 120ms ${re};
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
`;var j=V(require("react"),1);function G(){return j.default.createElement("svg",{viewBox:"0 0 16 16",width:15,height:15,fill:"none","aria-hidden":!0},j.default.createElement("path",{d:"M6 4.2L2.8 7.4L6 10.6",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round",strokeLinejoin:"round"}),j.default.createElement("path",{d:"M3.2 7.4H9.6C11.7 7.4 13.4 9.1 13.4 11.2C13.4 12.1 13.1 12.9 12.6 13.5",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round"}))}function Jt(){return j.default.createElement("svg",{viewBox:"0 0 16 16",width:15,height:15,fill:"none","aria-hidden":!0},j.default.createElement("rect",{x:5.2,y:5.2,width:8.2,height:8.2,rx:1.8,stroke:"currentColor",strokeWidth:1.4}),j.default.createElement("path",{d:"M10.8 5.2V3.8C10.8 2.9 10.1 2.2 9.2 2.2H3.8C2.9 2.2 2.2 2.9 2.2 3.8V9.2C2.2 10.1 2.9 10.8 3.8 10.8H5.2",stroke:"currentColor",strokeWidth:1.4,strokeLinecap:"round"}))}function Ne(){return j.default.createElement("svg",{viewBox:"0 0 16 16",width:15,height:15,fill:"none","aria-hidden":!0},j.default.createElement("path",{d:"M3.2 8.4L6.4 11.6L12.8 4.8",stroke:"currentColor",strokeWidth:1.6,strokeLinecap:"round",strokeLinejoin:"round"}))}function Xt(){return j.default.createElement("svg",{viewBox:"0 0 16 16",width:16,height:16,fill:"none","aria-hidden":!0},j.default.createElement("circle",{cx:8,cy:8,r:6.2,stroke:"currentColor",strokeWidth:1.5}),j.default.createElement("path",{d:"M8 4.8V8.4",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round"}),j.default.createElement("circle",{cx:8,cy:11,r:.85,fill:"currentColor"}))}function Qt(){return j.default.createElement("svg",{viewBox:"0 0 16 16",width:14,height:14,fill:"none","aria-hidden":!0},j.default.createElement("path",{d:"M4.5 4.5L11.5 11.5M11.5 4.5L4.5 11.5",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round"}))}function J(){return j.default.createElement("svg",{viewBox:"0 0 16 16",width:15,height:15,fill:"none","aria-hidden":!0},j.default.createElement("circle",{cx:8,cy:8,r:5.8,stroke:"currentColor",strokeWidth:1.7,strokeOpacity:.25}),j.default.createElement("path",{d:"M8 2.2A5.8 5.8 0 0 1 13.8 8",stroke:"currentColor",strokeWidth:1.7,strokeLinecap:"round"}))}var lt=`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%23000' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M13.6 7.9c0 2.4-2.5 4.3-5.6 4.3-.8 0-1.5-.1-2.2-.4L3 13.4l.6-2.1C2.5 10.3 2.4 9.1 2.4 7.9c0-2.4 2.5-4.3 5.6-4.3s5.6 1.9 5.6 4.3Z'/%3E%3C/svg%3E")`;var Be=":not(:has(.bt-title-toggle, .bt-leftcol, .bt-foot-account, [data-bt-layout], [data-bt-motion]))",xe=`html${Be}`,Os="[data-slot='sidebar'] > div",K=`${xe} ${Os}:has([data-sidebar-scrollport])`,en=`${K} > div:has(> [data-sidebar-scrollport])`,P=`${K} [data-sidebar-scrollport] > nav`,tn=`${K} > div:has(> button[data-sidebar-toggle]):has([data-slot='sidebar.brand.name'])`,Ls=`${tn} > button[data-sidebar-toggle]`,B=`${K} > div:has(> [data-slot='sidebar.session.action'])`,ee=`${K} > div > div:has(> [data-slot='sidebar.settings'])`,ct="[data-slot='sidebar'] [data-sidebar-toggle]",nn=`html[data-windows-titlebar]${Be} [data-sidebar-collapsed='true']:not([data-sidebar-drawer])`,sn=`${nn} > div:has(> [data-slot='sidebar'])`,_s=`${nn} > div:has(> div [data-slot='main'])`,oe=`${sn} > [data-slot='sidebar'] > div:not(:has([data-sidebar-scrollport]))`,je=`${oe} > div:has(> [data-slot='sidebar.session.action'])`,X=`${je} > [data-slot='sidebar.session.action'] > button:first-child`,ut=`${oe} > div:has(> button[data-sidebar-toggle])`,dt=`${ut} > button[data-sidebar-toggle]`,Me=`${oe} > div:has(> div > nav)`,ae=`${Me} > div > nav`,De=`${oe} > div:has(> div > [data-slot='sidebar.settings'])`,$e=`${De} > div:has(> [data-slot='sidebar.settings'])`,Q=`:is(${K}, ${oe}) button.bt-return`,Ns=`${P}, ${ae}`,ye="data-mr-sidebar-snap",$s=`${P} button[aria-label], ${ee} button[aria-haspopup="menu"][aria-label], ${ee} button.bt-settings-trigger[aria-label]`,rn=Ns,an=$s,ve=`
/* Windows caption menu (\u5E94\u7528 / \u7F16\u8F91): the desktop preload positions it with
   --dsh-windows-menu-start (48px expanded, 84px collapsed by the host sidebar).
   The activity bar keeps the caption's left edge free in both states, so pin
   the menu flush left at the rail's icon inset and never shift it on toggle.
   DS Bot mode replaces the activity bar with its own team view and puts its
   sidebar switch (.bt-title-toggle) at the caption's left edge, so there the
   host's own offset must stand: skip the pin whenever DS Bot mode is active. */
html[data-windows-titlebar]${Be},
html[data-windows-titlebar]${Be}:has([data-sidebar-collapsed='true']) {
  --dsh-windows-menu-start: 6px !important;
}

/* VS Code-style activity bar: a 46px icon column down the left edge of the
   sidebar. The chat button at its head is the sidebar's existing collapse
   toggle, re-skinned; the global panel navigation follows below it and the
   account/settings launcher sits at its foot. The workspace/session list
   scrolls independently to the right of the column, and the whole column
   survives the sidebar collapsing to its rail. */
${K} {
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

${en} {
  position: static;
  container-type: normal;
  /* Offset the content column to make room for the icon column. */
  padding-inline-start: 46px;
}

/* The region's bottom fade goes with the released containing block: anchored to
   the root it would paint its gradient over the account button. The region no
   longer scrolls either, so it has nothing left to fade. */
${en} > span[aria-hidden='true'] {
  display: none;
}

/* The scrolling viewport no longer owns the navigation row: the nav is lifted
   into the icon column and the workspace list keeps the full height. Its own
   size/scroll-state containment must go too, or it becomes the navigation's
   containing block in the region's place. */
${xe} [data-slot='sidebar'] > div [data-sidebar-scrollport]:has([data-slot='sidebar.workspaces']) {
  grid-template-rows: 8px 0 2px minmax(0, 1fr);
  align-content: stretch;
  container-type: normal;
  overflow-x: clip;
  overflow-y: clip;
}

${P} {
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

${P}::-webkit-scrollbar {
  display: none;
}

${P} > div {
  position: relative;
  flex: none;
  width: 36px;
  margin: 0;
  border-inline: 0;
}

${P} > div > :nth-child(n + 2) {
  display: none;
}

/* Keep the panel glyph at one size in both sidebar states. The host passes 16
   while expanded and 18 while collapsed; without this the icons pop when the
   sidebar toggles even though their boxes do not move. */
${P} button svg {
  width: 18px;
  height: 18px;
}

${P} button {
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

${P} button > span:not(:first-child) {
  display: none;
}

${P} > div:has(button[aria-current='page'])::before {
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
${Ls} {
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
${ct} > svg,
${ct} > span:not([data-slot]) {
  display: none !important;
}

${ct}::before {
  content: '';
  width: 18px;
  height: 18px;
  background-color: currentColor;
  -webkit-mask-image: ${lt};
  mask-image: ${lt};
  -webkit-mask-position: center;
  mask-position: center;
  -webkit-mask-size: 18px 18px;
  mask-size: 18px 18px;
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
}

/* Foot of the column: the account/settings launcher leaves the sidebar flow and
   anchors to the bottom of the icon column. */
${ee} {
  position: absolute;
  z-index: 2;
  bottom: 8px;
  inset-inline-start: 8px;
  width: 40px;
  align-items: center;
}

${ee} button[aria-haspopup='menu'] {
  width: 36px;
  height: 36px;
  margin-inline: auto;
  padding: 0;
  justify-content: center;
  gap: 0;
  border-inline: 0;
  background-clip: border-box;
}

${ee} button[aria-haspopup='menu'] > span:not(:first-child) {
  display: none;
}

/* Footer actions (DS Bot's "Back to DS Bot") share the foot area with the
   account launcher. Lifting the launcher into the icon column left them in the
   sidebar flow below the full-height workspace region, i.e. off screen. Pin them
   into the column just above the account button, and push the additive session
   actions (import) up one slot to make room. */
${K} > div > div:has(button.bt-return):not(:has([data-slot='sidebar.settings'])) {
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

${K}:has(button.bt-return) > div:has(> [data-slot='sidebar.session.action']) {
  inset-block-end: 92px;
}

/* Brand row and New Session keep clear of the icon column. */
${tn} {
  padding-inline-start: 46px;
}

/* Expanded: lift the New Session row out of the sidebar head into the icon
   column, matching the collapsed rail. The row spans the column (top to just
   above the account button) without intercepting clicks; its real New Session
   button takes the second slot (y=48, the band the nav already reserves) and
   additive actions such as DeepSeek chat import stack at the column foot. */
${B} {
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

${B} > [data-slot='sidebar.session.action'] {
  position: static;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  width: 40px;
}

${B} > [data-slot='sidebar.session.action'] > *,
${B} > :not([data-slot='sidebar.session.action']) {
  pointer-events: auto;
}

${B} > [data-slot='sidebar.session.action'] > button:first-child {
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

${B} > [data-slot='sidebar.session.action'] > button:first-child:hover {
  background-color: var(--dsw-alias-interactive-bg-hover);
}

${B} > [data-slot='sidebar.session.action'] > button:first-child:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}

${B} > [data-slot='sidebar.session.action'] > button:first-child > span {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  min-width: 0;
  overflow: visible;
  mask-image: none;
}

${B} > [data-slot='sidebar.session.action'] > button:first-child > span > span {
  width: auto;
  gap: 0;
  justify-content: center;
}

${B} > [data-slot='sidebar.session.action'] > button:first-child > span > span > span,
${B} > [data-slot='sidebar.session.action'] > button:first-child > span + span {
  display: none;
}

/* Additive session actions (for example DeepSeek chat import) sit at the foot
   of the icon column in both states. The host renders them as a 38px bordered
   elevated card with a 14px glyph when expanded vs a flat 36px transparent
   rail icon with an 18px glyph when collapsed; match the rail look in wide
   mode so toggling keeps the button's size, chrome, and position identical. */
${B} > [data-slot='sidebar.session.action'] > button:not(:first-child) {
  width: 36px;
  height: 36px;
  min-height: 36px;
  padding: 0;
  border: 0.5px solid transparent;
  border-radius: var(--dsw-radius-md, 12px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
}

${B} > [data-slot='sidebar.session.action'] > button:not(:first-child):hover {
  background: var(--dsw-alias-interactive-bg-hover);
}

${Q} {
  width: 36px;
  height: 36px;
  min-height: 36px;
  padding: 0;
  border: 0.5px solid transparent;
  border-radius: var(--dsw-radius-md, 12px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
}

${Q}:hover {
  background: var(--dsw-alias-interactive-bg-hover);
}

/* DS Bot's "Back to DS Bot" footer action (rendered only outside DS-Bot mode)
   ships its own pill: 999px radius, tinted fill, label + swap glyph and a
   scale-down press. Reuse the activity-bar icon look above instead: an icon-only
   36px square, the same hover fill, no press transform, and the shared focus
   ring. Its accessible name and title still carry the label. */
${Q} {
  justify-content: center;
  gap: 0;
  font: inherit;
  transition: background-color 0.12s ease;
}

${Q}:active {
  transform: none;
}

${Q}:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}

${Q} > .bt-return-name,
${Q} > .bt-return-swap {
  display: none;
}

${Q} > .bt-mark {
  width: 18px !important;
  height: 18px !important;
}

${B} > [data-slot='sidebar.session.action'] > button:not(:first-child) svg,
${je} > [data-slot='sidebar.session.action'] > button:not(:first-child) svg {
  width: 18px;
  height: 18px;
}

${xe} [data-slot='sidebar'] [data-sidebar-scrollport] > div:has(> [data-slot='sidebar.workspaces']) {
  height: 100%;
  min-height: 0;
}

${xe} [data-slot='sidebar'] [data-sidebar-scrollport] > div > [data-slot='sidebar.workspaces'] > * {
  flex: 1 1 0%;
  height: 100%;
  max-height: 100%;
  min-height: 0;
}

${xe} [data-slot='sidebar'] [data-sidebar-scrollport] [data-slot='sidebar.workspaces'] [data-sidebar-list-area] {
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
${sn} {
  box-sizing: border-box;
  width: 56px;
  overflow: visible;
  background: var(--dsw-specific-sidebar-fill);
  border-inline-end: 0.5px solid var(--dsw-alias-border-l3);
}

${_s} {
  margin-inline-start: 56px;
}

${oe} {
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
${ut} {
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

${dt} {
  position: static;
  flex: none;
  width: 36px;
  height: 36px;
  margin: 0;
  border-radius: var(--dsw-radius-md, 12px);
  color: var(--dsw-alias-label-primary);
}

${dt}::before {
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
${X} {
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
${B} > [data-slot='sidebar.session.action'] > button:first-child svg,
${X} svg {
  width: 18px;
  height: 18px;
}

${X}:hover {
  background-color: var(--dsw-alias-interactive-bg-hover);
}

${X}:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}

/* The host keeps the bar's label layout in the rail: a 100cqw content row with
   a 6px gap before the zero-width label, plus a shortcut hint that appears on
   hover. Both push the glyph off-centre. Centre the glyph alone, as
   .panelGlyph does, and keep the hint and label out of the 36px box. */
${X} > span {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  min-width: 0;
  overflow: visible;
  mask-image: none;
}

${X} > span > span {
  width: auto;
  gap: 0;
  justify-content: center;
}

${X} > span > span > span,
${X} > span + span {
  display: none;
}

${je} {
  order: 2;
  flex: none;
  align-items: center;
  box-sizing: border-box;
  width: 56px;
  margin: 0 0 52px;
}

${oe}:has(button.bt-return) > div:has(> [data-slot='sidebar.session.action']) {
  margin-bottom: 92px;
}

/* The workspace region stays hidden by the host's collapsed layout. Its top
   edge clears the chat toggle and the New Session slot above, so the panel
   navigation starts at the same y=128 as it does in the expanded column. */
${Me} {
  order: 1;
  position: static;
  flex: 1 1 auto;
  min-height: 0;
  margin-top: 44px;
}

${Me} > div {
  flex: 1 1 auto;
  min-height: 0;
}

${Me} > span[aria-hidden='true'] {
  display: none;
}

${ae} {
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

${ae}::-webkit-scrollbar {
  display: none;
}

${ae} > div {
  position: relative;
  flex: none;
  width: 36px;
  margin: 0;
  border-inline: 0;
}

${ae} button {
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

${ae} > div:has(button[aria-current='page'])::before {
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
${De} {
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

${$e} {
  display: flex;
  justify-content: center;
  width: 36px;
}

/* Host SettingsRoot sets different vertical margins on .triggerRow in wide
   (4px 0) vs collapsed rail (8px 0 10px), shifting the account button by 6px
   on toggle and crowding it against the 52px import action while collapsed.
   Pin both states to 4px 0 so the 36x36 account button stays fixed at
   bottom: 12px with a uniform 4px gap below the import action. */
${ee} > [data-slot='sidebar.settings'] > div,
${$e} > [data-slot='sidebar.settings'] > div {
  margin: 4px 0;
}

/* When AccountMenu is unavailable in Classic Agent mode, DS Bot's SettingsShell
   renders button.bt-settings-trigger inside .bt-settings-row; match the 36x36
   activity-bar icon square in both wide and rail states. */
${ee} button.bt-settings-trigger,
${$e} button.bt-settings-trigger {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  margin-inline: auto;
  padding: 0;
  gap: 0;
}

${ee} button.bt-settings-trigger > .bt-settings-trigger-label,
${$e} button.bt-settings-trigger > .bt-settings-trigger-label {
  display: none;
}

/* The host fades and slides the collapsed rail's controls in (.railIn:
   opacity 0 plus a 49px translation). The activity bar now occupies the same
   coordinates in both states, so that entry animation reads as the navigation
   blinking out and back in. Keep the controls visually stable and let only the
   column track animate. */
${P},
${ae},
${ut},
${dt},
${je} > [data-slot='sidebar.session.action'] > *,
${De},
${De} * {
  animation: none !important;
}

/* The centre column is drawn above the sidebar while the frame's grid track
   animates from 0 to the expanded width. Before the track passes 56px, that
   white window edge therefore covers the rail instead of being covered by it.
   The sidebar toggle is a discrete state swap: suppress only the track and root
   width transitions for that commit, so the rail and the centre change place
   atomically. Other frame transitions (right panel, fold, viewport) keep their
   animation. */
html[data-windows-titlebar][${ye}] [data-animating] {
  transition: none !important;
}

html[data-windows-titlebar][${ye}] [data-slot='sidebar'] > div {
  transition: none !important;
}
`;var L=V(require("react"),1),gn=require("react");var $=V(require("react"),1),on=require("react-dom");function js({label:t,position:e,id:s}){let n=(0,$.useRef)(null),[r,a]=(0,$.useState)({left:0,top:0,visibility:"hidden"});return(0,$.useLayoutEffect)(()=>{if(e===null||n.current===null||typeof window>"u")return;let i=n.current.getBoundingClientRect(),o=8,l=i.width/2,c=Math.max(o+l,Math.min(e.left,window.innerWidth-o-l)),d=e.side==="bottom",b=e.bottom+8+i.height<=window.innerHeight-o,f=e.top-8-i.height>=o,u=d&&b||!f;a({left:c,top:u?e.bottom+8:e.top-8,transform:u?"translate(-50%, 0)":"translate(-50%, -100%)",visibility:"visible"})},[t,e]),e===null||!t||typeof document>"u"||!document.body?null:(0,on.createPortal)($.default.createElement("div",{ref:n,id:s,role:"tooltip",className:"dsh-mr-tooltip",style:r},t),document.body)}function we({className:t,label:e,side:s="bottom",disabled:n=!1,busy:r=!1,onClick:a,children:i,"data-recall-trigger":o}){let[l,c]=(0,$.useState)(null),d=(0,$.useId)(),b=(0,$.useCallback)(u=>{if(typeof u?.currentTarget?.getBoundingClientRect!="function")return;let h=u.currentTarget.getBoundingClientRect();c({left:h.left+h.width/2,top:h.top,bottom:h.bottom,side:s})},[s]),f=(0,$.useCallback)(()=>{c(null)},[]);return(0,$.useEffect)(()=>{if(l===null||typeof window>"u")return;let u=()=>{c(null)},h=y=>{y.key==="Escape"&&c(null)};return window.addEventListener("scroll",u,!0),window.addEventListener("resize",u),window.addEventListener("keydown",h),()=>{window.removeEventListener("scroll",u,!0),window.removeEventListener("resize",u),window.removeEventListener("keydown",h)}},[l]),$.default.createElement($.default.Fragment,null,$.default.createElement("button",{type:"button",className:t,"aria-label":e,"aria-describedby":l===null?void 0:d,"aria-disabled":n||void 0,"aria-busy":r||void 0,"data-recall-trigger":o,onClick:n?void 0:u=>{c(null),a?.(u)},onMouseEnter:b,onMouseLeave:f,onFocus:b,onBlur:f},i),$.default.createElement(js,{label:e,position:l,id:d}))}var Ue=require("react");function ln(t){return String(t).padStart(2,"0")}function cn(t,e,s=Date.now()){if(typeof t!="number"||!Number.isFinite(t))return"";let n=new Date(t),r=new Date(s),a=`${ln(n.getHours())}:${ln(n.getMinutes())}`;if(n.getFullYear()===r.getFullYear()&&n.getMonth()===r.getMonth()&&n.getDate()===r.getDate())return a;let i={y:n.getFullYear(),m:n.getMonth()+1,d:n.getDate()};return`${n.getFullYear()===r.getFullYear()?e("clock.md",i):e("clock.ymd",i)} ${a}`}function dn(){let[t,e]=(0,Ue.useState)(()=>{let s=new Date;return s.setHours(0,0,0,0),s.getTime()});return(0,Ue.useEffect)(()=>{let s=new Date;s.setHours(24,0,0,0);let n=Math.max(s.getTime()-Date.now(),1e3),r=setTimeout(()=>{let a=new Date;a.setHours(0,0,0,0),e(a.getTime())},n);return()=>{clearTimeout(r)}},[t]),t}var un=Object.freeze({}),pn=Object.freeze([]),de=()=>!0,hn=()=>!1,mn=()=>!0;function Pe(t){let e=Array.isArray(t)?t:[],s=[],n=[],r=[];for(let a of e){if(!a||typeof a!="object"){r.push(a);continue}a.type==="text"&&typeof a.text=="string"?s.push(a.text):a.type==="image"&&a.attachment!==void 0?n.push({type:"image",image:{attachment:a.attachment}}):a.type==="file"&&a.attachment!==void 0?n.push({type:"file",file:a.attachment}):r.push(a)}return{text:s.join(""),attachments:n,extraBlocks:r}}function fn(t){if(t.defaultPrevented||t.isComposing)return!0;let s=(typeof document<"u"?document.activeElement:null)||t.target;if(!s||typeof s!="object")return!1;if(s.isContentEditable)return!0;let n=typeof s.tagName=="string"?s.tagName.toUpperCase():"";return!!(n==="INPUT"||n==="TEXTAREA"||n==="SELECT"||typeof s.closest=="function"&&s.closest('[contenteditable="true"], [contenteditable=""], [role="dialog"], [role="menu"], [role="listbox"]'))}var Se=(0,L.memo)(function({sessionId:e,node:s,renderFactorySlot:n,loadImage:r,renderSlotChain:a,ownsBeforeSlot:i=!1,useSession:o,useChat:l,useAccess:c,recallStore:d,onRecallMessage:b,t:f}){let u=s.data,h=(0,L.useMemo)(()=>Pe(u.content),[u.content]),y=(0,L.useMemo)(()=>({text:h.text,attachments:h.attachments,extraBlocks:h.extraBlocks,...u.referenceLabels===void 0?{}:{referenceLabels:u.referenceLabels}}),[h,u.referenceLabels]),g=(0,L.useMemo)(()=>({...un,...u.referenceLabels===void 0?{}:{sessionLabels:u.referenceLabels},...u.skillNames===void 0?{}:{skillNames:u.skillNames}}),[u.referenceLabels,u.skillNames]),v=o(F=>F.subagent),R=o(F=>F.removed),E=typeof c=="function"?c:de,m=E("session/fork"),A=E("session/prompt"),S=(typeof l=="function"?l:mn)(F=>{let Fe=F?.order,St=F?.nodes;if(!Array.isArray(Fe)||!St)return!0;for(let He=Fe.length-1;He>=0;He-=1){let pe=St.get(Fe[He]);if(pe&&(pe.kind==="user"||pe.kind==="steering")&&pe.data?.source?.kind==="user")return pe.data.seq===u.seq}return!0}),w=u.source?.kind==="user"&&Number.isSafeInteger(u.seq)&&v===null&&!R&&m!==!1&&A!==!1,_=(0,gn.useSyncExternalStore)(F=>d.subscribe(F),()=>d.getSnapshot()),k=`seq:${u.seq}`,O=_.busySessionId===e&&_.busyTargetKey===k,q=_.busySessionId!==null||_.undoing,[z,Te]=(0,L.useState)(!1),Y=(0,L.useRef)(null);(0,L.useEffect)(()=>()=>{Y.current!==null&&clearTimeout(Y.current)},[]);let ze=(0,L.useCallback)(()=>{let F=y.text;typeof navigator>"u"||typeof navigator.clipboard?.writeText!="function"||Promise.resolve(navigator.clipboard.writeText(F)).then(()=>{Te(!0),Y.current!==null&&clearTimeout(Y.current),Y.current=setTimeout(()=>{Te(!1)},1600)},()=>{})},[y.text]),ue=dn(),te=cn(u.time,f,ue),vn=O?f("recalling"):q?f("error.busy"):s.kind==="steering"?f(S?"recall.steeringTooltip":"recall.steeringTooltipWithLater"):f(S?"recall.tooltip":"recall.tooltipWithLater");return L.default.createElement("div",{className:"dsh-mr-user-row","data-chat-steering-batch":s.kind==="steering"&&u.batchStart===!0?"start":void 0},i&&typeof a=="function"?a("conversation.chat.user.before",{source:u.source,kind:s.kind},{fallback:null}):null,n("conversation.chat.user.content",{content:y,loadImage:r,facts:g,interactive:!0}),L.default.createElement("div",{className:"dsh-mr-actions","data-busy":O?"true":void 0},te!==""?L.default.createElement("span",{className:"dsh-mr-time"},te):null,L.default.createElement(we,{className:"dsh-mr-action",label:f(z?"copied":"copy"),side:"bottom",onClick:ze},L.default.createElement(z?Ne:Jt)),w?L.default.createElement(we,{className:"dsh-mr-action",label:vn,side:"bottom",disabled:q,busy:O,"data-recall-trigger":"message",onClick:()=>{b(e,u.seq)}},O?L.default.createElement("span",{className:"dsh-mr-spinner"},L.default.createElement(J)):L.default.createElement(G)):null))});var M=V(require("react"),1),bn=require("react");var Ms=Object.freeze({collapseWhitespace:!0,trimWhitespace:!0});function pt({sessionId:t,renderFactorySlot:e,useSession:s,useProjection:n,useAccess:r,recallStore:a,onRecallPending:i,t:o}){let l=n("inbox"),c=s(g=>g.subagent),d=s(g=>g.removed),f=(typeof r=="function"?r:de)("session/prompt"),u=(0,M.useMemo)(()=>{let g=l?.["next-step"];return!Array.isArray(g)||g.length===0?pn:g.filter(v=>v?.source?.kind==="user")},[l]),h=(0,bn.useSyncExternalStore)(g=>a.subscribe(g),()=>a.getSnapshot());if(c!==null||d||f===!1||u.length===0)return null;let y=h.busySessionId!==null||h.undoing;return M.default.createElement("div",{className:"dsh-mr-dock","data-message-recall-pending-dock":""},M.default.createElement("div",{className:"dsh-mr-dock-panel"},M.default.createElement("ul",{className:"dsh-mr-dock-list","aria-label":o("pending.count",{n:u.length})},u.map(g=>{let v=Pe(g.content),R=v.text.replace(/\s+/g," ").trim(),E=v.attachments.length,m=E===1?o("pending.withAttachmentsOne"):E>1?o("pending.withAttachments",{n:E}):"",A=E<=1?o("pending.attachmentOnlyOne"):o("pending.attachmentOnly",{n:E}),T=R!==""?`${R}${m}`:A,S=R!==""&&typeof e=="function"?M.default.createElement(M.default.Fragment,null,e("conversation.user.text",{text:v.text,facts:Ms,interactive:!1,ellipsis:!0}),m!==""?M.default.createElement("span",null,m):null):T,C=`item:${g.id}`,w=h.busySessionId===t&&h.busyTargetKey===C;return M.default.createElement("li",{key:g.id,className:"dsh-mr-dock-row"},M.default.createElement("span",{className:"dsh-mr-dock-badge"},o("pending.label")),M.default.createElement("span",{className:"dsh-mr-dock-preview",title:T},S),M.default.createElement("button",{type:"button",className:"dsh-mr-dock-btn","aria-disabled":y||void 0,"aria-busy":w||void 0,"aria-label":`${o("pending.recall")}: ${T}`,"data-recall-trigger":"pending-steering",onClick:y?void 0:()=>{i(t,String(g.id))}},w?M.default.createElement("span",{className:"dsh-mr-spinner"},M.default.createElement(J)):M.default.createElement(G),M.default.createElement("span",null,o(w?"recalling":"pending.recall"))))}))))}var ie=V(require("react"),1),xn=require("react");function ht({sessionId:t,useSession:e,useProjection:s,useChat:n,useAccess:r,recallStore:a,onRecallLatest:i,t:o}){let l=e(T=>T.subagent),c=e(T=>T.removed),d=s("inbox"),b=typeof r=="function"?r:de,f=b("session/fork"),u=b("session/prompt"),y=(typeof n=="function"?n:hn)(T=>{let S=T?.order,C=T?.nodes;if(!Array.isArray(S)||!C)return!1;for(let w=S.length-1;w>=0;w-=1){let _=C.get(S[w]);if(_&&(_.kind==="user"||_.kind==="steering")&&_.data?.source?.kind==="user")return!0}return!1}),g=(0,ie.useMemo)(()=>{let T=d?.["next-step"],S=d?.["next-turn"];return Array.isArray(T)&&T.some(C=>C?.source?.kind==="user")||Array.isArray(S)&&S.some(C=>C?.source?.kind==="user")},[d]),v=(0,xn.useSyncExternalStore)(T=>a.subscribe(T),()=>a.getSnapshot());if(!(l===null&&!c&&f!==!1&&u!==!1&&(y||g)))return null;let E=v.busySessionId===t&&v.busyTargetKey==="latest",m=v.busySessionId!==null||v.undoing,A=o(E?"recalling":m?"error.busy":g?"header.recallPending":"header.recallLast");return ie.default.createElement(we,{className:"dsh-mr-header-btn",label:A,side:"bottom",disabled:m,busy:E,"data-recall-trigger":"header-latest",onClick:()=>{i(t)}},E?ie.default.createElement("span",{className:"dsh-mr-spinner"},ie.default.createElement(J)):ie.default.createElement(G))}var I=V(require("react"),1),yn=require("react");function mt(t,e){if(t.kind==="error")return{title:e(t.errorKey||"error.failed"),subtitle:"",warning:""};if(t.kind==="restored")return{title:e("toast.restored"),subtitle:"",warning:""};let s,n=Math.max(0,(t.removedMessageCount??1)-1);t.kind==="pending-recalled"?s=e("toast.pendingRecalled"):n===1?s=e("toast.recalledMultipleOne"):n>1?s=e("toast.recalledMultiple",{n}):s=e("toast.recalledSingle");let r=[];t.draftStatus==="filled"?r.push(e("toast.backfilled")):t.draftStatus==="preserved"&&r.push(e("toast.draftPreserved"));let a=t.attachmentCount??0;a===1?r.push(e("toast.attachmentsNoteOne")):a>1&&r.push(e("toast.attachmentsNote",{n:a}));let i=t.lostDraftAttachmentCount??0;return i===1?r.push(e("toast.lostDraftAttachmentsOne")):i>1&&r.push(e("toast.lostDraftAttachments",{n:i})),t.archiveWarning&&r.push(e("toast.archiveWarning")),{title:s,subtitle:r.join(" \xB7 "),warning:t.hadToolCalls?e("toast.toolsWarning"):""}}function ft({recallStore:t,onUndo:e,onReplaceDraft:s,onDismiss:n,t:r}){let a=(0,yn.useSyncExternalStore)(R=>t.subscribe(R),()=>t.getSnapshot()),{toast:i,undoing:o}=a,[l,c]=(0,I.useState)(!1),d=i?.id??null,b=i?.durationMs??2e3;if((0,I.useEffect)(()=>{c(!1)},[d]),(0,I.useEffect)(()=>{if(d===null||l||o)return;let R=setTimeout(()=>{n()},b);return()=>{clearTimeout(R)}},[d,b,l,o,n]),(0,I.useEffect)(()=>{if(d===null||o||typeof window>"u")return;let R=E=>{E.key==="Escape"&&(fn(E)||n())};return window.addEventListener("keydown",R),()=>{window.removeEventListener("keydown",R)}},[d,o,n]),!i)return null;let{title:f,subtitle:u,warning:h}=mt(i,r),y=i.tone??"success",g=i.draftStatus==="preserved"&&(!!i.pendingDraftText||Array.isArray(i.pendingAttachments)&&i.pendingAttachments.length>0),v=!!i.canUndo;return I.default.createElement("div",{className:"dsh-mr-overlay","data-message-recall-overlay":""},I.default.createElement("div",{className:"dsh-mr-toast","data-tone":y,"data-paused":l||o?"true":void 0,role:y==="error"?"alert":"status","aria-live":y==="error"?"assertive":"polite","aria-atomic":!0,onMouseEnter:()=>{c(!0)},onMouseLeave:()=>{c(!1)},onFocusCapture:()=>{c(!0)},onBlurCapture:R=>{R.currentTarget.contains(R.relatedTarget)||c(!1)}},I.default.createElement("span",{className:"dsh-mr-toast-icon","aria-hidden":!0},I.default.createElement(y==="success"?Ne:Xt)),I.default.createElement("div",{className:"dsh-mr-toast-body"},I.default.createElement("span",{className:"dsh-mr-toast-title"},f),u!==""?I.default.createElement("span",{className:"dsh-mr-toast-sub"},u):null,h!==""?I.default.createElement("span",{className:"dsh-mr-toast-warn"},h):null),I.default.createElement("div",{className:"dsh-mr-toast-actions"},g?I.default.createElement("button",{type:"button",className:"dsh-mr-toast-btn",disabled:o,onClick:s},r("toast.replaceDraft")):null,v?I.default.createElement("button",{type:"button",className:"dsh-mr-toast-btn","data-primary":"true",disabled:o,onClick:()=>{e()}},o?I.default.createElement("span",{className:"dsh-mr-spinner"},I.default.createElement(J)):I.default.createElement(G),I.default.createElement("span",null,r(o?"toast.undoing":"toast.undo"))):null,I.default.createElement("button",{type:"button",className:"dsh-mr-toast-close","aria-label":r("toast.close"),disabled:o,onClick:n},I.default.createElement(Qt))),I.default.createElement("span",{className:"dsh-mr-toast-progress","aria-hidden":!0,style:{animationDuration:`${b}ms`}})))}function gt(){if(typeof document>"u"||typeof MutationObserver!="function"||!document.body)return()=>{};let t=document.documentElement,e=null,s=()=>{e!==null&&(clearTimeout(e),e=null),t.removeAttribute(ye)},n=new MutationObserver(r=>{r.some(a=>a.type==="attributes"&&a.attributeName==="data-sidebar-collapsed")&&(t.setAttribute(ye,""),e!==null&&clearTimeout(e),e=setTimeout(s,250))});return n.observe(document.body,{attributes:!0,subtree:!0,attributeFilter:["data-sidebar-collapsed"]}),()=>{n.disconnect(),s()}}function bt(){if(typeof window>"u"||typeof window.addEventListener!="function")return()=>{};let t=e=>{if(e.defaultPrevented||e.ctrlKey)return;let s=Number(e.deltaX??0),n=Number(e.deltaY??0);if(n===0||Math.abs(s)>Math.abs(n))return;let r=e.target,a=r&&typeof r=="object"?typeof r.closest=="function"?r:r.parentElement:null;if(!a||typeof a.closest!="function")return;let i=a.closest(rn);if(!i)return;let o=(i.scrollHeight??0)-(i.clientHeight??0);if(o<1)return;let l=i.scrollTop??0,c=n>0&&l<o-.5,d=n<0&&l>.5;(c||d)&&e.stopPropagation()};return window.addEventListener("wheel",t,{capture:!0,passive:!0}),()=>{window.removeEventListener("wheel",t,{capture:!0})}}function xt(){if(typeof document>"u"||typeof document.addEventListener!="function")return()=>{};let t=new Set,e=s=>{let n=s.target,r=n&&typeof n=="object"?typeof n.closest=="function"?n:n.parentElement:null;if(!r||typeof r.closest!="function")return;let a=r.closest(an);if(!a)return;let i=a.getAttribute("aria-label");!i||a.getAttribute("title")===i||(a.setAttribute("title",i),t.add(a))};return document.addEventListener("pointerover",e,!0),document.addEventListener("focusin",e,!0),()=>{document.removeEventListener("pointerover",e,!0),document.removeEventListener("focusin",e,!0);for(let s of t)s.removeAttribute("title");t.clear()}}var Ds=6;function yt(){if(typeof document>"u"||typeof document.addEventListener!="function"||typeof MutationObserver!="function")return()=>{};let t=null,e=null,s=()=>{if(!t||!t.isConnected)return;let i=t.getAttribute("aria-label");if(!i)return;let o=t.getBoundingClientRect();for(let l of document.body.querySelectorAll("[data-side]")){if(l===t||l.contains(t)||(l.textContent?.trim()??"")!==i.trim())continue;let c=l.offsetWidth,d=l.offsetHeight,b=12,f=Math.max(b,window.innerWidth-c-b),u=Math.min(Math.max(b,o.left),f),h=Math.max(b,o.top-Ds),y=`${u}px`,g=`${h}px`;l.style.left!==y&&(l.style.left=y),l.style.top!==g&&(l.style.top=g),l.style.transform!=="none"&&(l.style.transform="none")}},n=()=>{e?.disconnect(),e=null,t=null},r=i=>{let o=i.target,l=o&&typeof o=="object"&&typeof o.closest=="function"?o:o?.parentElement;if(!l||typeof l.closest!="function")return;let c=l.closest("[data-slot='sidebar'] [data-slot='sidebar.session.action'] button[aria-label]");!c||c===t||(n(),t=c,e=new MutationObserver(s),e.observe(document.body,{childList:!0,subtree:!0,attributes:!0,attributeFilter:["style","data-side"]}),s())},a=i=>{if(!t)return;let o=i.relatedTarget;o&&typeof o=="object"&&t.contains(o)||n()};return document.addEventListener("pointerover",r,!0),document.addEventListener("focusin",r,!0),document.addEventListener("pointerout",a,!0),document.addEventListener("focusout",a,!0),()=>{document.removeEventListener("pointerover",r,!0),document.removeEventListener("focusin",r,!0),document.removeEventListener("pointerout",a,!0),document.removeEventListener("focusout",a,!0),n()}}var Bs="data-dsh-message-recall-styles",Us=`${_e}${ve}`;function vt(){if(typeof document>"u"||!document.head)return()=>{};let t=document.createElement("style");return t.setAttribute(Bs,""),t.textContent=Us,document.head.appendChild(t),()=>{t.remove()}}function Ps(t){return/[\s\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]/.test(t)}var qs=/^[A-Za-z0-9][A-Za-z0-9_-]*$/;function ke(t,e,s){let n=[];for(let o of t)o.hasSvg||o.hasKbd||n.push(String(o.text??"").trim());if(n.length===0)return null;if(n.length===1)return{name:n[0],descriptionIndex:-1};if(n.length>=3){let o=n[1];return n[n.length-1].toLowerCase()===o.toLowerCase()?{name:o,descriptionIndex:-1}:{name:o,descriptionIndex:n.length-1}}let r=n[0],a=n[1];if(a.toLowerCase()===r.toLowerCase())return{name:r,descriptionIndex:-1};let i=s!=null&&(s[`${e}:${r}`]!==void 0||s[r]!==void 0);return e==="command"&&(Ps(r)||qs.test(a)&&!i)?{name:a,descriptionIndex:-1}:{name:r,descriptionIndex:1}}var zs=new Set(["skill","command"]),wt="[data-trigger-menu]",Fs=/^dsh-slash-option-(.+)-(\d+)$/;function qe(t=U){if(typeof document>"u"||typeof MutationObserver!="function"||!document.body)return()=>{};let e=new WeakMap,s=new Set,n=null,r=!1,a=(f,u)=>{let h=Fs.exec(f.id??"");if(!h)return;let y=h[1];if(!zs.has(y))return;let g=[],v=[];for(let S of f.children)S.tagName==="SPAN"&&(g.push(S),v.push({text:S.textContent??"",hasSvg:typeof S.querySelector=="function"&&S.querySelector("svg")!==null,hasKbd:typeof S.querySelector=="function"&&S.querySelector("kbd")!==null}));let R=g.filter((S,C)=>!v[C].hasSvg&&!v[C].hasKbd),E=ke(v,y,u);if(!E||E.descriptionIndex<0||y==="command"&&ne(E.name))return;let m=R[E.descriptionIndex];if(!m)return;let A=m.textContent??"",T=ge(y,E.name,A,u);T===null||T===A||(e.has(m)||e.set(m,A),s.add(m),m.textContent=T)},i=()=>{for(let f of s)if(f.isConnected!==!1&&e.has(f))try{f.textContent=e.get(f)}catch{}s.clear()},o=()=>{if(r)return;let f=t();if(!f||f.enabled===!1){i();return}let u=f.dict??{},h;try{h=document.body.querySelectorAll(wt)}catch{return}for(let y of h){let g;try{g=y.querySelectorAll('button[role="option"]')}catch{continue}for(let v of g)try{a(v,u)}catch{}}for(let y of s)y.isConnected===!1&&(s.delete(y),e.delete(y))},l=()=>{r||n!==null||(n=setTimeout(()=>{n=null,o()},0))},c=f=>{if(!f)return!1;let u=f.nodeType===1?f:f.parentElement;return u?!!(typeof u.closest=="function"&&u.closest(wt)||typeof u.querySelector=="function"&&u.querySelector(wt)):!1},d=new MutationObserver(f=>{for(let u of f){if(c(u.target)){l();return}for(let h of u.addedNodes??[])if(c(h)){l();return}}});d.observe(document.body,{childList:!0,subtree:!0,characterData:!0});let b=nt(o);return o(),()=>{r=!0,b(),d.disconnect(),n!==null&&(clearTimeout(n),n=null),i()}}var le="chat-toolbox",Hs=15e3,Ws=1e3,Ks="data-dsh-chat-toolbox-activity-bar";function Ys(t,e){let s=!1,n=null,r=null,a=!1,i=null,o=async()=>{if(s)return;let l=r??{sidebarActivityBar:!0,slashMenuZh:!0,slashZhOverrides:{}};try{let d=await t.uiOptions({},void 0);if(d?.ok===!0){let b=d.value?.slashZhOverrides;l={sidebarActivityBar:d.value?.sidebarActivityBar!==!1,slashMenuZh:d.value?.slashMenuZh!==!1,slashZhOverrides:b&&typeof b=="object"?b:{}},r=l,a=!0}}catch{}let c=JSON.stringify(l);c!==n&&(n=c,e(l)),s||(i=setTimeout(o,a?Hs:Ws))};return o(),()=>{s=!0,i!==null&&clearTimeout(i)}}var Vs=["remote","slots","locale","sessions","workspaces","uiWorkspace","conversation"];async function Zs(t){let e=await t.remote.$mount(Dt),s=t.inject(["remote.chatToolbox","slots","locale","sessions","workspaces","uiWorkspace","conversation"],n=>{n.effect(()=>n.locale.register(le,{zh:{...Ze,...Yt},en:{...Ge,...Vt}}),"chat-toolbox: dictionaries"),n.effect(()=>vt(),"chat-toolbox: stylesheet");let r=[],a=c=>{for(let b of r.splice(0))try{b()}catch{}if(!c||typeof document>"u"||!document.head)return;r=[gt(),bt(),xt(),yt()];let d=document.createElement("style");d.setAttribute(Ks,""),d.textContent=ve,document.head.appendChild(d),r.push(()=>{d.remove()})};n.effect(()=>qe(),"chat-toolbox: slash-menu zh guard"),n.effect(()=>{let c=!1;return(async()=>{try{let d=await n.remote.chatToolbox.scanSlash({},void 0);!c&&d?.ok===!0&&H(U().enabled,Z(d.value?.overrides??{}))}catch{}})(),()=>{c=!0}},"chat-toolbox: slash dictionary restore");let i=c=>{a(c.sidebarActivityBar!==!1);let d=Object.keys(c.slashZhOverrides).length>0?Z(c.slashZhOverrides):U().dict;H(c.slashMenuZh!==!1,d)};n.effect(()=>Ys({uiOptions:(c,d)=>n.remote.chatToolbox.uiOptions(c,d)},i),"chat-toolbox: ui options tracker"),n.effect(()=>()=>{for(let c of r.splice(0))try{c()}catch{}},"chat-toolbox: activity bar disposal");let o=qt({remote:{recall:(c,d)=>n.remote.chatToolbox.recall(c,d),finalizeArchive:(c,d)=>n.remote.chatToolbox.finalizeArchive(c,d),undoRecall:(c,d)=>n.remote.chatToolbox.undoRecall(c,d),archiveChild:(c,d)=>n.remote.chatToolbox.archiveChild(c,d)},sessions:n.sessions,workspaces:n.workspaces,uiWorkspace:n.uiWorkspace,conversation:n.conversation});n.effect(()=>()=>{o.dispose()},"chat-toolbox: controller lifecycle"),n.inject(["configForms"],c=>{try{let d=c.configForms.get("chat-toolbox");d&&Gt(n,d)}catch(d){console.warn(`chat-toolbox: settings page unavailable: ${d?.message??d}`)}});let l={recallStore:o.store,onRecallMessage:o.recallMessage,onRecallPending:o.recallPending,onRecallLatest:o.recallLatest,onUndo:o.undoRecall,onReplaceDraft:o.replaceDraftFromToast,onDismiss:o.dismissToast};n.slots.inject("conversation.chat.node",()=>{let c=[];try{c.push(n.slots.register({name:"conversation.chat.node",key:"user",priority:-10,locale:le,children:{"conversation.chat.user.before":{kind:"chain",scope:"session"}},inject:()=>({...l,ownsBeforeSlot:!0})},Se))}catch{c.push(n.slots.register({name:"conversation.chat.node",key:"user",priority:-10,locale:le,inject:()=>({...l,ownsBeforeSlot:!1,renderSlotChain:()=>null})},Se))}return c.push(n.slots.register({name:"conversation.chat.node",key:"steering",priority:-10,locale:le,inject:()=>({...l,ownsBeforeSlot:!1,renderSlotChain:()=>null})},Se)),()=>{for(let d=c.length-1;d>=0;d-=1)c[d]()}}),n.slots.inject("conversation.input.dock",()=>n.slots.register({name:"conversation.input.dock",id:"chat-toolbox-pending-steering",order:15,locale:le,inject:()=>l},pt)),n.slots.inject("conversation.session.header.utilities",()=>n.slots.register({name:"conversation.session.header.utilities",id:"chat-toolbox-latest",order:40,locale:le,inject:()=>l},ht)),n.slots.inject("shell.overlay",()=>n.slots.register({name:"shell.overlay",id:"chat-toolbox-toast",order:20,locale:le,inject:()=>l},ft))});try{await s}catch(n){throw await s.dispose(),await e(),n}return async()=>{await s.dispose(),await e()}}

return module.exports;}});
