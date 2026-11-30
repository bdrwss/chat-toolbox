window.__ModuleLoader__.load({id:'@local/chat-toolbox',factory:require=>{var module={exports:{}};var exports=module.exports;var Qt=Object.create;var ge=Object.defineProperty;var en=Object.getOwnPropertyDescriptor;var tn=Object.getOwnPropertyNames;var nn=Object.getPrototypeOf,sn=Object.prototype.hasOwnProperty;var rn=(t,e)=>{for(var s in e)ge(t,s,{get:e[s],enumerable:!0})},lt=(t,e,s,n)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of tn(e))!sn.call(t,r)&&r!==s&&ge(t,r,{get:()=>e[r],enumerable:!(n=en(e,r))||n.enumerable});return t};var J=(t,e,s)=>(s=t!=null?Qt(nn(t)):{},lt(e||!t||!t.__esModule?ge(s,"default",{value:t,enumerable:!0}):s,t)),an=t=>lt(ge({},"__esModule",{value:!0}),t);var ss={};rn(ss,{HeaderQuickRecallButton:()=>Qe,MESSAGE_RECALL_STYLES:()=>ke,PendingSteeringDock:()=>Ze,RecallToastOverlay:()=>tt,RecallableUserNodeView:()=>me,SIDEBAR_ACTIVITY_BAR_STYLES:()=>pe,apply:()=>ns,buildToastCopy:()=>et,en:()=>ze,inject:()=>ts,mountActivityBarTitles:()=>rt,mountFootActionTooltipPlacement:()=>at,mountPinnedNavWheelGuard:()=>st,mountSidebarSnapGuard:()=>nt,mountStylesheet:()=>ot,zh:()=>Ue});module.exports=an(ss);var x=require("zod");function dt(t,e){return new Me(t,e)}var Me=class{constructor(e,s){this.spec=e,this.zod=s}get package(){return this.spec.package}get descriptors(){return this.resolve().descriptors}get methods(){return this.resolve().methods}resolve(){if(this.index!==void 0)return this.index;let e=this.zod,s=[],n=Object.create(null);for(let[r,a]of Object.entries(this.spec.methods)){let o=r.indexOf("/"),l=r.slice(0,o),i=r.slice(o+1),c=a.parameters.map(b=>({...b,wire:b.wire??b.name})),u={...a,id:`${this.spec.package}#${r}`,namespace:l,method:i,parameters:c,result:a.result.description===void 0?a.result:new Be(a.result)};if(a.invocation.kind==="direct"){let b=[],y=Object.assign(u,{input(h){let p=h?.strict===!0;return b[p?1:0]??=new je(c,p,e)},invoke(h,p,S){let g=c.map(E=>p[E.wire]);a.cancellation!==void 0&&g.push(S);let A=Reflect.get(h,l);return Reflect.get(A,i).apply(A,g)}});n[r]=y}s.push(u)}return this.index={descriptors:s,methods:n}}};function ct(t){return t.source==="json"&&t.acceptsUndefined===!0}var je=class{constructor(e,s,n){this.parameters=e,this.strict=s,this.zod=n}codec(e){return this.strict?e.strictCodec:e.codec}create=()=>this.schema??=this.zod.strictObject(Object.fromEntries(this.parameters.map(e=>{let s=this.codec(e).create();return[e.wire,ct(e)?s.optional():s.nonoptional()]})));get jsonSchema(){return this.project().jsonSchema}get jsonSchemaError(){return this.project().jsonSchemaError}project(){if(this.projection!==void 0)return this.projection;let e=this.parameters.find(s=>this.codec(s).jsonSchema===void 0);return e!==void 0?this.projection={jsonSchemaError:this.codec(e).jsonSchemaError??`No JSON Schema for parameter ${e.wire}`}:this.projection={jsonSchema:{type:"object",properties:Object.fromEntries(this.parameters.map(s=>[s.wire,{...this.codec(s).jsonSchema,...s.description===void 0?{}:{description:s.description}}])),required:this.parameters.filter(s=>!ct(s)).map(s=>s.wire),additionalProperties:!1}}}},Be=class{constructor(e){this.spec=e}get mode(){return this.spec.mode}get typeSymbol(){return this.spec.typeSymbol}get create(){return this.spec.create}get decode(){return this.spec.decode}get encode(){return this.spec.encode}get description(){return this.spec.description}get jsonSchemaError(){return this.spec.jsonSchemaError}get jsonSchema(){return this.projection===void 0&&(this.projection={value:this.spec.jsonSchema===void 0?void 0:{...this.spec.jsonSchema,description:this.spec.description}}),this.projection.value}};var D="@local/chat-toolbox",on,ln,cn,dn,un,pn,hn,mn,fn,gn,bt=()=>({sessionId:x.z.string().min(1),targetSeq:x.z.number().int().min(0).optional(),itemId:x.z.string().min(1).optional(),latest:x.z.boolean().optional()}),bn=()=>on??=x.z.object(bt()),xn=()=>ln??=x.z.strictObject(bt()),vn=()=>cn??=x.z.object({mode:x.z.enum(["pending","replaced"]),originalSessionId:x.z.string().min(1),newSessionId:x.z.string().min(1).optional(),strategy:x.z.enum(["pending","fresh-blank","fork"]),boundarySeq:x.z.number().int().min(0).nullable().optional(),recalledText:x.z.string(),attachmentCount:x.z.number().int().min(0),recalledAttachments:x.z.array(x.z.object({type:x.z.enum(["image","file"]),mediaType:x.z.string().optional(),data:x.z.string().optional(),name:x.z.string().optional(),error:x.z.boolean().optional()})).optional(),hadToolCalls:x.z.boolean(),removedMessageCount:x.z.number().int().min(1),wasPinned:x.z.boolean().optional(),workspaceId:x.z.string().min(1).optional()}),xt=()=>({sessionId:x.z.string().min(1)}),ut=()=>dn??=x.z.object(xt()),pt=()=>un??=x.z.strictObject(xt()),ht=()=>pn??=x.z.object({archived:x.z.boolean()}),vt=()=>({originalSessionId:x.z.string().min(1),newSessionId:x.z.string().min(1),restorePinned:x.z.boolean().optional()}),yn=()=>hn??=x.z.object(vt()),wn=()=>mn??=x.z.strictObject(vt()),Sn=()=>fn??=x.z.object({restored:x.z.boolean()}),kn=()=>gn??=x.z.object({sidebarActivityBar:x.z.boolean()}),mt=t=>({type:"object",properties:{sessionId:{type:"string",minLength:1},targetSeq:{type:"integer",minimum:0},itemId:{type:"string",minLength:1},latest:{type:"boolean"}},required:["sessionId"],additionalProperties:t}),Tn={type:"object",properties:{mode:{type:"string",enum:["pending","replaced"]},originalSessionId:{type:"string",minLength:1},newSessionId:{type:"string",minLength:1},strategy:{type:"string",enum:["pending","fresh-blank","fork"]},boundarySeq:{type:["integer","null"],minimum:0},recalledText:{type:"string"},attachmentCount:{type:"integer",minimum:0},recalledAttachments:{type:"array",items:{type:"object",properties:{type:{type:"string",enum:["image","file"]},mediaType:{type:"string"},data:{type:"string"},name:{type:"string"},error:{type:"boolean"}},required:["type"],additionalProperties:!0}},hadToolCalls:{type:"boolean"},removedMessageCount:{type:"integer",minimum:1},wasPinned:{type:"boolean"},workspaceId:{type:"string",minLength:1}},required:["mode","originalSessionId","strategy","recalledText","attachmentCount","hadToolCalls","removedMessageCount"],additionalProperties:!0},be=t=>({type:"object",properties:{sessionId:{type:"string",minLength:1}},required:["sessionId"],additionalProperties:t}),ft={type:"object",properties:{archived:{type:"boolean"}},required:["archived"],additionalProperties:!0},gt=t=>({type:"object",properties:{originalSessionId:{type:"string",minLength:1},newSessionId:{type:"string",minLength:1},restorePinned:{type:"boolean"}},required:["originalSessionId","newSessionId"],additionalProperties:t}),An={type:"object",properties:{restored:{type:"boolean"}},required:["restored"],additionalProperties:!0},En={type:"object",properties:{sidebarActivityBar:{type:"boolean"}},required:["sidebarActivityBar"],additionalProperties:!0},Rn=dt({package:D,methods:{"chatToolbox/recall":{service:"chatToolbox",description:"Recall a pending inbox message in place or replace a session from before a sent user message.",invocation:{kind:"direct"},parameters:[{name:"request",wire:"request",description:"Target session identity and message selector (targetSeq, itemId, or latest).",source:"json",codec:{mode:"strict",typeSymbol:`${D}#RecallRequest`,create:bn,jsonSchema:mt(!0)},strictCodec:{mode:"strict",typeSymbol:`${D}#RecallRequest`,create:xn,jsonSchema:mt(!1)}}],cancellation:{parameter:"signal"},result:{mode:"strict",typeSymbol:`${D}#RecallResult`,create:vn,description:"Outcome of recalling the targeted message, including replacement session id and recalled text.",jsonSchema:Tn},sourceLocation:{file:"index.js",line:100,column:3}},"chatToolbox/finalizeArchive":{service:"chatToolbox",description:"Archive the original session after the client has switched to the recalled replacement session.",invocation:{kind:"direct"},parameters:[{name:"request",wire:"request",description:"Original session identity to archive.",source:"json",codec:{mode:"strict",typeSymbol:`${D}#ArchiveSessionRequest`,create:ut,jsonSchema:be(!0)},strictCodec:{mode:"strict",typeSymbol:`${D}#ArchiveSessionRequest`,create:pt,jsonSchema:be(!1)}}],cancellation:{parameter:"signal"},result:{mode:"strict",typeSymbol:`${D}#ArchiveSessionResult`,create:ht,description:"Archive confirmation.",jsonSchema:ft},sourceLocation:{file:"index.js",line:115,column:3}},"chatToolbox/undoRecall":{service:"chatToolbox",description:"Unarchive the original session and restore its pinned state when undoing a recall.",invocation:{kind:"direct"},parameters:[{name:"request",wire:"request",description:"Original and replacement session identities plus optional pin restoration.",source:"json",codec:{mode:"strict",typeSymbol:`${D}#UndoRecallRequest`,create:yn,jsonSchema:gt(!0)},strictCodec:{mode:"strict",typeSymbol:`${D}#UndoRecallRequest`,create:wn,jsonSchema:gt(!1)}}],cancellation:{parameter:"signal"},result:{mode:"strict",typeSymbol:`${D}#UndoRecallResult`,create:Sn,description:"Restoration confirmation.",jsonSchema:An},sourceLocation:{file:"index.js",line:125,column:3}},"chatToolbox/archiveChild":{service:"chatToolbox",description:"Archive the temporary replacement session after the client has navigated back to the restored original session.",invocation:{kind:"direct"},parameters:[{name:"request",wire:"request",description:"Temporary replacement session identity to archive.",source:"json",codec:{mode:"strict",typeSymbol:`${D}#ArchiveSessionRequest`,create:ut,jsonSchema:be(!0)},strictCodec:{mode:"strict",typeSymbol:`${D}#ArchiveSessionRequest`,create:pt,jsonSchema:be(!1)}}],cancellation:{parameter:"signal"},result:{mode:"strict",typeSymbol:`${D}#ArchiveSessionResult`,create:ht,description:"Archive confirmation.",jsonSchema:ft},sourceLocation:{file:"index.js",line:135,column:3}},"chatToolbox/uiOptions":{service:"chatToolbox",description:"Read the live UI feature toggles derived from the plugin configuration.",invocation:{kind:"direct"},parameters:[],cancellation:{parameter:"signal"},result:{mode:"strict",typeSymbol:`${D}#UiOptionsResult`,create:kn,description:"Feature toggles controlling optional client UI, such as the sidebar activity bar.",jsonSchema:En},sourceLocation:{file:"index.js",line:145,column:3}}}},x.z),yt=Rn;function wt(t,e,s={}){let n=s.timeoutMs??6e3,r=s.nudgeMs??250,a=()=>!!t?.list?.getSnapshot?.()?.byId?.[e];return a()?Promise.resolve(!0):typeof t?.list?.subscribe!="function"?Promise.resolve(!1):new Promise(o=>{let l=!1,i=()=>{},c=null,u=null,b=y=>{l||(l=!0,c!==null&&clearTimeout(c),u!==null&&clearTimeout(u),i(),o(y))};if(i=t.list.subscribe(()=>{a()&&b(!0)}),a()){b(!0);return}typeof t.refresh=="function"&&(u=setTimeout(()=>{l||a()||Promise.resolve(t.refresh()).then(()=>{a()&&b(!0)},()=>{})},r)),c=setTimeout(()=>{b(a())},n)})}function Cn(t,e,s=3e3){let n=()=>{let r=t?.list?.getSnapshot?.()?.archivedSessionIds;return!Array.isArray(r)||!r.includes(e)};return n()||typeof t?.list?.subscribe!="function"?Promise.resolve(!0):new Promise(r=>{let a=!1,o=()=>{},l=setTimeout(()=>{a||(a=!0,o(),r(n()))},s);o=t.list.subscribe(()=>{n()&&!a&&(a=!0,clearTimeout(l),o(),r(!0))}),n()&&!a&&(a=!0,clearTimeout(l),o(),r(!0))})}function In(t){if(typeof t?.focus=="function"){try{t.focus()}catch{}typeof requestAnimationFrame=="function"?requestAnimationFrame(()=>{requestAnimationFrame(()=>{try{t.focus()}catch{}})}):setTimeout(()=>{try{t.focus()}catch{}},0)}}function On(t,e,s){try{let n=t?.scope?.(s);if(!n||!e?.input?.for)return{text:"",attachmentCount:0,hasContent:!1};let a=e.input.for(n)?.state?.getSnapshot?.();if(!a)return{text:"",attachmentCount:0,hasContent:!1};let o=typeof a.draft=="string"?a.draft:"",l=Array.isArray(a.attachmentIds)?a.attachmentIds.length:0,i=o.trim()!==""||l>0;return{text:o,attachmentCount:l,hasContent:i}}catch{return{text:"",attachmentCount:0,hasContent:!1}}}var _n=new Set(["image/png","image/jpeg","image/webp","image/gif"]);function $n(t){let e=atob(t),s=new Uint8Array(e.length);for(let n=0;n<e.length;n+=1)s[n]=e.charCodeAt(n);return s}function Ln(t){let e=Array.isArray(t)?t:[],s=[];for(let n of e)if(!(!n||n.error||typeof n.data!="string"))try{let r=$n(n.data);if(n.type==="image"){let a=_n.has(n.mediaType)?n.mediaType:"image/png",o=a.split("/")[1]==="jpeg"?"jpg":a.split("/")[1];s.push(new File([r],n.name||`image.${o}`,{type:a}))}else s.push(new File([r],n.name||"file",{type:""}))}catch{}return s}function kt(t){return Array.isArray(t)?t.filter(e=>e&&!e.error&&typeof e.data=="string").length:0}function Nn(t,e,s,n,r){let a=Ln(r);if(a.length===0||!n||typeof n.addAttachments!="function"||typeof e?.createDrafts!="function")return 0;try{let o=t?.binding?.(s)?.session?.getSnapshot?.()?.subagent===null,l=e.createDrafts(s,a,o),i=l.map(c=>c.id);if(n.addAttachments(i))return i.length;e.releaseDraftAttachments?.(l)}catch{}return 0}function De(t,e,s,n,r={}){let{force:a=!1,preservedOriginalDraft:o="",preservedAttachmentCount:l=0,recalledAttachments:i=[]}=r,c=kt(i)>0,u=typeof n=="string"&&n!=="",b=typeof o=="string"&&o.trim()!=="",y=b||l>0;try{let h=t?.scope?.(s),p=h&&e?.input?.for?e.input.for(h):null,S=t?.binding?.(s);if(!a&&y){if(b)if(p&&typeof p.setDraft=="function"){let g=p.state?.getSnapshot?.();(!g||g.draft===""&&(g.attachmentIds?.length??0)===0)&&p.setDraft(o)}else S&&typeof e?.input?.requestDraftInitialization=="function"&&e.input.requestDraftInitialization(S,{prompt:o,whenDraftExists:"keep"});return u||c?"preserved":"empty"}if(!u&&!c)return"empty";if(p&&typeof p.setDraft=="function"){let g=p.state?.getSnapshot?.(),A=g&&(typeof g.draft=="string"&&g.draft.trim()!==""||Array.isArray(g.attachmentIds)&&g.attachmentIds.length>0);if(!a&&A)return"preserved";if(a&&Array.isArray(g?.attachmentIds)&&typeof p.removeAttachment=="function")for(let E of g.attachmentIds)p.removeAttachment(E)&&e?.releaseDraftAttachment?.(E);p.setDraft(u?n:"");let I=Nn(t,e,s,p,i);return r.report&&typeof r.report=="object"&&(r.report.restoredAttachmentCount=I),In(p),"filled"}if(S&&typeof e?.input?.requestDraftInitialization=="function"){let g=e.input.requestDraftInitialization(S,{prompt:n,whenDraftExists:a?"replace":"keep"});if(g==="applied")return"filled";if(g==="preserved")return"preserved"}return"unavailable"}catch{return"unavailable"}}function St(t,e,s){let n=t?.attachmentCount??0;return Array.isArray(t?.recalledAttachments)?e==="filled"?Math.max(0,n-(s?.restoredAttachmentCount??0)):e==="preserved"?Math.max(0,n-kt(t.recalledAttachments)):n:n}function xe(t){switch(typeof t?.code=="string"?t.code:""){case"chatToolbox/busy":return"error.busy";case"chatToolbox/forbidden":return"error.forbidden";case"chatToolbox/subagent-unsupported":return"error.subagentUnsupported";case"chatToolbox/target-not-found":case"chatToolbox/not-found":return"error.targetNotFound";case"chatToolbox/invalid-target":return"error.invalidTarget";case"chatToolbox/undo-failed":return"error.undoFailed";default:return"error.failed"}}function Tt({remote:t,sessions:e,workspaces:s,uiWorkspace:n,conversation:r}){let a=0,o=null,l=new Set,i={busySessionId:null,busyTargetKey:null,undoing:!1,toast:null,pendingUndo:null},c=()=>{for(let d of[...l])try{d()}catch{}},u=d=>{i={...i,...d},c()},b=()=>{if(o!==null){let d=o;o=null;try{d()}catch{}}},y=()=>{b(),!(i.pendingUndo===null&&!i.toast?.canUndo)&&u({pendingUndo:null,toast:i.toast?{...i.toast,canUndo:!1}:null})},h=(d,T=null)=>{b();let w=[],k=e?.binding?.(d),O=typeof T=="number"&&Number.isSafeInteger(T)?T:-1;if(k?.session?.subscribe){let v=!!k.session.getSnapshot?.()?.running,m=k.session.getSnapshot?.()?.pendingSubmissions?.length??0;w.push(k.session.subscribe(()=>{let $=k.session.getSnapshot?.();$&&(!v&&$.running||($.pendingSubmissions?.length??0)>m)&&y()}))}k?.eventSource?.subscribe&&w.push(k.eventSource.subscribe(()=>{let v=k.eventSource.getSnapshot?.()?.change;if(v?.kind!=="append")return;v.entries?.some($=>{let N=$?.event;return!(!N||N.type!=="user/message"||N.surfaceOp==="replace"||N.data?.source?.kind!=="user"||typeof N.seq=="number"&&N.seq<=O)})&&y()})),w.length>0&&(o=()=>{for(let v of w)v()})},p=d=>{a+=1,u({toast:{id:a,...d}})},S=()=>{i.undoing||(b(),u({toast:null,pendingUndo:null}))},g=()=>{let d=i.toast,T=Array.isArray(d?.pendingAttachments)?d.pendingAttachments:[];if(!d||!d.pendingDraftText&&T.length===0||!d.targetSessionId)return;if(!e?.scope?.(d.targetSessionId)&&e?.list?.getSnapshot?.()?.byId?.[d.targetSessionId])try{n.openSession(d.targetSessionId)}catch{}let w=De(e,r,d.targetSessionId,d.pendingDraftText,{force:!0,recalledAttachments:T});u(w==="filled"?{toast:{...d,draftStatus:"filled",pendingDraftText:"",pendingAttachments:[]}}:{toast:{...d,pendingDraftText:"",pendingAttachments:[]}})},A=async(d,T,w)=>{if(!d||i.busySessionId!==null||i.undoing)return!1;let k=On(e,r,d);u({busySessionId:d,busyTargetKey:w});try{let O=await t.recall({sessionId:d,...T});if(!O?.ok)return p({tone:"error",kind:"error",errorKey:xe(O?.error),canUndo:!1,durationMs:2e3}),!1;let v=O.value;if(v.mode==="pending"){b();let re={},X=De(e,r,d,v.recalledText,{force:!1,recalledAttachments:v.recalledAttachments,report:re});return p({tone:"success",kind:"pending-recalled",targetSessionId:d,recalledText:v.recalledText,draftStatus:X,pendingDraftText:X==="preserved"?v.recalledText:"",pendingAttachments:X==="preserved"?v.recalledAttachments??[]:[],attachmentCount:St(v,X,re),hadToolCalls:!1,removedMessageCount:v.removedMessageCount??1,archiveWarning:!1,canUndo:!1,durationMs:2e3}),u({pendingUndo:null}),!0}let m=v.newSessionId;if(!m)return p({tone:"error",kind:"error",errorKey:"error.failed",canUndo:!1,durationMs:2e3}),!1;if(!await wt(e,m))return p({tone:"error",kind:"error",errorKey:"error.sessionUnavailable",canUndo:!1,durationMs:2e3}),!1;n.openSession(m);let N={},z=De(e,r,m,v.recalledText,{force:!1,preservedOriginalDraft:k.hasContent?k.text:"",preservedAttachmentCount:k.attachmentCount??0,recalledAttachments:v.recalledAttachments,report:N}),G=!1;try{(await t.finalizeArchive({sessionId:v.originalSessionId}))?.ok||(G=!0)}catch{G=!0}let fe={originalSessionId:v.originalSessionId,newSessionId:m,restorePinned:!!v.wasPinned};u({pendingUndo:fe}),h(m,v.boundarySeq??null);let q=!!v.hadToolCalls,$e=k.attachmentCount??0;return p({tone:G||q?"warning":"success",kind:"replaced-recalled",targetSessionId:m,recalledText:v.recalledText,draftStatus:z,pendingDraftText:z==="preserved"?v.recalledText:"",pendingAttachments:z==="preserved"?v.recalledAttachments??[]:[],attachmentCount:St(v,z,N),lostDraftAttachmentCount:$e,hadToolCalls:q,removedMessageCount:v.removedMessageCount??1,archiveWarning:G,canUndo:!0,durationMs:2e3}),!0}catch(O){return p({tone:"error",kind:"error",errorKey:xe(O),canUndo:!1,durationMs:2e3}),!1}finally{u({busySessionId:null,busyTargetKey:null})}};return{store:{getSnapshot:()=>i,subscribe(d){return l.add(d),()=>{l.delete(d)}}},recallMessage:(d,T)=>A(d,{targetSeq:T},`seq:${T}`),recallPending:(d,T)=>A(d,{itemId:T},`item:${T}`),recallLatest:d=>A(d,{latest:!0},"latest"),undoRecall:async()=>{let d=i.pendingUndo;if(!d||i.undoing||i.busySessionId!==null)return!1;b(),u({undoing:!0});try{let T=await t.undoRecall({originalSessionId:d.originalSessionId,newSessionId:d.newSessionId,restorePinned:d.restorePinned});if(!T?.ok)return p({tone:"error",kind:"error",errorKey:xe(T?.error),canUndo:!1,durationMs:2e3}),u({pendingUndo:null}),!1;let[w]=await Promise.all([wt(e,d.originalSessionId),Cn(s,d.originalSessionId)]);if(!w)return p({tone:"error",kind:"error",errorKey:"error.undoFailed",canUndo:!1,durationMs:2e3}),u({pendingUndo:null}),!1;n.openSession(d.originalSessionId);try{await t.archiveChild({sessionId:d.newSessionId})}catch{}return u({pendingUndo:null}),p({tone:"success",kind:"restored",canUndo:!1,durationMs:2e3}),!0}catch(T){return p({tone:"error",kind:"error",errorKey:xe(T),canUndo:!1,durationMs:2e3}),u({pendingUndo:null}),!1}finally{u({undoing:!1})}},replaceDraftFromToast:g,dismissToast:S,dispose:()=>{b(),l.clear()}}}var Ue={copy:"\u590D\u5236",copied:"\u5DF2\u590D\u5236",recall:"\u64A4\u56DE",recalling:"\u6B63\u5728\u64A4\u56DE\u2026","recall.tooltip":"\u64A4\u56DE\u6B64\u6D88\u606F","recall.tooltipWithLater":"\u64A4\u56DE\u6B64\u6D88\u606F\u53CA\u540E\u7EED\u5BF9\u8BDD","recall.steeringTooltip":"\u64A4\u56DE\u6B64\u63D2\u8BDD\u6D88\u606F","recall.steeringTooltipWithLater":"\u64A4\u56DE\u6B64\u63D2\u8BDD\u53CA\u540E\u7EED\u5185\u5BB9","clock.md":"{m}\u6708{d}\u65E5","clock.ymd":"{y}\u5E74{m}\u6708{d}\u65E5","header.recallLast":"\u64A4\u56DE\u4E0A\u4E00\u6761\u6D88\u606F","header.recallPending":"\u64A4\u56DE\u5F85\u53D1\u9001\u6D88\u606F","pending.label":"\u5F85\u63D2\u8BDD","pending.count":"{n} \u6761\u5F85\u63D2\u8BDD\u6D88\u606F","pending.attachmentOnlyOne":"[\u542B 1 \u4E2A\u9644\u4EF6]","pending.attachmentOnly":"[\u542B {n} \u4E2A\u9644\u4EF6]","pending.withAttachmentsOne":"\uFF08\u542B 1 \u4E2A\u9644\u4EF6\uFF09","pending.withAttachments":"\uFF08\u542B {n} \u4E2A\u9644\u4EF6\uFF09","pending.recall":"\u64A4\u56DE","toast.pendingRecalled":"\u5DF2\u64A4\u56DE\u5F85\u53D1\u9001\u6D88\u606F","toast.recalledSingle":"\u5DF2\u64A4\u56DE\u6D88\u606F","toast.recalledMultipleOne":"\u5DF2\u64A4\u56DE\u8BE5\u6D88\u606F\u53CA\u540E\u7EED 1 \u6761\u6D88\u606F","toast.recalledMultiple":"\u5DF2\u64A4\u56DE\u8BE5\u6D88\u606F\u53CA\u540E\u7EED {n} \u6761\u6D88\u606F","toast.backfilled":"\u539F\u5185\u5BB9\u5DF2\u586B\u5165\u8F93\u5165\u6846","toast.draftPreserved":"\u5DF2\u4FDD\u7559\u5F53\u524D\u8349\u7A3F","toast.attachmentsNoteOne":"\u539F\u6D88\u606F\u542B 1 \u4E2A\u9644\u4EF6\uFF0C\u9700\u91CD\u65B0\u6DFB\u52A0","toast.attachmentsNote":"\u539F\u6D88\u606F\u542B {n} \u4E2A\u9644\u4EF6\uFF0C\u9700\u91CD\u65B0\u6DFB\u52A0","toast.lostDraftAttachmentsOne":"\u539F\u8349\u7A3F\u542B 1 \u4E2A\u9644\u4EF6\u672A\u80FD\u8DE8\u4F1A\u8BDD\u4FDD\u7559","toast.lostDraftAttachments":"\u539F\u8349\u7A3F\u542B {n} \u4E2A\u9644\u4EF6\u672A\u80FD\u8DE8\u4F1A\u8BDD\u4FDD\u7559","toast.toolsWarning":"\u5DF2\u6267\u884C\u7684\u6587\u4EF6\u4FEE\u6539\u6216\u547D\u4EE4\u4E0D\u4F1A\u81EA\u52A8\u56DE\u6EDA","toast.archiveWarning":"\u539F\u4F1A\u8BDD\u672A\u80FD\u81EA\u52A8\u5F52\u6863\uFF0C\u5DF2\u4FDD\u7559\u5728\u4FA7\u8FB9\u680F","toast.restored":"\u5DF2\u6062\u590D\u539F\u4F1A\u8BDD","toast.undo":"\u64A4\u9500\u64A4\u56DE","toast.undoing":"\u6B63\u5728\u6062\u590D\u2026","toast.replaceDraft":"\u586B\u5165\u64A4\u56DE\u5185\u5BB9","toast.close":"\u5173\u95ED\u63D0\u793A","error.busy":"\u5F53\u524D\u4F1A\u8BDD\u6B63\u5728\u6267\u884C\u64A4\u56DE\uFF0C\u8BF7\u7A0D\u5019","error.forbidden":"\u5F53\u524D\u4F1A\u8BDD\u65E0\u6743\u64A4\u56DE\u6D88\u606F","error.subagentUnsupported":"\u5B50\u4EE3\u7406\u4F1A\u8BDD\u6682\u4E0D\u652F\u6301\u64A4\u56DE\u6D88\u606F","error.targetNotFound":"\u8BE5\u6D88\u606F\u5DF2\u4E0D\u5B58\u5728\u6216\u65E0\u6CD5\u64A4\u56DE","error.invalidTarget":"\u8BE5\u8BB0\u5F55\u4E0D\u662F\u53EF\u64A4\u56DE\u7684\u7528\u6237\u6D88\u606F","error.sessionUnavailable":"\u65B0\u4F1A\u8BDD\u5C1A\u672A\u540C\u6B65\u5B8C\u6210\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5","error.undoFailed":"\u6062\u590D\u539F\u4F1A\u8BDD\u5931\u8D25\uFF0C\u53EF\u5728\u5F52\u6863\u5217\u8868\u4E2D\u624B\u52A8\u6062\u590D","error.failed":"\u64A4\u56DE\u6D88\u606F\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5"},ze={copy:"Copy",copied:"Copied",recall:"Recall",recalling:"Recalling\u2026","recall.tooltip":"Recall this message","recall.tooltipWithLater":"Recall this message and later turns","recall.steeringTooltip":"Recall this steering message","recall.steeringTooltipWithLater":"Recall this steering message and later content","clock.md":"{m}/{d}","clock.ymd":"{y}/{m}/{d}","header.recallLast":"Recall last message","header.recallPending":"Recall pending message","pending.label":"Pending steering","pending.count":"{n} pending steering messages","pending.attachmentOnlyOne":"[1 attachment]","pending.attachmentOnly":"[{n} attachments]","pending.withAttachmentsOne":" (1 attachment)","pending.withAttachments":" ({n} attachments)","pending.recall":"Recall","toast.pendingRecalled":"Pending message recalled","toast.recalledSingle":"Message recalled","toast.recalledMultipleOne":"Recalled this message and 1 later message","toast.recalledMultiple":"Recalled this message and {n} later messages","toast.backfilled":"Text restored to composer","toast.draftPreserved":"Existing draft kept","toast.attachmentsNoteOne":"Original message had 1 attachment; re-attach if needed","toast.attachmentsNote":"Original message had {n} attachments; re-attach if needed","toast.lostDraftAttachmentsOne":"Original draft had 1 attachment that could not transfer","toast.lostDraftAttachments":"Original draft had {n} attachments that could not transfer","toast.toolsWarning":"File edits or commands already executed are not rolled back","toast.archiveWarning":"Original session could not be archived and remains in the sidebar","toast.restored":"Original session restored","toast.undo":"Undo","toast.undoing":"Restoring\u2026","toast.replaceDraft":"Replace draft","toast.close":"Dismiss notification","error.busy":"A recall is already in progress for this session","error.forbidden":"You do not have permission to recall messages in this session","error.subagentUnsupported":"Subagent sessions do not support message recall","error.targetNotFound":"That message is no longer available to recall","error.invalidTarget":"That entry is not a recallable user message","error.sessionUnavailable":"The replacement session did not sync in time; please retry","error.undoFailed":"Could not restore the original session; check archived sessions","error.failed":"Failed to recall message; please retry"};var j=J(require("react"),1);var oe=Object.freeze({maxMessages:100,maxRedo:20,maxAgeDays:0,pruneOnLimit:!0,pruneOnStartup:!0,pruneIntervalMinutes:0,persist:!0}),Pe=Object.freeze({maxMessages:{min:1,max:1e4},maxRedo:{min:1,max:1e3},maxAgeDays:{min:0,max:3650},pruneIntervalMinutes:{min:0,max:10080}}),ie=Object.freeze(["maxMessages","maxRedo","maxAgeDays","pruneIntervalMinutes"]),le=Object.freeze(["pruneOnLimit","pruneOnStartup","persist"]);function ve(t){if(t!==null&&typeof t=="object"&&!Array.isArray(t)&&typeof t.get=="function")try{return t.get()}catch{return}return t}function Fe(t,e){let s=Pe[t],n=typeof e=="string"?e.trim():e,r=typeof n=="number"?n:n===""||n===void 0||n===null?Number.NaN:Number(n);return Number.isSafeInteger(r)?r<s.min||r>s.max?{ok:!1,error:"outOfRange"}:{ok:!0,value:r}:{ok:!1,error:"notInteger"}}function qe(t){let e={...oe},s=[];for(let n of ie){let r=ve(t?.[n]);if(r==null)continue;let a=Fe(n,r);a.ok?e[n]=a.value:s.push(`${n}: ${a.error}, using default ${oe[n]}`)}for(let n of le){let r=ve(t?.[n]);r!=null&&(typeof r=="boolean"?e[n]=r:s.push(`${n}: not a boolean, using default ${oe[n]}`))}return{settings:e,issues:s}}var ye="chat-toolbox",f=j.default.createElement,Se="chat-toolbox",ce=Object.freeze(["sidebarActivityBar"]),Et={settingsRow:"\u4F1A\u8BDD\u5DE5\u5177\u7BB1",settingsRowDescription:"\u6D88\u606F\u64A4\u56DE\u7684\u6570\u636E\u4FDD\u7559\u4E0E\u4FA7\u8FB9\u680F\u6D3B\u52A8\u680F\u7B49\u5DE5\u5177\u8BBE\u7F6E",settingsNav:"\u4F1A\u8BDD\u5DE5\u5177\u7BB1",settingsDescription:"\u4F1A\u8BDD\u5DE5\u5177\u7BB1\u628A\u51E0\u9879\u5C0F\u529F\u80FD\u88C5\u5728\u4E00\u8D77\uFF1A\u64A4\u56DE\u6D88\u606F\u65F6\uFF0C\u63D2\u4EF6\u7528\u6D88\u606F\u5FEB\u7167\u8FD8\u539F\u6587\u4EF6\u6539\u52A8\uFF0C\u7528\u64A4\u9500\u64A4\u56DE\u6570\u636E\u628A\u6587\u4EF6\u653E\u56DE\u64A4\u56DE\u524D\u7684\u72B6\u6001\uFF1B\u4FA7\u8FB9\u680F\u6D3B\u52A8\u680F\u628A\u5C55\u5F00\u7684\u5DE6\u4FA7\u680F\u6539\u6210\u56FE\u6807\u5BFC\u822A\u680F\u3002\u8FD9\u91CC\u63A7\u5236\u6D3B\u52A8\u680F\u662F\u5426\u542F\u7528\uFF0C\u4EE5\u53CA\u64A4\u56DE\u6570\u636E\u4FDD\u7559\u591A\u5C11\u3001\u4F55\u65F6\u6E05\u7406\u3002",sectionTools:"\u5DE5\u5177",sidebarActivityBar:"\u4FA7\u8FB9\u680F\u6D3B\u52A8\u680F",sidebarActivityBarHint:"\u628A\u5C55\u5F00\u7684\u5DE6\u4FA7\u680F\u6539\u6210 46px \u56FE\u6807\u5BFC\u822A\u680F\uFF0C\u6536\u8D77\u540E\u4ECD\u7136\u53EF\u89C1\u53EF\u7528\u3002",sectionLimits:"\u4FDD\u7559\u4E0A\u9650",sectionCleanup:"\u6E05\u7406\u65F6\u673A",sectionStorage:"\u5B58\u50A8",maxMessages:"\u6D88\u606F\u5FEB\u7167\u4FDD\u7559\u6761\u6570",maxMessagesHint:"\u53EA\u4E3A\u6700\u8FD1\u8FD9\u4E48\u591A\u6761\u6D88\u606F\u4FDD\u7559\u6587\u4EF6\u5FEB\u7167\uFF08{min}\u2013{max}\uFF09\u3002\u66F4\u65E9\u7684\u6D88\u606F\u4ECD\u53EF\u64A4\u56DE\u5BF9\u8BDD\uFF0C\u4F46\u4E0D\u518D\u8FD8\u539F\u6587\u4EF6\u3002",maxRedo:"\u64A4\u9500\u64A4\u56DE\u4FDD\u7559\u6B21\u6570",maxRedoHint:"\u53EA\u4E3A\u6700\u8FD1\u8FD9\u4E48\u591A\u6B21\u64A4\u56DE\u4FDD\u7559\u64A4\u9500\u6570\u636E\uFF08{min}\u2013{max}\uFF09\u3002",maxAgeDays:"\u6700\u957F\u4FDD\u7559\u5929\u6570",maxAgeDaysHint:"\u8D85\u8FC7\u8FD9\u4E2A\u5929\u6570\u7684\u5FEB\u7167\u548C\u64A4\u9500\u6570\u636E\u4F1A\u88AB\u6E05\u7406\uFF08{min}\u2013{max}\uFF0C0 \u8868\u793A\u4E0D\u6309\u65F6\u95F4\u6E05\u7406\uFF09\u3002",pruneOnLimit:"\u8D85\u51FA\u4E0A\u9650\u65F6\u81EA\u52A8\u6E05\u7406",pruneOnLimitHint:"\u6BCF\u5F00\u59CB\u4E00\u6761\u65B0\u6D88\u606F\u3001\u6BCF\u6B21\u64A4\u56DE\u65F6\u68C0\u67E5\u5E76\u6E05\u7406\u3002",pruneOnStartup:"\u542F\u52A8\u65F6\u6E05\u7406",pruneOnStartupHint:"\u63D2\u4EF6\u52A0\u8F7D\uFF08\u542B DSH \u542F\u52A8\u3001\u63D2\u4EF6\u91CD\u8F7D\uFF09\u65F6\u6E05\u7406\u4E00\u6B21\u3002",pruneIntervalMinutes:"\u5B9A\u671F\u6E05\u7406\u95F4\u9694\uFF08\u5206\u949F\uFF09",pruneIntervalMinutesHint:"\u6BCF\u9694\u8FD9\u4E48\u591A\u5206\u949F\u6E05\u7406\u4E00\u6B21\uFF08{min}\u2013{max}\uFF0C0 \u8868\u793A\u5173\u95ED\uFF09\u3002",persist:"\u4FDD\u5B58\u5230\u78C1\u76D8",persistHint:"\u5F00\u542F\u540E\u63D2\u4EF6\u91CD\u8F7D\u6216 DSH \u91CD\u542F\u540E\u4ECD\u53EF\u8FD8\u539F\u6587\u4EF6\uFF1B\u5173\u95ED\u4F1A\u5220\u9664\u78C1\u76D8\u4E0A\u7684\u72B6\u6001\u6587\u4EF6\uFF0C\u6570\u636E\u53EA\u7559\u5728\u5185\u5B58\u91CC\u3002",on:"\u5F00",off:"\u5173",notInteger:"\u8BF7\u8F93\u5165\u6574\u6570",outOfRange:"\u8BF7\u8F93\u5165 {min}\u2013{max} \u4E4B\u95F4\u7684\u6574\u6570",save:"\u4FDD\u5B58",reset:"\u6062\u590D\u9ED8\u8BA4",saved:"\u5DF2\u4FDD\u5B58\uFF0C\u4E0B\u6B21\u89E6\u53D1\u6E05\u7406\u65F6\u751F\u6548",saveFailed:"\u4FDD\u5B58\u5931\u8D25",loading:"\u6B63\u5728\u8BFB\u53D6\u8BBE\u7F6E\u2026",readOnly:"\u8BBE\u7F6E\u6587\u6863\u4E0D\u53EF\u5199",unavailable:"\u4F1A\u8BDD\u5DE5\u5177\u7BB1\u8BBE\u7F6E\u4E0D\u53EF\u7528",invalidStored:"\u5DF2\u4FDD\u5B58\u7684\u90E8\u5206\u8BBE\u7F6E\u65E0\u6548\uFF0C\u5DF2\u6309\u9ED8\u8BA4\u503C\u663E\u793A",summary:"\u5FEB\u7167 {messages} \u6761 \xB7 \u64A4\u9500 {redo} \u6B21 \xB7 \u6D3B\u52A8\u680F {bar}"},Rt={settingsRow:"Chat toolbox",settingsRowDescription:"Tools and data retention for message recall and the sidebar activity bar",settingsNav:"Chat toolbox",settingsDescription:"The chat toolbox bundles a few small tools. Recalling a message restores its file changes from message snapshots and keeps undo-recall data so undo can put files back; the sidebar activity bar turns the expanded left sidebar into an icon column. These settings control whether the activity bar is enabled and how much recall data is kept and when it is cleaned up.",sectionTools:"Tools",sidebarActivityBar:"Sidebar activity bar",sidebarActivityBarHint:"Turns the expanded left sidebar into a 46px icon column that stays visible and usable when the sidebar collapses.",sectionLimits:"Limits",sectionCleanup:"Cleanup timing",sectionStorage:"Storage",maxMessages:"Message snapshots to keep",maxMessagesHint:"Keep file snapshots for this many most recent messages ({min}\u2013{max}). Older messages can still be recalled, but their file changes are not restored.",maxRedo:"Undo-recall entries to keep",maxRedoHint:"Keep undo data for this many most recent recalls ({min}\u2013{max}).",maxAgeDays:"Maximum age (days)",maxAgeDaysHint:"Snapshots and undo data older than this are removed ({min}\u2013{max}; 0 disables age-based cleanup).",pruneOnLimit:"Clean up when limits are exceeded",pruneOnLimitHint:"Checked whenever a new message starts and on every recall.",pruneOnStartup:"Clean up on startup",pruneOnStartupHint:"Runs once when the plugin loads, including DSH start and plugin reloads.",pruneIntervalMinutes:"Periodic cleanup interval (minutes)",pruneIntervalMinutesHint:"Clean up every this many minutes ({min}\u2013{max}; 0 disables).",persist:"Save to disk",persistHint:"Keeps restore data across plugin reloads and DSH restarts. Turning it off deletes the state file and keeps data in memory only.",on:"on",off:"off",notInteger:"Enter a whole number",outOfRange:"Enter a whole number from {min} to {max}",save:"Save",reset:"Restore defaults",saved:"Saved. Applies at the next cleanup trigger",saveFailed:"Could not save",loading:"Reading settings\u2026",readOnly:"The settings document is not writable.",unavailable:"Chat toolbox settings are unavailable.",invalidStored:"Some stored settings were invalid and are shown with their defaults",summary:"{messages} snapshots \xB7 {redo} undo \xB7 bar {bar}"};function He(t,e){return String(t).replace(/\{(\w+)\}/g,(s,n)=>e[n]===void 0?`{${n}}`:String(e[n]))}function Ct(t){let e=(0,j.useCallback)(n=>t.subscribe(n),[t]),s=(0,j.useCallback)(()=>t.getSnapshot(),[t]);return(0,j.useSyncExternalStore)(e,s,s)}function We(t){let e={};for(let s of ie)e[s]=String(t[s]);for(let s of le)e[s]=t[s];for(let s of ce)e[s]=t[s]!==!1;return e}function Ke(t){let e={};for(let s of ce)e[s]=ve(t?.[s])!==!1;return e}function Mn(t){let e={},s={};for(let n of ie){let r=Fe(n,t[n]);r.ok?s[n]=r.value:e[n]=r.error}for(let n of le)s[n]=t[n]===!0;for(let n of ce)s[n]=t[n]!==!1;return{ok:Object.keys(e).length===0,value:s,errors:e}}function jn(){return f("svg",{viewBox:"0 0 16 16",width:14,height:14,fill:"none","aria-hidden":!0},f("path",{d:"m6 3 5 5-5 5",stroke:"currentColor",strokeWidth:1.6,strokeLinecap:"round",strokeLinejoin:"round"}))}function Bn({size:t=16}){return f("svg",{viewBox:"0 0 16 16",width:t,height:t,fill:"none","aria-hidden":!0},f("path",{d:"M5.6 3.6 2.6 6.6l3 3",stroke:"currentColor",strokeWidth:1.4,strokeLinecap:"round",strokeLinejoin:"round"}),f("path",{d:"M2.9 6.6h6.4a4 4 0 0 1 0 8H7",stroke:"currentColor",strokeWidth:1.4,strokeLinecap:"round"}))}var Ye=`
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
`;function we({kind:t,children:e}){return e?f("div",{className:`dsh-mr-notice dsh-mr-notice-${t}`,role:t==="error"?"alert":"status"},e):null}function Dn({form:t,openPage:e,t:s}){let n=Ct(t),r=qe(n.value??{}).settings,a=Ke(n.value).sidebarActivityBar,o=n.value===void 0?s("loading"):He(s("summary"),{messages:r.maxMessages,redo:r.maxRedo,bar:s(a?"on":"off")});return f("div",{className:"dsh-mr-settings-row"},f("style",null,Ye),f("button",{type:"button",className:"dsh-mr-settings-link",onClick:()=>{try{e()}catch{}}},f("span",{className:"dsh-mr-settings-text"},f("span",{className:"dsh-mr-settings-title"},s("settingsRow")),f("span",{className:"dsh-mr-settings-desc"},s("settingsRowDescription"))),f("span",{className:"dsh-mr-settings-value"},o,f(jn))))}function Un({id:t,label:e,hint:s,value:n,error:r,disabled:a,onChange:o,limits:l,t:i}){let c=`dsh-mr-${t}`;return f("div",{className:"dsh-mr-field"},f("label",{htmlFor:c},e),f("input",{id:c,className:"dsh-mr-input",type:"number",inputMode:"numeric",step:1,min:l.min,max:l.max,value:n,disabled:a,"aria-invalid":r?!0:void 0,onChange:u=>o(u.target.value)}),r?f("p",{className:"dsh-mr-error"},He(i(r),l)):null,f("p",{className:"dsh-mr-hint"},He(s,l)))}function At({id:t,label:e,hint:s,checked:n,disabled:r,onChange:a}){return f("div",{className:"dsh-mr-field"},f("label",{className:"dsh-mr-check",htmlFor:`dsh-mr-${t}`},f("input",{id:`dsh-mr-${t}`,type:"checkbox",checked:n,disabled:r,onChange:o=>a(o.target.checked)}),f("span",null,e)),f("p",{className:"dsh-mr-hint"},s))}function zn({form:t,t:e}){let s=Ct(t),{settings:n,issues:r}=qe(s.value??{}),a=Ke(s.value),o={...n,...a},l=JSON.stringify(o),[i,c]=(0,j.useState)(()=>We(o)),[u,b]=(0,j.useState)(!1),[y,h]=(0,j.useState)(!1),[p,S]=(0,j.useState)(void 0),[g,A]=(0,j.useState)(void 0);if((0,j.useEffect)(()=>{u||c(We(o))},[l,u]),(0,j.useEffect)(()=>{if(p===void 0)return;let m=setTimeout(()=>S(void 0),2e3);return()=>clearTimeout(m)},[p]),s.value===void 0&&s.status!=="ready")return f("div",{className:"dsh-mr-settings-page"},f("style",null,Ye),f("p",null,s.status==="error"?e("unavailable"):e("loading")));let I=s.writable!==!1,E=Mn(i),d=(m,$)=>{c(N=>({...N,[m]:$})),b(!0),A(void 0)},T=async m=>{if(!y){h(!0);try{let $=[...ie,...le,...ce].map(z=>({op:"set",path:[z],value:m[z]}));if(!await t.mutate($)){A(e("saveFailed"));return}b(!1),c(We(m)),S(e("saved"))}catch{A(e("saveFailed"))}finally{h(!1)}}},w=y||!I,k=m=>f(Un,{id:m,label:e(m),hint:e(`${m}Hint`),value:i[m],error:E.errors[m],disabled:w,onChange:$=>d(m,$),limits:Pe[m],t:e}),O=m=>f(At,{id:m,label:e(m),hint:e(`${m}Hint`),checked:i[m]===!0,disabled:w,onChange:$=>d(m,$)}),v=m=>f(At,{key:m,id:m,label:e(m),hint:e(`${m}Hint`),checked:i[m]!==!1,disabled:w,onChange:$=>d(m,$)});return f("div",{className:"dsh-mr-settings-page"},f("style",null,Ye),f("p",null,e("settingsDescription")),I?null:f(we,{kind:"error"},e("readOnly")),r.length>0?f(we,{kind:"error"},e("invalidStored")):null,f("section",{className:"dsh-mr-group"},f("h3",null,e("sectionTools")),ce.map(v)),f("section",{className:"dsh-mr-group"},f("h3",null,e("sectionLimits")),k("maxMessages"),k("maxRedo"),k("maxAgeDays")),f("section",{className:"dsh-mr-group"},f("h3",null,e("sectionCleanup")),O("pruneOnLimit"),O("pruneOnStartup"),k("pruneIntervalMinutes")),f("section",{className:"dsh-mr-group"},f("h3",null,e("sectionStorage")),O("persist")),f("div",{className:"dsh-mr-actions"},f("button",{type:"button",className:"dsh-mr-btn dsh-mr-btn-primary",disabled:w||!u||!E.ok,onClick:()=>T(E.value)},e("save")),f("button",{type:"button",className:"dsh-mr-btn",disabled:w,onClick:()=>T({...oe,...Ke({})})},e("reset"))),f(we,{kind:"error"},g),f(we,{kind:"status"},p))}function Pn(t,e=Se){for(let s of t.slots.entries?.("sidebar.settings")??[])for(let n of[s?.store,s?.options?.store]){if(!n)continue;let r=[n];try{typeof n.create=="function"&&r.unshift(n.create())}catch{}for(let a of r){let o=a?.actions?.openSection;if(typeof o=="function")return o(e),!0}}throw new Error("Settings navigation is unavailable")}function It(t,e){let s=t.locale.bind(ye),n=()=>Pn(t,Se),r=(a,o)=>{try{o()}catch(l){console.warn(`chat-toolbox: ${a} unavailable in this DSH version: ${l?.message??l}`)}};r("settings.general.item",()=>t.slots.inject("settings.general.item",()=>t.slots.register({name:"settings.general.item",id:"chat-toolbox",order:26,locale:ye,inject:()=>({form:e,openPage:n})},Dn))),r("settings.section",()=>t.slots.inject("settings.section",()=>t.slots.register({name:"settings.section",id:Se,order:26,label:()=>s("settingsNav"),locale:ye,inject:()=>({form:e})},zn))),r("settings.section.icon",()=>t.slots.inject("settings.section.icon",()=>t.slots.register({name:"settings.section.icon",id:Se,order:26,locale:ye},Bn)))}var Z="cubic-bezier(0.16, 1, 0.3, 1)",ke=`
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
  transition: background-color 100ms ease, color 100ms ease, opacity 100ms ease, transform 120ms ${Z};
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
  transition: background-color 100ms ease, color 100ms ease, opacity 100ms ease, transform 120ms ${Z};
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
  animation: dsh-mr-dock-in 180ms ${Z};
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
  transition: background-color 100ms ease, opacity 100ms ease, transform 120ms ${Z};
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
  animation: dsh-mr-toast-in 200ms ${Z};
  transition: opacity 150ms ease, transform 150ms ${Z};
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
  transition: background-color 100ms ease, opacity 100ms ease, transform 120ms ${Z};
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
`;var L=J(require("react"),1);function W(){return L.default.createElement("svg",{viewBox:"0 0 16 16",width:15,height:15,fill:"none","aria-hidden":!0},L.default.createElement("path",{d:"M6 4.2L2.8 7.4L6 10.6",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round",strokeLinejoin:"round"}),L.default.createElement("path",{d:"M3.2 7.4H9.6C11.7 7.4 13.4 9.1 13.4 11.2C13.4 12.1 13.1 12.9 12.6 13.5",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round"}))}function Ot(){return L.default.createElement("svg",{viewBox:"0 0 16 16",width:15,height:15,fill:"none","aria-hidden":!0},L.default.createElement("rect",{x:5.2,y:5.2,width:8.2,height:8.2,rx:1.8,stroke:"currentColor",strokeWidth:1.4}),L.default.createElement("path",{d:"M10.8 5.2V3.8C10.8 2.9 10.1 2.2 9.2 2.2H3.8C2.9 2.2 2.2 2.9 2.2 3.8V9.2C2.2 10.1 2.9 10.8 3.8 10.8H5.2",stroke:"currentColor",strokeWidth:1.4,strokeLinecap:"round"}))}function Te(){return L.default.createElement("svg",{viewBox:"0 0 16 16",width:15,height:15,fill:"none","aria-hidden":!0},L.default.createElement("path",{d:"M3.2 8.4L6.4 11.6L12.8 4.8",stroke:"currentColor",strokeWidth:1.6,strokeLinecap:"round",strokeLinejoin:"round"}))}function _t(){return L.default.createElement("svg",{viewBox:"0 0 16 16",width:16,height:16,fill:"none","aria-hidden":!0},L.default.createElement("circle",{cx:8,cy:8,r:6.2,stroke:"currentColor",strokeWidth:1.5}),L.default.createElement("path",{d:"M8 4.8V8.4",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round"}),L.default.createElement("circle",{cx:8,cy:11,r:.85,fill:"currentColor"}))}function $t(){return L.default.createElement("svg",{viewBox:"0 0 16 16",width:14,height:14,fill:"none","aria-hidden":!0},L.default.createElement("path",{d:"M4.5 4.5L11.5 11.5M11.5 4.5L4.5 11.5",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round"}))}function H(){return L.default.createElement("svg",{viewBox:"0 0 16 16",width:15,height:15,fill:"none","aria-hidden":!0},L.default.createElement("circle",{cx:8,cy:8,r:5.8,stroke:"currentColor",strokeWidth:1.7,strokeOpacity:.25}),L.default.createElement("path",{d:"M8 2.2A5.8 5.8 0 0 1 13.8 8",stroke:"currentColor",strokeWidth:1.7,strokeLinecap:"round"}))}var Ve=`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%23000' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M13.6 7.9c0 2.4-2.5 4.3-5.6 4.3-.8 0-1.5-.1-2.2-.4L3 13.4l.6-2.1C2.5 10.3 2.4 9.1 2.4 7.9c0-2.4 2.5-4.3 5.6-4.3s5.6 1.9 5.6 4.3Z'/%3E%3C/svg%3E")`;var Ie=":not(:has(.bt-title-toggle, .bt-leftcol, .bt-foot-account, [data-bt-layout], [data-bt-motion]))",de=`html${Ie}`,Fn="[data-slot='sidebar'] > div",F=`${de} ${Fn}:has([data-sidebar-scrollport])`,Lt=`${F} > div:has(> [data-sidebar-scrollport])`,U=`${F} [data-sidebar-scrollport] > nav`,Nt=`${F} > div:has(> button[data-sidebar-toggle]):has([data-slot='sidebar.brand.name'])`,qn=`${Nt} > button[data-sidebar-toggle]`,B=`${F} > div:has(> [data-slot='sidebar.session.action'])`,V=`${F} > div > div:has(> [data-slot='sidebar.settings'])`,Ge="[data-slot='sidebar'] [data-sidebar-toggle]",Mt=`html[data-windows-titlebar]${Ie} [data-sidebar-collapsed='true']:not([data-sidebar-drawer])`,jt=`${Mt} > div:has(> [data-slot='sidebar'])`,Wn=`${Mt} > div:has(> div [data-slot='main'])`,ee=`${jt} > [data-slot='sidebar'] > div:not(:has([data-sidebar-scrollport]))`,Ee=`${ee} > div:has(> [data-slot='sidebar.session.action'])`,K=`${Ee} > [data-slot='sidebar.session.action'] > button:first-child`,Je=`${ee} > div:has(> button[data-sidebar-toggle])`,Xe=`${Je} > button[data-sidebar-toggle]`,Re=`${ee} > div:has(> div > nav)`,Q=`${Re} > div > nav`,Ce=`${ee} > div:has(> div > [data-slot='sidebar.settings'])`,Ae=`${Ce} > div:has(> [data-slot='sidebar.settings'])`,Y=`:is(${F}, ${ee}) button.bt-return`,Hn=`${U}, ${Q}`,ue="data-mr-sidebar-snap",Kn=`${U} button[aria-label], ${V} button[aria-haspopup="menu"][aria-label], ${V} button.bt-settings-trigger[aria-label]`,Bt=Hn,Dt=Kn,pe=`
/* Windows caption menu (\u5E94\u7528 / \u7F16\u8F91): the desktop preload positions it with
   --dsh-windows-menu-start (48px expanded, 84px collapsed by the host sidebar).
   The activity bar keeps the caption's left edge free in both states, so pin
   the menu flush left at the rail's icon inset and never shift it on toggle.
   DS Bot mode replaces the activity bar with its own team view and puts its
   sidebar switch (.bt-title-toggle) at the caption's left edge, so there the
   host's own offset must stand: skip the pin whenever DS Bot mode is active. */
html[data-windows-titlebar]${Ie},
html[data-windows-titlebar]${Ie}:has([data-sidebar-collapsed='true']) {
  --dsh-windows-menu-start: 6px !important;
}

/* VS Code-style activity bar: a 46px icon column down the left edge of the
   sidebar. The chat button at its head is the sidebar's existing collapse
   toggle, re-skinned; the global panel navigation follows below it and the
   account/settings launcher sits at its foot. The workspace/session list
   scrolls independently to the right of the column, and the whole column
   survives the sidebar collapsing to its rail. */
${F} {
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

${Lt} {
  position: static;
  container-type: normal;
  /* Offset the content column to make room for the icon column. */
  padding-inline-start: 46px;
}

/* The region's bottom fade goes with the released containing block: anchored to
   the root it would paint its gradient over the account button. The region no
   longer scrolls either, so it has nothing left to fade. */
${Lt} > span[aria-hidden='true'] {
  display: none;
}

/* The scrolling viewport no longer owns the navigation row: the nav is lifted
   into the icon column and the workspace list keeps the full height. Its own
   size/scroll-state containment must go too, or it becomes the navigation's
   containing block in the region's place. */
${de} [data-slot='sidebar'] > div [data-sidebar-scrollport]:has([data-slot='sidebar.workspaces']) {
  grid-template-rows: 8px 0 2px minmax(0, 1fr);
  align-content: stretch;
  container-type: normal;
  overflow-x: clip;
  overflow-y: clip;
}

${U} {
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

${U}::-webkit-scrollbar {
  display: none;
}

${U} > div {
  position: relative;
  flex: none;
  width: 36px;
  margin: 0;
  border-inline: 0;
}

${U} > div > :nth-child(n + 2) {
  display: none;
}

/* Keep the panel glyph at one size in both sidebar states. The host passes 16
   while expanded and 18 while collapsed; without this the icons pop when the
   sidebar toggles even though their boxes do not move. */
${U} button svg {
  width: 18px;
  height: 18px;
}

${U} button {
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

${U} button > span:not(:first-child) {
  display: none;
}

${U} > div:has(button[aria-current='page'])::before {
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
${qn} {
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
${Ge} > svg,
${Ge} > span:not([data-slot]) {
  display: none !important;
}

${Ge}::before {
  content: '';
  width: 18px;
  height: 18px;
  background-color: currentColor;
  -webkit-mask-image: ${Ve};
  mask-image: ${Ve};
  -webkit-mask-position: center;
  mask-position: center;
  -webkit-mask-size: 18px 18px;
  mask-size: 18px 18px;
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
}

/* Foot of the column: the account/settings launcher leaves the sidebar flow and
   anchors to the bottom of the icon column. */
${V} {
  position: absolute;
  z-index: 2;
  bottom: 8px;
  inset-inline-start: 8px;
  width: 40px;
  align-items: center;
}

${V} button[aria-haspopup='menu'] {
  width: 36px;
  height: 36px;
  margin-inline: auto;
  padding: 0;
  justify-content: center;
  gap: 0;
  border-inline: 0;
  background-clip: border-box;
}

${V} button[aria-haspopup='menu'] > span:not(:first-child) {
  display: none;
}

/* Footer actions (DS Bot's "Back to DS Bot") share the foot area with the
   account launcher. Lifting the launcher into the icon column left them in the
   sidebar flow below the full-height workspace region, i.e. off screen. Pin them
   into the column just above the account button, and push the additive session
   actions (import) up one slot to make room. */
${F} > div > div:has(button.bt-return):not(:has([data-slot='sidebar.settings'])) {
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

${F}:has(button.bt-return) > div:has(> [data-slot='sidebar.session.action']) {
  inset-block-end: 92px;
}

/* Brand row and New Session keep clear of the icon column. */
${Nt} {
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

${Y} {
  width: 36px;
  height: 36px;
  min-height: 36px;
  padding: 0;
  border: 0.5px solid transparent;
  border-radius: var(--dsw-radius-md, 12px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
}

${Y}:hover {
  background: var(--dsw-alias-interactive-bg-hover);
}

/* DS Bot's "Back to DS Bot" footer action (rendered only outside DS-Bot mode)
   ships its own pill: 999px radius, tinted fill, label + swap glyph and a
   scale-down press. Reuse the activity-bar icon look above instead: an icon-only
   36px square, the same hover fill, no press transform, and the shared focus
   ring. Its accessible name and title still carry the label. */
${Y} {
  justify-content: center;
  gap: 0;
  font: inherit;
  transition: background-color 0.12s ease;
}

${Y}:active {
  transform: none;
}

${Y}:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}

${Y} > .bt-return-name,
${Y} > .bt-return-swap {
  display: none;
}

${Y} > .bt-mark {
  width: 18px !important;
  height: 18px !important;
}

${B} > [data-slot='sidebar.session.action'] > button:not(:first-child) svg,
${Ee} > [data-slot='sidebar.session.action'] > button:not(:first-child) svg {
  width: 18px;
  height: 18px;
}

${de} [data-slot='sidebar'] [data-sidebar-scrollport] > div:has(> [data-slot='sidebar.workspaces']) {
  height: 100%;
  min-height: 0;
}

${de} [data-slot='sidebar'] [data-sidebar-scrollport] > div > [data-slot='sidebar.workspaces'] > * {
  flex: 1 1 0%;
  height: 100%;
  max-height: 100%;
  min-height: 0;
}

${de} [data-slot='sidebar'] [data-sidebar-scrollport] [data-slot='sidebar.workspaces'] [data-sidebar-list-area] {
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
${jt} {
  box-sizing: border-box;
  width: 56px;
  overflow: visible;
  background: var(--dsw-specific-sidebar-fill);
  border-inline-end: 0.5px solid var(--dsw-alias-border-l3);
}

${Wn} {
  margin-inline-start: 56px;
}

${ee} {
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
${Je} {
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

${Xe} {
  position: static;
  flex: none;
  width: 36px;
  height: 36px;
  margin: 0;
  border-radius: var(--dsw-radius-md, 12px);
  color: var(--dsw-alias-label-primary);
}

${Xe}::before {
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
${K} {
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
${K} svg {
  width: 18px;
  height: 18px;
}

${K}:hover {
  background-color: var(--dsw-alias-interactive-bg-hover);
}

${K}:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}

/* The host keeps the bar's label layout in the rail: a 100cqw content row with
   a 6px gap before the zero-width label, plus a shortcut hint that appears on
   hover. Both push the glyph off-centre. Centre the glyph alone, as
   .panelGlyph does, and keep the hint and label out of the 36px box. */
${K} > span {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  min-width: 0;
  overflow: visible;
  mask-image: none;
}

${K} > span > span {
  width: auto;
  gap: 0;
  justify-content: center;
}

${K} > span > span > span,
${K} > span + span {
  display: none;
}

${Ee} {
  order: 2;
  flex: none;
  align-items: center;
  box-sizing: border-box;
  width: 56px;
  margin: 0 0 52px;
}

${ee}:has(button.bt-return) > div:has(> [data-slot='sidebar.session.action']) {
  margin-bottom: 92px;
}

/* The workspace region stays hidden by the host's collapsed layout. Its top
   edge clears the chat toggle and the New Session slot above, so the panel
   navigation starts at the same y=128 as it does in the expanded column. */
${Re} {
  order: 1;
  position: static;
  flex: 1 1 auto;
  min-height: 0;
  margin-top: 44px;
}

${Re} > div {
  flex: 1 1 auto;
  min-height: 0;
}

${Re} > span[aria-hidden='true'] {
  display: none;
}

${Q} {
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

${Q}::-webkit-scrollbar {
  display: none;
}

${Q} > div {
  position: relative;
  flex: none;
  width: 36px;
  margin: 0;
  border-inline: 0;
}

${Q} button {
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

${Q} > div:has(button[aria-current='page'])::before {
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
${Ce} {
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

${Ae} {
  display: flex;
  justify-content: center;
  width: 36px;
}

/* Host SettingsRoot sets different vertical margins on .triggerRow in wide
   (4px 0) vs collapsed rail (8px 0 10px), shifting the account button by 6px
   on toggle and crowding it against the 52px import action while collapsed.
   Pin both states to 4px 0 so the 36x36 account button stays fixed at
   bottom: 12px with a uniform 4px gap below the import action. */
${V} > [data-slot='sidebar.settings'] > div,
${Ae} > [data-slot='sidebar.settings'] > div {
  margin: 4px 0;
}

/* When AccountMenu is unavailable in Classic Agent mode, DS Bot's SettingsShell
   renders button.bt-settings-trigger inside .bt-settings-row; match the 36x36
   activity-bar icon square in both wide and rail states. */
${V} button.bt-settings-trigger,
${Ae} button.bt-settings-trigger {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  margin-inline: auto;
  padding: 0;
  gap: 0;
}

${V} button.bt-settings-trigger > .bt-settings-trigger-label,
${Ae} button.bt-settings-trigger > .bt-settings-trigger-label {
  display: none;
}

/* The host fades and slides the collapsed rail's controls in (.railIn:
   opacity 0 plus a 49px translation). The activity bar now occupies the same
   coordinates in both states, so that entry animation reads as the navigation
   blinking out and back in. Keep the controls visually stable and let only the
   column track animate. */
${U},
${Q},
${Je},
${Xe},
${Ee} > [data-slot='sidebar.session.action'] > *,
${Ce},
${Ce} * {
  animation: none !important;
}

/* The centre column is drawn above the sidebar while the frame's grid track
   animates from 0 to the expanded width. Before the track passes 56px, that
   white window edge therefore covers the rail instead of being covered by it.
   The sidebar toggle is a discrete state swap: suppress only the track and root
   width transitions for that commit, so the rail and the centre change place
   atomically. Other frame transitions (right panel, fold, viewport) keep their
   animation. */
html[data-windows-titlebar][${ue}] [data-animating] {
  transition: none !important;
}

html[data-windows-titlebar][${ue}] [data-slot='sidebar'] > div {
  transition: none !important;
}
`;var C=J(require("react"),1),Vt=require("react");var _=J(require("react"),1),Ut=require("react-dom");function Yn({label:t,position:e,id:s}){let n=(0,_.useRef)(null),[r,a]=(0,_.useState)({left:0,top:0,visibility:"hidden"});return(0,_.useLayoutEffect)(()=>{if(e===null||n.current===null||typeof window>"u")return;let o=n.current.getBoundingClientRect(),l=8,i=o.width/2,c=Math.max(l+i,Math.min(e.left,window.innerWidth-l-i)),u=e.side==="bottom",b=e.bottom+8+o.height<=window.innerHeight-l,y=e.top-8-o.height>=l,h=u&&b||!y;a({left:c,top:h?e.bottom+8:e.top-8,transform:h?"translate(-50%, 0)":"translate(-50%, -100%)",visibility:"visible"})},[t,e]),e===null||!t||typeof document>"u"||!document.body?null:(0,Ut.createPortal)(_.default.createElement("div",{ref:n,id:s,role:"tooltip",className:"dsh-mr-tooltip",style:r},t),document.body)}function he({className:t,label:e,side:s="bottom",disabled:n=!1,busy:r=!1,onClick:a,children:o,"data-recall-trigger":l}){let[i,c]=(0,_.useState)(null),u=(0,_.useId)(),b=(0,_.useCallback)(h=>{if(typeof h?.currentTarget?.getBoundingClientRect!="function")return;let p=h.currentTarget.getBoundingClientRect();c({left:p.left+p.width/2,top:p.top,bottom:p.bottom,side:s})},[s]),y=(0,_.useCallback)(()=>{c(null)},[]);return(0,_.useEffect)(()=>{if(i===null||typeof window>"u")return;let h=()=>{c(null)},p=S=>{S.key==="Escape"&&c(null)};return window.addEventListener("scroll",h,!0),window.addEventListener("resize",h),window.addEventListener("keydown",p),()=>{window.removeEventListener("scroll",h,!0),window.removeEventListener("resize",h),window.removeEventListener("keydown",p)}},[i]),_.default.createElement(_.default.Fragment,null,_.default.createElement("button",{type:"button",className:t,"aria-label":e,"aria-describedby":i===null?void 0:u,"aria-disabled":n||void 0,"aria-busy":r||void 0,"data-recall-trigger":l,onClick:n?void 0:h=>{c(null),a?.(h)},onMouseEnter:b,onMouseLeave:y,onFocus:b,onBlur:y},o),_.default.createElement(Yn,{label:e,position:i,id:u}))}var Oe=require("react");function zt(t){return String(t).padStart(2,"0")}function Pt(t,e,s=Date.now()){if(typeof t!="number"||!Number.isFinite(t))return"";let n=new Date(t),r=new Date(s),a=`${zt(n.getHours())}:${zt(n.getMinutes())}`;if(n.getFullYear()===r.getFullYear()&&n.getMonth()===r.getMonth()&&n.getDate()===r.getDate())return a;let o={y:n.getFullYear(),m:n.getMonth()+1,d:n.getDate()};return`${n.getFullYear()===r.getFullYear()?e("clock.md",o):e("clock.ymd",o)} ${a}`}function Ft(){let[t,e]=(0,Oe.useState)(()=>{let s=new Date;return s.setHours(0,0,0,0),s.getTime()});return(0,Oe.useEffect)(()=>{let s=new Date;s.setHours(24,0,0,0);let n=Math.max(s.getTime()-Date.now(),1e3),r=setTimeout(()=>{let a=new Date;a.setHours(0,0,0,0),e(a.getTime())},n);return()=>{clearTimeout(r)}},[t]),t}var qt=Object.freeze({}),Wt=Object.freeze([]),se=()=>!0,Ht=()=>!1,Kt=()=>!0;function _e(t){let e=Array.isArray(t)?t:[],s=[],n=[],r=[];for(let a of e){if(!a||typeof a!="object"){r.push(a);continue}a.type==="text"&&typeof a.text=="string"?s.push(a.text):a.type==="image"&&a.attachment!==void 0?n.push({type:"image",image:{attachment:a.attachment}}):a.type==="file"&&a.attachment!==void 0?n.push({type:"file",file:a.attachment}):r.push(a)}return{text:s.join(""),attachments:n,extraBlocks:r}}function Yt(t){if(t.defaultPrevented||t.isComposing)return!0;let s=(typeof document<"u"?document.activeElement:null)||t.target;if(!s||typeof s!="object")return!1;if(s.isContentEditable)return!0;let n=typeof s.tagName=="string"?s.tagName.toUpperCase():"";return!!(n==="INPUT"||n==="TEXTAREA"||n==="SELECT"||typeof s.closest=="function"&&s.closest('[contenteditable="true"], [contenteditable=""], [role="dialog"], [role="menu"], [role="listbox"]'))}var me=(0,C.memo)(function({sessionId:e,node:s,renderFactorySlot:n,loadImage:r,renderSlotChain:a,ownsBeforeSlot:o=!1,useSession:l,useChat:i,useAccess:c,recallStore:u,onRecallMessage:b,t:y}){let h=s.data,p=(0,C.useMemo)(()=>_e(h.content),[h.content]),S=(0,C.useMemo)(()=>({text:p.text,attachments:p.attachments,extraBlocks:p.extraBlocks,...h.referenceLabels===void 0?{}:{referenceLabels:h.referenceLabels}}),[p,h.referenceLabels]),g=(0,C.useMemo)(()=>({...qt,...h.referenceLabels===void 0?{}:{sessionLabels:h.referenceLabels},...h.skillNames===void 0?{}:{skillNames:h.skillNames}}),[h.referenceLabels,h.skillNames]),A=l(P=>P.subagent),I=l(P=>P.removed),E=typeof c=="function"?c:se,d=E("session/fork"),T=E("session/prompt"),k=(typeof i=="function"?i:Kt)(P=>{let Le=P?.order,it=P?.nodes;if(!Array.isArray(Le)||!it)return!0;for(let Ne=Le.length-1;Ne>=0;Ne-=1){let ae=it.get(Le[Ne]);if(ae&&(ae.kind==="user"||ae.kind==="steering")&&ae.data?.source?.kind==="user")return ae.data.seq===h.seq}return!0}),v=h.source?.kind==="user"&&Number.isSafeInteger(h.seq)&&A===null&&!I&&d!==!1&&T!==!1,m=(0,Vt.useSyncExternalStore)(P=>u.subscribe(P),()=>u.getSnapshot()),$=`seq:${h.seq}`,N=m.busySessionId===e&&m.busyTargetKey===$,z=m.busySessionId!==null||m.undoing,[G,fe]=(0,C.useState)(!1),q=(0,C.useRef)(null);(0,C.useEffect)(()=>()=>{q.current!==null&&clearTimeout(q.current)},[]);let $e=(0,C.useCallback)(()=>{let P=S.text;typeof navigator>"u"||typeof navigator.clipboard?.writeText!="function"||Promise.resolve(navigator.clipboard.writeText(P)).then(()=>{fe(!0),q.current!==null&&clearTimeout(q.current),q.current=setTimeout(()=>{fe(!1)},1600)},()=>{})},[S.text]),re=Ft(),X=Pt(h.time,y,re),Zt=N?y("recalling"):z?y("error.busy"):s.kind==="steering"?y(k?"recall.steeringTooltip":"recall.steeringTooltipWithLater"):y(k?"recall.tooltip":"recall.tooltipWithLater");return C.default.createElement("div",{className:"dsh-mr-user-row","data-chat-steering-batch":s.kind==="steering"&&h.batchStart===!0?"start":void 0},o&&typeof a=="function"?a("conversation.chat.user.before",{source:h.source,kind:s.kind},{fallback:null}):null,n("conversation.chat.user.content",{content:S,loadImage:r,facts:g,interactive:!0}),C.default.createElement("div",{className:"dsh-mr-actions","data-busy":N?"true":void 0},X!==""?C.default.createElement("span",{className:"dsh-mr-time"},X):null,C.default.createElement(he,{className:"dsh-mr-action",label:y(G?"copied":"copy"),side:"bottom",onClick:$e},C.default.createElement(G?Te:Ot)),v?C.default.createElement(he,{className:"dsh-mr-action",label:Zt,side:"bottom",disabled:z,busy:N,"data-recall-trigger":"message",onClick:()=>{b(e,h.seq)}},N?C.default.createElement("span",{className:"dsh-mr-spinner"},C.default.createElement(H)):C.default.createElement(W)):null))});var M=J(require("react"),1),Gt=require("react");var Vn=Object.freeze({collapseWhitespace:!0,trimWhitespace:!0});function Ze({sessionId:t,renderFactorySlot:e,useSession:s,useProjection:n,useAccess:r,recallStore:a,onRecallPending:o,t:l}){let i=n("inbox"),c=s(g=>g.subagent),u=s(g=>g.removed),y=(typeof r=="function"?r:se)("session/prompt"),h=(0,M.useMemo)(()=>{let g=i?.["next-step"];return!Array.isArray(g)||g.length===0?Wt:g.filter(A=>A?.source?.kind==="user")},[i]),p=(0,Gt.useSyncExternalStore)(g=>a.subscribe(g),()=>a.getSnapshot());if(c!==null||u||y===!1||h.length===0)return null;let S=p.busySessionId!==null||p.undoing;return M.default.createElement("div",{className:"dsh-mr-dock","data-message-recall-pending-dock":""},M.default.createElement("div",{className:"dsh-mr-dock-panel"},M.default.createElement("ul",{className:"dsh-mr-dock-list","aria-label":l("pending.count",{n:h.length})},h.map(g=>{let A=_e(g.content),I=A.text.replace(/\s+/g," ").trim(),E=A.attachments.length,d=E===1?l("pending.withAttachmentsOne"):E>1?l("pending.withAttachments",{n:E}):"",T=E<=1?l("pending.attachmentOnlyOne"):l("pending.attachmentOnly",{n:E}),w=I!==""?`${I}${d}`:T,k=I!==""&&typeof e=="function"?M.default.createElement(M.default.Fragment,null,e("conversation.user.text",{text:A.text,facts:Vn,interactive:!1,ellipsis:!0}),d!==""?M.default.createElement("span",null,d):null):w,O=`item:${g.id}`,v=p.busySessionId===t&&p.busyTargetKey===O;return M.default.createElement("li",{key:g.id,className:"dsh-mr-dock-row"},M.default.createElement("span",{className:"dsh-mr-dock-badge"},l("pending.label")),M.default.createElement("span",{className:"dsh-mr-dock-preview",title:w},k),M.default.createElement("button",{type:"button",className:"dsh-mr-dock-btn","aria-disabled":S||void 0,"aria-busy":v||void 0,"aria-label":`${l("pending.recall")}: ${w}`,"data-recall-trigger":"pending-steering",onClick:S?void 0:()=>{o(t,String(g.id))}},v?M.default.createElement("span",{className:"dsh-mr-spinner"},M.default.createElement(H)):M.default.createElement(W),M.default.createElement("span",null,l(v?"recalling":"pending.recall"))))}))))}var te=J(require("react"),1),Xt=require("react");function Qe({sessionId:t,useSession:e,useProjection:s,useChat:n,useAccess:r,recallStore:a,onRecallLatest:o,t:l}){let i=e(w=>w.subagent),c=e(w=>w.removed),u=s("inbox"),b=typeof r=="function"?r:se,y=b("session/fork"),h=b("session/prompt"),S=(typeof n=="function"?n:Ht)(w=>{let k=w?.order,O=w?.nodes;if(!Array.isArray(k)||!O)return!1;for(let v=k.length-1;v>=0;v-=1){let m=O.get(k[v]);if(m&&(m.kind==="user"||m.kind==="steering")&&m.data?.source?.kind==="user")return!0}return!1}),g=(0,te.useMemo)(()=>{let w=u?.["next-step"],k=u?.["next-turn"];return Array.isArray(w)&&w.some(O=>O?.source?.kind==="user")||Array.isArray(k)&&k.some(O=>O?.source?.kind==="user")},[u]),A=(0,Xt.useSyncExternalStore)(w=>a.subscribe(w),()=>a.getSnapshot());if(!(i===null&&!c&&y!==!1&&h!==!1&&(S||g)))return null;let E=A.busySessionId===t&&A.busyTargetKey==="latest",d=A.busySessionId!==null||A.undoing,T=l(E?"recalling":d?"error.busy":g?"header.recallPending":"header.recallLast");return te.default.createElement(he,{className:"dsh-mr-header-btn",label:T,side:"bottom",disabled:d,busy:E,"data-recall-trigger":"header-latest",onClick:()=>{o(t)}},E?te.default.createElement("span",{className:"dsh-mr-spinner"},te.default.createElement(H)):te.default.createElement(W))}var R=J(require("react"),1),Jt=require("react");function et(t,e){if(t.kind==="error")return{title:e(t.errorKey||"error.failed"),subtitle:"",warning:""};if(t.kind==="restored")return{title:e("toast.restored"),subtitle:"",warning:""};let s,n=Math.max(0,(t.removedMessageCount??1)-1);t.kind==="pending-recalled"?s=e("toast.pendingRecalled"):n===1?s=e("toast.recalledMultipleOne"):n>1?s=e("toast.recalledMultiple",{n}):s=e("toast.recalledSingle");let r=[];t.draftStatus==="filled"?r.push(e("toast.backfilled")):t.draftStatus==="preserved"&&r.push(e("toast.draftPreserved"));let a=t.attachmentCount??0;a===1?r.push(e("toast.attachmentsNoteOne")):a>1&&r.push(e("toast.attachmentsNote",{n:a}));let o=t.lostDraftAttachmentCount??0;return o===1?r.push(e("toast.lostDraftAttachmentsOne")):o>1&&r.push(e("toast.lostDraftAttachments",{n:o})),t.archiveWarning&&r.push(e("toast.archiveWarning")),{title:s,subtitle:r.join(" \xB7 "),warning:t.hadToolCalls?e("toast.toolsWarning"):""}}function tt({recallStore:t,onUndo:e,onReplaceDraft:s,onDismiss:n,t:r}){let a=(0,Jt.useSyncExternalStore)(I=>t.subscribe(I),()=>t.getSnapshot()),{toast:o,undoing:l}=a,[i,c]=(0,R.useState)(!1),u=o?.id??null,b=o?.durationMs??2e3;if((0,R.useEffect)(()=>{c(!1)},[u]),(0,R.useEffect)(()=>{if(u===null||i||l)return;let I=setTimeout(()=>{n()},b);return()=>{clearTimeout(I)}},[u,b,i,l,n]),(0,R.useEffect)(()=>{if(u===null||l||typeof window>"u")return;let I=E=>{E.key==="Escape"&&(Yt(E)||n())};return window.addEventListener("keydown",I),()=>{window.removeEventListener("keydown",I)}},[u,l,n]),!o)return null;let{title:y,subtitle:h,warning:p}=et(o,r),S=o.tone??"success",g=o.draftStatus==="preserved"&&(!!o.pendingDraftText||Array.isArray(o.pendingAttachments)&&o.pendingAttachments.length>0),A=!!o.canUndo;return R.default.createElement("div",{className:"dsh-mr-overlay","data-message-recall-overlay":""},R.default.createElement("div",{className:"dsh-mr-toast","data-tone":S,"data-paused":i||l?"true":void 0,role:S==="error"?"alert":"status","aria-live":S==="error"?"assertive":"polite","aria-atomic":!0,onMouseEnter:()=>{c(!0)},onMouseLeave:()=>{c(!1)},onFocusCapture:()=>{c(!0)},onBlurCapture:I=>{I.currentTarget.contains(I.relatedTarget)||c(!1)}},R.default.createElement("span",{className:"dsh-mr-toast-icon","aria-hidden":!0},R.default.createElement(S==="success"?Te:_t)),R.default.createElement("div",{className:"dsh-mr-toast-body"},R.default.createElement("span",{className:"dsh-mr-toast-title"},y),h!==""?R.default.createElement("span",{className:"dsh-mr-toast-sub"},h):null,p!==""?R.default.createElement("span",{className:"dsh-mr-toast-warn"},p):null),R.default.createElement("div",{className:"dsh-mr-toast-actions"},g?R.default.createElement("button",{type:"button",className:"dsh-mr-toast-btn",disabled:l,onClick:s},r("toast.replaceDraft")):null,A?R.default.createElement("button",{type:"button",className:"dsh-mr-toast-btn","data-primary":"true",disabled:l,onClick:()=>{e()}},l?R.default.createElement("span",{className:"dsh-mr-spinner"},R.default.createElement(H)):R.default.createElement(W),R.default.createElement("span",null,r(l?"toast.undoing":"toast.undo"))):null,R.default.createElement("button",{type:"button",className:"dsh-mr-toast-close","aria-label":r("toast.close"),disabled:l,onClick:n},R.default.createElement($t))),R.default.createElement("span",{className:"dsh-mr-toast-progress","aria-hidden":!0,style:{animationDuration:`${b}ms`}})))}function nt(){if(typeof document>"u"||typeof MutationObserver!="function"||!document.body)return()=>{};let t=document.documentElement,e=null,s=()=>{e!==null&&(clearTimeout(e),e=null),t.removeAttribute(ue)},n=new MutationObserver(r=>{r.some(a=>a.type==="attributes"&&a.attributeName==="data-sidebar-collapsed")&&(t.setAttribute(ue,""),e!==null&&clearTimeout(e),e=setTimeout(s,250))});return n.observe(document.body,{attributes:!0,subtree:!0,attributeFilter:["data-sidebar-collapsed"]}),()=>{n.disconnect(),s()}}function st(){if(typeof window>"u"||typeof window.addEventListener!="function")return()=>{};let t=e=>{if(e.defaultPrevented||e.ctrlKey)return;let s=Number(e.deltaX??0),n=Number(e.deltaY??0);if(n===0||Math.abs(s)>Math.abs(n))return;let r=e.target,a=r&&typeof r=="object"?typeof r.closest=="function"?r:r.parentElement:null;if(!a||typeof a.closest!="function")return;let o=a.closest(Bt);if(!o)return;let l=(o.scrollHeight??0)-(o.clientHeight??0);if(l<1)return;let i=o.scrollTop??0,c=n>0&&i<l-.5,u=n<0&&i>.5;(c||u)&&e.stopPropagation()};return window.addEventListener("wheel",t,{capture:!0,passive:!0}),()=>{window.removeEventListener("wheel",t,{capture:!0})}}function rt(){if(typeof document>"u"||typeof document.addEventListener!="function")return()=>{};let t=new Set,e=s=>{let n=s.target,r=n&&typeof n=="object"?typeof n.closest=="function"?n:n.parentElement:null;if(!r||typeof r.closest!="function")return;let a=r.closest(Dt);if(!a)return;let o=a.getAttribute("aria-label");!o||a.getAttribute("title")===o||(a.setAttribute("title",o),t.add(a))};return document.addEventListener("pointerover",e,!0),document.addEventListener("focusin",e,!0),()=>{document.removeEventListener("pointerover",e,!0),document.removeEventListener("focusin",e,!0);for(let s of t)s.removeAttribute("title");t.clear()}}var Gn=6;function at(){if(typeof document>"u"||typeof document.addEventListener!="function"||typeof MutationObserver!="function")return()=>{};let t=null,e=null,s=()=>{if(!t||!t.isConnected)return;let o=t.getAttribute("aria-label");if(!o)return;let l=t.getBoundingClientRect();for(let i of document.body.querySelectorAll("[data-side]")){if(i===t||i.contains(t)||(i.textContent?.trim()??"")!==o.trim())continue;let c=i.offsetWidth,u=i.offsetHeight,b=12,y=Math.max(b,window.innerWidth-c-b),h=Math.min(Math.max(b,l.left),y),p=Math.max(b,l.top-Gn),S=`${h}px`,g=`${p}px`;i.style.left!==S&&(i.style.left=S),i.style.top!==g&&(i.style.top=g),i.style.transform!=="none"&&(i.style.transform="none")}},n=()=>{e?.disconnect(),e=null,t=null},r=o=>{let l=o.target,i=l&&typeof l=="object"&&typeof l.closest=="function"?l:l?.parentElement;if(!i||typeof i.closest!="function")return;let c=i.closest("[data-slot='sidebar'] [data-slot='sidebar.session.action'] button[aria-label]");!c||c===t||(n(),t=c,e=new MutationObserver(s),e.observe(document.body,{childList:!0,subtree:!0,attributes:!0,attributeFilter:["style","data-side"]}),s())},a=o=>{if(!t)return;let l=o.relatedTarget;l&&typeof l=="object"&&t.contains(l)||n()};return document.addEventListener("pointerover",r,!0),document.addEventListener("focusin",r,!0),document.addEventListener("pointerout",a,!0),document.addEventListener("focusout",a,!0),()=>{document.removeEventListener("pointerover",r,!0),document.removeEventListener("focusin",r,!0),document.removeEventListener("pointerout",a,!0),document.removeEventListener("focusout",a,!0),n()}}var Xn="data-dsh-message-recall-styles",Jn=`${ke}${pe}`;function ot(){if(typeof document>"u"||!document.head)return()=>{};let t=document.createElement("style");return t.setAttribute(Xn,""),t.textContent=Jn,document.head.appendChild(t),()=>{t.remove()}}var ne="chat-toolbox",Zn=15e3,Qn="data-dsh-chat-toolbox-activity-bar";function es(t,e){let s=!1,n=null,r=null,a=async()=>{if(s)return;let o=n??!0;try{let l=await t.uiOptions({},void 0);l?.ok===!0&&(o=l.value?.sidebarActivityBar!==!1)}catch{}o!==n&&(n=o,e(o)),s||(r=setTimeout(a,Zn))};return a(),()=>{s=!0,r!==null&&clearTimeout(r)}}var ts=["remote","slots","locale","sessions","workspaces","uiWorkspace","conversation"];async function ns(t){let e=await t.remote.$mount(yt),s=t.inject(["remote.chatToolbox","slots","locale","sessions","workspaces","uiWorkspace","conversation"],n=>{n.effect(()=>n.locale.register(ne,{zh:{...Ue,...Et},en:{...ze,...Rt}}),"chat-toolbox: dictionaries"),n.effect(()=>ot(),"chat-toolbox: stylesheet");let r=[],a=i=>{for(let u of r.splice(0))try{u()}catch{}if(!i||typeof document>"u"||!document.head)return;r=[nt(),st(),rt(),at()];let c=document.createElement("style");c.setAttribute(Qn,""),c.textContent=pe,document.head.appendChild(c),r.push(()=>{c.remove()})};n.effect(()=>es({uiOptions:(i,c)=>n.remote.chatToolbox.uiOptions(i,c)},a),"chat-toolbox: ui options tracker"),n.effect(()=>()=>{for(let i of r.splice(0))try{i()}catch{}},"chat-toolbox: activity bar disposal");let o=Tt({remote:{recall:(i,c)=>n.remote.chatToolbox.recall(i,c),finalizeArchive:(i,c)=>n.remote.chatToolbox.finalizeArchive(i,c),undoRecall:(i,c)=>n.remote.chatToolbox.undoRecall(i,c),archiveChild:(i,c)=>n.remote.chatToolbox.archiveChild(i,c)},sessions:n.sessions,workspaces:n.workspaces,uiWorkspace:n.uiWorkspace,conversation:n.conversation});n.effect(()=>()=>{o.dispose()},"chat-toolbox: controller lifecycle"),n.inject(["configForms"],i=>{try{let c=i.configForms.get("chat-toolbox");c&&It(n,c)}catch(c){console.warn(`chat-toolbox: settings page unavailable: ${c?.message??c}`)}});let l={recallStore:o.store,onRecallMessage:o.recallMessage,onRecallPending:o.recallPending,onRecallLatest:o.recallLatest,onUndo:o.undoRecall,onReplaceDraft:o.replaceDraftFromToast,onDismiss:o.dismissToast};n.slots.inject("conversation.chat.node",()=>{let i=[];try{i.push(n.slots.register({name:"conversation.chat.node",key:"user",priority:-10,locale:ne,children:{"conversation.chat.user.before":{kind:"chain",scope:"session"}},inject:()=>({...l,ownsBeforeSlot:!0})},me))}catch{i.push(n.slots.register({name:"conversation.chat.node",key:"user",priority:-10,locale:ne,inject:()=>({...l,ownsBeforeSlot:!1,renderSlotChain:()=>null})},me))}return i.push(n.slots.register({name:"conversation.chat.node",key:"steering",priority:-10,locale:ne,inject:()=>({...l,ownsBeforeSlot:!1,renderSlotChain:()=>null})},me)),()=>{for(let c=i.length-1;c>=0;c-=1)i[c]()}}),n.slots.inject("conversation.input.dock",()=>n.slots.register({name:"conversation.input.dock",id:"chat-toolbox-pending-steering",order:15,locale:ne,inject:()=>l},Ze)),n.slots.inject("conversation.session.header.utilities",()=>n.slots.register({name:"conversation.session.header.utilities",id:"chat-toolbox-latest",order:40,locale:ne,inject:()=>l},Qe)),n.slots.inject("shell.overlay",()=>n.slots.register({name:"shell.overlay",id:"chat-toolbox-toast",order:20,locale:ne,inject:()=>l},tt))});try{await s}catch(n){throw await s.dispose(),await e(),n}return async()=>{await s.dispose(),await e()}}

return module.exports;}});
