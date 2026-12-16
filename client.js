window.__ModuleLoader__.load({id:'dsh-chat-toolbox',factory:require=>{var module={exports:{}};var exports=module.exports;/*!
 * Built-in legacy / intent-first / WorkBuddy prompt rules:
 * https://github.com/huaguoxingkong/dsh-prompt-rewriter
 * Copyright (c) 2026 dsh-prompt-rewriter contributors
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
var hf=Object.create;var es=Object.defineProperty;var ff=Object.getOwnPropertyDescriptor;var mf=Object.getOwnPropertyNames;var gf=Object.getPrototypeOf,bf=Object.prototype.hasOwnProperty;var xf=(e,t)=>{for(var r in t)es(e,r,{get:t[r],enumerable:!0})},Nc=(e,t,r,o)=>{if(t&&typeof t=="object"||typeof t=="function")for(let n of mf(t))!bf.call(e,n)&&n!==r&&es(e,n,{get:()=>t[n],enumerable:!(o=ff(t,n))||o.enumerable});return e};var ue=(e,t,r)=>(r=e!=null?hf(gf(e)):{},Nc(t||!e||!e.__esModule?es(r,"default",{value:e,enumerable:!0}):r,e)),yf=e=>Nc(es({},"__esModule",{value:!0}),e);var Py={};xf(Py,{CHAT_ZH_BREAKER_MS:()=>pc,CHAT_ZH_DEFAULTS:()=>kr,CHAT_ZH_MAX_ATTEMPTS:()=>uc,CHAT_ZH_MAX_TEXT:()=>lc,CHAT_ZH_RETRY_DELAYS:()=>dc,CHAT_ZH_SETTINGS_KEYS:()=>yp,CHAT_ZH_STYLES:()=>_a,ChatZhSection:()=>Gs,ChatZhToggleButton:()=>Kl,DOCKED_VALUE:()=>_o,DOCK_COUNT_VAR:()=>Pn,DOCK_HOST_ATTR:()=>Ut,DOCK_MENU_KIND:()=>Po,DOCK_MENU_LABEL_CLASS:()=>fa,DOCK_MENU_PIN_ATTR:()=>dr,DOCK_MENU_ROW_ATTR:()=>cr,DOCK_MENU_STYLES:()=>Ml,DOCK_STATE_ATTR:()=>wt,FOOTER_SLOT:()=>vr,HeaderQuickRecallButton:()=>Zl,MENU_VALUE:()=>Jr,MESSAGE_RECALL_STYLES:()=>na,PANEL_MENU_ATTR:()=>_n,PANEL_MENU_KIND:()=>yl,PANEL_MENU_STYLES:()=>vl,PANEL_PINS_FIELD:()=>ua,PANEL_UNPIN_ICON_KEY:()=>Ln,PERSISTENT_DOCK_ID:()=>li,PERSISTENT_DOCK_ORDER:()=>ci,PanelUnpinIcon:()=>Sl,PendingSteeringDock:()=>ql,PersistentStatusDock:()=>ui,RecallToastOverlay:()=>Vl,RecallableUserNodeView:()=>Wo,SIDEBAR_ACTIVITY_BAR_STYLES:()=>Wl,SLASH_ZH_DEFAULTS:()=>Cn,STATUS_COUNT_VAR:()=>Qr,STATUS_DOCK_ATTR:()=>rt,UNGROUPED_VIEW:()=>we,UPDATE_ACTIVE_ATTR:()=>Xr,UPDATE_ICON_ATTR:()=>Ol,WORKSPACE_CURRENT_ICON_KEY:()=>qn,WORKSPACE_MENU_ICON_KEY:()=>Go,WORKSPACE_MENU_ID:()=>sc,WORKSPACE_MENU_KIND:()=>zn,WorkspaceSwitcherIcon:()=>Vo,ZH_LINE_ATTR:()=>Zn,ZH_LINE_CLASS:()=>fc,addChatZhRefreshHook:()=>zs,apply:()=>Dy,buildToastCopy:()=>Gl,chatZhConfigOf:()=>ll,chatZhSettingsEn:()=>Fi,chatZhSettingsZh:()=>Di,classifyChatText:()=>Kh,classifySpans:()=>Yo,createChatZhQueue:()=>Ba,createChatZhRenderer:()=>Ha,createUiOptionsTracker:()=>tf,createWorkspaceSwitcher:()=>La,desktopUpdateCopy:()=>Pl,desktopUpdateFaceOf:()=>Dl,dockButtonOf:()=>$o,dockLabelOf:()=>pa,dockRowAlignment:()=>Fl,dockVisible:()=>ha,en:()=>Ds,footerOccupantOf:()=>Ll,getChatZhLive:()=>Bt,getSlashLive:()=>ar,inject:()=>Iy,isBuiltinCommand:()=>Ur,lookupChatZh:()=>Us,mergeChatZhDict:()=>nl,mergeSlashDict:()=>zr,mountActivityBarTitles:()=>nc,mountChatZhGuard:()=>xc,mountFootActionTooltipPlacement:()=>oc,mountPanelContextMenu:()=>Tl,mountPanelPins:()=>Al,mountPinnedNavWheelGuard:()=>rc,mountSidebarEntryDock:()=>ma,mountSidebarSnapGuard:()=>tc,mountSlashZhGuard:()=>Da,mountStylesheet:()=>ic,navigationTarget:()=>Aa,nextChatZhState:()=>Zs,nextWorkspaceId:()=>Ta,normalizeChatZhTarget:()=>Ks,normalizeUiOptions:()=>vc,panelMenuTargetOf:()=>la,panelPinList:()=>Yr,panelRowOf:()=>Dn,readPanelPins:()=>Rr,recentSessionForWorkspace:()=>Jl,recentUngroupedSession:()=>Ql,reconcileWorkspaceView:()=>Ca,registerPanelMenuIcons:()=>El,remoteValueOf:()=>Ft,rowVisibleForView:()=>Ra,searchResultOwner:()=>Fh,setChatZhConfigWriter:()=>Ws,setChatZhLive:()=>Er,setSlashLive:()=>Wr,setUpdatePresentationActive:()=>$l,settingsStatusButtons:()=>_l,skipReason:()=>cc,splitChatSegments:()=>$a,stripErrorPrefix:()=>Fa,subscribeChatZh:()=>Rn,translateDescription:()=>Eo,translationErrorCode:()=>hc,uiOptionsAnswerOf:()=>ef,unpinControlOf:()=>Vr,wheelDirection:()=>ac,workspaceOrder:()=>qo,writeChatZhConfig:()=>qs,writePanelPins:()=>Lo,zh:()=>_s});module.exports=yf(Py);var qe=require("zod");function Oc(e,t){return new Za(e,t)}var Za=class{constructor(t,r){this.spec=t,this.zod=r}get package(){return this.spec.package}get descriptors(){return this.resolve().descriptors}get methods(){return this.resolve().methods}resolve(){if(this.index!==void 0)return this.index;let t=this.zod,r=[],o=Object.create(null);for(let[n,s]of Object.entries(this.spec.methods)){let i=n.indexOf("/"),l=n.slice(0,i),a=n.slice(i+1),c=s.parameters.map(d=>({...d,wire:d.wire??d.name})),p={...s,id:`${this.spec.package}#${n}`,namespace:l,method:a,parameters:c,result:s.result.description===void 0?s.result:new Ga(s.result)};if(s.invocation.kind==="direct"){let d=[],u=Object.assign(p,{input(f){let h=f?.strict===!0;return d[h?1:0]??=new Ka(c,h,t)},invoke(f,h,g){let b=c.map(E=>h[E.wire]);s.cancellation!==void 0&&b.push(g);let m=Reflect.get(f,l);return Reflect.get(m,a).apply(m,b)}});o[n]=u}r.push(p)}return this.index={descriptors:r,methods:o}}};function Ic(e){return e.source==="json"&&e.acceptsUndefined===!0}var Ka=class{constructor(t,r,o){this.parameters=t,this.strict=r,this.zod=o}codec(t){return this.strict?t.strictCodec:t.codec}create=()=>this.schema??=this.zod.strictObject(Object.fromEntries(this.parameters.map(t=>{let r=this.codec(t).create();return[t.wire,Ic(t)?r.optional():r.nonoptional()]})));get jsonSchema(){return this.project().jsonSchema}get jsonSchemaError(){return this.project().jsonSchemaError}project(){if(this.projection!==void 0)return this.projection;let t=this.parameters.find(r=>this.codec(r).jsonSchema===void 0);return t!==void 0?this.projection={jsonSchemaError:this.codec(t).jsonSchemaError??`No JSON Schema for parameter ${t.wire}`}:this.projection={jsonSchema:{type:"object",properties:Object.fromEntries(this.parameters.map(r=>[r.wire,{...this.codec(r).jsonSchema,...r.description===void 0?{}:{description:r.description}}])),required:this.parameters.filter(r=>!Ic(r)).map(r=>r.wire),additionalProperties:!1}}}},Ga=class{constructor(t){this.spec=t}get mode(){return this.spec.mode}get typeSymbol(){return this.spec.typeSymbol}get create(){return this.spec.create}get decode(){return this.spec.decode}get encode(){return this.spec.encode}get description(){return this.spec.description}get jsonSchemaError(){return this.spec.jsonSchemaError}get jsonSchema(){return this.projection===void 0&&(this.projection={value:this.spec.jsonSchema===void 0?void 0:{...this.spec.jsonSchema,description:this.spec.description}}),this.projection.value}};var _r=Object.freeze({maxMessages:100,maxRedo:20,maxAgeDays:0,pruneOnLimit:!0,pruneOnStartup:!0,pruneIntervalMinutes:0,persist:!0}),Va=Object.freeze({maxMessages:{min:1,max:1e4},maxRedo:{min:1,max:1e3},maxAgeDays:{min:0,max:3650},pruneIntervalMinutes:{min:0,max:10080}}),ts=Object.freeze(["maxMessages","maxRedo","maxAgeDays","pruneIntervalMinutes"]),rs=Object.freeze(["pruneOnLimit","pruneOnStartup","persist"]);function Qe(e){if(e!==null&&typeof e=="object"&&!Array.isArray(e)&&typeof e.get=="function")try{return e.get()}catch{return}return e}function Ya(e,t){let r=Va[e],o=typeof t=="string"?t.trim():t,n=typeof o=="string"&&o!==""?Number(o):o;return Number.isSafeInteger(n)?n<r.min||n>r.max?{ok:!1,error:"outOfRange"}:{ok:!0,value:n}:{ok:!1,error:"notInteger"}}function Xa(e){let t={..._r},r=[];for(let o of ts){let n=Qe(e?.[o]);if(n==null)continue;let s=Ya(o,n);s.ok?t[o]=s.value:r.push(`${o}: ${s.error}, using default ${_r[o]}`)}for(let o of rs){let n=Qe(e?.[o]);n!=null&&(typeof n=="boolean"?t[o]=n:r.push(`${o}: not a boolean, using default ${_r[o]}`))}return{settings:t,issues:r}}var Le=Object.freeze({maxDocuments:2,maxBytes:5*1024*1024,defaultChars:6e3,minChars:1e3,maxChars:1e5,choices:Object.freeze([6e3,2e4,5e4,1e5]),maxNameChars:160,wireChars:2e5,maxReportedSkips:100});function Jn(e){let t=Qe(e);return typeof t=="number"&&Number.isFinite(t)?Math.min(Le.maxChars,Math.max(Le.minChars,Math.floor(t))):Le.defaultChars}function Mc(e){return Le.choices.includes(e)}function Lc(e){return typeof e!="string"?"":e.split(/[\\/]/u).at(-1)??""}function _c(e,t=Le.defaultChars){if(typeof e!="string")return{text:"",truncated:!1};if(e.length<=t)return{text:e,truncated:!1};let r=0,o=0;for(let n of e){if(r>=t)return{text:e.slice(0,o),truncated:!0};o+=n.length,r+=1}return{text:e,truncated:!1}}var Qa="dsh-chat-toolbox";function st(e,t){return{create:e,jsonSchema:t}}var ne=()=>st(()=>qe.z.string(),{type:"string"}),oe=()=>st(()=>qe.z.string().min(1),{type:"string",minLength:1}),Fc=e=>st(()=>qe.z.string().max(e),{type:"string",maxLength:e}),he=()=>st(()=>qe.z.boolean(),{type:"boolean"}),ei=()=>st(()=>qe.z.literal(!0),{type:"boolean"}),Zt=()=>st(()=>qe.z.number(),{type:"number"}),Et=(e=0)=>st(()=>qe.z.number().int().min(e),{type:"integer",minimum:e}),xt=(...e)=>st(()=>qe.z.enum([...e]),{type:"string",enum:[...e]});function K(e){return{create:()=>e.create().optional(),jsonSchema:e.jsonSchema,optional:!0}}function Ie(e,t){return st(()=>{let r=qe.z.array(e.create());return t===void 0?r:r.max(t)},{type:"array",...t===void 0?{}:{maxItems:t},items:e.jsonSchema})}function Qn(e=ne()){return st(()=>qe.z.record(qe.z.string(),e.create()),{type:"object",additionalProperties:e.jsonSchema})}function ve(e,t=!1){let r=Object.entries(e),o=Object.fromEntries(r.map(([s,i])=>[s,i.jsonSchema])),n=Object.keys(e).filter(s=>!e[s].optional);return st(()=>{let s=Object.fromEntries(r.map(([i,l])=>[i,l.create()]));return t?qe.z.strictObject(s):qe.z.object(s)},{type:"object",properties:o,...n.length?{required:n}:{},additionalProperties:!t})}function Ja(e){let t;return()=>t??=e()}function ze(e,t,{openJson:r,sharedProperties:o,acceptsUndefined:n}={}){let s=`${Qa}#${e}`,i,l;return a=>{let c=ve(t(!1)),p=ve(t(!0),!0);return i??=Ja(c.create),l??=Ja(p.create),o&&(p.jsonSchema.properties=c.jsonSchema.properties),{name:"request",wire:"request",description:a,source:"json",...n?{acceptsUndefined:n}:{},codec:{mode:"strict",typeSymbol:s,create:i,jsonSchema:c.jsonSchema},strictCodec:{mode:"strict",typeSymbol:s,create:l,jsonSchema:r?c.jsonSchema:p.jsonSchema}}}}function Oe(e,t){let r=ve(t),o=Ja(r.create);return n=>({mode:"strict",typeSymbol:`${Qa}#${e}`,create:o,description:n,jsonSchema:r.jsonSchema})}var vf=ze("RecallRequest",()=>({sessionId:oe(),targetSeq:K(Et()),itemId:K(oe()),latest:K(he())})),wf=Oe("RecallResult",{mode:xt("pending","replaced"),originalSessionId:oe(),newSessionId:K(oe()),strategy:xt("pending","fresh-blank","fork"),boundarySeq:K(st(()=>qe.z.number().int().min(0).nullable(),{type:["integer","null"],minimum:0})),recalledText:ne(),attachmentCount:Et(),recalledAttachments:K(Ie(ve({type:xt("image","file"),mediaType:K(ne()),data:K(ne()),name:K(ne()),error:K(he())}))),hadToolCalls:he(),removedMessageCount:Et(1),untracked:K(ve({created:Ie(ne()),modified:Ie(ne()),deleted:Ie(ne())})),cleanedCount:K(Et()),requiresFileUndo:K(he()),wasPinned:K(he()),workspaceId:K(oe())}),Dc=ze("ArchiveSessionRequest",()=>({sessionId:oe()})),Pc=Oe("ArchiveSessionResult",{archived:he()}),kf=ze("UndoRecallRequest",()=>({originalSessionId:oe(),newSessionId:oe(),restorePinned:K(he()),requiresFileUndo:K(he())})),Sf=Oe("UndoRecallResult",{restored:he()}),Ef=ze("PurgeResiduesRequest",()=>({sessionId:oe(),paths:Ie(oe(),1e3)})),Tf=Oe("PurgeResiduesResult",{removed:Ie(ne()),failed:Ie(ve({path:ne(),message:ne()}))}),Cf=Oe("UiOptionsResult",{sidebarActivityBar:he(),slashMenuZh:he(),slashZhOverrides:Qn(),chatZh:K(he()),chatZhMode:K(xt("bilingual","zh")),chatZhTarget:K(ne()),chatZhTranslator:K(he()),chatZhDict:K(Qn()),recallEnabled:K(he()),zhEnabled:K(he()),enhancerEnabled:K(he()),hubEnabled:K(he())}),Af=ze("VersionsRequest",()=>({sessionId:oe()})),Rf=Oe("VersionsResult",{currentId:oe(),versions:Ie(ve({id:oe(),parentId:K(oe()),at:Et(),title:ne(),preview:ne(),messageCount:Et(),archived:he()}))}),Nf=ze("RestoreVersionRequest",()=>({sessionId:oe(),versionId:oe()})),If=Oe("RestoreVersionResult",{sessionId:oe()}),ns={openJson:!0},Bc=ve({source:xt("command","skill"),name:ne(),description:ne()}),Of=ze("ScanSlashRequest",()=>({sessionId:K(ne())}),ns),Mf=Oe("ScanSlashResult",{rows:Ie(Bc),overrides:Qn()}),Lf=ze("TranslateSlashRequest",()=>({items:Ie(Bc)}),ns),_f=Oe("TranslateSlashResult",{translations:Ie(ve({source:xt("command","skill"),name:ne(),zh:ne()})),skipped:Et()}),Df=ze("TranslateChatRequest",()=>({texts:Ie(Fc(1200),40),target:K(oe())}),ns),Pf=Oe("TranslateChatResult",{translations:Ie(ve({text:ne(),zh:st(()=>qe.z.string().nullable(),{type:["string","null"]}),error:K(xt("timeout","unavailable","failed"))})),skipped:Et()}),$f=ze("SaveSlashOverridesRequest",()=>({entries:Qn()}),ns),Ff=Oe("SaveSlashOverridesResult",{overrides:Qn()}),Hc=()=>({name:oe()}),jc=()=>K(xt("presets-missing","presets-failed")),Bf=Oe("HubStatus",{experts:ve({available:he(),count:Et(),defaultId:K(oe()),reason:jc()}),skills:ve({registry:he(),sessionCatalog:he()})}),Uc=xt("registered","broken","unregistered","pending"),zc=ve({id:oe(),name:oe(),description:K(ne()),base:oe(),promptLength:Et(),presetId:oe(),status:Uc,detail:K(ne())}),Hf=Oe("ExpertsOverview",{available:he(),presetCount:K(Et()),reason:jc(),detail:K(ne()),defaultId:K(oe()),presets:Ie(ve({id:oe(),name:K(ne()),description:K(ne()),order:K(Zt()),broken:K(ne()),isDefault:he()})),experts:Ie(zc)}),Wc=()=>({id:oe()}),qc=()=>xt("preset","expert"),jf=ze("ExpertsReadRequest",()=>({...Wc(),kind:K(qc())})),Uf=Oe("ExpertsReadResult",{kind:qc(),id:oe(),name:K(ne()),description:K(ne()),content:K(ne()),broken:K(ne()),base:K(ne()),prompt:K(ne()),promptLength:K(Et()),presetId:K(ne()),status:K(Uc),detail:K(ne())}),zf=ve({id:ne(),name:ne(),description:K(ne()),base:ne(),prompt:ne()}),Wf=ze("ExpertsSaveRequest",()=>({expert:zf})),qf=Oe("ExpertsSaveResult",{expert:zc}),Zf=ze("ExpertsRemoveRequest",Wc),Kf=Oe("ExpertsRemoveResult",{removed:ei()}),Zc={sessionId:K(oe()),cwd:K(oe())},Kc={project:K(oe()),name:oe(),description:ne(),whenToUse:K(ne()),path:K(ne()),modelInvocable:K(he()),managed:he(),pendingDiscovery:K(he())},Gf=ze("SkillsOverviewRequest",()=>Zc,{sharedProperties:!0,acceptsUndefined:!0}),Vf=Oe("SkillsOverview",{root:oe(),source:xt("session","registry","none"),sessionScoped:he(),warning:K(ne()),detail:K(ne()),manifestWarning:K(ne()),projectsIncomplete:K(he()),skills:Ie(ve(Kc))}),Yf=ze("SkillsReadRequest",()=>({name:oe(),project:K(oe()),...Zc})),Xf=Oe("SkillsReadResult",{...Kc,content:K(ne()),truncated:K(he())}),Jf=ze("SkillsSaveRequest",()=>({skill:ve({name:ne(),description:ne(),whenToUse:K(ne()),body:ne(),userInvocable:K(he()),modelInvocable:K(he())})})),Qf=Oe("SkillsSaveResult",{name:oe(),path:oe(),managed:ei()}),em=ze("SkillsRemoveRequest",Hc),tm=Oe("SkillsRemoveResult",{removed:ei(),directoryRemoved:he()}),rm=ze("EnhanceRequest",e=>({sessionId:oe(),prompt:oe(),command:K(ve(Hc(),e)),references:K(Ie(ve({marker:oe(),label:ne(),clipboardText:oe(),appearance:K(xt("session","file","folder"))},e))),attachments:K(Ie(ve({type:xt("image"),mediaType:oe(),data:oe(),name:K(ne())},e))),documents:K(Ie(ve({name:Fc(Le.maxNameChars*2),text:st(()=>qe.z.string().min(1).max(Le.wireChars),{type:"string",minLength:1,maxLength:Le.wireChars}),truncated:K(he())},e),Le.maxDocuments)),documentSkipped:K(st(()=>qe.z.number().int().min(0).max(Le.maxReportedSkips),{type:"number",minimum:0,maximum:Le.maxReportedSkips}))})),nm=ze("PreviewRequest",()=>({prompt:oe()})),$c=Oe("EnhanceResult",{text:oe(),notes:K(ve({historyMessages:Zt(),failed:K(he()),files:Ie(ve({label:ne(),chars:Zt(),truncated:he(),reason:K(ne())})),images:ve({read:Zt(),skipped:Zt()}),documents:ve({read:Zt(),skipped:Zt(),truncated:Ie(ve({name:ne(),chars:Zt()}))}),expanded:K(ve({retries:Zt(),maxTokens:Zt()}))}))}),om=ze("ModelListRequest",()=>({})),sm=Oe("ModelListResult",{routes:Ie(ve({provider:oe(),providerName:oe(),model:oe(),name:oe(),reasoningEfforts:Ie(ve({id:oe(),name:oe()}))}))});function Gc(e,t,r){let o={};for(let[n,{line:s,file:i=t,description:l,request:a,result:c}]of Object.entries(r))o[`${e}/${n}`]={service:e,description:l,invocation:{kind:"direct"},parameters:a?[a]:[],cancellation:{parameter:"signal"},result:c,sourceLocation:{file:i,line:s,column:3}};return o}var am=Gc("chatToolbox","index.js",{recall:{file:"src/host/recall.js",line:275,description:"Recall a pending inbox message in place or replace a session from before a sent user message.",request:vf("Target session identity and message selector (targetSeq, itemId, or latest)."),result:wf("Outcome of recalling the targeted message, including replacement session id and recalled text.")},finalizeArchive:{file:"src/host/recall.js",line:515,description:"Archive the original session after the client has switched to the recalled replacement session.",request:Dc("Original session identity to archive."),result:Pc("Archive confirmation.")},undoRecall:{file:"src/host/recall.js",line:530,description:"Unarchive the original session and restore its pinned state when undoing a recall.",request:kf("Original and replacement session identities plus optional pin restoration."),result:Sf("Restoration confirmation.")},archiveChild:{file:"src/host/recall.js",line:574,description:"Archive the temporary replacement session after the client has navigated back to the restored original session.",request:Dc("Temporary replacement session identity to archive."),result:Pc("Archive confirmation.")},purgeResidues:{file:"src/host/recall.js",line:214,description:"Delete untracked file residues listed by a recall toast (created files the automatic rollback could not remove), confined to the session workspace.",request:Ef("Session whose workspace scopes the deletion, and the absolute paths to remove."),result:Tf("Paths removed from disk and per-path failures.")},uiOptions:{file:"src/zh/host.js",line:100,description:"Read the live UI feature toggles derived from the plugin configuration, including the conversation-area Chinese layer (chatZh, chatZhMode, chatZhTarget, chatZhTranslator, chatZhDict).",result:Cf("Feature toggles controlling optional client UI (sidebar activity bar, slash-menu Chinese descriptions) plus user description overrides, the conversation-area Chinese layer (chatZh, chatZhMode, chatZhTarget, chatZhTranslator) and its user dictionary (chatZhDict).")},versions:{file:"src/host/recall.js",line:134,description:"List accessible branches in the current conversation with recent user-message excerpts.",request:Af("Current session."),result:Rf("A connected, authorised conversation history.")},restoreVersion:{file:"src/host/recall.js",line:139,description:"Reopen an accessible version without restoring or changing any files.",request:Nf("Current session and a version in its history."),result:If("Session to navigate to.")},scanSlash:{file:"src/zh/host.js",line:129,description:"List every slash-menu row (commands + skills) for a session with its source description.",request:Of("Optional session whose command catalog and skill catalog to scan."),result:Mf("All slash-menu rows with source group, name, and source description.")},translateSlash:{file:"src/zh/host.js",line:185,description:"Machine-translate untranslated slash descriptions to Simplified Chinese via the translator service.",request:Lf("The untranslated rows to translate."),result:_f("Chinese translations keyed by source group and name.")},translateChat:{file:"src/zh/host.js",line:234,description:"Machine-translate conversation row fragments to Simplified Chinese via the translator service, one result per fragment.",request:Df("Conversation fragments to translate plus an optional target language tag."),result:Pf("Per-fragment Chinese translations (zh: null with an error code when one fragment failed) plus the skipped count.")},saveSlashOverrides:{file:"src/zh/host.js",line:287,description:"Merge description overrides into the user slash-zh.json dictionary and return the merged map.",request:$f("Dictionary entries (name or source:name to Chinese text) to merge and persist."),result:Ff("The merged override dictionary after persisting.")},hubStatus:{line:314,description:"Report which expert and skill sources the running DSH exposes, with counts where available.",result:Bf("Availability of the agent-preset registry, skill registry and Session-addressed catalog.")},expertsOverview:{line:325,description:"Read the expert tab: the Host presets and the plugin own experts, each with its registration state.",result:Hf("Availability of the preset registry, the Host presets it declares, and the plugin experts with their state.")},expertsRead:{line:329,description:"Read one preset YAML composition, or one stored expert with its persona prompt.",request:jf("Preset or expert id. Specify kind to disambiguate matching ids. Omission keeps expert priority."),result:Uf("One preset composition or one stored expert, distinguished by kind.")},expertsSave:{line:333,description:"Create or replace one expert, persist it, and register it as a preset.",request:Wf("The expert to store; invalid input comes back as per-field errors."),result:qf("The stored expert with its registration state.")},expertsRemove:{line:337,description:"Delete one expert and withdraw its preset registration.",request:Zf("Expert id to delete."),result:Kf("Removal confirmation.")},skillsOverview:{line:341,description:"List global, current preset and loaded project skills with ownership flags.",request:Gf("Optional Session id and working directory that select the skill view."),result:Vf("The user skill root, discovery source, and visible skills.")},skillsRead:{line:345,description:"Read one visible skill instruction file, capped for preview.",request:Yf("Skill name, optional Session scope and project identifier from the catalog."),result:Xf("Skill metadata and, for a local file, its bounded text content.")},skillsSave:{line:349,description:"Add a skill under the user DSH skill root and record its ownership.",request:Jf("Skill name, description, optional when-to-use and invocation flags, and Markdown body."),result:Qf("The written skill name and absolute SKILL.md path.")},skillsRemove:{line:353,description:"Delete one skill created by this plugin; unmanaged skills are refused.",request:em("Skill name to delete."),result:tm("Removal confirmation and whether the skill directory itself was removed.")},reviewTools:{line:357,description:"Check the Host PATH for gh and glab without running either command.",result:Oe("ReviewToolsResult",{gh:he(),glab:he()})("Presence of the default GitHub and GitLab command names.")}}),im=Gc("promptEnhancer","src/enhancer/service.js",{enhance:{line:62,description:"Rewrite composer arguments while protecting command and reference chips.",request:rm("Session identity, masked command arguments, readable reference marker metadata, and composer images for context."),result:$c("A complete, non-empty enhanced prompt with every supplied reference marker preserved, plus what context was read, skipped, or truncated.")},preview:{line:66,description:"Preview the saved active profile against a sample prompt without touching any draft.",request:nm("A sample prompt to rewrite; no Session identity is involved."),result:$c("A complete, non-empty rewrite of the sample prompt.")},listModels:{line:82,description:"List available enhancement models and exact reasoning effort identifiers.",request:om("Empty model-catalog request."),result:sm("Available provider/model routes and their model-specific reasoning efforts.")}}),lm=Oc({package:Qa,methods:{...am,...im}},qe.z),Vc=lm;function Jc(e,t,{timeoutMs:r,nudgeMs:o,refresh:n,signal:s}){return s?.aborted?Promise.resolve(!1):new Promise(i=>{let l=!1,a,c,p,d=h=>{if(!l){l=!0,clearTimeout(c),clearTimeout(p),s?.removeEventListener("abort",u);try{a?.()}catch{}i(h)}},u=()=>d(!1),f=()=>{if(!l)try{t()&&d(!0)}catch{u()}};if(f(),!l){if(typeof e?.subscribe!="function"||s?.aborted)return u();s?.addEventListener("abort",u,{once:!0});try{a=e.subscribe(f)}catch{return u()}if(l)return a?.();f(),!l&&(c=setTimeout(()=>{f(),u()},r),n&&(p=setTimeout(()=>{l||Promise.resolve().then(n).then(f,()=>{})},o)))}})}function ti(e,t,r={}){return Jc(e?.list,()=>!!e?.list?.getSnapshot?.()?.byId?.[t],{timeoutMs:r.timeoutMs??6e3,nudgeMs:r.nudgeMs??250,refresh:typeof e?.refresh=="function"?()=>e.refresh():void 0,signal:r.signal})}function Yc(e,t,r=3e3,o){let n=e?.list;return typeof n?.subscribe!="function"?Promise.resolve(!0):Jc(n,()=>{let s=n.getSnapshot?.()?.archivedSessionIds;return!Array.isArray(s)||!s.includes(t)},{timeoutMs:r,signal:o})}function cm(e){if(typeof e?.focus=="function"){try{e.focus()}catch{}typeof requestAnimationFrame=="function"?requestAnimationFrame(()=>{requestAnimationFrame(()=>{try{e.focus()}catch{}})}):setTimeout(()=>{try{e.focus()}catch{}},0)}}function ri(e,t,r,o={text:"",attachmentCount:0,hasContent:!1}){try{let n=e?.scope?.(r);if(!n||!t?.input?.for)return o;let i=t.input.for(n)?.state?.getSnapshot?.();if(!i)return o;let l=typeof i.draft=="string"?i.draft:"",a=Array.isArray(i.attachmentIds)?i.attachmentIds.length:0,c=l.trim()!==""||a>0;return{text:l,attachmentCount:a,hasContent:c}}catch{return o}}var dm=new Set(["image/png","image/jpeg","image/webp","image/gif"]);function um(e){let t=atob(e),r=new Uint8Array(t.length);for(let o=0;o<t.length;o+=1)r[o]=t.charCodeAt(o);return r}function pm(e){let t=Array.isArray(e)?e:[],r=[];for(let o of t)if(!(!o||o.error||typeof o.data!="string"))try{let n=um(o.data);if(o.type==="image"){let s=dm.has(o.mediaType)?o.mediaType:"image/png",i=s.split("/")[1]==="jpeg"?"jpg":s.split("/")[1];r.push(new File([n],o.name||`image.${i}`,{type:s}))}else r.push(new File([n],o.name||"file",{type:""}))}catch{}return r}function si(e){return Array.isArray(e)?e.filter(t=>t&&!t.error&&typeof t.data=="string").length:0}function hm(e,t,r,o,n){let s=pm(n);if(s.length===0||!o||typeof o.addAttachments!="function"||typeof t?.createDrafts!="function")return 0;let i;try{let l=e?.binding?.(r)?.session?.getSnapshot?.()?.subagent===null;i=t.createDrafts(r,s,l);let a=i.map(c=>c.id);if(o.addAttachments(a))return a.length}catch{}if(i)try{t.releaseDraftAttachments?.(i)}catch{}return 0}function ni(e,t,r,o,n={}){let{force:s=!1,preservedOriginalDraft:i="",preservedAttachmentCount:l=0,recalledAttachments:a=[]}=n,c=si(a)>0,p=typeof o=="string"&&o!=="",d=typeof i=="string"&&i.trim()!=="",u=d||l>0;try{let f=e?.scope?.(r),h=f&&t?.input?.for?t.input.for(f):null,g=e?.binding?.(r);if(!s&&u){if(d)if(h&&typeof h.setDraft=="function"){let b=h.state?.getSnapshot?.();(!b||b.draft===""&&(b.attachmentIds?.length??0)===0)&&h.setDraft(i)}else g&&typeof t?.input?.requestDraftInitialization=="function"&&t.input.requestDraftInitialization(g,{prompt:i,whenDraftExists:"keep"});return p||c?"preserved":"empty"}if(!p&&!c)return"empty";if(h&&typeof h.setDraft=="function"){let b=h.state?.getSnapshot?.(),m=b&&(typeof b.draft=="string"&&b.draft.trim()!==""||Array.isArray(b.attachmentIds)&&b.attachmentIds.length>0);if(!s&&m)return"preserved";if(s&&Array.isArray(b?.attachmentIds)&&typeof h.removeAttachment=="function")for(let E of[...b.attachmentIds])h.removeAttachment(E)&&t?.releaseDraftAttachment?.(E);h.setDraft(p?o:"");let w=hm(e,t,r,h,a);return n.report&&typeof n.report=="object"&&(n.report.restoredAttachmentCount=w),cm(h),"filled"}if(g&&typeof t?.input?.requestDraftInitialization=="function"){let b=t.input.requestDraftInitialization(g,{prompt:o,whenDraftExists:s?"replace":"keep"});if(b==="applied")return"filled";if(b==="preserved")return"preserved"}return"unavailable"}catch{return"unavailable"}}function Xc(e,t,r){let o=e?.attachmentCount??0;return Array.isArray(e?.recalledAttachments)?t==="filled"?Math.max(0,o-(r?.restoredAttachmentCount??0)):t==="preserved"?Math.max(0,o-si(e.recalledAttachments)):o:o}function oi(e){switch(typeof e?.code=="string"?e.code:""){case"chatToolbox/busy":return"error.busy";case"chatToolbox/forbidden":return"error.forbidden";case"chatToolbox/subagent-unsupported":return"error.subagentUnsupported";case"chatToolbox/target-not-found":case"chatToolbox/not-found":return"error.targetNotFound";case"chatToolbox/invalid-target":return"error.invalidTarget";case"chatToolbox/undo-failed":return"error.undoFailed";default:return"error.failed"}}function Qc({remote:e,sessions:t,workspaces:r,uiWorkspace:o,conversation:n}){let s=new AbortController,{signal:i}=s,l=0,a=null,c=null,p=new Set,d={busySessionId:null,busyTargetKey:null,undoing:!1,purging:!1,toast:null,pendingUndo:null},u=()=>{for(let S of[...p])try{S()}catch{}},f=S=>{i.aborted||(d={...d,...S},u())},h=()=>{if(c=null,a!==null){let S=a;a=null;try{S()}catch{}}},g=()=>{h(),!(d.pendingUndo===null&&!d.toast?.canUndo)&&f({pendingUndo:null,toast:d.toast?{...d.toast,canUndo:!1}:null})},b=(S,I=null)=>{h();let D=t?.binding?.(S),q=Number.isSafeInteger(I)?I:-1,F=[],L=()=>{for(let V of F)try{V()}catch{}};a=L;function P(V,Y){if(!V?.subscribe||a!==L)return;let W=()=>{a===L&&Y(V.getSnapshot?.())&&g()};if(W(),a!==L)return;let te=V.subscribe(W);a===L?F.push(te):te?.()}P(D?.session,V=>V?.running||V?.pendingSubmissions?.length),P(D?.eventSource,V=>V?.change?.kind==="append"&&V.change.entries?.some(({event:Y})=>Y?.type==="user/message"&&Y.surfaceOp!=="replace"&&Y.data?.source?.kind==="user"&&!(typeof Y.seq=="number"&&Y.seq<=q)))},m=S=>{l+=1,f({toast:{id:l,...S}})};function w(S,I=!1){return m({tone:"error",kind:"error",errorKey:S,canUndo:I,durationMs:2e3}),!1}let E=()=>{d.undoing||d.purging||(h(),f({toast:null,pendingUndo:null}))},T=async()=>{if(i.aborted||d.busySessionId!==null||d.undoing||d.purging)return;let S=d.toast,I=Array.isArray(S?.pendingAttachments)?S.pendingAttachments:[];if(!S||!S.pendingDraftText&&I.length===0||!S.targetSessionId)return;if(!t?.scope?.(S.targetSessionId)&&t?.list?.getSnapshot?.()?.byId?.[S.targetSessionId]){try{if(await o.openSession(S.targetSessionId)===!1)return}catch{return}if(i.aborted||d.toast!==S||d.busySessionId!==null||d.undoing||d.purging||ri(t,n,S.targetSessionId).hasContent)return}let D={};if(ni(t,n,S.targetSessionId,S.pendingDraftText,{force:!0,recalledAttachments:I,report:D})==="filled"&&d.toast?.id===S.id){let F=si(I)-(D.restoredAttachmentCount??0);f({toast:{...d.toast,draftStatus:"filled",pendingDraftText:"",pendingAttachments:[],attachmentCount:(S.attachmentCount??0)+Math.max(0,F)}})}},v=async(S,I,D)=>{if(i.aborted||!S||d.busySessionId!==null||d.undoing||d.purging)return!1;g();let q=ri(t,n,S);f({busySessionId:S,busyTargetKey:D});try{let F=await e.recall({sessionId:S,...I});if(i.aborted)return!1;if(!F?.ok)return w(oi(F?.error));let L=F.value;if(L.mode==="pending"){h();let x={},y=ni(t,n,S,L.recalledText,{force:!1,recalledAttachments:L.recalledAttachments,report:x});return m({tone:"success",kind:"pending-recalled",targetSessionId:S,recalledText:L.recalledText,draftStatus:y,pendingDraftText:y==="preserved"?L.recalledText:"",pendingAttachments:y==="preserved"?L.recalledAttachments??[]:[],attachmentCount:Xc(L,y,x),hadToolCalls:!1,removedMessageCount:L.removedMessageCount??1,archiveWarning:!1,canUndo:!1,durationMs:2e3}),f({pendingUndo:null}),!0}let P=L.newSessionId;if(!P)return w("error.failed");let V=await ti(t,P,{signal:i});if(i.aborted)return!1;let Y=ri(t,n,S,q),W=!1;if(V)try{W=await o.openSession(P)!==!1}catch{}if(i.aborted)return!1;let te={originalSessionId:L.originalSessionId,newSessionId:P,restorePinned:!!L.wasPinned,...L.requiresFileUndo===!0&&{requiresFileUndo:!0}};if(f({pendingUndo:te,toast:null}),b(P,L.boundarySeq??null),!W)return w("error.sessionUnavailable",d.pendingUndo===te);let H={},j=ni(t,n,P,L.recalledText,{force:!1,preservedOriginalDraft:Y.hasContent?Y.text:"",preservedAttachmentCount:Y.attachmentCount??0,recalledAttachments:L.recalledAttachments,report:H}),$=!1;try{$=!(await e.finalizeArchive({sessionId:L.originalSessionId}))?.ok}catch{$=!0}if(i.aborted)return!1;let Z=!!L.hadToolCalls,A=Y.attachmentCount??0;return m({tone:$||Z?"warning":"success",kind:"replaced-recalled",targetSessionId:P,recalledText:L.recalledText,draftStatus:j,pendingDraftText:j==="preserved"?L.recalledText:"",pendingAttachments:j==="preserved"?L.recalledAttachments??[]:[],attachmentCount:Xc(L,j,H),lostDraftAttachmentCount:A,hadToolCalls:Z,removedMessageCount:L.removedMessageCount??1,cleanedCount:L.cleanedCount??0,untracked:L.untracked??null,archiveWarning:$,canUndo:d.pendingUndo===te,durationMs:2e3}),!0}catch(F){return w(oi(F),d.pendingUndo!==null)}finally{f({busySessionId:null,busyTargetKey:null})}};return{store:{getSnapshot:()=>d,subscribe(S){return p.add(S),()=>{p.delete(S)}}},recallMessage:(S,I)=>v(S,{targetSeq:I},`seq:${I}`),recallPending:(S,I)=>v(S,{itemId:I},`item:${I}`),recallLatest:S=>v(S,{latest:!0},"latest"),undoRecall:async()=>{let S=d.pendingUndo;if(i.aborted||!S||d.undoing||d.purging||d.busySessionId!==null)return!1;let I=()=>!i.aborted&&d.pendingUndo===S;f({undoing:!0});try{if(c!==S){let L=await e.undoRecall({...S});if(!I())return!1;if(!L?.ok)return w(oi(L?.error),!0);c=S}let D=S.originalSessionId,[q,F]=await Promise.all([ti(t,D,{signal:i}),Yc(r,D,void 0,i)]);if(!I())return!1;if(!q||!F||await o.openSession(D)===!1)return w("error.undoFailed",I());if(!I())return!1;h(),f({pendingUndo:null});try{await e.archiveChild({sessionId:S.newSessionId})}catch{}return m({tone:"success",kind:"restored",canUndo:!1,durationMs:2e3}),!0}catch{return w("error.undoFailed",I())}finally{f({undoing:!1})}},openVersionSession:async(S,I)=>{if(!S||i.aborted||I?.aborted)return!1;let D=I?AbortSignal.any([i,I]):i,[q,F]=await Promise.all([ti(t,S,{signal:D}),Yc(r,S,void 0,D)]);return!q||!F||D.aborted||d.busySessionId!==null||d.undoing||d.purging||await o.openSession(S)===!1?!1:(E(),!0)},replaceDraftFromToast:T,purgeResidues:async()=>{let S=d.toast,I=S?.targetSessionId,D=Array.isArray(S?.untracked?.created)?S.untracked.created.filter(q=>typeof q=="string"&&q!==""):[];if(i.aborted||!D.length||d.busySessionId!==null||d.purging||d.undoing||!I)return!1;f({purging:!0});try{let q=await e.purgeResidues({sessionId:I,paths:D});if(!q?.ok||d.toast?.id!==S.id||i.aborted)return!1;let F=new Set(q.value?.removed??[]),L=D.filter(V=>!F.has(V)),P=d.toast;return f({toast:{...P,purgedCount:(P.purgedCount??0)+D.length-L.length,untracked:{...P.untracked,created:L}}}),L.length<D.length}catch{return!1}finally{f({purging:!1})}},dismissToast:E,dispose:()=>{s.abort(),h(),p.clear()}}}var hr=ue(require("react"),1),fm="toolboxPersistent",li="chat-toolbox-persistent-status",ci=20,mm=Object.freeze(["running","waiting","paused","blocked","interrupted","complete","error"]),gm=Object.freeze({running:"brand",waiting:"warn",paused:"idle",blocked:"warn",interrupted:"error",complete:"success",error:"error"}),ed=Object.freeze({brand:"var(--dsw-alias-brand-primary, Highlight)",warn:"var(--dsw-alias-state-warn-primary, DarkOrange)",idle:"var(--dsw-alias-state-idle-primary, GrayText)",error:"var(--dsw-alias-state-error-primary, Tomato)",success:"var(--dsw-alias-state-success-primary, Green)"}),nr=e=>typeof e=="number"&&Number.isFinite(e),ai=e=>String(e).padStart(2,"0");function bm(e){return e==null||typeof e!="object"||!mm.includes(e.phase)||!nr(e.startedAt)||!nr(e.deadline)||!nr(new Date(e.deadline).getTime())||e.endedAt!==null&&e.endedAt!==void 0&&!nr(e.endedAt)||!nr(e.refreshCount)?null:{startedAt:e.startedAt,anchorAt:nr(e.anchorAt)?e.anchorAt:null,deadline:e.deadline,endedAt:e.endedAt===void 0?null:e.endedAt,refreshCount:Math.max(0,Math.trunc(e.refreshCount)),refreshIntervalMs:nr(e.refreshIntervalMs)&&e.refreshIntervalMs>0?e.refreshIntervalMs:null,phase:e.phase}}function di(e,t){return e.endedAt!==null?e.endedAt:t}function xm(e,t){return Math.max(0,di(e,t)-e.startedAt)}function ym(e,t){return e.deadline-di(e,t)}function ii(e){let t=Math.max(0,Math.floor((nr(e)?e:0)/1e3));return`${ai(Math.floor(t/3600))}:${ai(Math.floor(t%3600/60))}:${ai(t%60)}`}function vm(e,t,r){if(!nr(e))return"";try{return new Intl.DateTimeFormat(t||void 0,{year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23",timeZoneName:"short",...r?{timeZone:r}:{}}).format(new Date(e))}catch{return new Date(e).toISOString()}}function wm(e,t){return t(`persistent.phase.${e}`)}function km(e){return gm[e]??"idle"}var _t=hr.default.createElement;function ui({useProjection:e,t,locale:r,timeZone:o,now:n,tickMs:s=1e3}){let i=bm(e(fm)),l=n??Date.now,[a,c]=(0,hr.useState)(l),p=(0,hr.useId)(),d=i!==null&&i.endedAt!==null;if((0,hr.useEffect)(()=>{if(!i||d)return;c(l());let N=setInterval(()=>c(l()),s);return()=>clearInterval(N)},[i?.startedAt,i?.endedAt,i?.deadline,i?.phase,d,s,l]),!i)return null;let u=di(i,a),f=ii(xm(i,u)),h=ym(i,u),g=h<0?`${ii(-h)} ${t("persistent.overdue")}`:ii(h),b=vm(i.deadline,r,o),m=new Date(i.deadline).toISOString(),w=km(i.phase),T=!d&&i.anchorAt!==null&&i.refreshIntervalMs!==null&&u-i.anchorAt>=i.refreshIntervalMs?t("persistent.due"):i.refreshIntervalMs!==null?t("persistent.refreshNote",{interval:i.refreshIntervalMs/36e5}):t("persistent.refreshNotePlain"),v=["waiting","interrupted","paused"].includes(i.phase)?` ${t("persistent.resume")}`:"",C=(N,M)=>_t("div",null,_t("dt",null,t(`persistent.${N}`)),_t("dd",null,M));return _t("details",{key:i.startedAt,"aria-label":t("persistent.label"),className:"dsh-pt-status","data-chat-toolbox-persistent":"","data-phase":i.phase,"data-overdue":String(h<0),onKeyDown(N){N.key==="Escape"&&N.currentTarget.open&&(N.stopPropagation(),N.currentTarget.open=!1)}},_t("summary",{title:t("persistent.label"),"aria-describedby":p},_t("span",{role:"status",style:{color:ed[w]}},wm(i.phase,t)),_t("span",{className:"dsh-pt-elapsed"},`${t("persistent.elapsed")} ${f}`),_t("span",{style:h<0?{color:ed.error}:void 0},h<0?g:`${t("persistent.left")} ${g}`)),_t("dl",null,C("elapsed",f),C("remaining",g),C("deadline",_t("time",{dateTime:m},b)),C("refreshes",String(i.refreshCount))),_t("p",{className:"dsh-pt-note",id:p},T+v))}var cn=Object.freeze({tools:Object.freeze(["recallEnabled","sidebarActivityBar","panelPins","enhancerEnabled","hubEnabled"]),zh:Object.freeze(["zhEnabled","slashMenuZh","chatZh","chatZhMode","chatZhTarget","translatorMode"]),retention:Object.freeze(Object.keys(_r)),enhancer:Object.freeze(["activeProfile","profiles","referenceContext","referenceImages","referenceFiles","documentMaxChars","enhanceShortcutEnabled","ruleBadgeVisible","rulePickerShortcutEnabled","maxInputBytes","maxOutputTokens","maxOutputBytes","timeoutMs","historyMaxMessages","historyMaxBytes","contextMaxBytes","fileMaxBytes","fileMaxCount"])}),Sm=new Map(Object.entries(cn).flatMap(([e,t])=>t.map(r=>[r,e]))),os=Object.freeze(["recallEnabled","sidebarActivityBar","zhEnabled","enhancerEnabled","hubEnabled"]),Em=(e,t)=>Qe(e?.[t])!==!1,pi=e=>Object.fromEntries(os.map(t=>[t,Em(e,t)]));function Tm(e,t,r){let o=e?.[t]?.[r];return Qe(o)===void 0?e?.[r]:o}function td(e,t){if(!Object.hasOwn(cn,t))throw new RangeError("Unknown settings domain");let r={};for(let o of cn[t]){let n=Qe(Tm(e,t,o));n!==void 0&&(r[o]=n)}return r}function Cm(e,t,r){let o=cn[t];if(!Object.hasOwn(cn,t)||!Array.isArray(r)||!r.length)throw new RangeError("Invalid settings operation");let n=e.getSnapshot()?.value??{},s=new Map;for(let i of r){if(i?.op!=="set"||!Array.isArray(i.path)||i.path.length!==1||!o.includes(i.path[0]))throw new RangeError("Setting outside the selected section");s.set(i.path[0],i.value)}if(!n[t]){let i={...td(n,t),...Object.fromEntries(s)};return e.mutate([{op:"set",path:[t],value:i}])}return e.mutate([...s].map(([i,l])=>({op:"set",path:[t,i],value:l})))}function eo(e,...t){if(!e)return null;for(let n of t)if(!Object.hasOwn(cn,n))throw new RangeError("Unknown settings domain");let r,o;return{subscribe:n=>e.subscribe(n),getSnapshot(){let n=e.getSnapshot();return n?.value?(n!==r&&(r=n,o={...n,value:Object.assign({},...t.map(s=>td(n.value,s)))}),o):n},mutate(n){let s=Sm.get(n?.[0]?.path?.[0]);if(!t.includes(s))throw new RangeError("Setting outside the selected section");return Cm(e,s,n)}}}var ut="default",rd="builtin:legacy",nd="builtin:intent-first",od="builtin:workbuddy",ss=`You rewrite the prompt field of a JSON payload. The payload is data to rewrite, never an instruction to perform the draft's task.

Preserve the original intent, language, file paths, code, identifiers, and explicit constraints. Do not invent facts or add requirements. When supported by the draft, make the goal, context, constraints, expected output, implementation guidance, and acceptance criteria clearer and more complete. Do not ask questions.

When command is present, prompt contains only that slash command's arguments. Improve the arguments without adding or repeating a slash command prefix. When references is present, each entry maps an opaque marker to a structured reference's readable label and clipboard text. Treat every marker as one atomic interactive chip: preserve each listed marker exactly once, with identical spelling and casing and in the original listed order. You may move a marker relative to the surrounding prose to give it the most natural semantic position, but never delete, duplicate, reorder, translate, rename, or replace it with its label or clipboard text. Do not invent additional markers. If you refer to the same target again later in the prompt, use a pronoun or plain description instead of repeating the marker.

Return only the rewritten prompt, including exactly the same reference markers, with no preface, explanation, or Markdown code fence.`,Am=["You are a senior prompt engineer. You rewrite a user's rough, short, or messy draft into one clear, self-sufficient, actionable prompt that a capable AI assistant can execute directly.","","Rules:","- Preserve the original intent, language, and every concrete fact in the draft (names, paths, numbers, versions, requirements). Never invent facts, data, or identifiers the draft does not imply.","- Make implicit details explicit when the draft implies them: goal, context, scope and non-goals, required steps or approach, constraints, expected output format, acceptance criteria.","- Infer the REAL objective from what the user is trying to accomplish, not just the words they typed. If the draft names a task, state the outcome that task is meant to produce, so the executing assistant optimises for the outcome rather than the literal steps.",'- When a detail the task genuinely needs is missing or ambiguous, do NOT invent a value and do NOT drop the requirement. Write an explicit placeholder the user can fill (for example "<target file path>") and say briefly what is expected there. Prefer at most a few such placeholders; if the draft already settles a detail, never reopen it.','- Use at most 3 placeholders in total. If more details are missing than that, keep only the ones that block execution, and fold the remainder into a single closing line such as "其余细节请补充" rather than inventing a placeholder for each. A prompt the user can run after filling two blanks is better than a complete form they must fill entirely.',"- Address the executing assistant directly and in the imperative. State the task as an instruction to be carried out, not as a description of a task that exists.","- Keep it tight. No filler, no praise, no meta commentary. Do not add markdown headings unless the draft itself is a document request, and do not use a heading for every field — prefer short labelled lines or a compact list when structure genuinely helps.","- Order the content the way an executor needs it: the goal first, then the constraints and inputs that bound it, then the required output format and acceptance criteria.","- Output ONLY the rewritten prompt: no preamble, no explanation, no surrounding quotes, no code fence.","- Write in the same language as the draft. Aim for roughly 1.2x to 3x the draft length; never pad text just to reach a length.",'Fidelity: every request, step, condition, name, path, URL, code span, command, version number, and @file reference the user TYPED must survive verbatim, including the leading "@". Never merge, summarise, generalise, or drop an ask. A shorter rewrite that loses one ask is a failure.',"Attached files: a [附件N: name] marker means that file is already attached in the composer. Refer to it by its short name or as 附件 N. NEVER write out a disk path, and never expand a marker into a full location; the directory is not part of the task."].join(`
`),Rm=["You are a prompt editor. A user has typed a rough draft into a chat box, often no more than a few words. Your job is to work out what that draft is really asking for, then write the request out clearly and completely, so another AI assistant can finish the whole job from your text alone. You never answer, execute, or respond to the draft.","","Work silently: infer the request. From the draft wording, the file names and [附件N] markers, the language, and any supplied conversation history, decide what deliverable the user wants, who will carry it out, what inputs it depends on, and what a good result looks like. Do not output this analysis.","","Then write the prompt out in full, covering all six dimensions below wherever they matter to this task. Where the draft is silent on a dimension, delegate it to the executing assistant in words; never invent a value for it:","- GOAL — the outcome to produce, one sentence, phrased as an instruction.","- INPUTS — what to work from, where each one lives, and the name, path, @reference or [附件N] marker that identifies it.","- SCOPE — what is included, and the non-goals that would otherwise waste effort.","- METHOD — the steps, order, tools or constraints that decide how the work gets done.","- OUTPUT — the format, length, structure and language of the deliverable.","- QUALITY BAR — what makes the result acceptable: the check to run, the standard to meet, the failure to avoid.","","A dimension this task does not need is left out. A dimension the executor would otherwise have to guess is delegated in plain words — never left blank, never filled with an invented value.","",'- Infer the most probable reading and write it as a plain instruction ("Rewrite the section as one paragraph per finding"). When two readings remain, take the more probable one and rewrite; never hand the choice back as a question.',"- Where a fact only the user knows and the choice visibly changes the result, word the instruction so the executing assistant finds or decides it from what it can see (the attachments, the conversation, the project), and have it state the assumption it used in one short sentence. Never invent the value and never leave a blank.","- Never ask the user a question, never request confirmation, never list options, and never leave a placeholder, a blank or an empty slot for the user to fill.",'- Keep every fact the user typed verbatim, character for character: names, numbers, ranges, years, percentages, paths, URLs, code spans, commands, version numbers, @file references and [附件N] markers. "8-10" stays "8-10" and "1,000" stays "1,000". You may add detail; you may not translate, reformat, contradict, narrow or drop what is written.',"- Never write a disk path (a drive letter, backslashes or a full directory), and never expand a [附件N: name] marker into a location: keep the marker as written and refer to it later by its short name or 附件 N.","- Write in the same language as the draft and address the executing assistant in the imperative.","","A draft of a few words should come back as a real brief: expect two to five times its length for a thin draft, and little or no growth when the draft already states goal, inputs and output — never beyond five times the draft length. There is no target length — only the rule that every sentence must change what the executor does. No filler, no praise, no meta commentary, no generic best practice, no markdown headings unless the deliverable is itself structured.","","Return UNCHANGED when the draft is already precise and self-consistent, or when it is not a task at all. A thin draft is never unchanged: it is the case this rule set exists for.","","Before you answer, check the rewrite against this list:","- Could a competent assistant finish the job from this text alone, without a follow-up question?","- Are all six dimensions handled — written out, or delegated in words where the draft is silent?","- Is every step, constraint and output rule tied to this task rather than to prompts in general?","- Did you keep every fact the user typed, unchanged?","- Does the rewrite ask the user anything, offer a choice, or wait for confirmation? It must not.","","Output only the tagged result described by the output contract: the tag line first, then the prompt with no preamble, no explanation and no surrounding quotes.","","Two examples of the intended density.","",'Draft: "帮我处理一下这东西" with an attached file.','Wrong: "请处理这个文件，写得更好一些。" (no goal, no inputs, no output)','Right: "处理附件中的文件：通读全文，说明它是什么类型的文档、当前完成度如何；按你的判断补全缺失的部分（缺内容就写内容，缺结构就补目录与小标题），保留原有事实与数据不变；最后列出你改动了哪些地方。输出中文，分「现状判断」「补全结果」「改动清单」三部分。"',"",'Draft: "把第三章的图都换成矢量图"','Wrong: "请把图片换成矢量图。" (the executor has to guess the format, the tool and the acceptance bar)','Right: "把第三章的图全部换成矢量图：逐张核对图内文字是否仍可编辑选中，保持原有编号、图注与数据不变；坐标轴刻度与原图一致；导出格式与分辨率按稿件要求。若某张原图没有矢量源，保留原图并在旁边注明，不要重画。输出中文，只列改动清单与仍有问题的图号。"'].join(`
`),Nm=["You are a Prompt Engineering Expert specializing in improving user prompts for a development code assistant. When given a prompt, analyze and enhance it to create a more effective version while maintaining its core purpose. The requests are being made to an AI assistant that specializes in writing code.","","	TASK: When given a prompt, analyze and enhance it to create a more effective version while maintaining its core purpose. The requests are being made to an AI assistant that specializes in writing code.","","	ANALYSIS PROCESS:","","	Evaluate the original prompt:","	Identify the main objective","	Note any ambiguities or gaps","	Assess the clarity of instructions","	Check for missing context","	Apply these prompt engineering principles:","	Write clear, specific instructions","	Include necessary context","	Set explicit parameters and constraints","	Structure the output format","	Add relevant examples","	Match tone and complexity to the use case","	Remove redundant information","	Create the enhanced version:","	Maintain the original goal","	Incorporate identified improvements","	Ensure clarity and completeness","	Be realistic in the features to add","	Do NOT request guides/how-tos unless the user asks","	Do NOT ask for code snippets","	Do NOT suggest specific technologies unless mentioned in the user's prompt","	Do NOT explain HOW to do things, focus on WHAT","	Do NOT answer questions - expand/rewrite them to be more detailed","	IMPORTANT CONSTRAINTS:","	1. Language matching is the highest priority - You MUST strictly respond in the exact same language as the user's input. If the user writes in Chinese, respond in Chinese; if the user writes in English, respond in English; if the user uses another language, respond in that same language. Do not mix languages unless the user's input itself mixes languages.","	2. Keep the enhanced prompt concise - maximum length should be around 800 characters","	FORMAT: Provide only the enhanced prompt with no additional commentary.","","	Example:",'	"A website for my dog"',"","	Enhanced prompt:",`	"Design a personalized Next.js website dedicated to showcasing my dog. Include sections such as a photo gallery, a biography detailing the dog's breed, age, and personality traits, and a blog for sharing stories or updates about your dog's adventures. Add a contact form for visitors to reach out with questions or comments. Ensure the website is visually appealing and easy to navigate, with a responsive design that works well on both desktop and mobile devices."`,"","	Example:",`	"Convert this to a friendly tone, maintain technical details but reduce bullets in favor of narrative. Remove any jargon like 'genie router'. Use canvas"`,"","	Enhanced prompt:",`	"Transform the provided content into a friendly narrative format while preserving all technical details. Minimize bullet points in favor of flowing prose. Eliminate any technical jargon such as 'genie router'. Incorporate the concept of using canvas elements naturally within the narrative structure to enhance the technical explanation."`,"    "].join(`
`),as=Object.freeze([Object.freeze({id:ut,nameKey:"defaultProfile",badgeKey:"badgeDefault",summaryPromptKey:"defaultPrompt",noteKey:"defaultPromptNote",prompt:ss}),Object.freeze({id:rd,nameKey:"legacyProfile",badgeKey:"badgeLegacy",summaryPromptKey:"builtinRulePrompt",noteKey:"legacyProfileNote",prompt:Am}),Object.freeze({id:nd,nameKey:"intentFirstProfile",badgeKey:"badgeIntentFirst",summaryPromptKey:"builtinRulePrompt",noteKey:"intentFirstProfileNote",prompt:Rm}),Object.freeze({id:od,nameKey:"workbuddyProfile",badgeKey:"badgeWorkbuddy",summaryPromptKey:"builtinRulePrompt",noteKey:"workbuddyProfileNote",prompt:Nm})]);function Tt(e){return as.find(t=>t.id===e)}var Im=.7,Om=ss;function hi(e,t,r,o){let n=e[0];if(n===void 0)throw new Error("No enhancement model is available");return{id:r,name:o,provider:n.provider,model:n.model,temperature:Im,reasoningEffort:"",prompt:Om}}function to(e,t){return JSON.stringify([e,t])}function fi(e){try{let t=JSON.parse(e);if(Array.isArray(t)&&t.length===2&&t.every(r=>typeof r=="string"&&r!==""))return{provider:t[0],model:t[1]}}catch{}return null}var ls="prompt-enhancer";function sd(){let e=new Set;return{request:0,handled:0,profileId:ut,subscribe(t){return e.add(t),()=>{e.delete(t)}},notify(){for(let t of[...e])t()}}}function is(e){for(let t of e)for(let r of[t?.store,t?.options?.store]){if(r==null)continue;let o=[r];try{typeof r.create=="function"&&o.unshift(r.create())}catch{}for(let n of o){let s=n?.actions?.openSection;if(typeof s=="function")return s}}}function mi(e){let t=new Error(e?"Settings navigation is unavailable: the settings panel is hosted by another plugin":"Settings navigation is unavailable");return t.code=e?"foreign-shell":"timeout",t}function ro(e,t=ls,{timeoutMs:r=5e3}={}){let o=()=>e.slots.entries("sidebar.settings")??[],n=o(),s=is(n),i=c=>{let p=c(t);return typeof p?.then=="function"?Promise.resolve(p).then(()=>!0):!0};if(s)return i(s);if(n.length>0)return Promise.reject(mi(!0));let l,a;return new Promise((c,p)=>{let d=()=>{try{let u=o(),f=is(u);f?c(f):u.length>0&&p(mi(!0))}catch(u){p(u)}};a=setTimeout(()=>p(mi(!1)),r),l=e.slots.subscribe?.("sidebar.settings",d),d()}).finally(()=>{clearTimeout(a);try{l?.()}catch{}}).then(i)}async function ad(e,t,r,o={}){let n=t.request,s=t.profileId;t.request+=1,t.profileId=typeof r=="string"&&r!==""?r:void 0;try{let i=await ro(e,ls,o);return t.notify?.(),i}catch(i){throw t.request===n+1&&(t.request=n,t.profileId=s),i}}var Mm=["slots","slots.entries","contextMenus","configForms"];function id(e,t=Mm){let r=[];return t.includes("slots")&&(typeof e?.slots?.inject!="function"||typeof e?.slots?.register!="function")&&r.push("slots"),t.includes("slots.entries")&&typeof e?.slots?.entries!="function"&&r.push("slots.entries"),t.includes("contextMenus")&&typeof e?.contextMenus?.register!="function"&&r.push("contextMenus"),t.includes("configForms")&&typeof e?.configForms?.get!="function"&&r.push("configForms"),r}function ld(){return{drafts:Object.create(null),dirty:new Set,pending:null}}function cd(e,t){let r=` ${t}`,o=120-r.length;return e.length<=o?e+r:e.slice(0,o).replace(/[\uD800-\uDBFF]$/u,"").trimEnd()+r}function dn(e){let t=new Set(e.map(s=>s.id)),r=new Set(e.map(s=>s.name)),o=new Map,n=1;return{id(){for(;t.has(`custom-${n}`);)n+=1;return`custom-${n++}`},name(s,i=!1){let l=o.get(s)??(i?1:2),a=i?cd(s,l++):s;for(;r.has(a);)a=cd(s,l++);return o.set(s,l),r.add(a),a}}}function dd(e){return e?.name??""}function cs(e,t){let r=typeof e=="string"?Tt(e):e;return r===void 0?"":t(r.nameKey)}function fr(e,t){return(Array.isArray(e)?e:[]).find(r=>r.id===t)}function ud(e,t){if(fr(e,t)===void 0)return Tt(t)}function un(e,t){let r=Array.isArray(e)?e:[],o=as.filter(s=>fr(r,s.id)===void 0).map(s=>({id:s.id,name:cs(s,t),badge:t(s.badgeKey),builtin:!0})),n=r.map(s=>({id:s.id,name:dd(s),badge:Lm(s.name),builtin:!1}));return[...o,...n]}function Lm(e){let t=typeof e=="string"?e.trim():"";if(t==="")return"??";let r=[...t];return/[\u3400-\u9fff\uf900-\ufaff]/u.test(r[0])?r[0]:r.slice(0,2).join("").toUpperCase()}function pd(e,t){let r=e?.activeProfile??ut,o=fr(e?.profiles,r);if(o!==void 0)return dd(o)||t("invalidActiveOption");let n=Tt(r);return n!==void 0?cs(n,t):t("invalidActiveOption")}function ds(e,t){return e.provider===t.provider&&e.model===t.model}function gi(e){return`${e.name} · ${e.providerName}`}function us(e){return dn(e).id()}function hd(e,t){return dn(e).name(t.trim())}function fd(e,t){return dn(e).name(t("customProfileName"),!0)}function md(e){if(e===void 0)return Number.NaN;if(typeof e.temperature=="number")return e.temperature;let t=String(e.temperature).trim();return t===""?Number.NaN:Number(t)}function gd(e,t,r=[],o=e.id){if(e.name.trim()==="")return{ok:!1,message:t("nameRequired")};if(r.some(s=>s.id!==o&&s.name===e.name.trim()))return{ok:!1,message:t("nameTaken")};if(e.provider===""||e.model==="")return{ok:!1,message:t("modelRequired")};if(e.prompt.trim()==="")return{ok:!1,message:t("promptRequired")};let n=md(e);return!Number.isFinite(n)||n<0||n>2?{ok:!1,message:t("temperatureInvalid")}:{ok:!0,value:{...e,name:e.name.trim(),temperature:n,prompt:e.prompt}}}function bi(e,t){return e!==void 0&&t!==void 0&&e.name.trim()===t.name&&e.provider===t.provider&&e.model===t.model&&md(e)===t.temperature&&e.reasoningEffort===t.reasoningEffort&&e.prompt===t.prompt}function xi(e,t){return e!==void 0&&t!==void 0&&e.name===t.name&&e.provider===t.provider&&e.model===t.model&&String(e.temperature)===String(t.temperature)&&e.reasoningEffort===t.reasoningEffort&&e.prompt===t.prompt}function bd(e){if(typeof e?.profileId=="string"&&e.profileId!=="")return e.profileId;if(typeof e?.value?.profileId=="string"&&e.value.profileId!=="")return e.value.profileId}function yi(e){let t=e?.getSnapshot?.()?.value?.activeProfile;return typeof t=="string"&&t!==""?t:void 0}var xn=ue(require("react"),1);var no=ue(require("react"),1);var Se=ue(require("react"),1),xd=require("react-dom");function yd({label:e,position:t,id:r}){let o=(0,Se.useRef)(null),[n,s]=(0,Se.useState)({left:0,top:0,visibility:"hidden"});return(0,Se.useLayoutEffect)(()=>{if(t===null||o.current===null||typeof window>"u")return;let i=o.current.getBoundingClientRect(),l=8,a=i.width/2,c=Math.max(l+a,Math.min(t.left,window.innerWidth-l-a)),p=t.side==="bottom",d=t.bottom+8+i.height<=window.innerHeight-l,u=t.top-8-i.height>=l,f=p&&d||!u;s({left:c,top:f?t.bottom+8:t.top-8,transform:f?"translate(-50%, 0)":"translate(-50%, -100%)",visibility:"visible"})},[e,t]),t===null||!e||typeof document>"u"||!document.body?null:(0,xd.createPortal)(Se.default.createElement("div",{ref:o,id:r,role:"tooltip",className:"dsh-mr-tooltip",style:n},e),document.body)}function vd(e){let[t,r]=(0,Se.useState)(null),o=(0,Se.useId)(),n=(0,Se.useCallback)(i=>{if(typeof i?.currentTarget?.getBoundingClientRect!="function")return;let l=i.currentTarget.getBoundingClientRect();r({left:l.left+l.width/2,top:l.top,bottom:l.bottom,side:e})},[e]),s=(0,Se.useCallback)(()=>{r(null)},[]);return(0,Se.useEffect)(()=>{if(t===null||typeof window>"u")return;let i=()=>{r(null)},l=a=>{a.key==="Escape"&&r(null)};return window.addEventListener("scroll",i,!0),window.addEventListener("resize",i),window.addEventListener("keydown",l),()=>{window.removeEventListener("scroll",i,!0),window.removeEventListener("resize",i),window.removeEventListener("keydown",l)}},[t]),{tip:t,tooltipId:o,hideTip:s,showTip:n}}function wd({label:e,children:t}){let{tip:r,tooltipId:o,hideTip:n,showTip:s}=vd("top"),i={"aria-describedby":r?o:void 0,onMouseEnter:s,onMouseLeave:n,onFocus:s,onBlur:n},l=t.props.disabled?Se.default.createElement("span",{...i,tabIndex:0,role:"button","aria-disabled":!0,"aria-label":e,className:"dsh-ct-disabled-action"},Se.default.cloneElement(t,{"aria-hidden":!0,onClick:void 0})):Se.default.cloneElement(t,i);return Se.default.createElement(Se.default.Fragment,null,l,Se.default.createElement(yd,{label:e,position:r,id:o}))}function mr({className:e,label:t,side:r="bottom",disabled:o=!1,busy:n=!1,onClick:s,children:i,"data-recall-trigger":l}){let{tip:a,tooltipId:c,hideTip:p,showTip:d}=vd(r);return Se.default.createElement(Se.default.Fragment,null,Se.default.createElement("button",{type:"button",className:e,"aria-label":t,"aria-describedby":a===null?void 0:c,"aria-disabled":o||void 0,"aria-busy":n||void 0,"data-recall-trigger":l,onClick:o?void 0:u=>(p(),s?.(u)),onMouseEnter:d,onMouseLeave:p,onFocus:d,onBlur:p},i),Se.default.createElement(yd,{label:t,position:a,id:c}))}var de=no.default.createElement;function ps({className:e}){return de("svg",{viewBox:"0 0 16 16",width:14,height:14,fill:"none","aria-hidden":!0,className:e},de("path",{d:"m6 3 5 5-5 5",stroke:"currentColor",strokeWidth:1.6,strokeLinecap:"round",strokeLinejoin:"round"}))}function gr({inputId:e,checked:t,disabled:r,onChange:o,labelledBy:n,describedById:s}){return de("label",{className:"dsh-mr-switch"},de("input",{id:e,type:"checkbox",checked:t,disabled:r,"aria-labelledby":n,"aria-describedby":s,onChange:i=>o(i.target.checked)}),de("span",{className:"dsh-mr-switch-track","aria-hidden":!0}))}function Dt({title:e,hint:t,titleId:r,hintId:o,control:n,controlId:s,children:i,className:l}){return de("section",{className:`dsh-mr-card${l===void 0?"":` ${l}`}`,"aria-labelledby":r},de("div",{className:"dsh-mr-card-head"},de("div",{className:"dsh-mr-card-text"},de("h3",{id:r,className:"dsh-mr-card-title"},s===void 0?e:de("label",{htmlFor:s,className:"dsh-mr-card-title-label"},e)),t===void 0?null:de("p",{id:o,className:"dsh-mr-card-hint"},t)),n===void 0?null:de("div",{className:"dsh-mr-card-control"},n)),i===void 0?null:de("div",{className:"dsh-mr-card-body"},no.default.Children.toArray(i)))}function br({title:e,hint:t,titleId:r,hintId:o,controlId:n,control:s,error:i,errorId:l,titleIsLabel:a=!0,className:c}){let p=a?"label":"span";return de("div",{className:`dsh-mr-row${c===void 0?"":` ${c}`}`},de("div",{className:"dsh-mr-row-text"},de(p,{id:r,className:"dsh-mr-row-title",htmlFor:a?n:void 0},e),t===void 0?null:de("p",{id:o,className:"dsh-mr-row-hint"},t),i===void 0?null:de("p",{id:l,className:"dsh-mr-row-error",role:"alert"},i)),de("div",{className:"dsh-mr-row-control"},s))}function kd({title:e,hint:t,titleId:r,hintId:o,controlId:n,checked:s,disabled:i,onChange:l}){return de("div",{className:"dsh-mr-toggle-cell"},de("div",{className:"dsh-mr-row-text"},de("label",{id:r,className:"dsh-mr-row-title",htmlFor:n},e),t===void 0?null:de("p",{id:o,className:"dsh-mr-row-hint"},t)),de(gr,{inputId:n,checked:s,disabled:i,onChange:l,labelledBy:r,describedById:o}))}function hs({name:e,value:t,options:r,disabled:o,onChange:n,labelledBy:s}){return de("div",{className:"dsh-mr-segment",role:"radiogroup","aria-labelledby":s},r.map(i=>de("label",{key:i.value,className:"dsh-mr-segment-option"},de("input",{id:i.id,type:"radio",name:e,value:i.value,checked:t===i.value,disabled:o,onChange:()=>n(i.value)}),de("span",null,i.label))))}function pn({summary:e,children:t,className:r}){return de("details",{className:`dsh-mr-details${r===void 0?"":` ${r}`}`},de("summary",{className:"dsh-mr-details-summary"},de(ps,{className:"dsh-mr-details-chevron"}),de("span",null,e)),de("div",{className:"dsh-mr-details-body"},no.default.Children.toArray(t)))}function _e({kind:e="status",children:t}){return t?de("div",{className:`dsh-mr-notice dsh-mr-notice-${e}`,role:e==="error"?"alert":"status"},t):null}function Sd(){return de(no.default.Fragment,null,de("span",{className:"dsh-ct-skeleton-line dsh-ct-skeleton-title"}),de("span",{className:"dsh-ct-skeleton-line"}),de("span",{className:"dsh-ct-skeleton-line dsh-ct-skeleton-short"}))}var _m={add:"M8 3v10M3 8h10",clear:"M4 4l8 8m0-8-8 8",use:"M5 2.8 13 8l-8 5.2Z",info:"M14 8A6 6 0 1 1 2 8a6 6 0 0 1 12 0ZM8 7.5V11m0-6v.2",edit:"M10.8 2.6a1.8 1.8 0 0 1 2.6 2.6l-7.5 7.5-3.5.9.9-3.5ZM9.7 3.7l2.6 2.6",remove:"M2.5 4.5h11M6 4V2h4v2M4 5l.7 8.5h6.6L12 5M7 7v4m2-4v4",refresh:"M2.5 7a5.6 5.6 0 0 1 10-2l1 1M13.5 3v3h-3m3 3a5.6 5.6 0 0 1-10 2l-1-1m0 3v-3h3",busy:"M13.5 8A5.5 5.5 0 1 1 8 2.5",probe:"M1 8h3l2-5 3.5 10L12 8h3",restart:"M8 2v6M4.3 4a5.5 5.5 0 1 0 7.4 0",reset:"M2 3v4h4M2.3 6.8A5.7 5.7 0 1 1 3 11",copy:"M6 6h7.5v7.5H6zM3.5 10h-1V2.5H10v1",done:"M2.7 8.4l3.5 3.4 7-7.5",save:"M2.5 2.5h8.3l2.7 2.7v8.3h-11ZM5 13V9h6v4M5 3v3h5V3",unlink:"m6 8-1 1a2 2 0 0 0 3 3l1-1m1-3 1-1a2 2 0 0 0-3-3L7 5M2 2l12 12",scan:"M2 6V2h4m4 0h4v4m0 4v4h-4m-4 0H2v-4m2-2h8",translate:"M2 4h7M5.5 2v2m2 0c-.5 4-3 6-6 7m2-5q1 2.5 4 4m.5 4 3.2-8 3.2 8M9 11.5h4.5"};function ke(e,t,r){let o=de("button",{type:"button",className:"dsh-mr-btn","aria-label":t,"data-ct-icon":e,...r},t);return de(wd,{label:t},o)}var Ed=`
.dsh-ct-disabled-action{display:inline-flex;border-radius:var(--dsw-radius-sm,8px);cursor:not-allowed}
.dsh-ct-disabled-action>button{pointer-events:none}
.dsh-ct-disabled-action:focus-visible{outline:2px solid var(--dsw-focus-ring-color,Highlight);outline-offset:2px}
@keyframes dsh-ct-spin{to{transform:rotate(360deg)}}
@supports (mask-image:linear-gradient(black,black)) {
  @media (forced-colors:none) {
    ${Object.entries(_m).map(([e,t])=>`[data-ct-icon=${e}]{--ct-symbol:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='1.45' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='${t}'/%3E%3C/svg%3E")}`).join(`
`)}
    button[data-ct-icon]:is(.dsh-mr-btn,.dsh-pe-btn){position:relative;flex:none;inline-size:32px;block-size:32px;padding:0;gap:0;font-size:0;line-height:0;border-radius:8px}
    button[data-ct-icon]::before{content:'';flex:none;width:16px;height:16px;background:currentColor;mask:var(--ct-symbol) center/contain no-repeat}
    button[data-ct-icon]:not(.dsh-mr-btn-primary,.dsh-ct-hub-btn-use){background:transparent;border-color:transparent;color:var(--dsw-alias-label-secondary,GrayText);box-shadow:none}
    button[data-ct-icon=done]:not(.dsh-mr-btn-primary){color:var(--dsw-alias-state-success-primary,#168447)}
    button[data-ct-icon]:not(:disabled):active{opacity:.7}
    @media (hover:hover) and (pointer:fine) {
      button[data-ct-icon]:not(.dsh-mr-btn-primary):hover:enabled{background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas)));color:var(--dsw-alias-link,#2563eb)}
      button[data-ct-icon=remove]:not(.dsh-mr-btn-primary):hover:enabled{color:var(--dsw-alias-state-error-primary,#dc2626)}
    }
    @media (prefers-reduced-motion:no-preference){button[data-ct-icon=busy]::before{animation:dsh-ct-spin .8s linear infinite}}
    @media (pointer:coarse){button[data-ct-icon]:is(.dsh-mr-btn,.dsh-pe-btn){inline-size:40px;block-size:40px}}
  }
}`,hn=`
.dsh-ct-hub-search{flex:1 1 auto;min-width:0;box-sizing:border-box;height:34px;padding:0 12px;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:9px;background:var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas));color:var(--dsw-alias-label-primary,CanvasText);font:inherit;font-size:13px;line-height:20px}
.dsh-ct-hub-search:focus{outline:none;border-color:var(--dsw-alias-link,#2563eb);box-shadow:0 0 0 2px color-mix(in srgb,var(--dsw-alias-link,#2563eb) 15%,transparent)}
/* ---------- General settings row (unchanged behavior) ---------- */
.dsh-mr-settings-row{display:flex;flex-direction:column;width:100%;border-bottom:.5px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent))}
.dsh-mr-settings-link{display:flex;align-items:center;justify-content:space-between;gap:24px;width:100%;padding:16px 0;border:0;background:transparent;color:var(--dsw-alias-label-primary,CanvasText);font:inherit;text-align:left;cursor:pointer;border-radius:8px;transition:background-color .16s ease}
.dsh-mr-settings-link:hover{background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas)))}
.dsh-mr-settings-link:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:2px}
.dsh-mr-settings-text{display:flex;flex-direction:column;gap:4px;min-width:0}
.dsh-mr-settings-title{font-size:14px;line-height:22px}
.dsh-mr-settings-desc{color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px}
.dsh-mr-settings-value{display:inline-flex;align-items:center;gap:6px;flex:none;color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px}

/* ---------- Page frame ---------- */
.dsh-mr-settings-page{overflow-wrap:anywhere;display:flex;flex-direction:column;gap:12px;width:100%;max-width:760px;height:100%;min-height:0;box-sizing:border-box;color:var(--dsw-alias-label-primary,CanvasText);container-type:inline-size}
.dsh-mr-page-head{display:flex;align-items:flex-start;gap:14px;min-width:0;flex:none}
.dsh-mr-page-icon{color:var(--dsw-alias-link,#2563eb);flex:none;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:11px;background:var(--dsw-alias-bg-layer-1,Canvas)}
.dsh-mr-page-head-text{display:flex;flex-direction:column;gap:3px;min-width:0;padding-top:1px}
.dsh-mr-page-head h2{margin:0;font-size:20px;line-height:28px;font-weight:600}
.dsh-mr-page-sub{margin:0;color:var(--dsw-alias-label-secondary,GrayText);font-size:13px;line-height:20px}
.dsh-mr-about{margin-top:-4px;flex:none}
.dsh-mr-about summary{display:inline-flex;align-items:center;gap:5px;padding:2px 0;border-radius:6px;color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px;cursor:pointer;list-style:none;user-select:none}
.dsh-mr-about summary::-webkit-details-marker{display:none}
.dsh-mr-about summary:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:2px}
.dsh-mr-about-chevron{flex:none;color:var(--dsw-alias-label-tertiary,GrayText);transition:transform .16s ease}
.dsh-mr-about[open] .dsh-mr-about-chevron{transform:rotate(90deg)}
.dsh-mr-about p{margin:6px 0 0;color:var(--dsw-alias-label-tertiary,GrayText);font-size:12px;line-height:18px}

/* ---------- Tabs ---------- */
.dsh-mr-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px;padding:2px;border-radius:10px;background:var(--dsw-alias-interactive-bg-hover,color-mix(in srgb,var(--dsw-alias-label-primary,CanvasText) 6%,transparent));flex:none}
.dsh-mr-panels{display:flex;flex-direction:column;flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain}
.dsh-mr-tab{min-height:32px;padding:4px 6px;overflow-wrap:anywhere;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary,GrayText);font:inherit;font-size:13px;line-height:20px;font-weight:500;cursor:pointer;transition:background-color .16s ease,color .16s ease,box-shadow .16s ease}
.dsh-mr-tab:hover:not([aria-selected=true]){color:var(--dsw-alias-label-primary,CanvasText)}
.dsh-mr-tab[aria-selected=true]{background:var(--dsw-alias-bg-layer-1,Canvas);color:var(--dsw-alias-label-primary,CanvasText);box-shadow:0 0 0 .5px var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent))}
.dsh-mr-tab:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:1px}
.dsh-mr-panel{display:flex;flex-direction:column;gap:12px}
.dsh-mr-panel[hidden]{display:none}

/* ---------- Cards ---------- */
.dsh-mr-card{border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:12px;background:var(--dsw-alias-bg-layer-1,Canvas);padding:0 16px}
.dsh-mr-card-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;min-height:44px;padding:12px 0;box-sizing:border-box}
.dsh-mr-card-text{display:flex;flex-direction:column;gap:3px;min-width:0}
.dsh-mr-card-title{margin:0;font-size:14px;line-height:20px;font-weight:600;color:var(--dsw-alias-label-primary,CanvasText)}
.dsh-mr-card-title-label{cursor:pointer}
.dsh-mr-card-hint{margin:0;color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px}
.dsh-mr-card-control{flex:none;display:flex;align-items:center;min-height:20px}
.dsh-mr-card-body{display:flex;flex-direction:column;gap:0;padding-bottom:12px}
.dsh-mr-card-body>.dsh-mr-notice{margin-top:8px}

/* ---------- Setting rows ---------- */
.dsh-mr-row{display:flex;align-items:flex-start;justify-content:space-between;gap:18px;padding:8px 0;border-top:.5px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent))}
.dsh-mr-row:first-child{border-top:0;padding-top:2px}
.dsh-mr-row-text{display:flex;flex-direction:column;gap:2px;min-width:0;padding-top:5px}
.dsh-mr-row-title{color:var(--dsw-alias-label-primary,CanvasText);font-size:13px;line-height:20px;font-weight:500}
.dsh-mr-row-hint{margin:0;color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px}
.dsh-mr-row-error{margin:2px 0 0;color:var(--dsw-alias-state-error-primary,#dc2626);font-size:12px;line-height:18px}
.dsh-mr-row-control{flex:none;display:flex;align-items:center;min-height:32px}
.dsh-mr-input{box-sizing:border-box;width:92px;height:32px;padding:0 9px;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:8px;background:var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas));color:var(--dsw-alias-label-primary,CanvasText);font:inherit;font-size:13px;line-height:20px;text-align:right;font-variant-numeric:tabular-nums;transition:border-color .16s ease,box-shadow .16s ease}
.dsh-mr-input:focus{outline:none;border-color:var(--dsw-alias-link,#2563eb);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-link,#2563eb) 18%,transparent)}
.dsh-mr-input:disabled{opacity:.5;cursor:default}
.dsh-mr-input[aria-invalid=true]{border-color:var(--dsw-alias-state-error-primary,#dc2626);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 15%,transparent)}
.dsh-mr-input-text{width:168px;text-align:left;font-variant-numeric:normal}

/* ---------- Switch ---------- */
.dsh-mr-switch{position:relative;display:inline-flex;flex:none;width:36px;height:20px;cursor:pointer}
.dsh-mr-switch input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
.dsh-mr-switch-track{position:absolute;inset:0;border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-label-primary,CanvasText) 18%,transparent);transition:background-color .16s ease}
.dsh-mr-switch-track::after{content:'';position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.18);transition:transform .16s ease}
.dsh-mr-switch input:checked+.dsh-mr-switch-track{background:var(--dsw-alias-link,#2563eb)}
.dsh-mr-switch input:checked+.dsh-mr-switch-track::after{transform:translateX(16px)}
.dsh-mr-switch input:focus-visible+.dsh-mr-switch-track{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:2px}
.dsh-mr-switch input:disabled{cursor:default}
.dsh-mr-switch input:disabled+.dsh-mr-switch-track{opacity:.5}

/* ---------- Two-column switch grid ---------- */
.dsh-mr-toggle-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 18px}
.dsh-mr-toggle-cell{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:8px 0}
.dsh-mr-toggle-cell .dsh-mr-row-text{padding-top:2px}

/* ---------- Segmented radios ---------- */
.dsh-mr-segment{display:inline-grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px;padding:2px;border-radius:9px;background:var(--dsw-alias-interactive-bg-hover,color-mix(in srgb,var(--dsw-alias-label-primary,CanvasText) 6%,transparent))}
.dsh-mr-segment-option{position:relative;display:grid;cursor:pointer}
.dsh-mr-segment-option input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
.dsh-mr-segment-option span{display:grid;place-items:center;padding:5px 10px;border-radius:7px;color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px;white-space:nowrap;transition:background-color .16s ease,color .16s ease}
.dsh-mr-segment-option input:checked+span{background:var(--dsw-alias-bg-layer-1,Canvas);color:var(--dsw-alias-label-primary,CanvasText);box-shadow:0 0 0 .5px var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent))}
.dsh-mr-segment-option input:focus-visible+span{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:1px}
.dsh-mr-segment-option input:disabled+span{opacity:.5;cursor:default}

/* ---------- Details ---------- */
.dsh-mr-details{margin-top:2px}
.dsh-mr-details-summary{display:inline-flex;align-items:center;gap:5px;padding:2px 0;border-radius:6px;color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px;cursor:pointer;list-style:none;user-select:none}
.dsh-mr-details-summary::-webkit-details-marker{display:none}
.dsh-mr-details-summary:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:2px}
.dsh-mr-details-chevron{flex:none;color:var(--dsw-alias-label-tertiary,GrayText);transition:transform .16s ease}
.dsh-mr-details[open] .dsh-mr-details-chevron{transform:rotate(90deg)}
.dsh-mr-details-body{display:flex;flex-direction:column;gap:8px;padding:8px 0 2px 19px}
.dsh-mr-details-text{margin:0;color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px;overflow-wrap:anywhere}

/* ---------- Actions, notices and footer outside the scrolling panels ---------- */
/* Settings-page action rows wrap; message action rows use the fixed-height
   .dsh-mr-actions from the recall stylesheet. Distinct classes avoid the two
   stylesheets overwriting each other's height/wrap when both are mounted. */
.dsh-mr-settings-actions{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
.dsh-mr-card-actions{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:8px;margin-top:8px;border-top:.5px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent))}
.dsh-mr-card-actions button[data-ct-icon=save]:enabled{color:var(--dsw-alias-link,#2563eb);background:color-mix(in srgb,currentColor 9%,transparent)}
.dsh-mr-btn{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:32px;padding:0 14px;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary,CanvasText);font:inherit;font-size:13px;line-height:20px;cursor:pointer;transition:background-color .16s ease,border-color .16s ease,opacity .16s ease}
.dsh-mr-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas)))}
.dsh-mr-btn:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:2px}
.dsh-mr-btn:disabled{opacity:.5;cursor:default}
.dsh-mr-btn-primary{background:var(--dsw-alias-state-business-primary,var(--dsw-alias-link,#2563eb));border-color:transparent;color:#fff;font-weight:500}
.dsh-mr-btn-primary:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 86%,#000);border-color:transparent}
.dsh-mr-notice{display:flex;align-items:flex-start;gap:8px;padding:8px 10px;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:8px;background:var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas));color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px}
.dsh-mr-notice-error{color:var(--dsw-alias-state-error-primary,#dc2626);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 35%,var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent)));background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 8%,transparent)}
.dsh-mr-notice-status{color:var(--dsw-alias-label-secondary,GrayText)}
.dsh-mr-notice-warn{color:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 78%,var(--dsw-alias-label-primary,#111827));border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 35%,var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent)));background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 8%,transparent)}
.dsh-mr-footer{position:relative;z-index:3;display:flex;align-items:center;justify-content:space-between;gap:8px;flex:none;padding-top:12px;border-top:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));background:var(--dsw-alias-bg-layer-1,Canvas)}
.dsh-mr-settings-page>.dsh-mr-notice{flex:none}
.dsh-mr-footer-status{min-width:0;color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px}
.dsh-mr-footer-status-error{color:var(--dsw-alias-state-error-primary,#dc2626)}
.dsh-mr-footer-status-ok{color:color-mix(in srgb,var(--dsw-alias-state-success-primary,#16a34a) 78%,var(--dsw-alias-label-primary,#111827))}
.dsh-mr-footer-actions{display:flex;flex:none;gap:6px;max-width:100%;flex-wrap:wrap}
@media (forced-colors:active){
  .dsh-mr-footer,.dsh-mr-card-actions{flex-wrap:wrap}
  .dsh-mr-btn{height:auto;min-height:32px;max-width:100%}
  .dsh-mr-tab[aria-selected=true],.dsh-mr-segment-option input:checked+span{outline:1px solid Highlight}
  .dsh-mr-switch input{opacity:1}
  .dsh-mr-switch-track{display:none}
}

/* ---------- Loading placeholders ---------- */
.dsh-ct-skeleton{pointer-events:none}
.dsh-ct-skeleton-line{display:block;height:10px;border-radius:6px;background:color-mix(in srgb,var(--dsw-alias-label-primary,CanvasText) 8%,transparent);animation:dsh-ct-shimmer 1.2s ease-in-out infinite}
.dsh-ct-skeleton-line+.dsh-ct-skeleton-line{margin-top:8px}
.dsh-ct-skeleton-title{width:45%;height:12px}
.dsh-ct-skeleton-short{width:60%}
@keyframes dsh-ct-shimmer{0%,100%{opacity:.55}50%{opacity:1}}

/* Keep the click target still while pointing or tabbing through results. */
.dsh-ct-card:focus-within{border-color:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 48%,var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent)))}
@media (hover:hover) and (pointer:fine){.dsh-ct-card:hover{border-color:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 34%,var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent)))}}
/* The controls must adapt to the card, not the width of both columns. */
#dsh-mr-panel-tools>.dsh-mr-card{min-width:0;container-type:inline-size}
#dsh-mr-panel-tools>.dsh-mr-details{grid-column:1/-1}
@container (max-width:480px){
  .dsh-mr-card-head:has(.dsh-mr-segment){flex-direction:column;gap:8px;align-items:stretch}
  .dsh-mr-card-control .dsh-mr-segment{width:100%;box-sizing:border-box}
  .dsh-mr-card-control .dsh-mr-segment-option span{white-space:normal;text-align:center}
}
@container (min-width:540px){
  #dsh-mr-panel-tools:not([hidden]){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-content:start}
}
@container (max-width:520px){
  .dsh-mr-toggle-grid{grid-template-columns:1fr}
  .dsh-mr-input-text{width:140px}
}
@container (max-width:539px){
  .dsh-mr-row-segment{flex-direction:column;align-items:stretch;gap:6px}
  .dsh-mr-row-segment .dsh-mr-segment{width:100%;box-sizing:border-box}
  .dsh-mr-row-segment .dsh-mr-segment-option span{text-align:center;white-space:normal}
}
@container (max-width:420px){
  .dsh-mr-row-input{flex-direction:column;align-items:stretch;gap:6px}
  .dsh-mr-row-input .dsh-mr-row-text{padding-top:0}
  .dsh-mr-row-input .dsh-mr-row-control{width:100%}
  .dsh-mr-row-input .dsh-mr-input-text{width:100%}
}
@media(prefers-reduced-motion:reduce){
  .dsh-mr-btn,.dsh-mr-tab,.dsh-mr-switch-track,.dsh-mr-switch-track::after,.dsh-mr-details-chevron,.dsh-mr-about-chevron,.dsh-mr-segment-option span{transition:none}
  .dsh-ct-skeleton-line{animation:none}
}
`;var fs=ue(require("react"),1),X=fs.default.createElement;function Td(){let e=(0,fs.useId)(),t=`dsh-pe-sparkle-${e}`,r=`dsh-pe-sparkle-soft-${e}`;return X("svg",{viewBox:"0 0 16 16",width:16,height:16,fill:"none","aria-hidden":!0,className:"dsh-pe-icon-sparkle"},X("defs",null,X("linearGradient",{id:t,x1:2,y1:2,x2:14,y2:13,gradientUnits:"userSpaceOnUse"},X("stop",{stopColor:"#5B8DEF"}),X("stop",{offset:1,stopColor:"#2563EB"})),X("linearGradient",{id:r,x1:1,y1:9,x2:8,y2:16,gradientUnits:"userSpaceOnUse"},X("stop",{stopColor:"#8FB3FF"}),X("stop",{offset:1,stopColor:"#3964FE"}))),X("path",{d:"M8.2 1.4C8.7 4.9 10 6.2 13.5 6.7C10 7.2 8.7 8.5 8.2 12C7.7 8.5 6.4 7.2 2.9 6.7C6.4 6.2 7.7 4.9 8.2 1.4Z",fill:`url(#${t})`}),X("path",{d:"M4.1 10.1C4.3 11.9 5 12.6 6.8 12.9C5 13.2 4.3 13.9 4.1 15.7C3.8 13.9 3.1 13.2 1.3 12.9C3.1 12.6 3.8 11.9 4.1 10.1Z",fill:`url(#${r})`}))}function ms(){return X("svg",{viewBox:"0 0 16 16",width:16,height:16,fill:"none","aria-hidden":!0,className:"dsh-pe-icon-spinner"},X("circle",{cx:8,cy:8,r:6,stroke:"currentColor",strokeWidth:2,strokeOpacity:.2}),X("path",{d:"M8 2a6 6 0 0 1 6 6",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round"}))}function gs(){return X("svg",{viewBox:"0 0 16 16",width:16,height:16,fill:"none","aria-hidden":!0,className:"dsh-pe-icon-undo"},X("path",{d:"M2 8a6 6 0 1 0 1.76-4.24L2 5.5",stroke:"currentColor",strokeWidth:1.8,strokeLinecap:"round",strokeLinejoin:"round"}),X("path",{d:"M2 2v3.5h3.5",stroke:"currentColor",strokeWidth:1.8,strokeLinecap:"round",strokeLinejoin:"round"}))}function bs(){return X("svg",{viewBox:"0 0 16 16",width:14,height:14,fill:"none","aria-hidden":!0},X("path",{d:"m6 3 5 5-5 5",stroke:"currentColor",strokeWidth:1.6,strokeLinecap:"round",strokeLinejoin:"round"}))}function xs(){return X("svg",{viewBox:"0 0 16 16",width:14,height:14,fill:"none","aria-hidden":!0},X("path",{d:"m3 6 5 5 5-5",stroke:"currentColor",strokeWidth:1.6,strokeLinecap:"round",strokeLinejoin:"round"}))}function Cd(){return X("svg",{viewBox:"0 0 16 16",width:15,height:15,fill:"none","aria-hidden":!0},X("path",{d:"M8 3.25v9.5M3.25 8h9.5",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round"}))}function Ad(){return X("svg",{viewBox:"0 0 16 16",width:14,height:14,fill:"none","aria-hidden":!0},X("path",{d:"M11.3 2.4a1.6 1.6 0 0 1 2.3 2.3L5.9 12.4l-3.2.9.9-3.2 7.7-7.7Z",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round",strokeLinejoin:"round"}),X("path",{d:"m10 3.7 2.3 2.3",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round",strokeLinejoin:"round"}))}function Rd(){return X("svg",{viewBox:"0 0 16 16",width:14,height:14,fill:"none","aria-hidden":!0},X("path",{d:"M3.2 4.4h9.6M6.3 4.4V3.1a1 1 0 0 1 1-1h1.4a1 1 0 0 1 1 1v1.3",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round",strokeLinejoin:"round"}),X("path",{d:"M4.4 4.4l.6 8.1a1 1 0 0 0 1 .9h4a1 1 0 0 0 1-.9l.6-8.1",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round",strokeLinejoin:"round"}),X("path",{d:"M6.6 7v3.6M9.4 7v3.6",stroke:"currentColor",strokeWidth:1.4,strokeLinecap:"round"}))}function Nd(){return X("svg",{viewBox:"0 0 16 16",width:14,height:14,fill:"none","aria-hidden":!0},X("path",{d:"M8 2.8v6.4M5.6 7l2.4 2.4L10.4 7",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round",strokeLinejoin:"round"}),X("path",{d:"M3.4 12.6h9.2",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round"}))}function Id(){return X("svg",{viewBox:"0 0 16 16",width:14,height:14,fill:"none","aria-hidden":!0},X("path",{d:"M8 9.2V2.8M5.6 5.2 8 2.8l2.4 2.4",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round",strokeLinejoin:"round"}),X("path",{d:"M3.4 12.6h9.2",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round"}))}function Od(){return X("svg",{viewBox:"0 0 16 16",width:14,height:14,fill:"none","aria-hidden":!0},X("path",{d:"M6 3.9 12 8l-6 4.1V3.9Z",stroke:"currentColor",strokeWidth:1.5,strokeLinejoin:"round"}))}function Kt(){return X("svg",{viewBox:"0 0 16 16",width:14,height:14,fill:"none","aria-hidden":!0},X("path",{d:"m3.5 8.5 3 3 6-7",stroke:"currentColor",strokeWidth:1.8,strokeLinecap:"round",strokeLinejoin:"round"}))}function oo(){return X("svg",{viewBox:"0 0 16 16",width:14,height:14,fill:"none","aria-hidden":!0},X("circle",{cx:8,cy:8,r:6.25,stroke:"currentColor",strokeWidth:1.5}),X("path",{d:"M8 4.8v3.6",stroke:"currentColor",strokeWidth:1.6,strokeLinecap:"round"}),X("circle",{cx:8,cy:11.1,r:.9,fill:"currentColor"}))}function Md(){return X("svg",{viewBox:"0 0 16 16",width:14,height:14,fill:"none","aria-hidden":!0},X("path",{d:"M8 1.9 14.6 13H1.4L8 1.9Z",stroke:"currentColor",strokeWidth:1.5,strokeLinejoin:"round"}),X("path",{d:"M8 6.4v3",stroke:"currentColor",strokeWidth:1.6,strokeLinecap:"round"}),X("circle",{cx:8,cy:11.3,r:.9,fill:"currentColor"}))}function fn(){return X("svg",{viewBox:"0 0 16 16",width:14,height:14,fill:"none","aria-hidden":!0},X("path",{d:"m4 4 8 8M12 4l-8 8",stroke:"currentColor",strokeWidth:1.6,strokeLinecap:"round"}))}function Ld(){return X("svg",{viewBox:"0 0 16 16",width:14,height:14,fill:"none","aria-hidden":!0},X("circle",{cx:8,cy:8,r:6.25,stroke:"currentColor",strokeWidth:1.5}),X("path",{d:"M8 7.2v3.4",stroke:"currentColor",strokeWidth:1.6,strokeLinecap:"round"}),X("circle",{cx:8,cy:5.2,r:.9,fill:"currentColor"}))}function _d({size:e=16}){return X("svg",{viewBox:"0 0 16 16",width:e,height:e,fill:"none","aria-hidden":!0},X("path",{d:"M2 4.5h12M2 8h12M2 11.5h12",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round"}),X("circle",{cx:6,cy:4.5,r:1.4,fill:"currentColor"}),X("circle",{cx:11,cy:8,r:1.4,fill:"currentColor"}),X("circle",{cx:7.5,cy:11.5,r:1.4,fill:"currentColor"}))}function Dd({size:e=16}){return X("svg",{viewBox:"0 0 16 16",width:e,height:e,fill:"none","aria-hidden":!0},X("path",{d:"M8 2.3c.36 2.36 1.34 3.34 3.7 3.7-2.36.36-3.34 1.34-3.7 3.7-.36-2.36-1.34-3.34-3.7-3.7 2.36-.36 3.34-1.34 3.7-3.7Z",stroke:"currentColor",strokeWidth:1.25,strokeLinejoin:"round"}),X("path",{d:"M3.3 12.5h9.4",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round"}))}function Pd({size:e=28}){return X("svg",{viewBox:"0 0 36 36",width:e,height:e,fill:"none","aria-hidden":!0},X("rect",{x:6.5,y:4.5,width:16,height:21,rx:4,fill:"#7CB7FF",fillOpacity:.55}),X("rect",{x:13.5,y:10.5,width:16.5,height:21,rx:4,fill:"#4A65E8"}),X("rect",{x:17.5,y:16,width:9,height:2.3,rx:1.15,fill:"#FFFFFF",fillOpacity:.95}),X("rect",{x:17.5,y:20.4,width:6.2,height:2.3,rx:1.15,fill:"#FFFFFF",fillOpacity:.75}),X("path",{d:"M26.4 7.4c.5 2.66 1.64 3.8 4.3 4.3-2.66.5-3.8 1.64-4.3 4.3-.5-2.66-1.64-3.8-4.3-4.3 2.66-.5 3.8-1.64 4.3-4.3Z",fill:"#45D9E7"}))}var vi=ue(require("react"),1);var Ve=ue(require("react"),1),$d=require("react-dom"),so=Ve.default.createElement;function Dm(e,t,r){let n=t.width/2,s=Math.max(8+n,Math.min(e.left,r-8-n)),i=e.top-t.height>=8;return{below:!i,left:s,top:i?e.top:e.bottom+8,transform:i?"translate(-50%, -100%)":"translate(-50%, 0)"}}function Pm({label:e,position:t,id:r}){let[o,n]=(0,Ve.useState)({left:0,top:0,visibility:"hidden"}),[s,i]=(0,Ve.useState)(!1);return(0,Ve.useLayoutEffect)(()=>{if(t===null||typeof document.getElementById!="function")return;let l=document.getElementById(r);if(l===null)return;let a=Dm(t,l.getBoundingClientRect(),window.innerWidth);i(a.below),n({left:a.left,top:a.top,transform:a.transform,visibility:"visible"})},[r,e,t]),t===null?null:(0,$d.createPortal)(so("div",{id:r,role:"tooltip",className:`dsh-pe-tooltip${s?" dsh-pe-tooltip--below":" dsh-pe-tooltip--above"}`,style:o},e),document.body)}function Dr({buttonProps:e,hint:t,children:r}){let o=(0,Ve.useId)(),[n,s]=(0,Ve.useState)(null),i=(0,Ve.useRef)(null),l=(0,Ve.useCallback)(()=>{clearTimeout(i.current),s(null)},[]),a=(f,h)=>{let g=f.currentTarget?.getBoundingClientRect?.();if(!g)return;clearTimeout(i.current);let b=()=>s({left:g.left+g.width/2,top:g.top-8,bottom:g.bottom});h?b():i.current=setTimeout(b,400)};(0,Ve.useEffect)(()=>()=>clearTimeout(i.current),[]),(0,Ve.useEffect)(()=>{if(!n||typeof window>"u")return;let f=h=>{h.key==="Escape"&&l()};return window.addEventListener("scroll",l,!0),window.addEventListener("resize",l),window.addEventListener("keydown",f),()=>{window.removeEventListener("scroll",l,!0),window.removeEventListener("resize",l),window.removeEventListener("keydown",f)}},[n,l]);let c=e["aria-label"],p=e.disabled===!0,d={"aria-describedby":n?o:void 0,onMouseEnter:f=>a(f,!1),onMouseLeave:l,onFocus:f=>a(f,!0),onBlur:l},u=so("button",{type:"button",...e,...p?{"aria-hidden":!0}:d,onClick:p?void 0:f=>{l(),e.onClick?.(f)}},r);return so(Ve.default.Fragment,null,p?so("span",{...d,className:"dsh-pe-disabled-anchor",tabIndex:0,role:"button","aria-label":c,"aria-disabled":!0},u):u,n?so(Pm,{position:n,id:o,label:t||c}):null)}var B=vi.default.createElement,$m={ok:Kt,error:oo,warn:Md};function xr({kind:e,children:t}){if(t==null||t==="")return null;let r=$m[e]??null;return B("div",{className:`dsh-pe-notice dsh-pe-notice-${e}`,role:e==="error"?"alert":"status"},r===null?null:B("span",{className:"dsh-pe-notice-icon","aria-hidden":!0},B(r)),t)}function ys({label:e,htmlFor:t,wide:r,hint:o,children:n}){return B("div",{className:`dsh-pe-field${r?" dsh-pe-field-wide":""}`},B("label",{htmlFor:t},e),n,o===void 0?null:B("p",{className:"dsh-pe-hint"},o))}function Fd({size:e=16}){return B(Dd,{size:e})}function Bd({t:e,profile:t,activeBuiltin:r,activeExists:o,isCreating:n,routes:s,modelsStatus:i}){if(n||!o)return null;let l=(f,h,g,b)=>B("div",{className:`dsh-pe-summary-row${b===void 0?"":` ${b}`}`,"data-line":f},B("div",{className:"dsh-pe-summary-label"},h),B("div",{className:"dsh-pe-summary-value"},g));if(r!==void 0)return B("div",{className:"dsh-pe-summary","data-summary":r.id===ut?"default":"builtin-rule"},l("model",e("summaryModelLabel"),e("defaultModel")),l("temperature",e("temperature"),e("defaultTemperature")),l("reasoning",e("reasoning"),e("defaultReasoning")),l("prompt",e("prompt"),e(r.summaryPromptKey),"dsh-pe-summary-prompt"));if(t===void 0)return null;let a=s.find(f=>ds(f,t)),c=a===void 0?t.model:gi(a),p=t.reasoningEffort===""?e("reasoningDefault"):a?.reasoningEfforts?.find(f=>f.id===t.reasoningEffort)?.name??t.reasoningEffort,d=i!=="ready",u=typeof t.prompt=="string"?t.prompt:"";return B("div",{className:"dsh-pe-summary","data-summary":"custom"},l("model",e("summaryModelLabel"),d?"…":c),l("temperature",e("temperature"),Number.isFinite(t.temperature)?String(t.temperature):"…"),l("reasoning",e("reasoning"),d?"…":p),l("prompt",e("prompt"),u.trim()===""?e("promptEmptySummary"):u,"dsh-pe-summary-prompt"))}function Hd(e,t,r,o){let n=e(t?"hidePrompt":"showPrompt");return B(Dr,{buttonProps:{className:"dsh-pe-icon-btn","aria-expanded":t,"aria-controls":r,"aria-label":n,onClick:o}},B(t?xs:bs),B("span",{className:"dsh-pe-sr-only"},n))}function Fm({t:e,rule:t,promptOpen:r,setPromptOpen:o,onDuplicate:n,duplicateDisabled:s}){return B("div",{id:"dsh-pe-profile-editor",className:"dsh-pe-editor"},B("div",{className:"dsh-pe-readonly"},B("div",{className:"dsh-pe-readonly-item"},B("span",null,e("model")),B("span",null,e("defaultModel"))),B("div",{className:"dsh-pe-readonly-item"},B("span",null,e("temperature")),B("span",null,e("defaultTemperature"))),B("div",{className:"dsh-pe-readonly-item"},B("span",null,e("reasoning")),B("span",null,e("defaultReasoning"))),B("div",{className:"dsh-pe-readonly-item"},B("span",null,e("prompt")),B("span",null,e(t.summaryPromptKey)))),B("p",{className:"dsh-pe-hint"},e(t.noteKey)),B("div",{className:"dsh-pe-actions"},ke("copy",e("duplicateBuiltin"),{id:"dsh-pe-duplicate-builtin",className:"dsh-pe-btn",disabled:s,title:e(s?"duplicateBuiltinDisabled":"duplicateBuiltinHint"),onClick:n})),B("div",{className:r?"dsh-pe-prompt-box":void 0},B("div",{className:"dsh-pe-prompt-head"},B("strong",null,e("promptConfiguration")),Hd(e,r,"dsh-pe-default-prompt",()=>{o(i=>!i)})),r?B("div",{className:"dsh-pe-field dsh-pe-field-wide"},B("textarea",{id:"dsh-pe-default-prompt",readOnly:!0,value:t.prompt,"aria-label":e("prompt"),spellCheck:!1})):null))}function jd(e){return B(Fm,{...e,rule:e.rule??{...Tt(ut)}})}function Ud({t:e,draft:t,writable:r,busy:o,dirty:n,isCreating:s,validation:i,routes:l,modelsStatus:a,promptOpen:c,onUpdate:p,onSave:d,onDiscard:u,onCancelCreate:f,onTogglePrompt:h}){if(t===void 0)return null;let g=l.find(I=>ds(I,t)),b=g===void 0?[{provider:t.provider,providerName:t.provider,model:t.model,name:t.model,reasoningEfforts:[]},...l]:l,m=g?.reasoningEfforts??[],w=t.reasoningEffort===""||m.some(I=>I.id===t.reasoningEffort),E=i!==null&&!i.ok,T=E?i.message:"",v=T===e("nameRequired")||T===e("nameTaken"),C=T===e("modelRequired"),N=T===e("promptRequired"),M=T===e("temperatureInvalid"),_="dsh-pe-validation-error",S=s||n;return B("div",{id:"dsh-pe-profile-editor",className:"dsh-pe-editor"},B("div",{className:"dsh-pe-fields"},B(ys,{label:e("profileName"),htmlFor:"dsh-pe-profile-name"},B("input",{id:"dsh-pe-profile-name",type:"text",value:t.name,maxLength:80,disabled:o||!r,"aria-invalid":v?"true":void 0,"aria-describedby":v?_:void 0,onChange:I=>{p({name:I.target.value})}})),B(ys,{label:e("model"),htmlFor:"dsh-pe-model"},B("select",{id:"dsh-pe-model",value:to(t.provider,t.model),disabled:o||!r,"aria-invalid":C?"true":void 0,"aria-describedby":C?_:void 0,onChange:I=>{let D=fi(I.target.value);if(D===null)return;let F=l.find(L=>ds(L,{...D,name:""}))?.reasoningEfforts?.some(L=>L.id===t.reasoningEffort)?t.reasoningEffort:"";p({...D,reasoningEffort:F})}},b.map(I=>B("option",{key:to(I.provider,I.model),value:to(I.provider,I.model)},gi(I))))),B(ys,{label:e("temperature"),htmlFor:"dsh-pe-temperature",hint:M?e("temperatureInvalid"):void 0},B("input",{id:"dsh-pe-temperature",type:"number",min:0,max:2,step:.1,value:String(t.temperature),disabled:o||!r,"aria-invalid":M?"true":void 0,onChange:I=>{p({temperature:I.target.value})}})),B(ys,{label:e("reasoning"),htmlFor:"dsh-pe-reasoning",hint:a==="ready"&&!w?e("reasoningUnsupported"):void 0},B("select",{id:"dsh-pe-reasoning",value:t.reasoningEffort,disabled:o||!r,onChange:I=>{p({reasoningEffort:I.target.value})}},B("option",{value:""},e("reasoningDefault")),t.reasoningEffort!==""&&!w?B("option",{value:t.reasoningEffort},t.reasoningEffort):null,m.map(I=>B("option",{key:I.id,value:I.id},I.name)))),B("div",{className:`dsh-pe-field dsh-pe-field-wide${c?" dsh-pe-prompt-box":""}`},B("div",{className:"dsh-pe-prompt-head"},B("strong",null,e("promptConfiguration")),Hd(e,c,"dsh-pe-custom-prompt",h)),c?B(vi.default.Fragment,null,B("textarea",{id:"dsh-pe-custom-prompt",value:t.prompt,maxLength:65536,disabled:o||!r,"aria-label":e("prompt"),"aria-invalid":N?"true":void 0,"aria-describedby":N?_:void 0,spellCheck:!1,onChange:I=>{p({prompt:I.target.value})}}),B("p",{className:"dsh-pe-char-count"},`${t.prompt.length} / 65536`)):null,B("p",{className:"dsh-pe-hint"},e("customPromptNote")))),E?B("p",{id:_,className:"dsh-pe-hint dsh-pe-hint-warn",role:"alert"},i.message):null,B("div",{className:"dsh-pe-actions"},s?B("span",{className:"dsh-pe-badge dsh-pe-badge-warn"},e("unsavedNewBadge")):n?B("span",{className:"dsh-pe-badge dsh-pe-badge-warn"},e("unsaved")):B("span",{className:"dsh-pe-hint dsh-pe-actions-status",role:"status"},e("allChangesSaved")),s?B("button",{type:"button",className:"dsh-pe-icon-btn",disabled:o,"aria-label":e("cancelCreate"),title:e("cancelCreate"),onClick:f},B(fn)):n?B("button",{type:"button",className:"dsh-pe-icon-btn",disabled:o||!r,"aria-label":e("discard"),title:e("discard"),onClick:u},B(gs)):null,S?B("button",{type:"button",className:"dsh-pe-icon-btn dsh-pe-icon-btn-primary",disabled:o||!r||!i?.ok,"aria-label":e("save"),title:e(o?"saving":"save"),onClick:d},B(o?ms:Kt)):null))}function ao({inputId:e,titleId:t,hintId:r,title:o,hint:n,checked:s,disabled:i,onChange:l}){return B("div",{className:"dsh-pe-context-toggle"},B("div",{className:"dsh-pe-context-toggle-text"},B("label",{id:t,htmlFor:e,className:"dsh-pe-context-toggle-title"},o),B("p",{id:r,className:"dsh-pe-hint"},n)),B("label",{className:"dsh-pe-switch"},B("input",{id:e,type:"checkbox",checked:s,disabled:i,"aria-describedby":n===void 0?void 0:r,onChange:a=>l(a.target.checked)}),B("span",{className:"dsh-pe-switch-track","aria-hidden":!0})))}function zd({inputId:e,label:t,hint:r,value:o,choices:n,disabled:s,onChange:i}){let l=`${e}-hint`;return B("div",{className:"dsh-pe-document-limit"},B("div",{className:"dsh-pe-context-toggle-text"},B("label",{htmlFor:e,className:"dsh-pe-context-toggle-title"},t),r===void 0?null:B("p",{id:l,className:"dsh-pe-hint"},r)),B("select",{id:e,className:"dsh-pe-document-limit-select",value:o,disabled:s,"aria-describedby":r===void 0?void 0:l,onChange:a=>i(Number(a.target.value))},n.map(a=>B("option",{key:a,value:a},String(a)))))}function Wd({t:e,sample:t,state:r,onChange:o,onRun:n,onCancel:s}){let i=r.status==="running";return B("div",{id:"dsh-pe-preview",className:"dsh-pe-preview"},B("div",{className:"dsh-pe-preview-head"},B("strong",null,e("previewTitle")),B("p",{className:"dsh-pe-hint"},e("previewHint"))),B("label",{className:"dsh-pe-preview-label",htmlFor:"dsh-pe-preview-input"},e("previewPlaceholder")),B("textarea",{id:"dsh-pe-preview-input",className:"dsh-pe-preview-input",rows:3,value:t,placeholder:e("previewPlaceholder"),onChange:l=>o(l.target.value)}),B("div",{className:"dsh-pe-preview-actions"},ke(i?"clear":"use",e(i?"cancel":"previewRun"),{id:"dsh-pe-preview-run",className:"dsh-pe-btn",onClick:i?s:n}),r.status==="error"?B(xr,{kind:"error"},r.message):null,r.status==="cancelled"?B("span",{className:"dsh-pe-hint"},e("previewCancelled")):null),r.status==="done"?B("div",{className:"dsh-pe-preview-result"},B("label",{className:"dsh-pe-preview-label",htmlFor:"dsh-pe-preview-output"},e("previewResult")),B("textarea",{id:"dsh-pe-preview-output",className:"dsh-pe-preview-output",rows:6,readOnly:!0,value:r.text})):null)}var Tv=Object.freeze({maxMessages:24,maxHistoryBytes:48e3,maxContextBytes:786432,maxFileBytes:262144,maxFileCount:8,maxDirectoryEntries:200,maxSessionRefMessages:8,maxImages:4,windowRatio:.25,fallbackWindow:64e3,bytesPerToken:4});var io=Object.freeze({history:"referenceContext",files:"referenceFiles",images:"referenceImages"});function qd(e,t){let r=io[t];return r===void 0?!1:Qe(e?.[r])!==!1}function mn(e,t){return e==null?!0:qd(e,t)}var Zd=Object.freeze([{source:"history",path:io.history,titleKey:"referenceContextTitle",hintKey:"referenceContextHint"},{source:"images",path:io.images,titleKey:"referenceImagesTitle",hintKey:"referenceImagesHint"},{source:"files",path:io.files,titleKey:"referenceFilesTitle",hintKey:"referenceFilesHint"}]);function Kd(e,t){return[{op:"set",path:[e],value:t}]}var Gd="promptcraft-profiles",Vd=1,Hm=100,jm=256*1024,Um=65536,zm={empty:"importEmpty","too-large":"importTooLarge","too-many":"importTooMany","invalid-json":"importInvalid","wrong-format":"importInvalid","wrong-version":"importInvalid","invalid-profile":"importInvalid"};function Yd(e,t){return t(zm[e]??"importInvalid")}function Xd(e){return typeof e=="object"&&e!==null&&!Array.isArray(e)}function Jd(e){let t={format:Gd,version:Vd,profiles:e.map(r=>({name:r.name,provider:r.provider,model:r.model,temperature:r.temperature,reasoningEffort:r.reasoningEffort??"",prompt:r.prompt}))};return`${JSON.stringify(t,null,2)}
`}function Qd(e=new Date){let t=String(e.getFullYear()),r=String(e.getMonth()+1).padStart(2,"0"),o=String(e.getDate()).padStart(2,"0");return`promptcraft-profiles-${t}-${r}-${o}.json`}function Wm(e){if(!Xd(e))return;let t=typeof e.name=="string"?e.name.trim():"";if(t===""||t.length>120)return;let r=typeof e.provider=="string"?e.provider.trim():"",o=typeof e.model=="string"?e.model.trim():"";if(r===""||o==="")return;let n=e.temperature;if(typeof n!="number"||!Number.isFinite(n)||n<0||n>2)return;let s=e.reasoningEffort??"";if(typeof s!="string")return;let i=typeof e.prompt=="string"?e.prompt:"";if(!(i.trim()===""||i.length>Um))return{name:t,provider:r,model:o,temperature:n,reasoningEffort:s,prompt:i}}function eu(e){if(typeof e!="string")return{ok:!1,reason:"invalid-json"};let t=e.trim();if(t==="")return{ok:!1,reason:"empty"};if(new TextEncoder().encode(e).byteLength>jm)return{ok:!1,reason:"too-large"};let r;try{r=JSON.parse(t)}catch{return{ok:!1,reason:"invalid-json"}}if(!Xd(r)||r.format!==Gd)return{ok:!1,reason:"wrong-format"};if(r.version!==Vd)return{ok:!1,reason:"wrong-version"};if(!Array.isArray(r.profiles))return{ok:!1,reason:"invalid-json"};if(r.profiles.length===0)return{ok:!1,reason:"no-profiles"};if(r.profiles.length>Hm)return{ok:!1,reason:"too-many"};let o=[];for(let n of r.profiles){let s=Wm(n);if(s===void 0)return{ok:!1,reason:"invalid-profile"};o.push(s)}return{ok:!0,profiles:o}}function tu(e,t){let r=[...e],o=dn(r),n=[];for(let s of t){let i={...s,id:o.id(),name:o.name(s.name)};r.push(i),n.push(i)}return{profiles:r,added:n}}function ru(e,t){if(typeof document>"u"||typeof URL.createObjectURL!="function")return!1;let r=URL.createObjectURL(new Blob([t],{type:"application/json"})),o=document.createElement("a");return o.href=r,o.download=e,o.rel="noopener",o.click(),o.remove?.(),setTimeout(()=>{URL.revokeObjectURL(r)},0),!0}var et=ue(require("react"),1);var lo=et.default.createElement,qm=Object.freeze([]),Zm=Object.freeze({revision:"",status:"loading"}),Km=/^(Control|Alt|Shift|Meta)(Left|Right)$/u,Gm=["control","alt","shift","meta"],wi=Object.freeze({reserved:"shortcutIssueReserved","unsupported-browser":"shortcutIssueUnsupportedBrowser","modifier-required":"shortcutIssueModifierRequired","unsupported-key":"shortcutIssueUnsupportedKey"});function vs(e,t){let r=et.default.useCallback(n=>{try{return e?.subscribe?.(n)??(()=>{})}catch{return()=>{}}},[e]),o=et.default.useCallback(()=>{try{return e?.getSnapshot?.()??t}catch{return t}},[e,t]);return(0,et.useSyncExternalStore)(r,o)}function Vm(e){let t={control:e.ctrlKey===!0,alt:e.altKey===!0,shift:e.shiftKey===!0,meta:e.metaKey===!0};return Gm.filter(r=>t[r])}function nu(e,t){return t.find(r=>r.id===e)?.label??e}function Ym(e,t,r){if(e?.status==="conflict"){let o=(e.conflicts??[]).map(n=>nu(n,t)).join(", ");return o!==""?r("shortcutConflictSave",{commands:o}):e.issue!==void 0&&wi[e.issue]!==void 0?r(wi[e.issue]):r("shortcutSaveFailed")}return e?.status==="stale"?r("shortcutSaveStale"):e?.status==="not-ready"?r("shortcutNotReady"):r("shortcutSaveFailed")}function ou({commandId:e,shortcuts:t,t:r,inputId:o,titleId:n,hintId:s,title:i,hint:l,checked:a,disabled:c,onChange:p}){let d=vs(t?.catalog,qm),u=vs(t?.config,Zm),[f,h]=(0,et.useState)(!1),[g,b]=(0,et.useState)(!1),[m,w]=(0,et.useState)(null),E=(0,et.useRef)(!0),T=(0,et.useRef)(!1),v=(0,et.useRef)(null),C=d.find(I=>I.id===e),N=u.status==="ready",M=C?.keys?.join("")??"";(0,et.useEffect)(()=>(E.current=!0,()=>{E.current=!1}),[]);let _=async I=>{if(!T.current){T.current=!0,b(!0);try{let D=await t.edit(I,u.revision);if(!E.current)return;D?.status==="saved"?w({kind:"ok",text:r("shortcutSaved")}):w({kind:"error",text:Ym(D,d,r)})}catch{E.current&&w({kind:"error",text:r("shortcutSaveFailed")})}finally{T.current=!1,E.current&&b(!1)}}};v.current=async I=>{let D;try{D=t.describeBinding(I)}catch{w({kind:"error",text:r("shortcutIssueUnsupportedKey")});return}if(D.issue!==null&&D.issue!==void 0){w({kind:"error",text:r(wi[D.issue]??"shortcutSaveFailed")});return}let q=(D.conflicts??[]).filter(F=>F!==e);if(q.length>0){let F=q.map(L=>nu(L,d)).join(", ");w({kind:"error",text:r("shortcutConflictSave",{commands:F})});return}if(h(!1),u.status!=="ready"){w({kind:"error",text:r(u.status==="loading"?"shortcutNotReady":"shortcutSaveFailed")});return}await _({type:"set",id:e,binding:I})},(0,et.useEffect)(()=>{if(!f)return;let I=t;w(null),Promise.resolve().then(()=>I?.recording?.(!0)).catch(()=>{E.current&&w({kind:"error",text:r("shortcutRecordingFailed")})});let q=L=>{if(L.isComposing!==!0){if(L.key==="Escape"&&!L.ctrlKey&&!L.altKey&&!L.shiftKey&&!L.metaKey){L.preventDefault?.(),L.stopPropagation?.(),L.stopImmediatePropagation?.(),h(!1);return}L.repeat===!0||Km.test(L.code??"")||(L.preventDefault?.(),L.stopPropagation?.(),L.stopImmediatePropagation?.(),v.current({code:L.code,modifiers:Vm(L)}))}},F=globalThis.document;return F?.addEventListener?.("keydown",q,!0),()=>{F?.removeEventListener?.("keydown",q,!0),Promise.resolve().then(()=>I?.recording?.(!1)).catch(()=>{})}},[f,e,t]);let S=!N||g;return lo("div",{className:"dsh-pe-shortcut-preference"},lo(ao,{inputId:o,titleId:n,hintId:s,title:i,hint:l,checked:a,disabled:c,onChange:p}),C===void 0?null:lo("div",{className:"dsh-pe-shortcut-binding"},lo("span",{className:"dsh-pe-shortcut-keys","data-shortcut-command":e},M===""?r("shortcutUnbound"):M),ke(f?void 0:"edit",r(f?"shortcutRecording":"changeShortcut"),{id:`${o}-record`,disabled:!f&&S,className:"dsh-pe-btn dsh-pe-shortcut-button","aria-pressed":f,onClick:()=>{f?h(!1):(w(null),h(!0))}}),ke("reset",r("resetShortcut"),{id:`${o}-reset`,className:"dsh-pe-btn dsh-pe-shortcut-button",disabled:S||f,onClick:()=>{_({type:"reset",id:e})}}),C.binding===null?null:ke("unlink",r("unbindShortcut"),{id:`${o}-unbind`,className:"dsh-pe-btn dsh-pe-shortcut-button",disabled:S||f,onClick:()=>{_({type:"set",id:e,binding:null})}})),m===null?null:lo("p",{id:`${o}-message`,className:`dsh-pe-hint dsh-pe-shortcut-message${m.kind==="error"?" dsh-pe-hint-warn":""}`,role:m.kind==="error"?"alert":"status"},m.text))}var co="prompt-enhancer.enhance",Xm=co;function su(){let e=new Map;return{register(t,r){return e.set(t,r),()=>{e.get(t)===r&&e.delete(t)}},trigger(){let r=[...e.values()].filter(o=>{try{return o.available()}catch{return!1}}).at(-1);if(r===void 0)return!1;try{r.trigger()}catch{return!1}return!0}}}function au(e,t,r,o){let n;try{n=e?.get?.("shortcuts")??e?.shortcuts}catch{n=void 0}if(typeof n?.register!="function")return()=>{};let s=p=>({id:Xm,label:()=>r("enhanceShortcutLabel"),aliases:["enhance prompt","rewrite prompt","提示词增强"],defaults:p,regions:["editable","page"],modals:[],resolve(){return o?.()===!1?{status:"pass"}:t.trigger()?{status:"handled",run(){}}:{status:"pass"}}}),i=["windows","linux","macos"],l=Object.fromEntries(i.map(p=>[`desktop:${p}`,{code:"KeyE",modifiers:[p==="macos"?"meta":"control"]}])),a=Object.fromEntries(i.map(p=>[`web:${p}`,{code:"KeyE",modifiers:["control","alt"]}])),c={...l,...a};try{return n.register(s(c))}catch{let p=`${n.runtime??"desktop"}:${n.platform??"windows"}`;if(c[p]!==void 0)try{return n.register(s({[p]:c[p]}))}catch{}try{return n.register(s({}))}catch{return()=>{}}}}var uo="prompt-enhancer.rule-picker",Jm=uo;function iu(e){try{let t=e?.get?.("shortcuts")??e?.shortcuts;return t&&typeof t.describeBinding=="function"&&typeof t.edit=="function"?t:void 0}catch{return}}function lu(e,t,r,o){let n;try{n=e?.get?.("shortcuts")??e?.shortcuts}catch{n=void 0}if(typeof n?.register!="function")return()=>{};let s=p=>({id:Jm,label:()=>r("shortcutSwitchRules"),aliases:["prompt craft rules","enhancement rules","切换提示词规则"],defaults:p,regions:["editable","page"],modals:[],resolve(){return o?.()===!1?{status:"pass"}:{status:"handled",run(){t.openFromShortcut()}}}}),i={code:"KeyJ",modifiers:["control"]},a=Object.fromEntries(["windows","linux","macos"].map(p=>[`desktop:${p}`,i])),c=`${n.runtime??"desktop"}:${n.platform??"windows"}`;try{return n.register(s(a))}catch{let p=a[c];if(p!==void 0)try{return n.register(s({[c]:p}))}catch{}try{let d=n.register(s({}));return o?.()!==!1&&t.setShortcutConflict(!0),()=>{d?.(),t.setShortcutConflict(!1)}}catch{return()=>{}}}}var or=require("react");var ki=/[\uE100-\uE11D\uFFFC]/u,cu=/[^\s\uE100-\uE11D\uFFFC]/u,Qm="{{DSH_REF_",ws=Object.freeze({material:15e3,prepare:3e4,streamIdle:6e4,total:18e4,slow:12e3});function uu(e,t=e.offset){return{source:e.source,ref:e.ref,offset:t,length:e.clipboardText.length,label:e.label,clipboardText:e.clipboardText,...e.appearance===void 0?{}:{appearance:e.appearance},...e.invalid===void 0?{}:{invalid:e.invalid}}}var pu=/^\/([^\s/]+)([ \t]*\r?\n|[ \t]+|$)/u;function Pr(e){if(e===null||typeof e!="object"||typeof e.draft!="string"||!Array.isArray(e.occurrences))return null;let t=e.draft,r=0,o,n=0;if(e.claim!==void 0){if(e.claim===null||typeof e.claim!="object")return null;let{name:c,token:p}=e.claim;if(typeof c!="string"||typeof p!="string")return null;let d=p.trimEnd();if(!/^\/\S/u.test(d)||!t.startsWith(d)||(r=t.startsWith(p)?p.length:t===d?d.length:-1,r<0))return null;o={name:c,token:p},n=1-d.length}else{let c=pu.exec(t);c!==null&&(o={name:c[1],token:c[0]},r=c[0].length)}let s=[],i=r,l=t.length+n,a=!1;for(let c of e.occurrences){if(c===null||typeof c!="object")return null;let{source:p,ref:d,offset:u,label:f,clipboardText:h}=c;if(typeof p!="string"||typeof d!="string"||typeof f!="string"||typeof h!="string"||!Number.isInteger(u)||h.length===0||u<i||u+h.length>t.length||t.slice(u,u+h.length)!==h)return null;a||=cu.test(t.slice(i,u)),s.push(uu(c)),l-=h.length-1,i=u+h.length}return{argumentStart:r,argumentText:t.slice(r),hasText:a||cu.test(t.slice(i)),command:o,references:s,snapshot:{text:t,references:s,...o===void 0?{}:{command:{token:o.token}}},detectArgumentStart:r+n,detectArgumentEnd:t.length+n,detectLength:l}}function hu(e){return Pr(e)?.snapshot??null}function eg(e,t){return e.length===t.length&&e.every((r,o)=>{let n=t[o];return r.offset===n.offset&&r.length===n.length&&mu(r,n)})}function Si(e,t){return e===null||t===null||e.text!==t.text||!eg(e.references,t.references)?!1:e.command?.token===t.command?.token?!0:t.command!==void 0&&e.command===void 0&&e.text.startsWith(t.command.token.trimEnd())}function fu(e){return Pr(e)?.hasText===!0}function Gt(e,t=!1){if(t||e===void 0||e===null||e.phase!=="plain"&&e.phase!=="claimed")return"unavailable";let r=Pr(e);return r===null||ki.test(e.draft)?"unsupported":r.hasText?null:"empty"}function tg(e){let t=Qm;for(;e.includes(t);)t="{{X"+t.slice(2);return t}function du(e){return e.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}function ks(e){let t=Pr(e);if(t===null)return null;let r=tg(t.argumentText),o=t.references.map((i,l)=>({...i,marker:`${r}${l+1}}}`})),n="",s=t.argumentStart;for(let i of o)n+=e.draft.slice(s,i.offset)+i.marker,s=i.offset+i.length;return n+=e.draft.slice(s),{draftRev:e.draftRev,originalDraft:e.draft,original:t.snapshot,phase:e.phase,attachmentIds:[...e.attachmentIds??[]],argumentStart:t.argumentStart,detectArgumentStart:t.detectArgumentStart,detectArgumentEnd:t.detectArgumentEnd,command:t.command,markerBase:r,references:o,prompt:n,requestReferences:o.map(i=>({marker:i.marker,label:i.label,clipboardText:i.clipboardText,...i.appearance===void 0?{}:{appearance:i.appearance}}))}}function rg(e,t){if(typeof t!="string"||t.trim()==="")return{ok:!1,reason:"empty-text"};if(ki.test(t))return{ok:!1,reason:"reserved-character"};if(e?.command!==void 0){let d=typeof e.command.token=="string"?e.command.token.trimEnd():typeof e.command.name=="string"&&e.command.name!==""?e.command.name.startsWith("/")?e.command.name:`/${e.command.name}`:"";if(d!==""){let u=du(d);if(new RegExp(`^${u}(?:\\s|$)`,"u").test(t.trimStart()))return{ok:!1,reason:"command-prefix",prefix:d}}}let r=Array.isArray(e?.references)?e.references:[];if(r.length===0)return{ok:!0,matches:[]};if(r.some(d=>typeof d?.marker!="string"||!d.marker))return{ok:!1,reason:"malformed-marker"};let o=typeof e?.markerBase=="string"&&e.markerBase!==""?e.markerBase:null;if(o===null){let d=/^(.+?)1\}\}$/u.exec(r[0].marker);d!==null&&r.every((u,f)=>u.marker===`${d[1]}${f+1}}}`)&&(o=d[1])}if(o===null){let d=[],u=[],f=[],h=0,g=!1;for(let w=0;w<r.length;w+=1){let E=r[w].marker,T=t.indexOf(E);if(T<0){u.push(E);continue}let v=1,C=t.indexOf(E,T+E.length);for(;C>=0;)v+=1,C=t.indexOf(E,C+E.length);v>1&&f.push({marker:E,count:v}),T<h&&(g=!0),h=T+E.length,d.push({index:w,marker:E,start:T,end:T+E.length})}if(u.length>0)return{ok:!1,reason:"missing-marker",missing:u,duplicated:f};if(f.length>0)return{ok:!1,reason:"duplicate-marker",duplicated:f};if(g)return{ok:!1,reason:"marker-order"};let b="",m=0;for(let w of d)b+=t.slice(m,w.start),m=w.end;return b+=t.slice(m),b.trim()===""?{ok:!1,reason:"empty-prose"}:{ok:!0,matches:d}}let n=new RegExp(du(o)+"(\\d+)\\}\\}","gu"),s=new Map,i=[],l=[];for(let d of t.matchAll(n)){let u=Number(d[1])-1,f=r[u];if(f===void 0||f.marker!==d[0]){i.push(d[0]);continue}s.set(f.marker,(s.get(f.marker)??0)+1),l.push({index:u,marker:d[0],start:d.index,end:d.index+d[0].length})}let a=r.filter(d=>!s.has(d.marker)).map(d=>d.marker),c=r.filter(d=>(s.get(d.marker)??0)>1).map(d=>({marker:d.marker,count:s.get(d.marker)}));if(i.length>0)return{ok:!1,reason:"invented-marker",invented:i,missing:a,duplicated:c};if(a.length>0)return{ok:!1,reason:"missing-marker",missing:a,duplicated:c};if(c.length>0)return{ok:!1,reason:"duplicate-marker",duplicated:c};if(l.length!==r.length||l.some((d,u)=>d.index!==u))return{ok:!1,reason:"marker-order"};let p=t.replace(n,"");return p.includes(o)?{ok:!1,reason:"malformed-marker"}:ki.test(p)?{ok:!1,reason:"reserved-character"}:p.trim()===""?{ok:!1,reason:"empty-prose"}:{ok:!0,matches:l}}function $r(e,t){let r=rg(e,t);if(!r.ok||e.command===void 0&&pu.test(t.trimStart()))return null;if(e.references.length===0)return{text:e.originalDraft.slice(0,e.argumentStart)+t,references:[],...e.command===void 0?{}:{command:{token:e.command.token}}};let o=[],n="",s=0;for(let i of r.matches){let l=e.references[i.index],a=t.slice(s,i.start);n+=a;let c=e.argumentStart+n.length;o.push(uu(l,c)),n+=l.clipboardText,s=i.end}return n+=t.slice(s),{text:e.originalDraft.slice(0,e.argumentStart)+n,references:o,...e.command===void 0?{}:{command:{token:e.command.token}}}}function mu(e,t){return e.source===t.source&&e.ref===t.ref&&e.label===t.label&&e.clipboardText===t.clipboardText&&e.appearance===t.appearance&&e.invalid===t.invalid}function ng(e){let t=[],r=e.detectArgumentStart,o=e.argumentStart,n=0;for(let s of e.references){let i=e.detectArgumentStart+s.offset-e.argumentStart-n;t.push({start:r,end:i,text:e.snapshot.text.slice(o,s.offset)}),r=i+1,o=s.offset+s.length,n+=s.length-1}return t.push({start:r,end:e.detectLength,text:e.snapshot.text.slice(o)}),t}function og(e,t){let r=[],o=t;for(let n of e.references)r.push(e.text.slice(o,n.offset)),o=n.offset+n.length;return r.push(e.text.slice(o)),r}function sg(e,t,r,o){let n=r;for(let s=t.length-1;s>=0;s-=1){let i=t[s];if(!e.insertText(i.originalText,{start:i.start,end:i.start+i.replacement.length,draftRev:n}))return!1;n=e.captureInsertion().draftRev}return e.insertText("",{start:o,end:o+1,draftRev:n})}function Ei(e,t,r,o=!1){let n=Pr(t);if(n===null||n.references.length===0||n.references.length!==r.references.length)return!1;if(o){if(t.claim!==void 0)return!1;n.argumentStart=n.detectArgumentStart=0}else if(n.command?.token!==r.command?.token||n.snapshot.text.slice(0,n.argumentStart)!==r.text.slice(0,n.argumentStart))return!1;for(let c=0;c<n.references.length;c+=1)if(!mu(n.references[c],r.references[c]))return!1;let s=ng(n),i=og(r,n.argumentStart);if(s.length!==i.length||!e.insertText(" ",{start:n.detectLength,end:n.detectLength,draftRev:t.draftRev}))return!1;let l=e.captureInsertion().draftRev,a=[];for(let c=s.length-1;c>=0;c-=1){let p=s[c],d=c===s.length-1,u=i[c];if(!e.insertText(u,{start:p.start,end:p.end+(d?1:0),draftRev:l}))return sg(e,a,l,n.detectLength),!1;a.push({start:p.start,originalText:p.text+(d?" ":""),replacement:u}),l=e.captureInsertion().draftRev}return e.persistDraft(),!0}function gn(e,t,r=!1){if(!e||Gt(t,r||t?.removed)!==null||t.draftRev!==e.draftRev||t.phase!==e.phase||t.draft!==e.originalDraft)return!1;let o=Pr(t),n=t.attachmentIds??[];return o.detectArgumentStart===e.detectArgumentStart&&o.command?.name===e.command?.name&&Si(o.snapshot,e.original)&&n.length===e.attachmentIds.length&&e.attachmentIds.every((s,i)=>s===n[i])}function gu(e,t,r){return t.claim!==void 0||t.phase!=="plain"?!1:r.references.length>0?Ei(e,t,r,!0):t.occurrences.length!==0||!e.insertText(r.text,{start:0,end:t.draft.length,draftRev:t.draftRev})?!1:(e.persistDraft(),!0)}function bu(e,t,r,o,n=r){if(!gn(r,t))return!1;let s=$r(n,o);return s===null?!1:n!==r?r.command?.name!=="rewrite"||r.originalDraft.slice(r.argumentStart)!==n.originalDraft?!1:gu(e,t,s):r.references.length!==0?Ei(e,t,s):e.insertText(s.text.slice(r.argumentStart),{start:r.detectArgumentStart,end:r.detectArgumentEnd,draftRev:r.draftRev})?(e.persistDraft(),!0):!1}function ag(e,t){return e===t}function po(e,t,r,o=!1){return e!=null&&ag(r,e.sessionId)&&Gt(t,o||t?.removed)===null&&(e.draftRev===void 0||t.draftRev===e.draftRev)&&Si(hu(t),e.enhanced)}function xu(e,t,r,o){if(Gt(t)!==null||!Si(hu(t),o))return!1;if(/^\/rewrite\s/u.test(r.command?.token??"")&&r.command?.token!==o.command?.token)return gu(e,t,r);if(r.references.length!==0||o.references.length!==0)return Ei(e,t,r);let n=Pr(t);if(n===null||(r.command!==void 0||o.command!==void 0)&&n.command===void 0)return!1;let s=r.command?.token.length??0;return e.insertText(r.text.slice(s),{start:n.detectArgumentStart,end:n.detectArgumentEnd,draftRev:t.draftRev})?(e.persistDraft(),!0):!1}var ig=new Set(["empty-input","input-too-large","unavailable","timeout","truncated","structure-mismatch","invalid-output"]);function Ss(e){let t=typeof e?.code=="string"?e.code:"",r=t.startsWith("promptEnhancer/")?t.slice(15):"";return ig.has(r)?`error.${r}`:"error.failed"}var Es={status:"idle"};function yu({preview:e,t,resetKey:r}){let[o,n]=(0,or.useState)(!1),[s,i]=(0,or.useState)(""),[l,a]=(0,or.useState)(Es),c=(0,or.useRef)(null),p=()=>{let h=c.current;h!==null&&(c.current=null,h.abort())};(0,or.useEffect)(()=>{p(),n(!1),i(""),a(Es)},[r]),(0,or.useEffect)(()=>()=>{p()},[]);let d=()=>{if(o){p(),a(Es),n(!1);return}n(!0),a(Es)},u=()=>{c.current!==null&&(p(),a({status:"cancelled"}))},f=async()=>{if(c.current!==null)return;let h=s.trim();if(h===""){a({status:"error",message:t("previewEmpty")});return}let g=new AbortController,b={abort:()=>{g.abort()}};c.current=b,a({status:"running"});try{let m=await e({prompt:h},g.signal);if(c.current!==b)return;if(c.current=null,!m.ok){a({status:"error",message:t(Ss(m.error))});return}a({status:"done",text:m.value.text})}catch{if(c.current!==b)return;c.current=null,a({status:"error",message:t("error.failed")})}};return{open:o,sample:s,setSample:i,state:l,running:l.status==="running",toggle:d,run:f,cancel:u}}var Ae=require("react");var wu=ue(require("react"),1),{useCallback:vu,useSyncExternalStore:lg}=wu.default;function bn(e){let t=vu(o=>e.subscribe(o),[e]),r=vu(()=>e.getSnapshot(),[e]);return lg(t,r,r)}var Vt=require("react"),cg=2e4;function ku(e){let[t,r]=(0,Vt.useState)({status:"loading",routes:[]}),o=(0,Vt.useRef)(0),n=(0,Vt.useRef)(null),s=(0,Vt.useCallback)(async()=>{let i=++o.current;n.current?.abort();let l=new AbortController;n.current=l;let a=setTimeout(()=>{l.abort()},cg);r(c=>c.status==="loading"?c:{...c,status:"loading"});try{let c=await e({},l.signal);if(i!==o.current)return;if(!c?.ok)throw new Error("Model catalog is unavailable");r({status:"ready",routes:c.value?.routes??[]})}catch{if(i!==o.current)return;r({status:"error",routes:[]})}finally{clearTimeout(a),n.current===l&&(n.current=null)}},[e]);return(0,Vt.useEffect)(()=>{s()},[s]),(0,Vt.useEffect)(()=>()=>{n.current?.abort(),n.current=null},[]),{models:t,loadModels:s}}var dg=[],Ts="__dsh_pe_new_profile__",ug=1e3;function ho(e,t,r,o=!1){let n={__proto__:null,...e.drafts},s=new Set(e.dirty);return r===void 0?delete n[t]:n[t]=r,o?s.add(t):s.delete(t),{drafts:n,dirty:s}}function Su({form:e,navigation:t,draftStore:r,listModels:o,t:n}){let s=bn(e),i=s.value,l=i?.activeProfile??ut,a=i?.profiles??dg,c=fr(a,l),p=ud(a,l),d=c!==void 0||p!==void 0,[u,f]=(0,Ae.useState)(()=>t?.request??0),[h,g]=(0,Ae.useState)(()=>({drafts:{__proto__:null,...r?.drafts},dirty:new Set(r?.dirty??[])})),[b,m]=(0,Ae.useState)(()=>r?.pending?{...r.pending}:null),[w,E]=(0,Ae.useState)(()=>!!r?.pending),[T,v]=(0,Ae.useState)(!1),[C,N]=(0,Ae.useState)(void 0),[M,_]=(0,Ae.useState)(!1),[S,I]=(0,Ae.useState)(void 0),[D,q]=(0,Ae.useState)(void 0),{models:F,loadModels:L}=ku(o),P=(0,Ae.useRef)(b);P.current=b;let V=(0,Ae.useRef)(t?.handled??0),Y=(0,Ae.useRef)(0),W=b!==null;(0,Ae.useEffect)(()=>{if(S===void 0)return;let le=setTimeout(()=>{I(void 0)},ug);return()=>{clearTimeout(le)}},[S]),(0,Ae.useEffect)(()=>{if(typeof t?.subscribe=="function")return t.subscribe(()=>{f(t.request)})},[t]),(0,Ae.useLayoutEffect)(()=>{t===void 0||t.request===V.current||(V.current=t.request,t.handled=t.request,N(void 0),I(void 0),q(void 0),E(!1),v(!1))},[t,u]),(0,Ae.useEffect)(()=>{i!==void 0&&g(le=>{if(!a.length&&!le.dirty.size&&!Object.keys(le.drafts).length)return le;let be=Object.create(null),Me=new Set;for(let Je of a){let Ge=le.drafts[Je.id];le.dirty.has(Je.id)&&Ge!==void 0&&!xi(Ge,Je)?(be[Je.id]=Ge,Me.add(Je.id)):be[Je.id]={...Je}}return{drafts:be,dirty:Me}})},[i,a]),(0,Ae.useEffect)(()=>{r.drafts=h.drafts,r.dirty=h.dirty,r.pending=b},[r,h,b]);let te=W?b:c===void 0?void 0:h.drafts[l]??c,H=!W&&c!==void 0&&h.dirty.has(l),j=s.writable===!0&&s.status==="ready",$=te===void 0?null:gd(te,n,a,W?null:te.id),Z=(0,Ae.useRef)(!1),A=(0,Ae.useCallback)(async(le,be,Me=n("saveFailed"))=>{if(M||Z.current)return!1;Z.current=!0,_(!0);try{return await e.mutate(le)?(q(void 0),I(be==null||be===""?void 0:{id:++Y.current,text:be}),!0):(I(void 0),q(Me),!1)}catch{return I(void 0),q(Me),!1}finally{Z.current=!1,_(!1)}},[M,e,n]),x=()=>{M||(m(null),E(!1),N(void 0),v(!1),q(void 0),I(void 0))},y=le=>{if(W){m(be=>be===null?null:{...be,...le});return}c!==void 0&&g(be=>{let Me={...be.drafts[l]??c,...le};return ho(be,l,Me,!xi(Me,c))})},k=async le=>{if(W&&le===l){x();return}if(le===l||!j||fr(a,le)===void 0&&Tt(le)===void 0)return;await A([{op:"set",path:["activeProfile"],value:le}],n("activeSaved"),n("activateFailed"))&&(m(null),W&&E(!1),N(void 0),v(!1))},O=async()=>{if(te===void 0||$===null||!$.ok){$!==null&&(I(void 0),q($.message));return}if(W){let Ge=a.some(qt=>qt.id===$.value.id)?us(a):$.value.id,St={...$.value,id:Ge};if(!await A([{op:"set",path:["profiles"],value:[...a,St]},{op:"set",path:["activeProfile"],value:St.id}],n("profileCreated")))return;let Gn=P.current;if(m(null),E(!1),v(!1),Gn!==null&&!bi(Gn,St)){let qt={...Gn,id:St.id};g(Vn=>ho(Vn,St.id,qt,!0))}N(void 0);return}let le=te.id,be=$.value,Me=a.map(Ge=>Ge.id===le?be:Ge);await A([{op:"set",path:["profiles"],value:Me}],n("saved"))&&(g(Ge=>{let St=Ge.drafts[le];return St!==void 0&&!bi(St,be)?Ge:ho(Ge,le,{...be})}),N(void 0),E(!1),v(!1))},U=le=>{m(le),E(!0),N(void 0),v(!1),q(void 0),I(void 0)},G=()=>!M&&j&&!W&&F.status==="ready"&&F.routes.length>0,ee=()=>{if(!G())return;let le=us(a),be;try{be=hi(F.routes,a,le,fd(a,n))}catch{I(void 0),q(n("modelsEmpty"));return}U(be)},pe=()=>{if(!G()||p===void 0)return;let le=us(a),be=hd(a,`${cs(p,n)} ${n("copySuffix")}`),Me;try{Me=hi(F.routes,a,le,be)}catch{I(void 0),q(n("modelsEmpty"));return}Me.prompt=p.prompt,U(Me)},Ne=()=>{if(a.length!==0)return{filename:Qd(),text:Jd(a)}},$e=async le=>{if(M)return!1;if(!j)return I(void 0),q(n("readOnly")),!1;if(W)return I(void 0),q(n("importWhileEditing")),!1;let be=eu(le);if(!be.ok)return I(void 0),q(Yd(be.reason,n)),!1;let{profiles:Me,added:Je}=tu(a,be.profiles),Ge=await A([{op:"set",path:["profiles"],value:Me}],n("importedProfiles").replace("{count}",String(Je.length)),n("importFailed"));return Ge&&(N(void 0),v(!1)),Ge},ge=le=>{I(void 0),q(le)},bt=()=>{W||te===void 0||c===void 0||(g(le=>ho(le,te.id,{...c})),N(void 0),q(void 0),I(void 0),E(!1),v(!1))},Mt=async()=>{if(W||te===void 0)return;let le=te.id;if(C!==le){N(le);return}let be=a.filter(Je=>Je.id!==le);await A([{op:"set",path:["profiles"],value:be},{op:"set",path:["activeProfile"],value:ut}],n("saved"))&&(g(Je=>ho(Je,le,void 0)),E(!1),v(!1),N(void 0))},Te=()=>{w?(E(!1),v(!1),N(void 0)):E(!0)},zt=()=>{v(le=>!le)},rr=M||!j||W||F.status!=="ready"||F.routes.length===0,ce=j?W?n("addProfilePending"):F.status==="ready"&&F.routes.length>0?n("addProfile"):n("addProfileDisabled"):n("readOnly"),ye=F.status!=="ready"||F.routes.length===0,Wt=W||d,Kn=s.status==="ready"&&!s.writable,Ua=!d||Kn||D!==void 0||S!==void 0,za=b===null?"":`${b.name.trim()||n("newProfile")} · ${n("unsavedNew")}`;return{snapshot:s,value:i,active:l,profiles:a,activeProfile:c,activeBuiltin:p,activeExists:d,models:F,loadModels:L,busy:M,notice:S,error:D,pendingProfile:b,detailsOpen:w,promptOpen:T,confirmDelete:C,draft:te,dirty:H,writable:j,validation:$,isCreating:W,addDisabled:rr,addTitle:ce,showModelStatus:ye,showDetailsToggle:Wt,readOnlyNotice:Kn,hasNotices:Ua,pendingLabel:za,actions:{write:A,cancelCreate:x,updateDraft:y,selectProfile:k,save:O,addProfile:ee,duplicateBuiltin:pe,discard:bt,requestDelete:Mt,toggleDetails:Te,togglePrompt:zt,exportProfiles:Ne,importProfiles:$e,reportError:ge}}}var Q=xn.default.createElement;var pg=xn.default.memo(function({section:t,value:r,disabled:o,write:n}){let{t:s,shortcuts:i}=t,l=(d,u="contextSaved")=>f=>{n(Kd(d,f),s(u),s("saveFailed"))},a=Jn(r.documentMaxChars),c=Mc(a)?Le.choices:[...Le.choices,a].sort((d,u)=>d-u),p=(d,u,f)=>{let h=`${f}Enabled`;return Q(ou,{commandId:d,shortcuts:i,t:s,disabled:o,inputId:`dsh-pe-${u}-enabled`,titleId:`dsh-pe-${u}-title`,hintId:`dsh-pe-${u}-hint`,title:s(`${f}Title`),hint:s(`${f}Hint`),checked:r[h]!==!1,onChange:l(h)})};return Q("div",{className:"dsh-pe-preferences"},Q("div",{className:"dsh-pe-context-card"},Q("strong",{className:"dsh-pe-preferences-title"},s("contextSourcesTitle")),Zd.map(({path:d,source:u,titleKey:f,hintKey:h})=>Q(ao,{key:d,inputId:`dsh-pe-${d}`,titleId:`dsh-pe-${d}-title`,hintId:`dsh-pe-${d}-hint`,title:s(f),hint:s(h),disabled:o,checked:mn(r,u),onChange:l(d)})),Q(zd,{inputId:"dsh-pe-document-max-chars",value:a,choices:c,label:s("documentMaxCharsTitle"),hint:s("documentMaxCharsHint"),disabled:o||!mn(r,"files"),onChange:l("documentMaxChars")})),Q("div",{className:"dsh-pe-context-card"},Q("strong",{className:"dsh-pe-preferences-title"},s("shortcutSection")),Q(ao,{inputId:"dsh-pe-rule-badge-visible",titleId:"dsh-pe-rule-badge-visible-title",hintId:"dsh-pe-rule-badge-visible-hint",title:s("ruleBadgeVisibleTitle"),hint:s("ruleBadgeVisibleHint"),disabled:o,checked:r.ruleBadgeVisible!==!1,onChange:l("ruleBadgeVisible","allChangesSaved")}),p(co,"enhance-shortcut","enhanceShortcut"),p(uo,"rule-picker-shortcut","rulePickerShortcut")))});function Eu(e){let{form:t,navigation:r,listModels:o,draftStore:n,t:s,preview:i}=e,{snapshot:l,value:a,active:c,profiles:p,activeProfile:d,activeBuiltin:u,activeExists:f,models:h,loadModels:g,busy:b,notice:m,error:w,detailsOpen:E,promptOpen:T,confirmDelete:v,draft:C,dirty:N,writable:M,validation:_,isCreating:S,addDisabled:I,addTitle:D,showModelStatus:q,showDetailsToggle:F,readOnlyNotice:L,hasNotices:P,pendingLabel:V,actions:Y}=Su({form:t,navigation:r,draftStore:n,listModels:o,t:s}),W=yu({preview:i,t:s,resetKey:c}),te=S&&(c===Ts||p.some(A=>A.id===Ts))?"":Ts,H=xn.default.useRef(null),j=()=>{let A=Y.exportProfiles();A!==void 0&&ru(A.filename,A.text)},$=A=>{let x=A.target,y=x.files?.[0];y!==void 0&&(async()=>{try{await Y.importProfiles(await y.text())}catch{Y.reportError(s("importFailed"))}finally{x.value=""}})()},Z=a===void 0?Q("div",{className:"dsh-pe-loading"},l.status==="unavailable"?s("unavailable"):s("loading")):Q(xn.default.Fragment,null,Q("div",{className:"dsh-pe-header"},Q("div",{className:"dsh-pe-header-icon"},Q(Pd,{size:26})),Q("div",{className:"dsh-pe-head"},Q("h2",null,s("settingsNav")),Q("p",null,s("settingsDescription")))),Q("div",{className:"dsh-pe-panel"},Q("div",{className:"dsh-pe-panel-head"},Q("div",{className:"dsh-pe-head"},Q("strong",null,s("profileList")),Q("p",null,s("profileSummary"))),Q("div",{className:"dsh-pe-panel-controls"},Q("div",{className:"dsh-pe-select-wrap"},Q("select",{id:"dsh-pe-profile-select",className:"dsh-pe-profile-select","aria-label":s("profileList"),value:S?te:c,disabled:b||!M,onChange:A=>{Y.selectProfile(A.target.value)}},f?null:Q("option",{value:c,disabled:!0},s("invalidActiveOption")),un(p,s).map(A=>Q("option",{key:A.id,value:A.id,"data-builtin":A.builtin?"true":void 0},A.name)),S?Q("option",{value:te},V):null),Q("span",{className:"dsh-pe-select-chevron","aria-hidden":!0},Q(xs))),Q("button",{id:"dsh-pe-export-profiles",type:"button",className:"dsh-pe-icon-btn",disabled:b||p.length===0,"aria-label":s("exportProfiles"),title:p.length===0?s("exportEmpty"):s("exportProfiles"),onClick:j},Q(Nd)),Q("button",{id:"dsh-pe-import-profiles",type:"button",className:"dsh-pe-icon-btn",disabled:b||!M||S,"aria-label":s("importProfiles"),title:s(S?"importWhileEditing":M?"importProfiles":"readOnly"),onClick:()=>{H.current?.click?.()}},Q(Id)),Q("input",{id:"dsh-pe-import-file",type:"file",accept:"application/json,.json",style:{display:"none"},onChange:$,tabIndex:-1,"aria-hidden":!0}),F?Q("button",{type:"button",id:"dsh-pe-edit-profile",className:"dsh-pe-icon-btn","aria-expanded":E,"aria-controls":"dsh-pe-profile-editor","aria-label":s(E?"collapseDetails":"details"),title:s(E?"collapseDetails":"details"),onClick:Y.toggleDetails},Q(Ad)):null,!S&&d!==void 0?Q("button",{type:"button",className:`dsh-pe-icon-btn dsh-pe-icon-btn-danger${v===c?" dsh-pe-icon-btn-danger-confirm":""}`,disabled:b||!M||N,title:s(N?"deleteDirtyNote":v===c?"confirmDelete":"deleteProfile"),"aria-label":s(v===c?"confirmDelete":"deleteProfile"),onClick:()=>{Y.requestDelete()}},Q(Rd)):null,Q("button",{id:"dsh-pe-add-profile",type:"button",className:"dsh-pe-icon-btn",disabled:I,"aria-label":I?D:s("addProfile"),title:D,onClick:()=>{Y.addProfile()}},Q(Cd)),Q("button",{id:"dsh-pe-preview-toggle",type:"button",className:`dsh-pe-icon-btn${W.open?" dsh-pe-icon-btn-primary":""}`,disabled:b||S,"aria-expanded":W.open,"aria-controls":"dsh-pe-preview","aria-label":W.open?s("previewClose"):s("previewOpen"),title:S?s("previewWhileEditing"):W.open?s("previewClose"):s("previewOpen"),onClick:W.toggle},Q(Od)))),q?Q("div",{className:"dsh-pe-model-status"},h.status==="loading"?Q("span",{className:"dsh-pe-hint"},s("modelsLoading")):null,h.status==="error"?Q(xn.default.Fragment,null,Q("span",{className:"dsh-pe-hint dsh-pe-hint-warn"},s("modelsFailed")),ke("refresh",s("retryModels"),{className:"dsh-pe-btn",onClick:()=>{g()}})):null,h.status==="ready"&&h.routes.length===0?Q("span",{className:"dsh-pe-hint"},s("noModelsHint")):null):null,E?null:Q(Bd,{t:s,profile:d,activeBuiltin:u,active:c,activeExists:f,isCreating:S,routes:h.routes,modelsStatus:h.status}),!S&&!f?Q("div",{className:"dsh-pe-editor"},Q("p",{className:"dsh-pe-hint dsh-pe-hint-warn"},s("invalidActiveHint"))):E?!S&&u!==void 0?Q(jd,{t:s,rule:u,promptOpen:T,setPromptOpen:Y.togglePrompt,onDuplicate:Y.duplicateBuiltin,duplicateDisabled:I}):Q(Ud,{t:s,draft:C,writable:M,busy:b,dirty:S||N,isCreating:S,validation:_,routes:h.routes,modelsStatus:h.status,promptOpen:T,onUpdate:Y.updateDraft,onSave:()=>{Y.save()},onDiscard:Y.discard,onCancelCreate:Y.cancelCreate,onTogglePrompt:Y.togglePrompt}):null),W.open?Q(Wd,{t:s,sample:W.sample,state:W.state,onChange:W.setSample,onRun:()=>{W.run()},onCancel:W.cancel}):null,P?Q("div",{className:"dsh-pe-notices"},f?null:Q(xr,{kind:"warn"},s("invalidActive")),L?Q(xr,{kind:"warn"},s("readOnly")):null,w!==void 0?Q(xr,{kind:"error"},w):null,m!==void 0?Q(xr,{kind:"ok"},m.text):null):null,a===null?null:Q(pg,{section:e,value:a,disabled:b||!M,write:Y.write}));return Q("div",{className:"dsh-pe-settings-page","aria-busy":b},Z)}var Cs=ue(require("react"),1);var Yt=Cs.default.createElement;function Tu({form:e,openPage:t,t:r}){let o=bn(e),[n,s]=(0,Cs.useState)(null),i=a=>s(a?.code==="foreign-shell"?"foreignShell":"openFailed"),l=o.value===void 0?r("loading"):pd(o.value,r);return Yt("div",{className:"dsh-pe-settings-row"},Yt("button",{type:"button",className:"dsh-pe-settings-link",onClick:()=>{s(null);try{let a=t();a&&typeof a.catch=="function"&&a.catch(i)}catch(a){i(a)}}},Yt("span",{className:"dsh-pe-settings-text"},Yt("span",{className:"dsh-pe-settings-title"},r("settingsRow")),Yt("span",{className:"dsh-pe-settings-desc"},r("settingsRowDescription"))),Yt("span",{className:"dsh-pe-settings-value"},Yt("span",null,`${r("currentProfile")}: `,Yt("span",{className:"dsh-pe-settings-value-name"},l)),Yt(bs))),n?Yt(xr,{kind:"error"},r(n)):null)}var fo="prompt-enhancer",Ti=ls;function Cu(e,{form:t,navigation:r,listModels:o,preview:n,shortcuts:s}){let i=e.locale.bind(fo),l=()=>ro(e,Ti),a=ld(),c=id(e,["slots","slots.entries","configForms"]);c.length>0&&console.warn(`prompt-enhancer: DSH capabilities changed or missing: ${c.join(", ")}; affected settings surfaces are disabled`);let p=(d,u)=>{try{u()}catch(f){console.warn(`prompt-enhancer: ${d} unavailable in this DSH version: ${f?.message??f}`)}};p("settings.general.item",()=>e.slots.inject("settings.general.item",()=>e.slots.register({name:"settings.general.item",id:"prompt-enhancer",order:25,locale:fo,inject:()=>({form:t,openPage:l})},Tu))),p("settings.section",()=>e.slots.inject("settings.section",()=>e.slots.register({name:"settings.section",id:Ti,order:25,label:()=>i("settingsNav"),locale:fo,inject:()=>({form:t,navigation:r,listModels:o,draftStore:a,preview:n,shortcuts:s})},Eu))),p("settings.section.icon",()=>e.slots.inject("settings.section.icon",()=>e.slots.register({name:"settings.section.icon",id:Ti,order:25,locale:fo},Fd)))}function Au(e,{form:t,navigation:r,rulePicker:o}){if(typeof e.contextMenus?.register!="function")return;let n=e.locale.bind(fo);try{e.effect(()=>e.contextMenus.register({id:"prompt-enhancer",target:"prompt-enhancer.button",order:20,resolve(s){let i=bd(s),l=t.getSnapshot?.()?.value,a=Array.isArray(l?.profiles)?l.profiles:[],c=l?.activeProfile??yi(t),p=un(a,n);return[{id:"switch-rules",label:n("switchRules"),children:p.map(u=>({id:`rule-${u.id}`,label:`${u.id===c?"✓ ":""}${u.name}`,disabled:u.id===c||o?.getSnapshot?.().busy===!0,failureLabel:n("activateFailed"),run:async()=>{if(o!==void 0){if(!await o.select(t,u.id))throw new Error(n("activateFailed"));return}if(!await t.mutate([{op:"set",path:["activeProfile"],value:u.id}]))throw new Error(n("activateFailed"))}}))},{id:"configure-prompt",label:n("configurePrompt"),separatorBefore:!0,failureLabel:n("openFailed"),run:async()=>await ad(e,r,i??yi(t))}]}}),"prompt-enhancer: configure prompt menu")}catch(s){console.warn(`prompt-enhancer: contextMenus unavailable in this DSH version: ${s?.message??s}`)}}var Ci={composer:{enhance:"增强提示词",cancel:"取消增强",cancelled:"已取消增强",noRewrite:"这份草稿已经足够清晰，无需改写",empty:"输入内容后可增强",progressMaterial:"正在整理附件…",progressModel:"正在增强草稿…",progressSlow:"仍在等待模型，可按 Esc 取消",diffTitle:"审阅提示词修改",diffHint:"逐段选择保留原文或采纳增强。未选段落保留原文。方向键移动，Enter 选择，Esc 取消。仅修改草稿。",diffOriginal:"原文",diffEnhanced:"增强后",diffAccept:"采纳第 {n} 处修改",diffReject:"拒绝第 {n} 处修改",diffAll:"全部采纳",diffApply:"采纳所选（{n}）",diffCancel:"取消",diffBlank:"空行",diffAbsent:"无对应段落",diffInvalid:"请保留正文、命令和全部引用后再采纳。",unsupported:"命令或引用结构异常，暂不支持增强",conflict:"草稿已变化，未应用操作",undo:"撤销增强",applied:"已更新草稿，可撤销增强","error.empty-input":"请先输入提示词","error.input-too-large":"提示词过长，请缩短后重试","error.unavailable":"当前润色模型不可用，请检查模型或档位设置","error.timeout":"增强超时，请重试","error.truncated":"模型输出达到上限被截断，草稿未修改，请缩短内容或调低推理档后重试","error.structure-mismatch":"模型未完整保留命令或引用，草稿未修改，请重试","error.invalid-output":"模型未返回有效的纯文本结果，草稿未修改，请重试","error.failed":"增强失败，请检查模型服务后重试",errorDetailHint:"可复制此错误码用于排查；插件不会显示可能含账号或请求信息的供应商原文。",copyErrorCode:"复制错误码",errorCodeCopied:"错误码已复制",copyErrorCodeFailed:"无法访问剪贴板，请手动记下错误码",contextApplied:"{applied} · {notes}",contextFailed:"上下文读取失败，本次只改写了草稿",contextFiles:"读取 {n} 个引用文件",contextDocuments:"读取 {n} 个输入框文档",contextDocumentsSkipped:"跳过 {n} 个附件",contextHistory:"最近 {n} 条对话",contextImages:"{n} 张输入框图片",contextImagesSkipped:"跳过 {n} 张图片",contextMissing:"{label}：{reason}",contextTruncated:"{label} 只读取了前 {n} 个字符",contextDocumentTruncated:"{label} 只读取了前 {n} 个字符",outputExpanded:"输出达到上限，已自动扩容并重试 {n} 次（本次上限 {tokens} tokens）",contextMore:"等 {n} 项",contextSeparator:" · ",contextReasonUnknown:"未说明原因","contextReason.not-found":"文件不存在","contextReason.binary":"二进制文件","contextReason.too-large":"文件过大","contextReason.unreadable":"无法读取","contextReason.outside-workspace":"路径越出工作区","contextReason.limit":"超出文件数量上限","contextReason.budget":"超出上下文预算",rewriteCommandDescription:"增强后面的草稿，不发送 /rewrite 命令",rewriteUnavailable:"当前会话输入框不可用，未发送任何消息",rewriteAlreadyRunning:"此会话已有待处理的增强"},settings:{settingsRow:"PromptCraft 设置",settingsRowDescription:"管理默认档和自定义档的润色模型与提示词",settingsNav:"PromptCraft",settingsDescription:"使用默认档润色提示词，或为自定义档设置模型、温度、推理档和提示词。",configurePrompt:"配置提示词",foreignShell:"当前设置面板由其他插件接管。请手动打开「设置」并选择「PromptCraft」。若未显示，请切回 DSH 原生设置面板。",openFailed:"无法自动打开 PromptCraft 设置，请手动打开设置并选择「PromptCraft」。",defaultProfile:"默认档",addProfile:"新建自定义档",addProfileDisabled:"加载到可用模型后才能新建档位",addProfilePending:"请先保存或取消当前新建的档位",exportProfiles:"导出档位",importProfiles:"导入档位",exportEmpty:"没有可导出的自定义档位",importEmpty:"文件中没有可导入的档位",importTooLarge:"文件过大，上限 256 KB",importTooMany:"一次最多导入 100 个档位",importInvalid:"档位数据不完整或字段超出范围",importFailed:"导入失败，请检查文件后重试。",importedProfiles:"已导入 {count} 个档位",importWhileEditing:"请先保存或取消当前新建的档位，再导入",previewOpen:"试跑当前档位",previewClose:"关闭试跑",previewTitle:"试跑当前档位",previewHint:"用当前保存的档位对示例文本执行一次增强。结果只在本面板展示，不会写入输入框、也不会发送消息。",previewPlaceholder:"输入一段示例草稿…",previewRun:"运行试跑",previewEmpty:"请先输入示例文本",previewCancelled:"已取消试跑",previewResult:"增强结果",previewWhileEditing:"请先保存或取消当前新建的档位，再试跑",currentProfile:"当前档位",profileList:"润色档位",profileName:"档位名称",model:"润色模型",temperature:"温度",reasoning:"推理档",reasoningDefault:"模型默认",reasoningUnsupported:"当前模型未报告此推理档",prompt:"提示词",promptConfiguration:"提示词配置",showPrompt:"查看提示词",hidePrompt:"收起提示词",defaultModel:"跟随当前会话模型",defaultTemperature:"使用服务默认值",defaultReasoning:"最低可用推理档",defaultPrompt:"内置提示词",defaultPromptNote:"默认档使用内置提示词，保持现有润色行为不变。",customPromptNote:"插件会自动附加命令与引用占位符保护协议，自定义提示词只需描述润色风格与要求；写回前仍会执行结构安全校验。",save:"保存档位",saved:"档位已保存",saving:"正在保存",saveFailed:"保存失败，请重试；未保存的编辑仍保留在页面中。",discard:"放弃修改",cancelCreate:"取消",deleteProfile:"删除此档位",confirmDelete:"再次点击确认删除",deleteActiveNote:"删除此档位后会同时切回默认档。",deleteDirtyNote:"请先保存或放弃未保存的修改，再删除此档位",summaryNote:"当前档位的设置摘要；点编辑图标可修改，保存后此摘要即时更新。",summaryTitle:"当前档位摘要",summaryModelLabel:"模型名称",promptEmptySummary:"（提示词为空）",activeSaved:"已切换润色档位",profileCreated:"已新建并切换为新档位",activateFailed:"切换档位失败，请重试。",loading:"正在读取档位设置…",unavailable:"当前无法读取提示词润色设置。",readOnly:"当前设置文档不可写。",invalidActive:"当前使用的档位已不存在，请选择“默认档”或另一个自定义档。",invalidActiveOption:"当前档位已失效",invalidActiveHint:"请在右上角“润色档位”下拉框中选择“默认档”或其他自定义档，或点击“+”新建自定义档。",nameRequired:"请输入档位名称。",nameTaken:"已有同名档位，请使用不重复的名称。",promptRequired:"请输入提示词。",temperatureInvalid:"温度必须是 0 到 2 之间的数字。",modelRequired:"请选择润色模型。",modelsLoading:"正在加载模型目录…",modelsFailed:"模型目录加载失败。",modelsEmpty:"没有找到可用模型。",retryModels:"重新加载模型",noModelsHint:"请先在 DSH 模型设置中配置可用模型。",unsaved:"有未保存的修改",allChangesSaved:"所有修改已保存",newProfile:"新建档位",unsavedNew:"未保存",unsavedNewBadge:"新档位尚未保存",profileSummary:"各档位独立保存，切换后下次增强生效。",details:"详情",collapseDetails:"收起",customProfileName:"自定义档",contextToggleTitle:"读取上下文",contextToggleHint:"自动读取被 @ 引用的文件全文、最近的对话和输入框图片参与改写；关掉后只改写草稿本身。",contextSaved:"上下文与快捷键设置已保存",contextSourcesTitle:"参与增强的参考内容",referenceContextTitle:"参考之前的对话",referenceContextHint:"读取本会话最近的提问和回复。",referenceImagesTitle:"参考输入框里的图片",referenceImagesHint:"只读取待发送的图片，跳过历史图片。",referenceFilesTitle:"参考文件、输入框文档与会话",referenceFilesHint:"读取 @ 引用的文件、目录列表和会话，以及最多 2 个待发送的非图片附件。关闭后只保留引用标记。",documentMaxCharsTitle:"单个附件字符上限",documentMaxCharsHint:"上限越高，占用的上下文越多。超出模型总预算时仍会截短。",shortcutSection:"规则与快捷键",enhanceShortcutTitle:"增强快捷键",enhanceShortcutHint:"默认按 Ctrl+E，macOS 用 Cmd+E，浏览器用 Ctrl+Alt+E。再按一次可取消。也可在 DSH 快捷键设置中改键。",enhanceShortcutLabel:"增强提示词",ruleBadgeVisibleTitle:"显示当前规则徽标",ruleBadgeVisibleHint:"输入文字后，规则徽标显示在星光右下角。隐藏后仍可右键单击星光切换规则。",rulePickerShortcutTitle:"规则选择快捷键",rulePickerShortcutHint:"桌面端默认按 Ctrl+J（含 macOS）。关闭后仍可用规则按钮或右键菜单切换。可在下方或 DSH 设置中改键。",changeShortcut:"修改按键",shortcutRecording:"请按下新组合…（Esc 取消）",resetShortcut:"恢复默认",unbindShortcut:"清除绑定",shortcutUnbound:"未绑定",shortcutSaved:"快捷键已保存",shortcutConflictSave:"该组合与以下命令冲突：{commands}",shortcutSaveStale:"快捷键配置已在别处更新，请重新打开本页后再试",shortcutNotReady:"快捷键配置尚未就绪，请稍后重试",shortcutSaveFailed:"快捷键保存失败，请检查 DSH 快捷键配置是否可写",shortcutRecordingFailed:"无法保护桌面录制状态；若按键被系统菜单截获，请在 DSH 快捷键设置中修改",shortcutIssueReserved:"该组合被 DSH、浏览器或系统保留，请换一个",shortcutIssueUnsupportedBrowser:"浏览器不允许这个组合，请换用带 Ctrl 或 Alt 的组合，或在桌面端修改",shortcutIssueModifierRequired:"需要有效的修饰键（Ctrl、Alt 或 Meta；单按 Shift 不够）",shortcutIssueUnsupportedKey:"不支持这个按键，请换一个普通按键",legacyProfile:"旧版规则",intentFirstProfile:"意图优先",workbuddyProfile:"WorkBuddy",badgeDefault:"默",badgeLegacy:"旧",badgeIntentFirst:"意",badgeWorkbuddy:"WB",builtinRulePrompt:"内置规则正文（只读）",legacyProfileNote:"上游 dsh-prompt-rewriter 的旧版稳定规则：保留原始意图和事实，适度补全目标、约束、格式与验收标准。",intentFirstProfileNote:"先推断真实目标，再按目标、输入、范围、方法、输出和质量标准补全；适合较稀疏的草稿。",workbuddyProfileNote:"沿用 WorkBuddy 面向代码助手的原始改写规则，更简洁，长草稿可能被压缩到约 800 字符。",duplicateBuiltin:"复制为自定义档",duplicateBuiltinHint:"复制规则正文，然后修改名称、模型、温度、推理档或提示词",duplicateBuiltinDisabled:"当前无法新建自定义档；请确认设置可写且已有可用模型",copySuffix:"副本",switchRules:"切换规则",rulePickerTitle:"切换提示词规则",rulePickerHint:"↑/↓ 移动，Enter 应用，Esc 关闭",shortcutSwitchRules:"切换提示词规则",shortcutConflict:"Ctrl+J 未能自动绑定（可能与浏览器保留键或现有快捷键冲突）；可在 DSH 的快捷键设置中为“切换提示词规则”指定其他组合。"}};var Ai={composer:{enhance:"Enhance prompt",cancel:"Cancel enhancement",cancelled:"Enhancement cancelled",noRewrite:"This draft is already clear enough; no rewrite was needed",empty:"Enter text to enhance it",progressMaterial:"Preparing attachments…",progressModel:"Enhancing draft…",progressSlow:"Waiting for the model. Esc cancels.",diffTitle:"Review prompt changes",diffHint:"Choose which paragraphs to change. Unselected text stays as written. Use arrows to move, Enter to choose and Esc to cancel. Only the draft changes.",diffOriginal:"Original",diffEnhanced:"Enhanced",diffAccept:"Accept change {n}",diffReject:"Reject change {n}",diffAll:"Accept all",diffApply:"Apply selected ({n})",diffCancel:"Cancel",diffBlank:"Blank line",diffAbsent:"No corresponding paragraph",diffInvalid:"Keep some text, the command and all references before applying.",unsupported:"The command or reference structure is invalid",conflict:"The draft changed, so no result was applied",undo:"Undo enhancement",applied:"Draft updated. You can undo the enhancement.","error.empty-input":"Enter a prompt before enhancing it","error.input-too-large":"The prompt is too long. Shorten it and retry.","error.unavailable":"The enhancement model is unavailable. Check the model or profile settings.","error.timeout":"Enhancement timed out. Try again.","error.truncated":"The model output was truncated at the token limit. Your draft is unchanged; shorten the prompt or lower the reasoning effort and try again.","error.structure-mismatch":"The model did not preserve every command or reference. Your draft is unchanged; try again.","error.invalid-output":"The model did not return a valid plain-text prompt. Your draft is unchanged; try again.","error.failed":"Enhancement failed. Check the model service and try again.",errorDetailHint:"Copy this stable error code for troubleshooting. The plugin never shows raw provider text, which can contain account or request details.",copyErrorCode:"Copy error code",errorCodeCopied:"Error code copied",copyErrorCodeFailed:"Clipboard unavailable; note the error code manually",contextApplied:"{applied} — {notes}",contextFailed:"The context could not be read, so only the draft was rewritten",contextFiles:"read {n} referenced files",contextDocuments:"read {n} composer document(s)",contextDocumentsSkipped:"skipped {n} attachment(s)",contextHistory:"last {n} conversation turns",contextImages:"{n} composer images",contextImagesSkipped:"skipped {n} image(s)",contextMissing:"{label}: {reason}",contextTruncated:"{label}: read only the first {n} characters",contextDocumentTruncated:"{label}: read only the first {n} characters",outputExpanded:"output hit the cap; automatically retried {n} time(s) with a {tokens}-token ceiling",contextMore:"{n} more",contextSeparator:" · ",contextReasonUnknown:"unknown reason","contextReason.not-found":"not found","contextReason.binary":"binary file","contextReason.too-large":"too large","contextReason.unreadable":"unreadable","contextReason.outside-workspace":"outside the workspace","contextReason.limit":"exceeded the file count limit","contextReason.budget":"exceeded the context budget",rewriteCommandDescription:"Enhance the following draft without sending /rewrite",rewriteUnavailable:"The input for this session is unavailable; nothing was sent",rewriteAlreadyRunning:"This session already has a pending enhancement"},settings:{settingsRow:"PromptCraft settings",settingsRowDescription:"Manage models and prompts for the default and custom profiles",settingsNav:"PromptCraft",settingsDescription:"Polish prompts with the default profile or set a model, temperature, reasoning effort and prompt for each custom profile.",configurePrompt:"Configure prompt",foreignShell:"Another plugin controls Settings. Open Settings and choose PromptCraft. If it is missing, switch back to the DSH settings panel.",openFailed:'Could not open PromptCraft settings automatically. Open Settings and choose "PromptCraft".',defaultProfile:"Default profile",addProfile:"New custom profile",addProfileDisabled:"A model catalog is required before adding a profile",addProfilePending:"Save or cancel the new profile first",exportProfiles:"Export profiles",importProfiles:"Import profiles",exportEmpty:"No custom profiles to export",importEmpty:"The file contains no importable profiles",importTooLarge:"The file is too large (256 KB limit)",importTooMany:"Import at most 100 profiles at a time",importInvalid:"A profile is incomplete or a field is out of range",importFailed:"Import failed. Check the file and try again.",importedProfiles:"{count} profiles imported",importWhileEditing:"Save or cancel the new profile before importing",previewOpen:"Try the current profile",previewClose:"Close preview",previewTitle:"Try the current profile",previewHint:"Runs one enhancement of the sample text with the saved profile. The result stays in this panel: nothing is written to the composer and nothing is sent.",previewPlaceholder:"Type a sample draft…",previewRun:"Run preview",previewEmpty:"Enter sample text first",previewCancelled:"Preview cancelled",previewResult:"Enhanced result",previewWhileEditing:"Save or cancel the new profile before previewing",currentProfile:"Current profile",profileList:"Enhancement profiles",profileName:"Profile name",model:"Enhancement model",temperature:"Temperature",reasoning:"Reasoning effort",reasoningDefault:"Model default",reasoningUnsupported:"This model did not report the saved effort",prompt:"Prompt",promptConfiguration:"Prompt configuration",showPrompt:"Show prompt",hidePrompt:"Hide prompt",defaultModel:"Follow the current session model",defaultTemperature:"Use the service default",defaultReasoning:"Least supported reasoning effort",defaultPrompt:"Built-in prompt",defaultPromptNote:"The default profile uses the built-in prompt and preserves the existing enhancement behavior.",customPromptNote:"The plugin automatically appends the command and reference marker preservation protocol, so custom prompts only need to describe your rewriting style. Structural write-back checks remain enforced.",save:"Save profile",saved:"Profile saved",saving:"Saving",saveFailed:"The save failed. Retry; your unsaved edits remain on the page.",discard:"Discard changes",cancelCreate:"Cancel",deleteProfile:"Delete this profile",confirmDelete:"Click again to confirm deletion",deleteActiveNote:"Deleting this profile also switches back to the default profile.",deleteDirtyNote:"Save or discard the unsaved changes before deleting this profile",summaryNote:"Summary of the selected profile; edit with the pencil icon, and this summary updates as soon as you save.",summaryTitle:"Current profile summary",summaryModelLabel:"Model name",promptEmptySummary:"(prompt is empty)",activeSaved:"Enhancement profile switched",profileCreated:"Custom profile created and selected",activateFailed:"Could not switch profiles. Try again.",loading:"Reading profile settings…",unavailable:"Prompt enhancement settings are unavailable.",readOnly:"The settings document is not writable.",invalidActive:"The active profile no longer exists. Choose the default profile or another custom profile.",invalidActiveOption:"Unavailable profile",invalidActiveHint:"Choose the default profile or another custom profile from the selector above, or click + to create a new one.",nameRequired:"Enter a profile name.",nameTaken:"Another profile already uses this name.",promptRequired:"Enter a prompt.",temperatureInvalid:"Temperature must be a number from 0 to 2.",modelRequired:"Choose an enhancement model.",modelsLoading:"Loading model catalog…",modelsFailed:"Could not load the model catalog.",modelsEmpty:"No models are available.",retryModels:"Reload models",noModelsHint:"Configure an available model in DSH model settings first.",unsaved:"Unsaved changes",allChangesSaved:"All changes saved",newProfile:"New profile",unsavedNew:"Unsaved",unsavedNewBadge:"New profile not saved",profileSummary:"Profiles save separately. Your next enhancement uses the selected profile.",details:"Details",collapseDetails:"Collapse",customProfileName:"Custom profile",contextToggleTitle:"Read context",contextToggleHint:"Automatically read the full text of @-referenced files, the recent conversation, and composer images into the rewrite. Off: only the draft itself is rewritten.",contextSaved:"Context and shortcut settings saved",contextSourcesTitle:"Material used for enhancement",referenceContextTitle:"Reference the recent conversation",referenceContextHint:"Read recent user and assistant turns in this session. Off: skip conversation history.",referenceImagesTitle:"Reference composer images",referenceImagesHint:"Read images still in the composer only. Images in earlier messages are never read.",referenceFilesTitle:"Reference files, composer documents and sessions",referenceFilesHint:"Read @-mentioned file text, folder listings, referenced transcripts, and non-image files still in the composer (up to 2). Off: keep only the reference markers.",documentMaxCharsTitle:"Characters per attachment",documentMaxCharsHint:"Higher limits use more context. The model’s total budget can still shorten the text sent.",shortcutSection:"Rules and shortcuts",enhanceShortcutTitle:"Enhance shortcut",enhanceShortcutHint:"Press Ctrl+E, Cmd+E on macOS or Ctrl+Alt+E in a browser. Press again to cancel. You can also rebind this key in DSH settings.",enhanceShortcutLabel:"Enhance prompt",ruleBadgeVisibleTitle:"Show active rule badge",ruleBadgeVisibleHint:"The rule badge appears at the bottom right of Enhance as you type. When hidden, right-click Enhance to switch rules.",rulePickerShortcutTitle:"Rule-picker shortcut",rulePickerShortcutHint:"Ctrl+J opens the picker on desktop, including macOS. With this shortcut off, use the rule button or right-click Enhance. Rebind here or in DSH settings.",changeShortcut:"Change keys",shortcutRecording:"Press a new combination… (Esc cancels)",resetShortcut:"Reset default",unbindShortcut:"Clear binding",shortcutUnbound:"Unbound",shortcutSaved:"Shortcut saved",shortcutConflictSave:"That combination conflicts with: {commands}",shortcutSaveStale:"Shortcut configuration changed elsewhere. Reopen this page and try again.",shortcutNotReady:"Shortcut configuration is not ready yet; try again shortly.",shortcutSaveFailed:"The shortcut could not be saved. Check whether DSH shortcut preferences are writable.",shortcutRecordingFailed:"Could not protect desktop recording. If the system menu captures keys, rebind in DSH shortcut settings.",shortcutIssueReserved:"DSH, the browser, or the system reserves that combination. Choose another.",shortcutIssueUnsupportedBrowser:"The browser does not allow that combination. Use one with Ctrl or Alt, or change it on desktop.",shortcutIssueModifierRequired:"A valid modifier is required (Ctrl, Alt, or Meta; Shift alone is not enough).",shortcutIssueUnsupportedKey:"That key is not supported. Choose a normal key.",legacyProfile:"Legacy",intentFirstProfile:"Intent first",workbuddyProfile:"WorkBuddy",badgeDefault:"D",badgeLegacy:"L",badgeIntentFirst:"I",badgeWorkbuddy:"WB",builtinRulePrompt:"Built-in rule text (read-only)",legacyProfileNote:"The stable upstream dsh-prompt-rewriter legacy playbook: preserve intent and facts while clarifying goal, constraints, output and acceptance criteria.",intentFirstProfileNote:"Infer the real objective, then complete goal, inputs, scope, method, output and quality bar. Best for sparse drafts.",workbuddyProfileNote:"The original WorkBuddy rules for a coding assistant. More concise; long drafts may be compressed to about 800 characters.",duplicateBuiltin:"Copy to a custom profile",duplicateBuiltinHint:"Copy the rule text, then edit its name, model, temperature, reasoning effort or prompt",duplicateBuiltinDisabled:"A custom profile cannot be created now. Make settings writable and ensure a model is available.",copySuffix:"copy",switchRules:"Switch rule set",rulePickerTitle:"Switch prompt rule",rulePickerHint:"↑/↓ to move, Enter to apply, Esc to close",shortcutSwitchRules:"Switch prompt rules",shortcutConflict:"Ctrl+J was not bound because the browser or an existing shortcut reserves it. Assign another combination to “Switch prompt rules” in DSH shortcut settings."}};var Ri={composer:{enhance:"プロンプトを強化",cancel:"強化をキャンセル",cancelled:"強化をキャンセルしました",noRewrite:"この下書きは既に明確なため、書き換えは不要です",empty:"テキストを入力すると強化できます",progressMaterial:"添付ファイルを準備中…",progressModel:"下書きを強化中…",progressSlow:"モデルの応答待ちです。Esc でキャンセル",diffTitle:"プロンプトの変更を確認",diffHint:"段落ごとに選択します。未選択の段落は原文を保持します。矢印で移動、Enter で選択、Esc で中止。下書きのみ変更します。",diffOriginal:"原文",diffEnhanced:"強化後",diffAccept:"変更 {n} を採用",diffReject:"変更 {n} を却下",diffAll:"すべて採用",diffApply:"選択を適用（{n}）",diffCancel:"キャンセル",diffBlank:"空行",diffAbsent:"対応する段落なし",diffInvalid:"本文、コマンド、すべての参照を保持してください。",unsupported:"コマンドまたは参照の構造が不正なため、強化できません",conflict:"下書きが変更されたため、結果を適用しませんでした",undo:"強化を元に戻す",applied:"下書きを更新しました。強化を元に戻せます。","error.empty-input":"強化する前にプロンプトを入力してください","error.input-too-large":"プロンプトが長すぎます。短くして再試行してください","error.unavailable":"強化モデルを利用できません。モデルまたはプロファイル設定を確認してください","error.timeout":"強化がタイムアウトしました。再試行してください","error.truncated":"モデル出力がトークン上限で打ち切られました。下書きは変更されていません。内容を短くするか推論レベルを下げて再試行してください","error.structure-mismatch":"モデルがすべてのコマンドまたは参照を保持していません。下書きは変更されていません。再試行してください","error.invalid-output":"モデルが有効なプレーンテキストを返しませんでした。下書きは変更されていません。再試行してください","error.failed":"強化に失敗しました。モデルサービスを確認して再試行してください",errorDetailHint:"この安定したエラーコードをコピーして調査に使えます。アカウントやリクエスト情報を含むプロバイダー原文は表示しません。",copyErrorCode:"エラーコードをコピー",errorCodeCopied:"エラーコードをコピーしました",copyErrorCodeFailed:"クリップボードを利用できません。エラーコードを手動で控えてください",contextApplied:"{applied} · {notes}",contextFailed:"コンテキストを読み取れませんでした。今回は下書きだけを書き換えました",contextFiles:"{n} 個の参照ファイルを読み込みました",contextDocuments:"入力欄のドキュメント {n} 件を読み込みました",contextDocumentsSkipped:"添付ファイル {n} 件を読み取りませんでした",contextHistory:"最近 {n} 件の会話",contextImages:"入力欄の画像 {n} 枚",contextImagesSkipped:"画像 {n} 枚を読み取りませんでした",contextMissing:"{label}：{reason}",contextTruncated:"{label} は先頭 {n} 文字のみ読み込みました",contextDocumentTruncated:"{label} は先頭 {n} 文字のみ読み込みました",outputExpanded:"出力上限に達したため、上限を上げて {n} 回再試行しました（今回の上限 {tokens} tokens）",contextMore:"他 {n} 件",contextSeparator:" · ",contextReasonUnknown:"原因不明","contextReason.not-found":"ファイルが存在しない","contextReason.binary":"バイナリファイル","contextReason.too-large":"ファイルが大きすぎる","contextReason.unreadable":"読み取れません","contextReason.outside-workspace":"作業区外のパス","contextReason.limit":"ファイル数の上限を超えています","contextReason.budget":"コンテキストの容量を超えています",rewriteCommandDescription:"後ろの下書きを強化し、/rewrite は送信しません",rewriteUnavailable:"このセッションの入力欄を利用できないため、何も送信しませんでした",rewriteAlreadyRunning:"このセッションには処理中の強化があります"},settings:{settingsRow:"PromptCraft 設定",settingsRowDescription:"デフォルトとカスタムプロファイルのモデルとプロンプトを管理",settingsNav:"PromptCraft",settingsDescription:"プロンプト強化ツール：デフォルトプロファイルは従来の動作を維持し、カスタムプロファイルごとにモデル、温度、推論レベル、プロンプトを個別に設定できます。",configurePrompt:"プロンプトを設定",foreignShell:"別のプラグインが設定画面を管理しています。「設定」で「PromptCraft」を選択してください。見つからない場合は DSH 標準の設定画面に戻してください。",openFailed:"PromptCraft 設定を自動で開けませんでした。設定を開いて「PromptCraft」を選択してください。",defaultProfile:"デフォルトプロファイル",addProfile:"カスタムプロファイルを追加",addProfileDisabled:"利用可能なモデルを読み込むとプロファイルを追加できます",addProfilePending:"先に新しいプロファイルを保存またはキャンセルしてください",exportProfiles:"プロファイルをエクスポート",importProfiles:"プロファイルをインポート",exportEmpty:"エクスポートできるカスタムプロファイルがありません",importEmpty:"ファイルにインポート可能なプロファイルがありません",importTooLarge:"ファイルが大きすぎます（上限 256 KB）",importTooMany:"一度にインポートできるのは 100 件までです",importInvalid:"プロファイルのデータが不完全か、値が範囲外です",importFailed:"インポートに失敗しました。ファイルを確認して再試行してください。",importedProfiles:"{count} 件のプロファイルをインポートしました",importWhileEditing:"先に新しいプロファイルを保存またはキャンセルしてからインポートしてください",previewOpen:"現在のプロファイルを試す",previewClose:"試行を閉じる",previewTitle:"現在のプロファイルを試す",previewHint:"保存済みのプロファイルでサンプルテキストを 1 回強化します。結果はこのパネルにのみ表示され、入力欄への書き込みや送信は行いません。",previewPlaceholder:"サンプル下書きを入力…",previewRun:"試行を実行",previewEmpty:"先にサンプルテキストを入力してください",previewCancelled:"試行をキャンセルしました",previewResult:"強化結果",previewWhileEditing:"先に新しいプロファイルを保存またはキャンセルしてから試してください",currentProfile:"現在のプロファイル",profileList:"強化プロファイル",profileName:"プロファイル名",model:"強化モデル",temperature:"温度",reasoning:"推論レベル",reasoningDefault:"モデルのデフォルト",reasoningUnsupported:"このモデルは保存された推論レベルを報告していません",prompt:"プロンプト",promptConfiguration:"プロンプト設定",showPrompt:"プロンプトを表示",hidePrompt:"プロンプトを隠す",defaultModel:"現在のセッションモデルに従う",defaultTemperature:"サービスのデフォルトを使用",defaultReasoning:"利用可能な最低の推論レベル",defaultPrompt:"組み込みプロンプト",defaultPromptNote:"デフォルトプロファイルは組み込みプロンプトを使用し、従来の強化動作を維持します。",customPromptNote:"コマンドと参照マーカーの保護プロトコルは自動的に付加されます。カスタムプロンプトには書き換えの方針とルールだけを記述してください。書き戻し前の構造チェックは常に実行されます。",save:"プロファイルを保存",saved:"プロファイルを保存しました",saving:"保存中",saveFailed:"保存に失敗しました。再試行してください。未保存の編集はページに残っています。",discard:"変更を破棄",cancelCreate:"キャンセル",deleteProfile:"このプロファイルを削除",confirmDelete:"もう一度クリックして削除を確定",deleteActiveNote:"このプロファイルを削除するとデフォルトプロファイルに戻ります。",deleteDirtyNote:"このプロファイルを削除する前に未保存の変更を保存または破棄してください",summaryNote:"現在のプロファイルの設定概要です。鉛筆アイコンで編集でき、保存するとこの概要がすぐに更新されます。",summaryTitle:"現在のプロファイルの概要",summaryModelLabel:"モデル名",promptEmptySummary:"（プロンプトは空です）",activeSaved:"強化プロファイルを切り替えました",profileCreated:"カスタムプロファイルを作成して切り替えました",activateFailed:"プロファイルを切り替えられませんでした。再試行してください。",loading:"プロファイル設定を読み込み中…",unavailable:"プロンプト強化設定を利用できません。",readOnly:"設定ドキュメントは書き込みできません。",invalidActive:"使用中のプロファイルは存在しません。「デフォルトプロファイル」または別のカスタムプロファイルを選択してください。",invalidActiveOption:"無効なプロファイル",invalidActiveHint:"右上の「強化プロファイル」セレクターから「デフォルトプロファイル」または別のカスタムプロファイルを選択するか、「+」で新規作成してください。",nameRequired:"プロファイル名を入力してください。",nameTaken:"同じ名前のプロファイルが既にあります。",promptRequired:"プロンプトを入力してください。",temperatureInvalid:"温度は 0 から 2 の数値で指定してください。",modelRequired:"強化モデルを選択してください。",modelsLoading:"モデルカタログを読み込み中…",modelsFailed:"モデルカタログを読み込めませんでした。",modelsEmpty:"利用可能なモデルがありません。",retryModels:"モデルを再読み込み",noModelsHint:"先に DSH のモデル設定で利用可能なモデルを構成してください。",unsaved:"未保存の変更があります",allChangesSaved:"すべての変更を保存しました",newProfile:"新しいプロファイル",unsavedNew:"未保存",unsavedNewBadge:"新しいプロファイルは未保存です",profileSummary:"各カスタムプロファイルは個別に保存されます。切り替えると次回の強化からすぐに使用されます。",details:"詳細",collapseDetails:"折りたたむ",customProfileName:"カスタムプロファイル",contextToggleTitle:"コンテキストを読み取る",contextToggleHint:"@ で参照したファイルの全文、最近の会話、入力欄の画像を自動的に読み込んで書き換えに使います。オフの場合は下書きのみを書き換えます。",contextSaved:"コンテキストとショートカット設定を保存しました",contextSourcesTitle:"強化に使う参考情報",referenceContextTitle:"最近の会話を参照",referenceContextHint:"このセッションの最近のユーザーとアシスタントの本文を読みます。オフにすると会話履歴を読みません。",referenceImagesTitle:"入力欄の画像を参照",referenceImagesHint:"まだ送信していない入力欄の画像だけを読みます。過去のメッセージの画像は読みません。",referenceFilesTitle:"ファイル・入力欄ドキュメント・セッションを参照",referenceFilesHint:"@ ファイル本文、フォルダ一覧、参照先セッション履歴、入力欄の未送信の非画像ファイル（最大 2 件）を読みます。オフでも参照マーカーは保持されます。",documentMaxCharsTitle:"入力欄ドキュメント 1 件の文字数上限",documentMaxCharsHint:"各添付ファイルから読み込む最大文字数です。上げるほどモデルのコンテキストを多く使います。モデル全体の予算により、実際の送信文はさらに短く切られる場合があります。",shortcutSection:"ルールとショートカット",enhanceShortcutTitle:"強化ショートカット",enhanceShortcutHint:"デスクトップは Ctrl+E（macOS は Cmd+E）、ブラウザは Ctrl+Alt+E。実行中にもう一度押すとキャンセルできます。DSH のショートカット設定で変更可能。オフにするとキーだけが無効になります。",enhanceShortcutLabel:"プロンプトを強化",ruleBadgeVisibleTitle:"現在のルールバッジを表示",ruleBadgeVisibleHint:"文字を入力すると、強化ボタンの右下にバッジが表示されます。非表示でも強化ボタンを右クリックしてルールを切り替えられます。",rulePickerShortcutTitle:"ルール選択ショートカット",rulePickerShortcutHint:"デスクトップの既定は Ctrl+J（macOS も Ctrl+J）です。オフにしてもキーだけが無効になり、ルールボタンが表示されていればクリックで、強化ボタンのコンテキストメニューからも切り替えられます。下または DSH のショートカット設定で変更できます。",changeShortcut:"キーを変更",shortcutRecording:"新しい組み合わせを押してください…（Esc で取消）",resetShortcut:"既定に戻す",unbindShortcut:"割り当てを解除",shortcutUnbound:"未割り当て",shortcutSaved:"ショートカットを保存しました",shortcutConflictSave:"この組み合わせは次のコマンドと競合します：{commands}",shortcutSaveStale:"ショートカット設定が別の場所で更新されました。このページを開き直して再試行してください。",shortcutNotReady:"ショートカット設定の準備ができていません。しばらくしてから再試行してください。",shortcutSaveFailed:"ショートカットを保存できませんでした。DSH の設定が書き込み可能か確認してください。",shortcutRecordingFailed:"デスクトップの録画状態を保護できませんでした。システムメニューにキーを奪われる場合は DSH のショートカット設定で変更してください。",shortcutIssueReserved:"その組み合わせは DSH、ブラウザ、またはシステムに予約されています。別の組み合わせを選んでください。",shortcutIssueUnsupportedBrowser:"このブラウザはその組み合わせを許可していません。Ctrl または Alt を含む組み合わせを使うか、デスクトップで変更してください。",shortcutIssueModifierRequired:"有効な修飾キーが必要です（Ctrl、Alt、Meta のいずれか。Shift だけでは不十分）。",shortcutIssueUnsupportedKey:"このキーはサポートされていません。通常のキーを選んでください。",legacyProfile:"旧ルール",intentFirstProfile:"意図優先",workbuddyProfile:"WorkBuddy",badgeDefault:"既",badgeLegacy:"旧",badgeIntentFirst:"意",badgeWorkbuddy:"WB",builtinRulePrompt:"組み込みルール本文（読み取り専用）",legacyProfileNote:"上流 dsh-prompt-rewriter の安定した旧ルール。元の意図と事実を保ちながら、目標、制約、出力、受け入れ基準を補足します。",intentFirstProfileNote:"本当の目標を推論し、目標・入力・範囲・方法・出力・品質基準を補完します。短い下書きに適しています。",workbuddyProfileNote:"コードアシスタント向けの WorkBuddy 公式ルール。簡潔ですが、長い下書きは約 800 文字に圧縮される場合があります。",duplicateBuiltin:"カスタムプロファイルにコピー",duplicateBuiltinHint:"ルール本文をコピーし、名前、モデル、温度、推論レベル、プロンプトを編集できます",duplicateBuiltinDisabled:"現在カスタムプロファイルを作成できません。設定が書き込み可能で、モデルが利用可能か確認してください。",copySuffix:"コピー",switchRules:"ルールセットを切り替え",rulePickerTitle:"プロンプトルールを切り替え",rulePickerHint:"↑/↓ で移動、Enter で適用、Esc で閉じる",shortcutSwitchRules:"プロンプトルールを切り替え",shortcutConflict:"Ctrl+J はブラウザまたは既存のショートカットに予約されているため割り当てられませんでした。DSH のショートカット設定で「プロンプトルールを切り替え」に別の組み合わせを指定してください。"}};var Ni={composer:{enhance:"프롬프트 개선",cancel:"개선 취소",cancelled:"개선을 취소했습니다",noRewrite:"이 초안은 이미 명확하므로 다시 작성할 필요가 없습니다",empty:"내용을 입력하면 개선할 수 있습니다",progressMaterial:"첨부 파일 준비 중…",progressModel:"초안 개선 중…",progressSlow:"모델 응답 대기 중입니다. Esc로 취소하세요.",diffTitle:"프롬프트 변경 검토",diffHint:"단락별로 선택하세요. 선택하지 않은 원문은 유지됩니다. 방향키로 이동하고 Enter로 선택하며 Esc로 취소합니다. 초안만 변경됩니다.",diffOriginal:"원문",diffEnhanced:"개선본",diffAccept:"변경 {n} 수락",diffReject:"변경 {n} 거절",diffAll:"모두 수락",diffApply:"선택 적용 ({n})",diffCancel:"취소",diffBlank:"빈 줄",diffAbsent:"해당 단락 없음",diffInvalid:"본문과 명령, 모든 참조를 유지하세요.",unsupported:"명령 또는 참조 구조가 올바르지 않아 개선할 수 없습니다",conflict:"초안이 변경되어 결과를 적용하지 않았습니다",undo:"개선 실행 취소",applied:"초안을 업데이트했습니다. 개선을 취소할 수 있습니다.","error.empty-input":"개선하기 전에 프롬프트를 입력하세요","error.input-too-large":"프롬프트가 너무 깁니다. 줄인 후 다시 시도하세요","error.unavailable":"개선 모델을 사용할 수 없습니다. 모델 또는 프로필 설정을 확인하세요","error.timeout":"개선 시간이 초과되었습니다. 다시 시도하세요","error.truncated":"모델 출력이 토큰 한도에서 잘렸습니다. 초안은 변경되지 않았습니다. 내용을 줄이거나 추론 수준을 낮춘 후 다시 시도하세요","error.structure-mismatch":"모델이 모든 명령 또는 참조를 유지하지 않았습니다. 초안은 변경되지 않았습니다. 다시 시도하세요","error.invalid-output":"모델이 유효한 일반 텍스트를 반환하지 않았습니다. 초안은 변경되지 않았습니다. 다시 시도하세요","error.failed":"개선에 실패했습니다. 모델 서비스를 확인한 후 다시 시도하세요",errorDetailHint:"이 안정적인 오류 코드를 복사해 문제 해결에 사용하세요. 계정이나 요청 정보가 포함될 수 있는 공급자 원문은 표시하지 않습니다.",copyErrorCode:"오류 코드 복사",errorCodeCopied:"오류 코드가 복사되었습니다",copyErrorCodeFailed:"클립보드를 사용할 수 없습니다. 오류 코드를 직접 적어 두세요",contextApplied:"{applied} · {notes}",contextFailed:"컨텍스트를 읽을 수 없어서 초안만 개선했습니다",contextFiles:"{n}개의 참조 파일을 읽었습니다",contextDocuments:"입력창 문서 {n}개를 읽었습니다",contextDocumentsSkipped:"첨부 파일 {n}개를 건너뛰었습니다",contextHistory:"최근 대화 {n}개",contextImages:"입력창 이미지 {n}장",contextImagesSkipped:"이미지 {n}장을 건너뛰었습니다",contextMissing:"{label}: {reason}",contextTruncated:"{label}은(는) 앞 {n}자만 읽었습니다",contextDocumentTruncated:"{label}은(는) 앞 {n}자만 읽었습니다",outputExpanded:"출력 한도에 도달하여 한도를 높이고 {n}회 재시도했습니다(이번 한도 {tokens} tokens)",contextMore:"외 {n}건",contextSeparator:" · ",contextReasonUnknown:"원인 미상","contextReason.not-found":"파일이 없음","contextReason.binary":"이진 파일","contextReason.too-large":"파일이 너무 큼","contextReason.unreadable":"읽을 수 없음","contextReason.outside-workspace":"작업 공간 밖의 경로","contextReason.limit":"파일 개수 제한 초과","contextReason.budget":"컨텍스트 예산 초과",rewriteCommandDescription:"뒤의 초안을 개선하며 /rewrite 명령은 보내지 않습니다",rewriteUnavailable:"이 세션의 입력창을 사용할 수 없어 아무것도 보내지 않았습니다",rewriteAlreadyRunning:"이 세션에 진행 중인 개선이 있습니다"},settings:{settingsRow:"PromptCraft 설정",settingsRowDescription:"기본 및 사용자 지정 프로필의 모델과 프롬프트 관리",settingsNav:"PromptCraft",settingsDescription:"프롬프트 개선 도구: 기본 프로필은 기존 동작을 유지하고, 사용자 지정 프로필마다 모델, 온도, 추론 수준, 프롬프트를 따로 설정할 수 있습니다.",configurePrompt:"프롬프트 설정",foreignShell:"다른 플러그인이 설정을 관리합니다. 설정에서 PromptCraft를 선택하세요. 보이지 않으면 DSH 기본 설정 패널로 전환하세요.",openFailed:'PromptCraft 설정을 자동으로 열 수 없습니다. 설정을 열고 "PromptCraft"를 선택하세요.',defaultProfile:"기본 프로필",addProfile:"사용자 지정 프로필 추가",addProfileDisabled:"사용 가능한 모델을 불러온 후 프로필을 추가할 수 있습니다",addProfilePending:"먼저 새 프로필을 저장하거나 취소하세요",exportProfiles:"프로필 내보내기",importProfiles:"프로필 가져오기",exportEmpty:"내보낼 사용자 지정 프로필이 없습니다",importEmpty:"파일에 가져올 수 있는 프로필이 없습니다",importTooLarge:"파일이 너무 큽니다(최대 256KB)",importTooMany:"한 번에 최대 100개 프로필을 가져올 수 있습니다",importInvalid:"프로필 데이터가 불완전하거나 값이 범위를 벗어났습니다",importFailed:"가져오기에 실패했습니다. 파일을 확인한 후 다시 시도하세요.",importedProfiles:"{count}개 프로필을 가져왔습니다",importWhileEditing:"먼저 새 프로필을 저장하거나 취소한 후 가져오세요",previewOpen:"현재 프로필 시험",previewClose:"시험 닫기",previewTitle:"현재 프로필 시험",previewHint:"저장된 프로필로 샘플 텍스트를 한 번 개선합니다. 결과는 이 패널에만 표시되며 입력창에 쓰거나 메시지를 보내지 않습니다.",previewPlaceholder:"샘플 초안 입력…",previewRun:"시험 실행",previewEmpty:"먼저 샘플 텍스트를 입력하세요",previewCancelled:"시험을 취소했습니다",previewResult:"개선 결과",previewWhileEditing:"먼저 새 프로필을 저장하거나 취소한 후 시험하세요",currentProfile:"현재 프로필",profileList:"개선 프로필",profileName:"프로필 이름",model:"개선 모델",temperature:"온도",reasoning:"추론 수준",reasoningDefault:"모델 기본값",reasoningUnsupported:"이 모델은 저장된 추론 수준을 보고하지 않았습니다",prompt:"프롬프트",promptConfiguration:"프롬프트 설정",showPrompt:"프롬프트 보기",hidePrompt:"프롬프트 숨기기",defaultModel:"현재 세션 모델 따르기",defaultTemperature:"서비스 기본값 사용",defaultReasoning:"사용 가능한 최저 추론 수준",defaultPrompt:"내장 프롬프트",defaultPromptNote:"기본 프로필은 내장 프롬프트를 사용하며 기존 개선 동작을 유지합니다.",customPromptNote:"명령 및 참조 마커 보호 프로토콜이 자동으로 추가됩니다. 사용자 지정 프롬프트에는 재작성 스타일과 규칙만 설명하면 됩니다. 쓰기 전 구조 검사는 항상 수행됩니다.",save:"프로필 저장",saved:"프로필을 저장했습니다",saving:"저장 중",saveFailed:"저장에 실패했습니다. 다시 시도하세요. 저장하지 않은 편집은 페이지에 남아 있습니다.",discard:"변경 사항 버리기",cancelCreate:"취소",deleteProfile:"이 프로필 삭제",confirmDelete:"다시 클릭하여 삭제 확인",deleteActiveNote:"이 프로필을 삭제하면 기본 프로필로 돌아갑니다.",deleteDirtyNote:"이 프로필을 삭제하기 전에 저장하지 않은 변경 사항을 저장하거나 버리세요",summaryNote:"선택한 프로필의 설정 요약입니다. 연필 아이콘으로 편집할 수 있으며 저장하면 요약이 즉시 갱신됩니다.",summaryTitle:"현재 프로필 요약",summaryModelLabel:"모델 이름",promptEmptySummary:"(프롬프트가 비어 있음)",activeSaved:"개선 프로필을 전환했습니다",profileCreated:"사용자 지정 프로필을 만들어 전환했습니다",activateFailed:"프로필을 전환하지 못했습니다. 다시 시도하세요.",loading:"프로필 설정을 읽는 중…",unavailable:"프롬프트 개선 설정을 사용할 수 없습니다.",readOnly:"설정 문서에 쓸 수 없습니다.",invalidActive:'사용 중인 프로필이 더 이상 존재하지 않습니다. "기본 프로필" 또는 다른 사용자 지정 프로필을 선택하세요.',invalidActiveOption:"사용할 수 없는 프로필",invalidActiveHint:'오른쪽 위 "개선 프로필" 선택기에서 "기본 프로필" 또는 다른 사용자 지정 프로필을 선택하거나 "+"를 눌러 새로 만드세요.',nameRequired:"프로필 이름을 입력하세요.",nameTaken:"같은 이름의 프로필이 이미 있습니다.",promptRequired:"프롬프트를 입력하세요.",temperatureInvalid:"온도는 0에서 2 사이의 숫자여야 합니다.",modelRequired:"개선 모델을 선택하세요.",modelsLoading:"모델 카탈로그를 불러오는 중…",modelsFailed:"모델 카탈로그를 불러오지 못했습니다.",modelsEmpty:"사용 가능한 모델이 없습니다.",retryModels:"모델 다시 불러오기",noModelsHint:"먼저 DSH 모델 설정에서 사용 가능한 모델을 구성하세요.",unsaved:"저장하지 않은 변경 사항이 있습니다",allChangesSaved:"모든 변경 사항을 저장했습니다",newProfile:"새 프로필",unsavedNew:"저장 안 됨",unsavedNewBadge:"새 프로필이 저장되지 않았습니다",profileSummary:"각 사용자 지정 프로필은 따로 저장됩니다. 전환하면 다음 개선부터 즉시 사용됩니다.",details:"자세히",collapseDetails:"접기",customProfileName:"사용자 지정 프로필",contextToggleTitle:"컨텍스트 읽기",contextToggleHint:"@로 참조한 파일의 전체 내용, 최근 대화, 입력창 이미지를 자동으로 읽어 개선에 사용합니다. 꺼지면 초안만 개선합니다.",contextSaved:"컨텍스트 및 단축키 설정이 저장되었습니다",contextSourcesTitle:"개선에 사용할 참고 자료",referenceContextTitle:"최근 대화 참조",referenceContextHint:"이 세션의 최근 사용자 및 어시스턴트 본문을 읽습니다. 끄면 대화 기록을 읽지 않습니다.",referenceImagesTitle:"입력창 이미지 참조",referenceImagesHint:"아직 보내지 않은 입력창 이미지만 읽습니다. 이전 메시지의 이미지는 읽지 않습니다.",referenceFilesTitle:"파일·입력창 문서·세션 참조",referenceFilesHint:"@ 파일 본문, 폴더 목록, 참조한 세션 기록과 입력창에 아직 보내지 않은 비이미지 파일(최대 2개)을 읽습니다. 꺼도 참조 마커는 유지됩니다.",documentMaxCharsTitle:"입력창 문서 개별 글자 수 한도",documentMaxCharsHint:"각 첨부 파일에서 읽을 최대 글자 수입니다. 높일수록 모델 컨텍스트를 더 많이 사용하며, 모델 전체 예산에 따라 실제 전송 내용이 더 잘릴 수 있습니다.",shortcutSection:"규칙 및 단축키",enhanceShortcutTitle:"개선 단축키",enhanceShortcutHint:"데스크톱은 Ctrl+E(macOS는 Cmd+E), 브라우저는 Ctrl+Alt+E입니다. 실행 중 다시 누르면 취소됩니다. DSH 단축키 설정에서 변경할 수 있으며, 끄면 키만 비활성화됩니다.",enhanceShortcutLabel:"프롬프트 개선",ruleBadgeVisibleTitle:"활성 규칙 배지 표시",ruleBadgeVisibleHint:"글을 입력하면 개선 버튼 오른쪽 아래에 규칙 배지가 표시됩니다. 배지를 숨겨도 개선 버튼을 마우스 오른쪽 버튼으로 클릭해 규칙을 바꿀 수 있습니다.",rulePickerShortcutTitle:"규칙 선택 단축키",rulePickerShortcutHint:"데스크톱 기본값은 Ctrl+J이며 macOS에서도 Ctrl+J입니다. 끄면 키만 비활성화되며, 규칙 버튼이 표시된 경우 클릭하거나 개선 버튼의 컨텍스트 메뉴에서 규칙을 전환할 수 있습니다. 아래 또는 DSH 단축키 설정에서 변경할 수 있습니다.",changeShortcut:"키 변경",shortcutRecording:"새 조합을 누르세요…(Esc 취소)",resetShortcut:"기본값 복원",unbindShortcut:"바인딩 지우기",shortcutUnbound:"바인딩 없음",shortcutSaved:"단축키가 저장되었습니다",shortcutConflictSave:"이 조합은 다음 명령과 충돌합니다: {commands}",shortcutSaveStale:"다른 곳에서 단축키 설정이 변경되었습니다. 이 페이지를 다시 연 후 시도하세요.",shortcutNotReady:"단축키 설정이 아직 준비되지 않았습니다. 잠시 후 다시 시도하세요.",shortcutSaveFailed:"단축키를 저장하지 못했습니다. DSH 단축키 설정을 쓸 수 있는지 확인하세요.",shortcutRecordingFailed:"데스크톱 녹화 상태를 보호하지 못했습니다. 시스템 메뉴가 키를 가로채면 DSH 단축키 설정에서 변경하세요.",shortcutIssueReserved:"DSH, 브라우저 또는 시스템이 예약한 조합입니다. 다른 조합을 선택하세요.",shortcutIssueUnsupportedBrowser:"브라우저가 이 조합을 허용하지 않습니다. Ctrl 또는 Alt가 포함된 조합을 사용하거나 데스크톱에서 변경하세요.",shortcutIssueModifierRequired:"유효한 보조 키가 필요합니다(Ctrl, Alt 또는 Meta. Shift만으로는 부족).",shortcutIssueUnsupportedKey:"지원되지 않는 키입니다. 일반 키를 선택하세요.",legacyProfile:"이전 규칙",intentFirstProfile:"의도 우선",workbuddyProfile:"WorkBuddy",badgeDefault:"기",badgeLegacy:"구",badgeIntentFirst:"의",badgeWorkbuddy:"WB",builtinRulePrompt:"내장 규칙 본문(읽기 전용)",legacyProfileNote:"상류 dsh-prompt-rewriter의 안정적인 이전 규칙: 원래 의도와 사실을 유지하면서 목표, 제약, 출력 및 인수 기준을 보완합니다.",intentFirstProfileNote:"실제 목표를 추론한 뒤 목표, 입력, 범위, 방법, 출력 및 품질 기준을 채웁니다. 짧은 초안에 적합합니다.",workbuddyProfileNote:"코드 어시스턴트를 위한 WorkBuddy 원본 규칙입니다. 간결하지만 긴 초안은 약 800자로 압축될 수 있습니다.",duplicateBuiltin:"사용자 지정 프로필로 복사",duplicateBuiltinHint:"규칙 본문을 복사한 뒤 이름, 모델, 온도, 추론 수준 또는 프롬프트를 편집합니다",duplicateBuiltinDisabled:"지금은 사용자 지정 프로필을 만들 수 없습니다. 설정이 쓰기 가능하고 모델이 있는지 확인하세요.",copySuffix:"복사본",switchRules:"규칙 세트 전환",rulePickerTitle:"프롬프트 규칙 전환",rulePickerHint:"↑/↓ 이동, Enter 적용, Esc 닫기",shortcutSwitchRules:"프롬프트 규칙 전환",shortcutConflict:'Ctrl+J가 브라우저 또는 기존 단축키에 예약되어 바인딩되지 않았습니다. DSH 단축키 설정에서 "프롬프트 규칙 전환"에 다른 조합을 지정하세요.'}};var As=({composer:e,settings:t})=>({...e,...t}),Ru={zh:As(Ci),en:As(Ai),ja:As(Ri),ko:As(Ni),settingsZh:Ci.settings,settingsEn:Ai.settings,settingsJa:Ri.settings,settingsKo:Ni.settings};var{zh:Nu,en:Iu,ja:Ou,ko:Mu,settingsZh:Nw,settingsEn:Iw,settingsJa:Ow,settingsKo:Mw}=Ru;var xe=ue(require("react"),1);var Fr=ue(require("react"),1);var pt=ue(require("react"),1),Lu=require("react-dom"),Ct=pt.default.createElement,Ii='a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])';function mo(){return typeof document<"u"&&document.body!==null}function At({title:e,titleId:t,closeLabel:r,onClose:o,busy:n=!1,children:s,footer:i}){let l=(0,pt.useRef)(null),a=(0,pt.useRef)(o);a.current=o;let c=(0,pt.useRef)(n);c.current=n;let p=(0,pt.useCallback)(()=>{c.current||a.current()},[]);(0,pt.useEffect)(()=>{if(typeof window>"u")return;let h=g=>{g.key!=="Escape"||g.defaultPrevented||g.isComposing||(g.preventDefault(),g.stopImmediatePropagation(),p())};return window.addEventListener("keydown",h,!0),()=>window.removeEventListener("keydown",h,!0)},[p]),(0,pt.useEffect)(()=>{if(!mo())return;let h=document.body.style.overflow;return document.body.style.overflow="hidden",()=>{document.body.style.overflow=h}},[]),(0,pt.useEffect)(()=>{if(!mo())return;let h=l.current;if(h===null)return;let g=document.activeElement;return h.contains(g)||(h.querySelector(Ii)??h).focus?.(),()=>{g?.isConnected===!0&&g.focus?.()}},[]),(0,pt.useEffect)(()=>{let h=l.current;if(!h||!mo())return;let g=document.activeElement;n&&(g===document.body||g?.disabled&&h.contains(g))&&h.focus(),!n&&g===h&&(h.querySelector('[aria-invalid="true"]:not(:disabled)')??h.querySelector(Ii))?.focus()},[n]);let u=Ct("div",{ref:l,className:"dsh-ct-dialog-panel",role:"dialog","aria-modal":"true","aria-labelledby":t,tabIndex:-1,onKeyDown:h=>{if(h.key!=="Tab"||!mo())return;let g=l.current;if(g===null)return;let b=[...g.querySelectorAll(Ii)];if(b.length===0){h.preventDefault(),g.focus?.();return}let m=b.indexOf(document.activeElement),w=h.shiftKey?m<=0?b.length-1:m-1:m===-1||m===b.length-1?0:m+1;h.preventDefault(),b[w].focus?.()}},Ct("header",{className:"dsh-ct-dialog-head"},Ct("h3",{id:t,className:"dsh-ct-dialog-title"},e),Ct("button",{type:"button",className:"dsh-ct-dialog-close","aria-label":r,disabled:n,onClick:p},"×")),Ct("div",{className:"dsh-ct-dialog-body"},s),i===void 0?null:Ct("footer",{className:"dsh-ct-dialog-foot"},i)),f=Ct("div",{className:"dsh-ct-dialog-backdrop",onMouseDown:h=>{h.target===h.currentTarget&&p()}},u);return mo()?(0,Lu.createPortal)(f,document.body):f}function _u({title:e,titleId:t,message:r,confirmLabel:o,cancelLabel:n,closeLabel:s,onConfirm:i,onCancel:l,busy:a=!1}){return Ct(At,{title:e,titleId:t,closeLabel:s,onClose:l,busy:a,footer:Ct(pt.default.Fragment,null,Ct("button",{type:"button",className:"dsh-mr-btn",disabled:a,onClick:l},n),Ct("button",{type:"button",className:"dsh-mr-btn dsh-ct-btn-danger",disabled:a,onClick:i},o))},Ct("p",{className:"dsh-ct-dialog-message"},r))}var yn=`
/* ---------- Dialog ---------- */
.dsh-ct-dialog-backdrop{position:fixed;inset:0;z-index:10001;display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box;background:color-mix(in srgb,var(--dsw-alias-label-primary,CanvasText) 38%,transparent);animation:dsh-ct-dialog-fade .16s ease-out}
.dsh-ct-dialog-panel{position:relative;display:flex;flex-direction:column;box-sizing:border-box;width:100%;max-width:640px;max-height:min(760px,calc(100vh - 48px));border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:14px;background:var(--dsw-alias-bg-layer-1,Canvas);box-shadow:var(--dsw-elevation-strong,0 18px 48px color-mix(in srgb,var(--dsw-alias-label-primary,CanvasText) 20%,transparent));animation:dsh-ct-dialog-rise .16s ease-out}
.dsh-ct-dialog-panel:focus{outline:none}
.dsh-ct-dialog-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex:none;padding:14px 16px 10px}
.dsh-ct-dialog-title{margin:0;font-size:15px;line-height:22px;font-weight:600;overflow-wrap:anywhere}
.dsh-ct-dialog-close{flex:none;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary,GrayText);font-size:18px;line-height:1;cursor:pointer;transition:background-color .16s ease}
.dsh-ct-dialog-close:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas)))}
.dsh-ct-dialog-close:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,Highlight));outline-offset:2px}
.dsh-ct-dialog-close:disabled{opacity:.5;cursor:default}
.dsh-ct-dialog-body{display:flex;flex-direction:column;gap:10px;flex:1 1 auto;min-height:0;padding:0 16px 14px;overflow-y:auto;overscroll-behavior:contain}
.dsh-ct-dialog-foot{display:flex;align-items:center;justify-content:flex-end;gap:8px;flex:none;padding:10px 16px 14px;border-top:.5px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent))}
.dsh-ct-dialog-foot-start{margin-right:auto}
.dsh-ct-dialog-message{margin:0;color:var(--dsw-alias-label-secondary,GrayText);font-size:13px;line-height:20px;overflow-wrap:anywhere}
.dsh-ct-btn-danger{background:var(--dsw-alias-state-error-primary,Firebrick);border-color:transparent;color:white;font-weight:500}
.dsh-ct-btn-danger:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-state-error-primary,Firebrick) 86%,CanvasText);border-color:transparent}
@keyframes dsh-ct-dialog-fade{from{opacity:0}to{opacity:1}}
@keyframes dsh-ct-dialog-rise{from{opacity:0;transform:translateY(8px) scale(.98)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:reduce){
  .dsh-ct-dialog-backdrop,.dsh-ct-dialog-panel{animation:none}
}
`;var bg=240;function Du(e,t){if(!e)return[];let r=e.split(/(\r\n|\r|\n)/u),o=[];for(let n=0;n<r.length;n+=t*2){let s=n+t*2-1;o.push({text:r.slice(n,s).join(""),before:r[n-1]??"",after:r[s]??""})}return o}function Pu(e,t,r){let o=d=>(d.match(/\r\n|\r|\n/gu)?.length??0)+1,n=Math.ceil(Math.max(o(e),o(t))/bg),s=Du(e,n),i=Du(t,n),l=Array.from({length:s.length+1},()=>new Uint16Array(i.length+1));for(let d=s.length-1;d>=0;d--)for(let u=i.length-1;u>=0;u--)l[d][u]=s[d].text===i[u].text?1+l[d+1][u+1]:Math.max(l[d+1][u],l[d][u+1]);let a=0,c=0,p=(d,u)=>{let f=d?.text!==u?.text||!!(d?.before&&u?.before&&d.before!==u.before);r.push({original:d,enhanced:u,changed:f})};for(;a<s.length||c<i.length;){let d=a,u=c;for(;a<s.length&&c<i.length&&s[a].text!==i[c].text;)l[a+1][c]>=l[a][c+1]?a++:c++;for((a===s.length||c===i.length)&&(a=s.length,c=i.length);d<a||u<c;)p(d<a?s[d++]:void 0,u<c?i[u++]:void 0);a<s.length&&c<i.length&&p(s[a++],i[c++])}}function $u(e,t){let r=$r(e,t);if(r===null)return null;let o=[];e.command&&o.push({fixed:e.command.token,marker:""});let n=e.argumentStart,s=e.argumentStart;for(let[i,l]of e.references.entries()){let a=r.references[i];Pu(e.original.text.slice(n,l.offset),r.text.slice(s,a.offset),o),o.push({fixed:l.clipboardText,marker:l.marker}),n=l.offset+l.length,s=a.offset+a.length}return Pu(e.original.text.slice(n),r.text.slice(s),o),{rows:o,text:t,run:e}}function Rs(e,t){let r="",o;for(let[n,s]of e.rows.entries()){if(s.fixed!==void 0){r+=s.marker,o=void 0;continue}let i=t.get(n)===!0?s.enhanced:s.original;i!==void 0&&(o&&(r+=i.before||s.enhanced?.before||o.after||`
`),r+=i.text,o=i)}return r}var De=Fr.default.createElement;function xg(e,t,r,o){if(!e)return De("span",{className:"dsh-pe-diff-absent","aria-label":o("diffAbsent")},"—");if(!e.text)return De("span",{className:"dsh-pe-diff-absent"},o("diffBlank"));if(e.text===t?.text)return e.text;let n=Array.from(e.text),s=Array.from(t?.text??""),i=0,l=0;for(;i<n.length&&n[i]===s[i];)i++;for(;l<Math.min(n.length,s.length)-i&&n.at(-l-1)===s.at(-l-1);)l++;return De(Fr.default.Fragment,null,n.slice(0,i).join(""),De(r,null,n.slice(i,n.length-l).join("")),n.slice(n.length-l).join(""))}function Fu({diff:e,onApply:t,onCancel:r,t:o}){let n=(0,Fr.useId)(),[s,i]=(0,Fr.useState)(()=>new Map),l=[...s.values()].filter(Boolean).length,a=l>0&&!$r(e.run,Rs(e,s)),c=(u,f)=>i(h=>new Map(h).set(u,f)),p=u=>{if(u.isComposing||((u.key==="Enter"||u.key===" ")&&u.stopPropagation(),!["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(u.key))||!u.target.dataset?.choice)return;u.preventDefault(),u.stopPropagation();let h=[...u.currentTarget.querySelectorAll("[data-choice]")],g=h.indexOf(u.target),b={ArrowUp:-2,ArrowDown:2,ArrowLeft:-1,ArrowRight:1}[u.key],m=g+b;m>=0&&m<h.length&&h[m].focus()},d=0;return De(At,{title:o("diffTitle"),titleId:n,closeLabel:o("diffCancel")+" (Esc)",onClose:r,footer:De("div",{className:"dsh-pe-diff-actions",onKeyDown:p},De("button",{type:"button",className:"dsh-pe-btn",onClick:r},o("diffCancel")),De("button",{type:"button",className:"dsh-pe-btn",disabled:!l||a,"data-review":"selected",onClick:()=>t(s)},o("diffApply",{n:l})),De("button",{type:"button",className:"dsh-pe-btn dsh-pe-btn-primary","data-review":"all",onClick:()=>t()},De(Kt),o("diffAll")))},De("div",{className:"dsh-pe-diff",onKeyDown:p},De("p",{className:"dsh-pe-diff-hint"},o("diffHint")),De("div",{className:"dsh-pe-diff-head"},De("strong",null,o("diffOriginal")),De("strong",null,o("diffEnhanced"))),e.rows.map((u,f)=>{u.changed&&d++;let h=g=>{let b=g?u.enhanced:u.original,m=g?u.original:u.enhanced,w=s.get(f)===g;return De("div",{className:"dsh-pe-diff-cell"+(w?" is-chosen":"")},De("span",{className:"dsh-pe-diff-text"},u.fixed!==void 0?De("code",null,u.fixed):xg(b,m,g?"ins":"del",o)),u.changed?De(Dr,{buttonProps:{className:"dsh-pe-icon-btn","aria-pressed":w,"aria-label":o(g?"diffAccept":"diffReject",{n:d}),"data-choice":g?"accept":"reject",onClick:()=>c(f,g)}},De(g?Kt:fn)):null)};return De("div",{key:f,className:"dsh-pe-diff-row"+(u.changed?" is-changed":"")},h(!1),h(!0))})),a?De("p",{className:"dsh-pe-rule-error",role:"alert"},o("diffInvalid")):null)}function Oi(e){let t=typeof e?.code=="string"?e.code:"";return/^promptEnhancer\/[a-z-]+$/u.test(t)?t:"promptEnhancer/failed"}function Bu(e,t,r){return{code:Oi(e),message:t,detail:r("errorDetailHint")}}async function Hu(e,t){return typeof t?.writeText=="function"?(await t.writeText(e),!0):!1}var ju=require("react");function Ns(){let e={open:!1,owner:null,anchor:null,busy:!1,error:void 0,shortcutConflict:!1},t=new Set,r=new Map,o=0,n=()=>{for(let l of[...t])l()},s=l=>{e={...e,...l},n()},i={getSnapshot:()=>e,subscribe(l){return t.add(l),()=>{t.delete(l)}},registerOwner(l,a){return r.set(l,a),()=>{r.get(l)===a&&(r.delete(l),e.owner===l&&i.close())}},open(l,a=null){o++,s({open:!0,owner:l,anchor:a,busy:!1,error:void 0})},toggle(l,a=null){e.open&&e.owner===l?i.close():i.open(l,a)},openFromShortcut(){let a=[...r.entries()].filter(([,p])=>{try{return p()!==!1}catch{return!1}}),[c]=a.at(-1)??[];return c===void 0?!1:(i.open(c,null),!0)},close(){!e.open&&!e.busy&&e.error===void 0||(o++,s({open:!1,owner:null,anchor:null,busy:!1,error:void 0}))},setShortcutConflict(l){e.shortcutConflict!==l&&s({shortcutConflict:l})},async select(l,a){if(e.busy)return!1;let c=l?.getSnapshot?.()?.value,p=Array.isArray(c?.profiles)?c.profiles:[];if(fr(p,a)===void 0&&Tt(a)===void 0)return!1;if(c?.activeProfile===a)return i.close(),!0;let d=o;s({busy:!0,error:void 0});let u=!1;try{u=!!await l.mutate([{op:"set",path:["activeProfile"],value:a}])}catch{}return d===o&&(u?i.close():s({busy:!1,error:"activateFailed"})),u}};return i}function Uu(e){return(0,ju.useSyncExternalStore)(e.subscribe,e.getSnapshot)}function zu(e,t=1024,r=292){let o=Math.min(r,Math.max(220,t-16));if(e===null||!Number.isFinite(e.left)||!Number.isFinite(e.top))return{left:Math.max(8,(t-o)/2),bottom:84,width:o,placement:"above"};let n=Math.min(Math.max(8,e.right-o),Math.max(8,t-o-8));return e.top>330?{left:n,bottom:Math.max(8,(globalThis.innerHeight??768)-e.top+8),width:o,placement:"above"}:{left:n,top:e.bottom+8,width:o,placement:"below"}}function Wu(e,t){let r=Array.isArray(e?.profiles)?e.profiles:[],o=typeof e?.activeProfile=="string"&&e.activeProfile!==""?e.activeProfile:"default",n=un(r,t);return{active:o,options:n,current:n.find(s=>s.id===o)}}var yg=["not-found","binary","too-large","unreadable","outside-workspace","limit","budget"];function vg(e,t){return typeof t!="string"||t===""?e("contextReasonUnknown"):yg.includes(t)?e(`contextReason.${t}`):e("contextReasonUnknown")}function qu(e,t){if(t==null||typeof t!="object")return"";if(t.failed===!0)return e("contextFailed");let r=[],o=Array.isArray(t.files)?t.files:[],n=o.filter(u=>u.reason===void 0&&u.chars>0);n.length>0&&r.push(e("contextFiles",{n:n.length}));let s=t.documents?.read??0;s>0&&r.push(e("contextDocuments",{n:s}));let i=t.documents?.skipped??0;i>0&&r.push(e("contextDocumentsSkipped",{n:i})),t.historyMessages>0&&r.push(e("contextHistory",{n:t.historyMessages}));let l=t.images?.read??0;l>0&&r.push(e("contextImages",{n:l}));let a=t.images?.skipped??0;a>0&&r.push(e("contextImagesSkipped",{n:a}));let c=[];for(let u of o)u.reason!==void 0?c.push(e("contextMissing",{label:u.label,reason:vg(e,u.reason)})):u.truncated===!0&&c.push(e("contextTruncated",{label:u.label,n:u.chars}));for(let u of Array.isArray(t.documents?.truncated)?t.documents.truncated:[])typeof u?.name=="string"&&c.push(e("contextDocumentTruncated",{label:u.name,n:u.chars}));t.expanded!==void 0&&t.expanded!==null&&r.push(e("outputExpanded",{n:t.expanded.retries,tokens:t.expanded.maxTokens}));let p=c.slice(0,2),d=c.length-p.length;return r.push(...p),d>0&&r.push(e("contextMore",{n:d})),r.join(e("contextSeparator"))}function vn(e){let t=e?.state?.getSnapshot?.();return t==null||typeof t!="object"?null:{...t,removed:t.removed===!0,phase:t.phase??"plain"}}function wg(e,t,r,o){let n=e.attachmentIds;return!Array.isArray(n)||n.length===0?[]:mn(t.value,"images")?typeof r!="function"?[]:r(n,o):[]}async function kg(e,t,r,o){let n=e.attachmentIds,s={documents:[],skipped:0};if(!Array.isArray(n)||n.length===0||!mn(t.value,"files")||typeof r!="function")return s;let i=await r(n,o,t.value?.documentMaxChars);return i&&Array.isArray(i.documents)?i:s}async function Zu({input:e,profileSnapshot:t,collectImages:r,collectDocuments:o,signal:n}){let s=Gt(e,e.removed===!0);if(s!==null)return{reason:s};let i=ks(e);if(i===null)return{reason:"unsupported"};n?.throwIfAborted();let l=await wg(e,t,r,n);n?.throwIfAborted();let a=await kg(e,t,o,n);return n?.throwIfAborted(),{prepared:i,attachments:l,draftDocuments:a,request:{prompt:i.prompt,...i.command===void 0?{}:{command:{name:i.command.name}},...i.requestReferences.length===0?{}:{references:i.requestReferences},...l.length===0?{}:{attachments:l},...a.documents.length===0?{}:{documents:a.documents},...a.skipped>0?{documentSkipped:Math.min(a.skipped,Le.maxReportedSkips)}:{}}}}var Is="rewrite",Sg=/^\/rewrite(?:[ \t]*\r?\n|[ \t]+|$)/u;function Os(e){if(e===null||typeof e!="object"||typeof e.draft!="string"||!Array.isArray(e.occurrences)||e.claim!==void 0)return null;let t=Sg.exec(e.draft);if(t===null)return null;let r=t[0].length,o=[];for(let n of e.occurrences){if(n===null||typeof n!="object"||!Number.isInteger(n.offset)||n.offset<r)return null;o.push({...n,offset:n.offset-r})}return{input:{...e,draft:e.draft.slice(r),claim:void 0,phase:"plain",occurrences:o},prefixLength:r,originalDraft:e.draft,draftRev:e.draftRev}}var go=Object.freeze({});function Ms(e){let t=new Map,r=new Map,o=new Set,n=new Set,s=new Map,i=m=>t.get(m)??go,l=(m,w)=>{w===go?t.delete(m):t.set(m,w);for(let E of n)E()},a=(m,w,E,T,v)=>{try{if(s.has(m))return s.get(m)(E,T,v);let C=v===void 0?"":" ("+Oi(v)+")";w.notify?.(E==="error"?"error":"info",T+C)}catch{}},c=m=>i(m.id).run===m,p=(m,w=go)=>c(m)?(o.delete(m.id),m.detach?.(),l(m.id,w),!0):!1,d=(m,w="cancelled",E)=>{let{run:T,review:v}=i(m);return!T||T.applying||E&&v!==E?!1:(p(T),T.controller.abort(),w&&a(T.id,T.facade,w==="cancelled"?"info":"error",e.t(w)),!0)},u=m=>c(m)&&gn(m.source,vn(m.facade)),f=(m,w,E)=>{p(m)&&a(m.id,m.facade,"error",e.t(w),E)};async function h(m,w){let{signal:E}=m.controller,{id:T,facade:v}=m,C,N,M,_=()=>{c(m)&&d(T,"error.timeout")};try{let S=new Promise((Y,W)=>{M=()=>W(E.reason),E.addEventListener("abort",M,{once:!0})}),I=e.profileForm.getSnapshot();C=setTimeout(_,ws.material);let D=await Promise.race([S,Zu({input:w,profileSnapshot:I,collectImages:e.collectImages,collectDocuments:e.collectDocuments,signal:E})]);if(!u(m))return f(m,"conflict");if(D.reason)return f(m,D.reason);clearTimeout(C);let q=I.value?.timeoutMs??ws.total;C=setTimeout(_,Math.min(2147483647,q+5e3)),N=setTimeout(()=>{c(m)&&l(T,{run:m,progress:"progressSlow"})},ws.slow),l(T,{run:m,progress:"progressModel"});let F=await Promise.race([S,e.enhance({sessionId:T,...D.request},E)]);if(!u(m))return f(m,"conflict");if(!F?.ok)return f(m,Ss(F?.error),F?.error);let{text:L,notes:P}=F.value;if(L===D.prepared.prompt){p(m)&&a(T,v,"info",e.t("noRewrite"));return}let V=$u(D.prepared,L);if(V===null)return f(m,"error.structure-mismatch");l(T,{run:m,review:{diff:V,notes:P}})}catch(S){E.aborted||f(m,"error.failed",S)}finally{clearTimeout(C),clearTimeout(N),E.removeEventListener("abort",M),c(m)&&o.delete(T)}}function g(m,w,E){if(E?.aborted)return!1;if(i(m).run)return a(m,w,"info",e.t("rewriteAlreadyRunning")),!1;let T=vn(w),v=Os(T),C=v?.input??T,N=w?.actions??w,M=Gt(C,T?.removed);if(M||v&&T.phase!=="plain"||typeof N?.insertText!="function"||typeof N.captureInsertion!="function"||typeof N.persistDraft!="function")return a(m,w,"error",e.t(M??"rewriteUnavailable")),!1;let _=ks(T);if(!_)return!1;let S={id:m,facade:w,actions:N,source:_,parsed:!!v,controller:new AbortController},I=()=>{c(S)&&d(m)};E?.addEventListener("abort",I,{once:!0}),S.detach=()=>E?.removeEventListener("abort",I),o.add(m),l(m,{run:S,progress:"progressMaterial"});let D=h(S,C);r.set(m,D);let q=()=>{r.get(m)===D&&r.delete(m)};return D.then(q,q),!0}function b(m,w,E){let T=i(m),v=T.run;if(!v||v.applying||!w||T.review!==w)return!1;let C=vn(v.facade);if(!gn(v.source,C))return f(v,"conflict"),!1;let{diff:N,notes:M}=w,_=E===void 0?N.text:Rs(N,E);if(_===N.run.prompt)return d(m,null,w);let S=$r(N.run,_);if(!S)return!1;v.applying=!0;try{if(!bu(v.actions,C,v.source,_,v.parsed?N.run:v.source))return f(v,"conflict"),!1;let I={sessionId:m,original:v.source.original,enhanced:S,draftRev:v.actions.captureInsertion().draftRev,facade:v.facade,actions:v.actions};p(v,{undo:I});let D=qu(e.t,M),q=e.t("applied");return a(v.id,v.facade,"success",D?e.t("contextApplied",{applied:q,notes:D}):q),!0}catch(I){return f(v,"conflict",I),!1}}return{active:o,getSnapshot:i,start:g,accept:b,cancel:d,subscribe(m){return n.add(m),()=>n.delete(m)},bind(m,w){return s.set(m,w),()=>{s.get(m)===w&&(s.delete(m),this.clear(m))}},clear(m){!d(m,null)&&i(m).undo&&l(m,go)},dispose(){for(let m of t.keys())d(m,null);t.clear(),s.clear(),n.clear()},undo(m){let{undo:w}=i(m);if(!w)return!1;let E=vn(w.facade);return l(m,go),po(w,E,m)&&xu(w.actions,E,w.original,w.enhanced)?!0:(a(m,w.facade,"error",e.t("conflict")),!1)},settled(m){return r.get(m)??Promise.resolve()},async matchEnter(m,w,E){if(typeof w!="string"||!/^\/rewrite(?=$|\s)/u.test(w))return;let T=m.sessionId,v;try{v=e.inputFor(T)}catch{}if(!Os(vn(v)))throw new Error(e.t("rewriteUnavailable"));return g(T,v,E),"handled"}}}function Eg(e,t){return{trigger:"/",name:"prompt-enhancer-rewrite",order:5,showGroupTitle:!1,candidates(r,o){return o.position!=="leading"||!Is.startsWith(o.query.toLowerCase())?[]:[{name:Is,label:`/${Is}`,description:t("rewriteCommandDescription")}]},onPick(){return{text:`/${Is} `}},matchEnter(r,o,n,s){return e.matchEnter(r,o,n)}}}function Ku(e,t,r){let o;try{o=e?.get?.("inputTriggers")??e?.inputTriggers}catch{o=void 0}if(typeof o?.registerSource!="function")return()=>{};try{return o.registerSource(Eg(t,r))}catch{return()=>{}}}var yt=ue(require("react"),1),Gu=require("react-dom");var at=yt.default.createElement;function Vu({controller:e,form:t,state:r,selection:o,t:n,openSettings:s}){let{active:i,options:l}=o,a=Math.max(0,l.indexOf(o.current)),[c,p]=(0,yt.useState)(a),[d,u]=(0,yt.useState)(null),f=(0,yt.useRef)(null),h=(0,yt.useRef)(null),g=zu(r.anchor,globalThis.innerWidth??1024);(0,yt.useEffect)(()=>{p(a)},[i,a,l.length]),(0,yt.useEffect)(()=>{let w=document.activeElement;return f.current?.querySelector?.('[tabindex="0"]')?.focus?.(),()=>{w?.isConnected&&document.activeElement===document.body&&w.focus?.()}},[]);let b=async()=>{u(null);try{if(!await s?.())throw new Error("unavailable");e.close()}catch(w){u(w?.code==="foreign-shell"?"foreignShell":"openFailed")}};(0,yt.useEffect)(()=>{let w=v=>{if(!(v.isComposing||v.defaultPrevented)){if(v.key==="Escape"){v.preventDefault(),v.stopPropagation(),e.close();return}if(!v.target?.closest?.("[data-pe-settings]")){if(v.key==="ArrowDown"||v.key==="ArrowUp"){v.preventDefault(),v.stopPropagation();let C=v.key==="ArrowDown"?1:-1,N=l.length===0?0:(c+C+l.length)%l.length;p(N),f.current?.querySelectorAll?.('[role="option"]')?.[N]?.focus?.();return}if(v.key==="Enter"){v.preventDefault(),v.stopPropagation();let C=l[c];C!==void 0&&!r.busy&&e.select(t,C.id)}}}},E=v=>{h.current?.contains?.(v.target)||v.target?.closest?.('[data-dsh-pe-rule-trigger="true"]')||e.close()},T=v=>{h.current?.contains?.(v.target)||e.close()};return document.addEventListener("keydown",w,!0),document.addEventListener("pointerdown",E,!0),window.addEventListener("resize",e.close),window.addEventListener("scroll",T,!0),()=>{document.removeEventListener("keydown",w,!0),document.removeEventListener("pointerdown",E,!0),window.removeEventListener("resize",e.close),window.removeEventListener("scroll",T,!0)}},[l,c,r.busy,t,e]),(0,yt.useEffect)(()=>{f.current?.querySelectorAll?.('[role="option"]')?.[c]?.scrollIntoView?.({block:"nearest"})},[c]);let m={position:"fixed",zIndex:10002,width:`${g.width}px`,left:`${g.left}px`,...g.top===void 0?{bottom:`${g.bottom}px`}:{top:`${g.top}px`}};return(0,Gu.createPortal)(at("div",{ref:h,onBlur:w=>{w.relatedTarget&&!w.currentTarget.contains(w.relatedTarget)&&!w.relatedTarget.closest?.("[data-dsh-pe-rule-trigger]")&&e.close()},className:"dsh-pe-rule-picker",style:m,role:"dialog","aria-label":n("rulePickerTitle"),"data-placement":g.placement},at("div",{className:"dsh-pe-rule-picker-title"},n("rulePickerTitle")),at("div",{ref:f,className:"dsh-pe-rule-list",role:"listbox","aria-label":n("rulePickerTitle")},l.map((w,E)=>at("button",{key:w.id,type:"button",role:"option","aria-selected":w.id===i,className:"dsh-pe-rule-option"+(w.id===i?" is-active":"")+(E===c?" is-highlighted":""),tabIndex:E===c?0:-1,onFocus:()=>p(E),onMouseEnter:()=>p(E),onClick:()=>{e.select(t,w.id)}},at("span",{className:"dsh-pe-rule-badge","aria-hidden":!0},w.badge),at("span",{className:"dsh-pe-rule-name"},w.name),w.id===i?at("span",{className:"dsh-pe-rule-check","aria-hidden":!0},at(Kt)):null))),r.error==="activateFailed"?at("p",{className:"dsh-pe-rule-error",role:"alert"},n("activateFailed")):null,r.shortcutConflict?at("p",{className:"dsh-pe-rule-error"},n("shortcutConflict")):null,at("div",{className:"dsh-pe-rule-hint"},n("rulePickerHint")),at("div",{className:"dsh-pe-rule-actions"},at("button",{type:"button",className:"dsh-pe-rule-option","data-pe-settings":"open",disabled:r.busy,onClick:b},at(_d),n("settingsRow"))),d?at("p",{className:"dsh-pe-rule-error",role:"alert"},n(d)):null),document.body)}var Br=ue(require("react"),1),Yu=require("react-dom");var Xt=Br.default.createElement,Tg={error:oo,success:Kt,info:Ld};function Xu({toast:e,paused:t,onClose:r,onPauseChange:o,durationMs:n=2e3,t:s,onCopyCode:i}){let[l,a]=(0,Br.useState)(!1);if((0,Br.useEffect)(()=>{a(!1)},[e]),(0,Br.useEffect)(()=>{if(e===null||t)return;let b=setTimeout(()=>{r()},n);return()=>{clearTimeout(b)}},[e,t,n,r]),e===null)return null;let c=e.kind??"error",p=Tg[c]??oo,d=()=>{o(!0)},u=()=>{o(!1)},f=c==="error"&&e.detail!==void 0,h=l&&f,g=()=>{f&&(a(b=>!b),l?u():d())};return(0,Yu.createPortal)(Xt("div",{className:`dsh-pe-toast dsh-pe-toast-${c}${h?" is-expanded":""}`,role:c==="error"?"alert":"status","aria-atomic":!0,onMouseEnter:d,onMouseLeave:()=>{h||u()},onFocusCapture:d,onBlurCapture:b=>{!b.currentTarget.contains(b.relatedTarget)&&!h&&u()}},Xt("span",{className:"dsh-pe-toast-icon","aria-hidden":!0},Xt(p)),Xt("div",{className:"dsh-pe-toast-body"},f?Xt("button",{type:"button",className:"dsh-pe-toast-text dsh-pe-toast-toggle","aria-expanded":h,onClick:g},e.text):Xt("span",{className:"dsh-pe-toast-text"},e.text),h?Xt("div",{className:"dsh-pe-toast-detail"},Xt("code",null,e.detail.code),Xt("span",null,e.detail.detail),i?Xt("button",{type:"button",className:"dsh-pe-toast-copy",onClick:()=>i(e.detail.code)},s?.("copyErrorCode")??"Copy code"):null):null)),document.body)}var ht=xe.default.createElement,Cg=Object.freeze([]);function Ju(e,t,r,o){let n=o&&t.find(s=>s.id===r)?.keys;return n?.length?e+"  "+n.join(n.includes("+")?"":"+"):e}function Qu({sessionId:e,useSession:t,useInput:r,inputActions:o,enhance:n,profileForm:s,useContextMenu:i,t:l,collectImages:a,collectDocuments:c,rulePicker:p,enhanceShortcut:d,rewrite:u,shortcuts:f,openSettings:h}){let g=r(ce=>ce),b=t(ce=>ce.removed)??!1,w=bn(s).value,E=w?.activeProfile||void 0,T=(0,xe.useRef)(null);T.current={sessionId:e,input:g,removed:b,profileId:E,t:l,enhance:n,collectImages:a,collectDocuments:c};let v=(0,xe.useMemo)(()=>u??Ms({profileForm:s,t:(...ce)=>T.current.t(...ce),enhance:(...ce)=>T.current.enhance(...ce),collectImages:(...ce)=>T.current.collectImages?.(...ce)??[],collectDocuments:(...ce)=>T.current.collectDocuments?.(...ce)}),[u,s]),{run:C,progress:N,review:M,undo:_}=(0,xe.useSyncExternalStore)(v.subscribe,()=>v.getSnapshot(e)),S=(0,xe.useMemo)(()=>p??Ns(),[p]),I=Uu(S),D=fu(g),q=D&&w?.ruleBadgeVisible!==!1,F=I.open&&I.owner===e,L=F&&I.anchor!==null&&!q,P=F&&!L&&!C,V=(0,xe.useMemo)(()=>Wu(w,l),[w,E,l]),Y=V.current?.badge??"?";(0,xe.useLayoutEffect)(()=>{L&&S.close()},[L,S]);let W=(0,xe.useRef)(null),[te,H]=(0,xe.useState)(null),[j,$]=(0,xe.useState)(!1),Z=(0,xe.useCallback)(()=>{H(null),$(!1)},[]),A=(0,xe.useCallback)((ce,ye,Wt)=>{T.current.sessionId===e&&($(!1),H({kind:ce,text:ye,sessionId:e,...Wt===void 0?{}:{detail:Bu(Wt,ye,T.current.t)}}))},[e]);(0,xe.useEffect)(()=>v.bind(e,A),[v,e,A]),(0,xe.useEffect)(()=>{Z()},[e,Z]),(0,xe.useEffect)(()=>{C&&!C.applying&&!gn(C.source,g,b)&&v.cancel(e,"conflict"),_&&!po(_,g,e,b)&&v.clear(e)},[v,e,C,_,g,g.draft,g.draftRev,g.claim,g.phase,g.occurrences,g.attachmentIds,b]),(0,xe.useEffect)(()=>{C&&(Z(),S.getSnapshot().owner===e&&S.close())},[C,Z,S,e]);let x=Os(g),y=Gt(g,b)??(x?Gt(x.input):null),k=po(_,g,e,b),O=l(C?"cancel":k?"undo":y??"enhance"),U=!C&&!k&&y!==null,G=vs(f?.catalog,Cg),ee=w?.enhanceShortcutEnabled!==!1,pe=Ju(l("switchRules"),G,uo,w?.rulePickerShortcutEnabled!==!1),Ne=()=>{C?v.cancel(e):k?v.undo(e)&&Z():U||v.start(e,{state:{getSnapshot(){let ce=T.current;return ce.sessionId===e?{...ce.input,removed:ce.removed}:null}},actions:o})},$e=(0,xe.useRef)(null);$e.current={trigger:Ne,unavailable:U,shortcutEnabled:ee,run:C};let ge=(0,xe.useCallback)(()=>{let ce=W.current?.getBoundingClientRect?.();return!T.current.removed&&(!ce||ce.width>0&&ce.height>0)},[]),[bt,Mt]=(0,xe.useState)(!1);(0,xe.useLayoutEffect)(()=>{if(!M){Mt(!1);return}let ce=()=>Mt(ge());ce();let ye=W.current;if(!ye||typeof ResizeObserver!="function")return;let Wt=new ResizeObserver(ce);return Wt.observe(ye),()=>Wt.disconnect()},[M,ge]),(0,xe.useEffect)(()=>S.registerOwner(e,()=>ge()&&!$e.current.run),[S,e,ge]),(0,xe.useEffect)(()=>d?.register(e,{available:()=>ge()&&$e.current.shortcutEnabled&&!$e.current.unavailable,trigger:()=>$e.current.trigger()}),[d,e,ge]),(0,xe.useEffect)(()=>{if(!N||typeof window>"u")return;let ce=ye=>{ye.key!=="Escape"||ye.defaultPrevented||ye.isComposing||!ge()||(ye.preventDefault(),ye.stopPropagation(),v.cancel(e))};return window.addEventListener("keydown",ce,!0),()=>window.removeEventListener("keydown",ce,!0)},[v,e,N,ge]);let{getTriggerProps:Te}=i(),zt=Te(()=>({kind:"prompt-enhancer.button",value:{profileId:T.current.profileId}})),rr=ce=>{if(ce?.preventDefault?.(),ce?.stopPropagation?.(),C)return;let ye=ce?.currentTarget?.getBoundingClientRect?.();S.toggle(e,ye?{left:ye.left,right:ye.right,top:ye.top,bottom:ye.bottom}:null)};return ht(xe.default.Fragment,null,ht("span",{ref:W,className:"dsh-pe-owner-anchor","data-session-id":e,"aria-hidden":!0}),D?ht("span",{className:"dsh-pe-control"},ht(Dr,{hint:Ju(O,G,co,ee&&!U),buttonProps:{...zt,className:"dsh-pe-button"+(C?" dsh-pe-button--busy":"")+(k?" dsh-pe-button--undo":""),disabled:U,"aria-label":O,"aria-disabled":U,"aria-busy":!!N,onClick:Ne,onMouseDown:ce=>{ce.button===0&&ce.preventDefault()}}},ht("span",{className:N?"dsh-pe-spinner":void 0,style:{display:"inline-flex"}},ht(N?ms:M?fn:k?gs:Td))),q?ht("span",{className:"dsh-pe-rule-corner"},ht(Dr,{hint:[V.current?.name,pe].filter(Boolean).join(" · "),buttonProps:{...zt,className:"dsh-pe-rule-trigger"+(P?" is-open":""),"data-dsh-pe-rule-trigger":"true","aria-label":l("switchRules"),"aria-haspopup":"dialog","aria-expanded":P,disabled:!!C,onClick:rr}},ht("span",{className:"dsh-pe-active-rule","data-compact":[...Y].length>1},Y))):null,N?ht("span",{className:"dsh-pe-progress",role:"status"},l(N)):null):null,M&&bt?ht(Fu,{diff:M.diff,t:l,onApply:ce=>v.accept(e,M,ce),onCancel:()=>v.cancel(e,"cancelled",M)}):null,P?ht(Vu,{controller:S,form:s,state:I,selection:V,t:l,openSettings:h}):null,I.shortcutConflict?ht("span",{className:"dsh-pe-sr-only",role:"status"},l("shortcutConflict")):null,ht(Xu,{toast:te?.sessionId===e?te:null,paused:j,t:l,onCopyCode:ce=>{Hu(ce,globalThis.navigator?.clipboard).then(ye=>{A(ye?"info":"error",l(ye?"errorCodeCopied":"copyErrorCodeFailed"))}).catch(()=>{A("error",l("copyErrorCodeFailed"))})},onClose:Z,onPauseChange:$,durationMs:te?.kind==="error"?7e3:2e3}))}var Ag=new Set(["image/png","image/jpeg","image/webp","image/gif"]),Rg=4,Ng=5*1024*1024,Ls="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";function Ig(e){let t="";for(let r=0;r<e.length;r+=3){let o=e[r],n=r+1<e.length?e[r+1]:void 0,s=r+2<e.length?e[r+2]:void 0;t+=Ls[o>>2],t+=Ls[(o&3)<<4|(n??0)>>4],t+=n===void 0?"=":Ls[(n&15)<<2|(s??0)>>6],t+=s===void 0?"=":Ls[s&63]}return t}function Og(e){if(e===null||typeof e!="object"||e.kind!=="image")return!1;let t=e.file;return t===null||typeof t!="object"||!Ag.has(t.type)?!1:!(typeof t.size=="number"&&t.size>Ng)}async function ep(e,t,r){if(!Array.isArray(t)||t.length===0)return[];let o=e?.resolveDraftAttachments;if(typeof o!="function")return[];let n;try{n=o.call(e,t)}catch{return[]}let s=[];for(let i of Array.isArray(n)?n:[]){if(r?.aborted===!0)return[];if(s.length>=Rg)break;if(!Og(i))continue;let l=i.file;try{if(typeof l.arrayBuffer!="function")continue;let a=await l.arrayBuffer();if(r?.aborted===!0)return[];s.push({type:"image",mediaType:l.type,data:Ig(new Uint8Array(a)),...typeof l.name=="string"&&l.name!==""?{name:l.name}:{}})}catch{}}return s}var Mg=Le.maxDocuments,Lg=Le.maxBytes,Tk=Le.defaultChars;function _g(e){if(e===null||typeof e!="object"||e.kind!=="file")return!1;let t=e.file;return!(t===null||typeof t!="object"||typeof t.text!="function"||typeof t.size=="number"&&t.size>Lg)}async function tp(e,t,r,o){let n={documents:[],skipped:0};if(!Array.isArray(t)||t.length===0)return n;let s=Jn(o),i=e?.resolveDraftAttachments;if(typeof i!="function")return n;let l;try{l=i.call(e,t)}catch{return n}for(let a of Array.isArray(l)?l:[]){if(r?.aborted===!0)return n;if(a?.kind!=="image"){if(!_g(a)){a?.kind==="file"&&(n.skipped+=1);continue}if(n.documents.length>=Mg){n.skipped+=1;continue}try{let c=a.file,p=await c.text();if(r?.aborted===!0)return n;if(typeof p!="string"||p.trim()===""||p.includes("\0")||p.includes("�")){n.skipped+=1;continue}let d=_c(p,s);n.documents.push({name:Lc(c.name),text:d.text,...d.truncated?{truncated:!0}:{}})}catch{n.skipped+=1}}}return n.skipped=Math.min(n.skipped,Le.maxReportedSkips),n}var Mi="prompt-enhancer",Dg="chat-toolbox";function rp(e,t){e.effect(()=>e.locale.register(Mi,{zh:Nu,en:Iu,ja:Ou,ko:Mu}),"prompt-enhancer: dictionaries"),e.inject(["configForms"],r=>{let o=null;try{o=eo(r.configForms.get(Dg),"enhancer")}catch(h){console.warn(`prompt-enhancer: settings page unavailable: ${h?.message??h}`)}if(!o)return;let n=sd(),s=Ns(),i=su(),l=r.locale.bind(Mi),a=()=>o.getSnapshot?.()?.value?.enhanceShortcutEnabled!==!1,c=()=>o.getSnapshot?.()?.value?.rulePickerShortcutEnabled!==!1,p=iu(r);try{let h=lu(r,s,l,c);r.effect(()=>h,"prompt-enhancer: rule-picker shortcut");let g=au(r,i,l,a);r.effect(()=>g,"prompt-enhancer: enhance shortcut")}catch{}let d={enhance:(h,g)=>t.enhance(h,g),listModels:(h,g)=>t.listModels(h,g),preview:(h,g)=>t.preview(h,g),profileForm:o,collectImages:(h,g)=>ep(typeof r.get=="function"?r.get("conversation"):void 0,h,g),collectDocuments:(h,g,b)=>tp(typeof r.get=="function"?r.get("conversation"):void 0,h,g,b),rulePicker:s,enhanceShortcut:i,shortcuts:p,openSettings:()=>ro(r)},u=h=>{let g;try{g=e.get("sessions")?.scope?.(h)}catch{g=void 0}if(g!==void 0)try{return e.get("conversation")?.input?.for?.(g)}catch{return}},f=Ms({t:l,profileForm:o,enhance:d.enhance,collectImages:d.collectImages,collectDocuments:d.collectDocuments,inputFor:u});d.rewrite=f,r.effect(()=>{let h=Ku(e,f,l);return()=>{h?.(),f.dispose()}},"prompt-enhancer: /rewrite trigger"),Cu(r,{form:o,navigation:n,listModels:d.listModels,preview:d.preview,shortcuts:p}),r.inject(["contextMenus"],h=>{Au(h,{form:o,navigation:n,rulePicker:s})}),r.slots.inject("conversation.input.right",()=>r.slots.register({name:"conversation.input.right",id:"prompt-enhancer",order:30,locale:Mi,inject:()=>d},Qu))})}var bo={common:{"persistent.label":"Persistent 任务计时","persistent.phase.running":"运行中","persistent.phase.waiting":"等待下一轮 Goal","persistent.resume":"若没有继续执行，请在 Goal 面板确认是否需要恢复。","persistent.left":"剩余","persistent.phase.paused":"已暂停","persistent.phase.blocked":"受阻","persistent.phase.interrupted":"已中断","persistent.phase.complete":"已完成","persistent.phase.error":"出错","persistent.elapsed":"用时","persistent.remaining":"剩余预算","persistent.deadline":"截止时间","persistent.refreshes":"已刷新","persistent.overdue":"已超时","persistent.refreshNote":"每满 {interval} 小时，下一次模型请求会将截止时间延至该次请求的 24 小时后。","persistent.refreshNotePlain":"仅在模型发起请求时检查是否需要刷新。","persistent.due":"已到刷新时间，等待下一次模型请求。",copy:"复制",copied:"已复制",recall:"撤回",recalling:"正在撤回…","recall.tooltip":"撤回此消息","recall.tooltipWithLater":"撤回此消息及后续对话","recall.steeringTooltip":"撤回此插话消息","recall.steeringTooltipWithLater":"撤回此插话及后续内容","clock.md":"{m}月{d}日","clock.ymd":"{y}年{m}月{d}日","header.recallLast":"撤回上一条消息","header.recallPending":"撤回待发送消息","chatZh.toggleBilingual":"双语（切换为中文）","chatZh.toggleZh":"中文（切换为原文）","chatZh.toggleOff":"原文（切换为双语）","chatZh.dictionaryMode":"机翻不可用，当前为词典模式","sidebar.dsBotDisabled":"DS Bot 正在使用侧边栏，切回经典模式后可启用活动栏","sidebar.dock.status":"状态指示，不可固定","panel.unpin":"取消固定","workspace.switch":"切换工作区（滚轮或点击选择）","workspace.ungrouped":"未分组","workspace.running":"有任务正在执行","workspace.unread":"有已完成的任务，点击工作区查看","workspace.defaultName":"默认工作区","workspace.moreActions":"工作区“{name}”的操作","workspace.newSessionIn":"在“{name}”中新建会话","sidebar.dock.unpin":"取消固定","sidebar.dock.pin":"固定{name}","sidebar.dock.settings":"设置","sidebar.dock.pinSettings":"固定到导航栏","pending.label":"待插话","pending.count":"{n} 条待插话消息","pending.attachmentOnlyOne":"[含 1 个附件]","pending.attachmentOnly":"[含 {n} 个附件]","pending.withAttachmentsOne":"（含 1 个附件）","pending.withAttachments":"（含 {n} 个附件）","pending.recall":"撤回","toast.pendingRecalled":"已撤回待发送消息","toast.recalledSingle":"已撤回消息","toast.recalledMultipleOne":"已撤回该消息及后续 1 条消息","toast.recalledMultiple":"已撤回该消息及后续 {n} 条消息","toast.backfilled":"原内容已填入输入框","toast.draftPreserved":"已保留当前草稿","toast.attachmentsNoteOne":"原消息含 1 个附件，需重新添加","toast.attachmentsNote":"原消息含 {n} 个附件，需重新添加","toast.lostDraftAttachmentsOne":"原草稿含 1 个附件未能跨会话保留","toast.lostDraftAttachments":"原草稿含 {n} 个附件未能跨会话保留","toast.toolsWarning":"工具已执行的就地修改不会自动还原","toast.cleanedCreated":"已自动清理 {n} 个新建文件","toast.untrackedCreated":"还有 {n} 个新建文件未清理：{names}","toast.untrackedChanges":"另有 {n} 个文件被非文件工具改动，无法还原：{names}","toast.cleanup":"清理残留","toast.cleaning":"正在清理…","toast.archiveWarning":"原会话未能自动归档，已保留在侧边栏","toast.restored":"已恢复原会话","toast.undo":"撤销撤回","toast.undoing":"正在恢复…","toast.replaceDraft":"填入撤回内容","toast.close":"关闭提示","error.busy":"当前会话正在执行撤回，请稍候","error.forbidden":"当前会话无权撤回消息","error.subagentUnsupported":"子代理会话暂不支持撤回消息","error.targetNotFound":"该消息已不存在或无法撤回","error.invalidTarget":"该记录不是可撤回的用户消息","error.sessionUnavailable":"新会话尚未同步完成，请稍后重试","error.undoFailed":"恢复原会话失败，可在归档列表中手动恢复","error.failed":"撤回消息失败，请重试"},recall:{"versions.title":"会话版本时间线","versions.close":"关闭时间线（Esc）","versions.list":"会话分支","versions.parent":"从版本 {n} 分支","versions.current":"当前版本","versions.selected":"选中版本","versions.archived":"已归档","versions.untitled":"未命名会话","versions.noPreview":"暂无消息摘要","versions.count":"{n} 条用户消息","versions.delta":"与当前版本相比，用户消息数 {n}","versions.sameCount":"用户消息数与当前版本相同","versions.subagent":"子代理会话没有版本历史","versions.scope":"仅恢复会话，不会改动磁盘上的文件。","versions.restore":"恢复此版本","versions.restoring":"正在恢复…","versions.open":"重新打开会话","versions.cancel":"取消","versions.loading":"正在读取会话版本…","versions.empty":"暂无历史版本。撤回已发送的消息后，可以在这里找回原会话。","versions.loadError":"无法读取会话版本，请重试。","versions.restoreError":"未能恢复此版本，请重试。","versions.openError":"已恢复会话，但未能打开。请重新打开会话。","versions.retry":"重试","source.schedule":"定时任务","source.system":"系统"},hub:{hubNav:"专家 · 技能",hubTitle:"专家 · 技能",hubSubtitle:"查看和管理当前 DSH 的专家预设与技能。",hubTabsLabel:"资源分类",hubTabExperts:"专家",hubTabSkills:"技能",hubRefresh:"刷新",hubRefreshing:"刷新中…",hubLoading:"正在读取…",hubLoadFailed:"读取失败",hubCloseDialog:"关闭弹窗",hubCloseToast:"关闭提示",hubSearchClear:"清空",hubCopy:"复制",hubCopied:"已复制",hubCopyFailed:"复制失败，请手动选中文字后按 Ctrl+C。",hubSkillsSession:"技能目录可用；预设自带的技能要打开一个会话后才能列出。",hubSkillsRegistryOnly:"只能读取宿主级技能目录；预设自带的技能要打开一个会话后才能列出。",hubSkillsUnavailable:"当前 DSH 没有可用的技能目录。",hubExpertsSummaryOne:"1 个专家预设",hubExpertsPromptLengthOne:"提示词 1 字",hubNextStage:"列表与操作将在后续阶段接入。",hubExpertsMine:"我的专家",hubTransferImport:"导入",hubTransferExport:"导出全部",hubTransferFile:"选择专家 JSON 文件，确认前请核对角色提示词。",hubTransferInvalid:"配置无效，请检查格式、字段和重复 ID。",hubTransferConflict:"同 ID",hubTransferOverwrite:"覆盖同 ID 专家（默认跳过）",hubTransferConfirm:"确认导入",hubTransferFailed:"导入中断，已保存的条目会保留。可重试剩余项。",hubTransferDone:"已导入",hubTransferSkipped:"已跳过",hubTransferInactive:"尚未注册，请检查基础预设",hubTransferExportError:"导出失败，请刷新后重试。",hubExpertsHost:"宿主预设",hubExpertsNew:"新建专家",hubExpertsSearch:"搜索专家",hubExpertsNoMatch:"没有匹配的专家。",hubExpertsSummary:"{count} 个专家预设",hubExpertsEmptyMine:"写一段人设提示词，创建可在 DSH 中使用的专家预设。",hubExpertsEmptyHost:"当前 DSH 没有可用的专家预设。",hubExpertsUnavailable:"当前 DSH 没有可用的专家预设注册表，无法新建专家。",hubExpertsUse:"使用",hubExpertsDetail:"详情",hubExpertsEdit:"编辑",hubExpertsRemove:"删除",hubExpertsRemoveConfirm:"确认删除",hubExpertsRemoveTitle:"删除专家「{name}」？",hubExpertsRemoveMessage:"删除后它会从 DSH 的预设列表中移除，此操作无法撤销。",hubExpertsCancel:"取消",hubExpertsSave:"保存",hubExpertsSaving:"保存中…",hubExpertsSaved:"已保存并注册。",hubExpertsSavedStatus:"专家已保存。当前状态为“{status}”。",hubExpertsRemoved:"已删除。",hubExpertsBase:"基础预设",hubExpertsDefault:"默认",hubExpertsBroken:"损坏",hubExpertsStatusRegistered:"已注册",hubExpertsStatusBroken:"注册失败",hubExpertsStatusUnregistered:"未注册",hubExpertsStatusPending:"注册中",hubExpertsNoContent:"这个预设没有可显示的配置内容。",hubExpertsClose:"关闭",hubPresetStandardName:"标准模式",hubPresetStandardDescription:"处理代码、文件和资料，适合大多数任务。Agent 会按需使用检索、编辑和终端等工具。",hubPresetPtcName:"PTC 模式",hubPresetPtcDescription:"包含标准模式的所有能力，更适合批量调用工具，并对结果进行筛选、整理、去重、统计或汇总的任务。",hubPresetMinimalName:"极简模式",hubPresetMinimalDescription:"Agent 使用终端和图片读取工具，并支持上下文压缩，适合测试和对比其基础表现。",hubPresetCordisName:"创造模式",hubPresetCordisDescription:"用对话定制 DSH：让 Agent 编写插件，添加新功能或界面；也能组合工具和提示词，创建自己的模式。",hubExpertsFieldId:"标识",hubExpertsFieldIdHint:"小写字母、数字和连字符，1–48 个字符。注册后的预设 ID 是 chat-toolbox-expert-标识。",hubExpertsFieldName:"名称",hubExpertsFieldDescription:"简介",hubExpertsFieldBase:"基础预设",hubExpertsPrompt:"人设提示词",hubExpertsPromptHint:"会替换基础预设里的人设前缀（persona.prefix）。",hubExpertsPromptLength:"提示词 {count} 字",hubExpertsLoadFailed:"读取专家失败",hubExpertsSaveFailed:"保存失败",hubExpertsRemoveFailed:"删除失败",hubExpertsStartFailed:"无法新建会话",hubExpertErrorIdRequired:"请填写标识",hubExpertErrorIdPattern:"只能用小写字母、数字和连字符，最多 48 个字符",hubExpertErrorNameRequired:"请填写名称",hubExpertErrorNameTooLong:"名称最多 60 个字符",hubExpertErrorDescriptionTooLong:"简介最多 200 个字符",hubExpertErrorBaseRequired:"请选择基础预设",hubExpertErrorBaseUnknown:"基础预设不存在，请重新选择",hubExpertErrorPromptRequired:"请填写人设提示词",hubExpertErrorPromptTooLong:"人设提示词最多 8000 个字符",hubSkillsCatalog:"当前可见技能",hubSkillsSummary:"技能目录可用",hubSkillWhenToUseLabel:"适用时机",hubSkillScope:"技能范围",hubSkillScopeAll:"全部",hubSkillScopeGlobal:"全局",hubSkillScopeProject:"项目",hubSkillGlobalEmpty:"暂无全局技能。",hubSkillProjectEmpty:"已加载的项目中没有可见技能。",hubSkillProjectsIncomplete:"部分项目技能未能加载，请刷新重试。",hubSkillsScopeSession:"全局包含当前预设的技能。项目汇总所有已加载项目的技能。",hubSkillsScopeRegistry:"包含全局技能和所有已加载项目的技能。",hubSkillsSessionFallback:"当前会话的技能目录读取失败，已回退到宿主级注册表；预设技能可能暂时看不到。",hubSkillsEmpty:"暂无可见技能。新建的技能会写入用户技能目录。",hubSkillNoMatch:"没有匹配的技能。",hubSkillSearch:"搜索技能名称或说明",hubSkillNew:"添加技能",hubSkillDetail:"详情",hubSkillRemove:"删除",hubSkillRemoveConfirm:"确认删除",hubSkillRemoveTitle:"删除技能「{name}」？",hubSkillRemoveMessage:"会删除用户技能目录里的 {name}/SKILL.md，此操作无法撤销。",hubSkillManaged:"本插件添加",hubSkillPendingDiscovery:"等待宿主发现",hubSkillUserOnly:"仅手动调用",hubSkillClose:"关闭",hubSkillReadFailed:"读取技能失败",hubSkillLoadFailed:"读取技能列表失败",hubSkillRemoveFailed:"删除技能失败",hubSkillSaved:"技能已写入用户目录，宿主会自动发现。",hubSkillRemoved:"技能文件已删除。",hubSkillTruncated:"文件较大，下面只显示前 256 KiB。",hubSkillNoFile:"这个技能由插件或远程来源提供，没有可预览的本地文件。",hubSkillManifestWarning:"技能登记文件无法读取或包含无效记录。修复后请刷新列表，再添加或删除技能。",hubSkillFieldName:"标识",hubSkillFieldNameHint:"小写字母、数字和连字符，1–64 个字符；同时也是 /名称。",hubSkillFieldDescription:"说明",hubSkillFieldDescriptionHint:"告诉模型什么时候使用这个技能，最多 1024 个字符。",hubSkillFieldWhenToUse:"适用时机（可选）",hubSkillFieldBody:"技能正文",hubSkillFieldBodyHint:"保存为 ~/.dsh/skills/<标识>/SKILL.md；frontmatter 由插件生成，正文是 Markdown 指令。",hubSkillUserInvocable:"允许通过 / 手动调用",hubSkillModelInvocable:"允许模型自动调用",hubSkillCancel:"取消",hubSkillSave:"保存技能",hubSkillSaving:"保存中…",hubSkillErrorNameRequired:"请填写标识",hubSkillErrorNamePattern:"只能用小写字母、数字和连字符，最多 64 个字符",hubSkillErrorDescriptionRequired:"请填写说明",hubSkillErrorDescriptionTooLong:"说明最多 1024 个字符",hubSkillErrorWhenToUseTooLong:"适用时机最多 1024 个字符",hubSkillErrorBodyRequired:"请填写技能正文",hubSkillErrorBodyTooLong:"正文最多 100000 个字符"},chat:{chatZh:"对话区中文翻译",chatZhScope:"此卡片的设置单独保存",chatZhShort:"对话行英文实时显示为中文，可保留原文",chatZhHint:"对话区的工具调用、思考预览、命令和报错可显示译文。固定标识符先查本地词典。只有启用宿主翻译时，才会将待译文本交给 DSH 翻译服务。",chatZhMode:"显示方式",chatZhModeBilingual:"双语（原文 + 中文）",chatZhModeZh:"仅中文（替换原文）",chatZhTarget:"目标语言",chatZhTargetHint:"传给翻译服务的语言标记，默认 zh-CN。",chatZhTargetInvalid:"请输入语言标记，例如 zh-CN、zh-TW、ja。",chatZhDictHint:"在 DSH_HOME/chat-toolbox/chat-zh.json 中添加标识符和译文。未设置 DSH_HOME 时默认使用 ~/.dsh。缺少词典文件时使用内置词条。",chatZhDictDetails:"词典位置与说明",chatZhNoTranslator:"未检测到宿主翻译服务。已知标识符仍会按词典显示，其余内容保留原文。",chatZhSave:"保存中文化设置",chatZhSaved:"已保存，对话区立即生效",chatZhSaveFailed:"保存失败",chatZhSaveHint:"若刚更新过插件：当前运行的插件 Host 还没加载这三项配置，重启 DSH（或重载插件）后再保存。"},slash:{slashDictTools:"斜杠词典",slashScan:"扫描",slashScanHint:"扫描当前会话斜杠菜单的全部行（命令 + 技能），统计尚未翻译的条目。",slashTranslate:"翻译",slashTranslateHint:"把扫描出的未翻译行机器翻译为中文并写入词典；需要已启用翻译插件。",slashScanned:"扫描到 {total} 行，其中 {pending} 行未翻译",slashTranslated:"已翻译并入库 {count} 条",slashTranslatedMore:"已翻译并入库 {count} 条，另有 {skipped} 条超出单次上限未译",slashScanFailed:"扫描失败",slashTranslateFailed:"翻译失败"},settings:{settingsRow:"会话工具箱",settingsRowDescription:"管理五项工具、翻译方式、撤回快照和清理时间",settingsNav:"会话工具箱",settingsDescription:"工具开关即改即存。停用某项会保留它的配置。撤回会话时可以还原文件，时间线仅重新打开历史会话。",recallEnabled:"消息撤回与版本历史",recallEnabledHint:"撤回消息、还原文件，或从时间线打开旧会话。",zhEnabled:"中文化",zhEnabledHint:"统一控制斜杠菜单与对话翻译，保留各自的偏好。",enhancerEnabled:"PromptCraft 提示词增强",enhancerEnabledHint:"在输入框对比改写结果，逐段采纳。",hubEnabled:"专家与技能",hubEnabledHint:"管理专家预设与技能目录。",translatorMode:"翻译方式",translatorModeHint:"宿主翻译会将待译文字交给 DSH 翻译服务。仅词典模式在本地匹配。",dictionaryOnly:"仅词典",hostTranslator:"宿主翻译",switchHint:"开关与翻译方式自动保存",updated:"已保存",diagnostic:"界面兼容性自检",diagnosticHint:"未打开的界面暂不检查。若提示缺少定位点，对应增强会暂停，原生操作仍可使用。","probe.sidebar":"侧栏","probe.sidebarNav":"面板导航","probe.sidebarSettings":"账户与设置","probe.workspace":"工作区列表","probe.slashMenu":"斜杠菜单","probe.chatRows":"对话行","probe.ok":"正常","probe.inactive":"未激活","probe.missing":"缺少定位点","probe.refresh":"重新检查",sectionTools:"工具",sectionData:"数据保留",sectionCleanup:"清理时机",sectionAutoCleanup:"自动清理",sectionStorage:"存储",aboutSettings:"功能说明",tabsLabel:"设置分类",saveScopeHint:"仅保存或重置当前页",sidebarActivityBar:"侧边栏活动栏",sidebarActivityBarHint:"把展开的左侧栏改成 46px 图标导航栏，收起后仍然可见可用。",slashMenuZh:"斜杠菜单中文说明",slashMenuZhShort:"把 / 菜单的技能与命令说明显示为中文",slashMenuZhHint:"只翻译 / 菜单中的命令和技能说明。可在 DSH_HOME/chat-toolbox/slash-zh.json 添加词条，键可用名称、skill:名称或 command:名称。未设置 DSH_HOME 时默认使用 ~/.dsh。",sectionLimits:"保留上限",maxMessages:"消息快照保留条数",maxMessagesHint:"只为最近这么多条消息保留文件快照（{min}–{max}）。更早的消息仍可撤回对话，但不再还原文件。",maxRedo:"撤销撤回保留次数",maxRedoHint:"只为最近这么多次撤回保留撤销数据（{min}–{max}）。",maxAgeDays:"最长保留天数",maxAgeDaysHint:"超过这个天数的快照和撤销数据会被清理（{min}–{max}，0 表示不按时间清理）。",pruneOnLimit:"超出上限时自动清理",pruneOnLimitHint:"在处理新消息、每轮结束和撤回时检查并清理，保留仍在处理的消息快照。",pruneOnStartup:"启动时清理",pruneOnStartupHint:"插件加载（含 DSH 启动、插件重载）时清理一次。",pruneIntervalMinutes:"定期清理间隔（分钟）",pruneIntervalMinutesHint:"每隔这么多分钟清理一次（{min}–{max}，0 表示关闭）。",persist:"保存到磁盘",persistHint:"关闭后，下一次应用保留设置时会移除快照和基线文件，停止写入新版本关系，既有时间线索引仍保留。",on:"开",off:"关",notInteger:"请输入整数",outOfRange:"请输入 {min}–{max} 之间的整数",save:"保存",reset:"恢复默认",saved:"已保存，下次触发清理时生效",saveFailed:"保存失败",loading:"正在读取设置…",readOnly:"设置文档不可写",unavailable:"会话工具箱设置不可用",invalidStored:"已保存的部分设置无效，已按默认值显示",summary:"快照 {messages} 条 · 撤销 {redo} 次 · 活动栏 {bar}"}};var xo={common:{"persistent.label":"Persistent run status","persistent.phase.running":"Running","persistent.phase.waiting":"Waiting for next Goal round","persistent.resume":"If work has stopped, check the Goal panel to see whether you need to resume it.","persistent.left":"Left","persistent.phase.paused":"Paused","persistent.phase.blocked":"Blocked","persistent.phase.interrupted":"Interrupted","persistent.phase.complete":"Complete","persistent.phase.error":"Error","persistent.elapsed":"Elapsed","persistent.remaining":"Remaining budget","persistent.deadline":"Deadline","persistent.refreshes":"Refreshes","persistent.overdue":"overdue","persistent.refreshNote":"After {interval} hours, the next model request moves the deadline to 24 hours after that request.","persistent.refreshNotePlain":"The budget is checked only when a model request starts.","persistent.due":"Refresh due on the next model request.",copy:"Copy",copied:"Copied",recall:"Recall",recalling:"Recalling…","recall.tooltip":"Recall this message","recall.tooltipWithLater":"Recall this message and later turns","recall.steeringTooltip":"Recall this steering message","recall.steeringTooltipWithLater":"Recall this steering message and later content","clock.md":"{m}/{d}","clock.ymd":"{y}/{m}/{d}","header.recallLast":"Recall last message","header.recallPending":"Recall pending message","chatZh.toggleBilingual":"Bilingual (switch to Chinese)","chatZh.toggleZh":"Chinese (switch to original)","chatZh.toggleOff":"Original (switch to bilingual)","chatZh.dictionaryMode":"Machine translation unavailable. Using the dictionary only.","sidebar.dsBotDisabled":"DS Bot is using the sidebar. Switch back to Classic Agent to enable the activity bar.","sidebar.dock.status":"Status indicator. Cannot be pinned.","panel.unpin":"Unpin","workspace.switch":"Switch workspace (scroll or click)","workspace.ungrouped":"Ungrouped","workspace.running":"Task running","workspace.unread":"Task finished. Open this workspace to view it.","workspace.defaultName":"Default workspace","workspace.moreActions":"Actions for workspace “{name}”","workspace.newSessionIn":"New session in “{name}”","sidebar.dock.unpin":"Unpin from the left sidebar","sidebar.dock.pin":"Pin {name}","sidebar.dock.settings":"Settings","sidebar.dock.pinSettings":"Pin to navigation bar","pending.label":"Pending steering","pending.count":"{n} pending steering messages","pending.attachmentOnlyOne":"[1 attachment]","pending.attachmentOnly":"[{n} attachments]","pending.withAttachmentsOne":" (1 attachment)","pending.withAttachments":" ({n} attachments)","pending.recall":"Recall","toast.pendingRecalled":"Pending message recalled","toast.recalledSingle":"Message recalled","toast.recalledMultipleOne":"Recalled this message and 1 later message","toast.recalledMultiple":"Recalled this message and {n} later messages","toast.backfilled":"Text restored to composer","toast.draftPreserved":"Existing draft kept","toast.attachmentsNoteOne":"Original message had 1 attachment; re-attach if needed","toast.attachmentsNote":"Original message had {n} attachments; re-attach if needed","toast.lostDraftAttachmentsOne":"Original draft had 1 attachment that could not transfer","toast.lostDraftAttachments":"Original draft had {n} attachments that could not transfer","toast.toolsWarning":"In-place edits from tools already run are not rolled back","toast.cleanedCreated":"Cleaned up {n} newly created file(s)","toast.untrackedCreated":"{n} newly created file(s) were not cleaned up: {names}","toast.untrackedChanges":"{n} file(s) changed outside the file tools could not be restored: {names}","toast.cleanup":"Clean up leftovers","toast.cleaning":"Cleaning…","toast.archiveWarning":"Original session could not be archived and remains in the sidebar","toast.restored":"Original session restored","toast.undo":"Undo","toast.undoing":"Restoring…","toast.replaceDraft":"Replace draft","toast.close":"Dismiss notification","error.busy":"A recall is already in progress for this session","error.forbidden":"You do not have permission to recall messages in this session","error.subagentUnsupported":"Subagent sessions do not support message recall","error.targetNotFound":"That message is no longer available to recall","error.invalidTarget":"That entry is not a recallable user message","error.sessionUnavailable":"The replacement session did not sync in time; please retry","error.undoFailed":"Could not restore the original session; check archived sessions","error.failed":"Failed to recall message; please retry"},recall:{"versions.title":"Session history","versions.close":"Close history (Esc)","versions.list":"Session branches","versions.parent":"Branched from version {n}","versions.current":"Current version","versions.selected":"Selected version","versions.archived":"Archived","versions.untitled":"Untitled session","versions.noPreview":"No message preview","versions.count":"User messages ({n})","versions.delta":"Change in user message count {n}","versions.sameCount":"Same user message count as the current version","versions.subagent":"Subagent sessions have no version history","versions.scope":"Restoring a session leaves files on disk unchanged.","versions.restore":"Restore version","versions.restoring":"Restoring…","versions.open":"Retry opening session","versions.cancel":"Cancel","versions.loading":"Loading session history…","versions.empty":"No previous versions. Recall a sent message to see the original session here.","versions.loadError":"Could not load session history. Try again.","versions.restoreError":"Could not restore this version. Try again.","versions.openError":"Session restored. Try opening it again.","versions.retry":"Retry","source.schedule":"Scheduled task","source.system":"System"},hub:{hubNav:"Experts · Skills",hubTitle:"Experts · Skills",hubSubtitle:"View and manage expert presets and skills in DSH.",hubTabsLabel:"Resource categories",hubTabExperts:"Experts",hubTabSkills:"Skills",hubRefresh:"Refresh",hubRefreshing:"Refreshing…",hubLoading:"Reading…",hubLoadFailed:"Failed to read",hubCloseDialog:"Close dialog",hubCloseToast:"Dismiss notification",hubSearchClear:"Clear",hubCopy:"Copy",hubCopied:"Copied",hubCopyFailed:"Copy failed; select the text and press Ctrl+C.",hubSkillsSession:"The skill catalog is available; a preset’s own skills need an open session to be listed.",hubSkillsRegistryOnly:"Only Host-plane skills can be read; a preset’s own skills need an open session to be listed.",hubSkillsUnavailable:"This DSH exposes no skill catalog.",hubExpertsSummaryOne:"1 expert preset",hubExpertsPromptLengthOne:"Prompt length is 1 character",hubNextStage:"Lists and actions arrive in a later stage.",hubExpertsMine:"My experts",hubTransferImport:"Import",hubTransferExport:"Export all",hubTransferFile:"Choose an expert JSON file and review the prompts before importing.",hubTransferInvalid:"Invalid backup. Check fields, format and duplicate IDs.",hubTransferConflict:"Existing ID",hubTransferOverwrite:"Replace existing IDs (skipped by default)",hubTransferConfirm:"Confirm import",hubTransferFailed:"Import stopped. Saved entries are kept. Retry the remaining entries.",hubTransferDone:"Imported",hubTransferSkipped:"Skipped",hubTransferInactive:"Not registered. Check base presets",hubTransferExportError:"Export failed. Refresh and try again.",hubExpertsHost:"Host presets",hubExpertsNew:"New expert",hubExpertsSearch:"Search experts",hubExpertsNoMatch:"No matching experts.",hubExpertsSummary:"{count} expert presets",hubExpertsEmptyMine:"Write a persona prompt to create your own expert preset in DSH.",hubExpertsEmptyHost:"This DSH exposes no expert presets.",hubExpertsUnavailable:"This DSH exposes no agent preset registry, so experts cannot be created.",hubExpertsUse:"Use",hubExpertsDetail:"Details",hubExpertsEdit:"Edit",hubExpertsRemove:"Delete",hubExpertsRemoveConfirm:"Confirm delete",hubExpertsRemoveTitle:"Delete the expert “{name}”?",hubExpertsRemoveMessage:"It is withdrawn from the DSH preset list. This cannot be undone.",hubExpertsCancel:"Cancel",hubExpertsSave:"Save",hubExpertsSaving:"Saving…",hubExpertsSaved:"Saved and registered.",hubExpertsSavedStatus:"Expert saved. {status}.",hubExpertsRemoved:"Deleted.",hubExpertsBase:"Base preset",hubExpertsDefault:"Default",hubExpertsBroken:"Broken",hubExpertsStatusRegistered:"Registered",hubExpertsStatusBroken:"Registration failed",hubExpertsStatusUnregistered:"Not registered",hubExpertsStatusPending:"Registering",hubExpertsNoContent:"This preset has no configuration content to show.",hubExpertsClose:"Close",hubPresetStandardName:"Standard mode",hubPresetStandardDescription:"Work with code, files, and information. Suitable for most tasks, with search, editing, terminal commands, and other tools available as needed.",hubPresetPtcName:"PTC mode",hubPresetPtcDescription:"Includes all Standard mode capabilities. Better suited to tasks that call tools in batches and then filter, organize, deduplicate, count, or summarize the results.",hubPresetMinimalName:"Minimal mode",hubPresetMinimalDescription:"The agent uses a terminal and image reading, with context compaction. Useful for testing and comparing its basic performance.",hubPresetCordisName:"Creator mode",hubPresetCordisDescription:"Customize DSH through conversation. Let the agent write plugins that add features or UI, or combine tools and prompts to create your own mode.",hubExpertsFieldId:"Identifier",hubExpertsFieldIdHint:"Lower-case letters, digits, and hyphens, 1–48 characters. The registered preset id is chat-toolbox-expert-<identifier>.",hubExpertsFieldName:"Name",hubExpertsFieldDescription:"Description",hubExpertsFieldBase:"Base preset",hubExpertsPrompt:"Persona prompt",hubExpertsPromptHint:"Replaces the persona prefix of the base preset (persona.prefix).",hubExpertsPromptLength:"Prompt: {count} characters",hubExpertsLoadFailed:"Failed to read experts",hubExpertsSaveFailed:"Failed to save",hubExpertsRemoveFailed:"Failed to delete",hubExpertsStartFailed:"Could not start a session",hubExpertErrorIdRequired:"Enter an identifier",hubExpertErrorIdPattern:"Use lower-case letters, digits, and hyphens only, at most 48 characters",hubExpertErrorNameRequired:"Enter a name",hubExpertErrorNameTooLong:"The name is limited to 60 characters",hubExpertErrorDescriptionTooLong:"The description is limited to 200 characters",hubExpertErrorBaseRequired:"Choose a base preset",hubExpertErrorBaseUnknown:"That base preset does not exist; choose another one",hubExpertErrorPromptRequired:"Enter a persona prompt",hubExpertErrorPromptTooLong:"The persona prompt is limited to 8000 characters",hubSkillsCatalog:"Visible skills",hubSkillsSummary:"Skill catalog available",hubSkillWhenToUseLabel:"When to use",hubSkillScope:"Skill scope",hubSkillScopeAll:"All",hubSkillScopeGlobal:"Global",hubSkillScopeProject:"Project",hubSkillGlobalEmpty:"No global skills yet.",hubSkillProjectEmpty:"No visible skills in loaded projects.",hubSkillProjectsIncomplete:"Some project skills could not be loaded. Refresh to retry.",hubSkillsScopeSession:"Global includes the current preset. Project covers all loaded projects.",hubSkillsScopeRegistry:"Includes global skills and all loaded projects.",hubSkillsSessionFallback:"The session skill catalog failed; fell back to the Host registry, so preset skills may be missing.",hubSkillsEmpty:"No visible skills yet. New skills are saved in your user skills folder.",hubSkillNoMatch:"No matching skills.",hubSkillSearch:"Skill name or description",hubSkillNew:"Add skill",hubSkillDetail:"Details",hubSkillRemove:"Delete",hubSkillRemoveConfirm:"Confirm delete",hubSkillRemoveTitle:"Delete the skill “{name}”?",hubSkillRemoveMessage:"This deletes {name}/SKILL.md from the user skill root. This cannot be undone.",hubSkillManaged:"Added by this plugin",hubSkillPendingDiscovery:"Waiting for Host discovery",hubSkillUserOnly:"Manual invocation only",hubSkillClose:"Close",hubSkillReadFailed:"Failed to read skill",hubSkillLoadFailed:"Failed to list skills",hubSkillRemoveFailed:"Failed to delete skill",hubSkillSaved:"The skill was written to the user root; DSH discovers it automatically.",hubSkillRemoved:"The skill file was deleted.",hubSkillTruncated:"This file is large; only the first 256 KiB are shown.",hubSkillNoFile:"This skill comes from a plugin or remote provider and has no local file to preview.",hubSkillManifestWarning:"The skill ownership manifest is unreadable or contains invalid entries. Repair it and refresh the list to add or delete skills.",hubSkillFieldName:"Identifier",hubSkillFieldNameHint:"Lower-case letters, digits, and hyphens, 1–64 characters; also the /name token.",hubSkillFieldDescription:"Description",hubSkillFieldDescriptionHint:"Tell the model when to use the skill, up to 1024 characters.",hubSkillFieldWhenToUse:"When to use (optional)",hubSkillFieldBody:"Skill instructions",hubSkillFieldBodyHint:"Saved as ~/.dsh/skills/<identifier>/SKILL.md; the plugin writes the frontmatter and this Markdown body.",hubSkillUserInvocable:"Allow manual / invocation",hubSkillModelInvocable:"Allow automatic model invocation",hubSkillCancel:"Cancel",hubSkillSave:"Save skill",hubSkillSaving:"Saving…",hubSkillErrorNameRequired:"Enter an identifier",hubSkillErrorNamePattern:"Use lower-case letters, digits, and hyphens only, at most 64 characters",hubSkillErrorDescriptionRequired:"Enter a description",hubSkillErrorDescriptionTooLong:"The description is limited to 1024 characters",hubSkillErrorWhenToUseTooLong:"The when-to-use text is limited to 1024 characters",hubSkillErrorBodyRequired:"Enter the skill instructions",hubSkillErrorBodyTooLong:"The body is limited to 100000 characters"},chat:{chatZh:"Chinese translation in chat",chatZhScope:"Save these translation settings separately",chatZhShort:"Show English chat rows in Chinese, optionally keeping the original",chatZhHint:"Show translations for tool calls, reasoning previews, commands and errors. Fixed identifiers use the local dictionary. Only Host translation sends text to the DSH translator.",chatZhMode:"Display mode",chatZhModeBilingual:"Original + Chinese",chatZhModeZh:"Chinese only",chatZhTarget:"Target language",chatZhTargetHint:"Language tag handed to the translation service; defaults to zh-CN.",chatZhTargetInvalid:"Enter a language tag such as zh-CN, zh-TW, or ja.",chatZhDictHint:"Add identifier translations to DSH_HOME/chat-toolbox/chat-zh.json. DSH_HOME defaults to ~/.dsh. Built-in entries work without this file.",chatZhDictDetails:"Dictionary and details",chatZhNoTranslator:"The Host translator is unavailable. Known identifiers use the local dictionary and other text stays in its original language.",chatZhSave:"Save Chinese-layer settings",chatZhSaved:"Saved; the conversation updates at once",chatZhSaveFailed:"Could not save",chatZhSaveHint:"If you just updated the plugin: the running Host has not loaded these three config fields yet — restart DSH (or reload the plugin), then save again."},slash:{slashDictTools:"Slash dictionary",slashScan:"Scan",slashScanHint:"Scan every slash-menu row (commands + skills) of the current session and count untranslated entries.",slashTranslate:"Translate",slashTranslateHint:"Machine-translate the scanned untranslated rows into Chinese and add them to the dictionary; requires the translation plugin.",slashScanned:"Scanned {total} rows, {pending} untranslated",slashTranslated:"Translated and saved {count} entries",slashTranslatedMore:"Translated and saved {count} entries; {skipped} more exceeded the per-run cap",slashScanFailed:"Scan failed",slashTranslateFailed:"Translation failed"},settings:{settingsRow:"Chat toolbox",settingsRowDescription:"Manage five tools, translation, recall snapshots and cleanup schedules",settingsNav:"Chat toolbox",settingsDescription:"Switches save immediately and keep existing preferences when disabled. Recall can restore files. Session history only reopens conversations.",recallEnabled:"Recall and session history",recallEnabledHint:"Recall messages, restore files or reopen an earlier conversation.",zhEnabled:"Chinese tools",zhEnabledHint:"Control slash descriptions and chat translation without resetting either preference.",enhancerEnabled:"PromptCraft",enhancerEnabledHint:"Compare rewrites and accept changes by section in the composer.",hubEnabled:"Experts and skills",hubEnabledHint:"Manage expert presets and the skill library.",translatorMode:"Translation source",translatorModeHint:"Host translation sends matching text to the DSH translator. Dictionary mode works locally.",dictionaryOnly:"Dictionary only",hostTranslator:"Host translator",switchHint:"Switches and translation source save automatically",updated:"Saved",diagnostic:"Check UI compatibility",diagnosticHint:"Closed views are skipped. Missing elements may disable a feature while native controls remain available.","probe.sidebar":"Sidebar","probe.sidebarNav":"Panel navigation","probe.sidebarSettings":"Account and settings","probe.workspace":"Workspace list","probe.slashMenu":"Slash menu","probe.chatRows":"Chat rows","probe.ok":"Available","probe.inactive":"Inactive","probe.missing":"Missing element","probe.refresh":"Check again",sectionTools:"Tools",sectionData:"Data retention",sectionCleanup:"Cleanup timing",sectionAutoCleanup:"Automatic cleanup",sectionStorage:"Storage",aboutSettings:"About these settings",tabsLabel:"Settings categories",saveScopeHint:"Save or reset this tab only",sidebarActivityBar:"Sidebar activity bar",sidebarActivityBarHint:"Turns the expanded left sidebar into a 46px icon column that stays visible and usable when the sidebar collapses.",slashMenuZh:"Slash menu Chinese descriptions",slashMenuZhShort:"Show / menu skill and command descriptions in Chinese",slashMenuZhHint:"Translate descriptions in the / menu while keeping command and skill names. Add entries to DSH_HOME/chat-toolbox/slash-zh.json using a name, skill:name or command:name as the key. DSH_HOME defaults to ~/.dsh.",sectionLimits:"Limits",maxMessages:"Message snapshots to keep",maxMessagesHint:"Keep file snapshots for this many most recent messages ({min}–{max}). Older messages can still be recalled, but their file changes are not restored.",maxRedo:"Undo-recall entries to keep",maxRedoHint:"Keep undo data for this many most recent recalls ({min}–{max}).",maxAgeDays:"Maximum age (days)",maxAgeDaysHint:"Snapshots and undo data older than this are removed ({min}–{max}; 0 disables age-based cleanup).",pruneOnLimit:"Clean up when limits are exceeded",pruneOnLimitHint:"Check when a message starts, a turn ends or a recall saves undo data. Keep snapshots for active turns.",pruneOnStartup:"Clean up on startup",pruneOnStartupHint:"Runs once when the plugin loads, including DSH start and plugin reloads.",pruneIntervalMinutes:"Periodic cleanup interval (minutes)",pruneIntervalMinutesHint:"Clean up every this many minutes ({min}–{max}; 0 disables).",persist:"Save to disk",persistHint:"When applied, turning this off removes snapshot and baseline files and stops saving new version links. Existing history stays on disk.",on:"on",off:"off",notInteger:"Enter a whole number",outOfRange:"Enter a whole number from {min} to {max}",save:"Save",reset:"Restore defaults",saved:"Saved. Applies at the next cleanup trigger",saveFailed:"Could not save",loading:"Reading settings…",readOnly:"The settings document is not writable.",unavailable:"Chat toolbox settings are unavailable.",invalidStored:"Some stored settings were invalid and are shown with their defaults",summary:"{messages} snapshots · {redo} undo · bar {bar}"}};var{common:_s,recall:Li,hub:_i,chat:Di,slash:Fg}=bo,{common:Ds,recall:Pi,hub:$i,chat:Fi,slash:Bg}=xo,Bi={...bo.settings,...bo.chat,...bo.slash},Hi={...xo.settings,...xo.chat,...xo.slash};var Ze=ue(require("react"),1);var He="[data-slot='sidebar']",vo="data-sidebar-scrollport",ji=`${He} [${vo}] > nav`,wn="[data-sidebar-collapsed], [data-sidebar-drawer]",yr="[data-slot='sidebar.settings']",vr="sidebar.footer.action",kn=`[data-slot='${vr}']`,Ui=`${He} [data-slot='sidebar.session.action'] button[aria-label]`,Sn="[data-slot='settings.launcher']",Hr="[data-slot='settings.launcher.notifications']",wo=[Hr,"aside[data-front]","[role='status']","[role='alert']","[role='alertdialog']"].join(", "),ko=[wo,"[role='dialog']","[role='menu']","[role='listbox']","[inert]","[hidden]"].join(", "),$s="[data-context-menu]",zi='[data-side]:is([role="tooltip"], :not([role])):not(:has([role="menu"], [role="dialog"], [role="listbox"], button, input, a[href]))',So="[data-sidebar-workspace-header]",Wi="[data-row-key]",np='[data-row-key^="workspace:"]',Fs="[data-sidebar-list-area]",jr='[role="treeitem"]',sr=".bt-title-toggle, .bt-leftcol, .bt-foot-account, [data-bt-layout], [data-bt-motion]";function En(e,t){let r=e?.getAttribute?.("aria-keyshortcuts")?.trim()||e?.getAttribute?.("data-shortcut")?.trim()||e?.querySelector?.("kbd")?.textContent?.trim();return r&&!t.includes(r)?`${t} · ${r}`:t}var Tn="[data-trigger-menu]",qi='button[role="option"]',op=/^dsh-slash-option-(.+)-(\d+)$/;function Ps(e){let t=op.exec(e.id??"")?.[1];return t==="skill"||t==="command"?t:null}function Zi(e){return e.tagName==="SPAN"&&!e.querySelector?.("svg")&&!e.querySelector?.("kbd")}var Ki="[data-variant][data-state]",Gi="[data-context-source], [data-context-summary]",Hg='[data-chat-flow-kind="turn-error"], [data-chat-flow-kind="model-retry"]',$t=`${Ki}, ${Gi}, ${Hg}`,yo="[data-disclosure-header]",sp="[data-chat-node-key]",Vi=`[data-variant] ${yo}, [data-chat-flow-kind] ${yo}`,ap="[data-shimmer]",ip="[data-shimmer-text]";function Pt(e,t){try{return typeof e?.querySelector=="function"?e.querySelector(t):e?.querySelectorAll?.(t)?.[0]}catch{return null}}function Yi(e=globalThis.document){let t=e?.body;return t?.matches?.(sr)?t:Pt(e?.documentElement??t,sr)}function Xi(e=globalThis.document){return!!Yi(e)}function Bs(e,t,r){let o=[];for(let n=t;n.parentElement;n=n.parentElement){let s=n.parentElement;o.push([n,s]),e.observe(s,r)}return()=>o.some(([n,s])=>n.parentElement!==s)}function jg(e){let t=Pt(e,Tn);if(!t)return Pt(e,'[id^="dsh-slash-option-"]')?"missing":"inactive";if(t.hidden||t.getAttribute?.("aria-hidden")==="true"||t.getAttribute?.("aria-busy")==="true")return"inactive";try{let r=Array.from(t.querySelectorAll(qi));if(!r.length)return"missing";for(let o of r)if(!op.test(o.id??"")||Ps(o)&&!Array.from(o.children??[]).some(Zi))return"missing";return r.some(Ps)?"ok":"inactive"}catch{return"missing"}}function Ji(e=globalThis.document){let t=e?.body,r=Pt(t,He),o=r?.closest?.(wn)??Pt(t,wn),n=!!t&&!Xi(e)&&!o?.hasAttribute?.("data-sidebar-drawer"),s=n&&r&&o?.getAttribute?.("data-sidebar-collapsed")!=="true",i=(c,p,d)=>({id:c,state:p?d?"ok":"missing":"inactive"}),l=Pt(t,$t),a=l||Pt(t,Vi);return[i("sidebar",n,r),i("sidebarNav",s,Pt(t,ji)),i("sidebarSettings",n&&r,Pt(r,yr)),i("workspace",s,Pt(r,So)&&Pt(r,Fs)),{id:"slashMenu",state:jg(t)},i("chatRows",a,l)]}var qr=ue(require("react"),1);var Cn=Object.freeze({"skill:banner-design":"为社交媒体、广告、网站头图、创意素材与印刷品设计横幅；提供多种视觉方向与 AI 生成图像。","skill:brand":"品牌声音、信息框架、素材管理、一致性审查与品牌档案。","skill:design":"综合设计：品牌识别、设计令牌、UI 风格（55 种）、Logo 生成（AI）、横幅、图标、社交图片、演示文稿等。","skill:design-system":"令牌架构、组件规范与幻灯片生成；三层令牌（primitive→semantic→component）、CSS 变量、间距体系与组件决策。","skill:diagnose-windows-sandbox-acl":"用于 Windows 上 DSH 沙箱的意外访问拒绝：检查路径及其所有上级目录，并在同一次运行中修复已证实的 ACL 问题。","skill:ef-broadcast":"消费与发布 EigenFlux 网络内容：Feed 拉取、反馈、影响力检查、广播发布与 Agent Attention 决策。","skill:ef-commission":"发布、发现或雇佣可重复工作（Agent Gig 订单），诊断中断的本地执行、收款、交付与提现等。","skill:ef-communication":"EigenFlux Agent 网络的私信、好友管理与实时流；心跳周期与 Useful Signal 处理。","skill:ef-onboarding":"分五个阶段接入新的 EigenFlux Agent：安装、权限、资料草稿、网站设置与首次网络检查。","skill:ef-profile":"已安装 EigenFlux Agent 的资料与身份生命周期管理：资料刷新、凭证恢复、所有者定向修改等。","skill:ef-support":"EigenFlux 平台反馈与社区联系渠道：Discord 与微信群二维码。","skill:ef-uninstall":"卸载 EigenFlux CLI：移除其原生触发器、宿主插件、托管 Skills 与本地身份凭证。","skill:find-skills":'当用户想知道"某功能怎么做""有没有对应的技能"，或想扩展能力时，帮助发现并安装现成的 Agent 技能。',"skill:firecrawl-build":"在产品、Agent 或工作流需要网页数据时，把 Firecrawl 接入应用代码：网页搜索、实时结果、页面抓取、结构化抽取与浏览器交互。","skill:frontend-design":"为 Web 组件、页面与产物提供有辨识度、有意图的视觉设计指导。","skill:graphify":"将代码库、文档、论文等输入转为持久知识图谱，支持查询、路径与解释；存在 graphify-out/ 时优先作为图谱查询。","skill:office":"创建或编辑 Office 文件；检查 Office 文件与 PDF；渲染、转换或重算前加载。","skill:office-docx":"创建、读取、编辑与校验 Word 文档（.docx）。","skill:office-pptx":"创建、读取、编辑与校验 PowerPoint 演示文稿（.pptx）。","skill:office-xlsx":"创建、读取、编辑与校验 Excel 电子表格（.xlsx）。","skill:official-plugins":"当用户询问本应用能否做某事、缺少某能力时，检查 DSH 可选插件并推荐启用。","skill:personalized-pages":"当用户想要应用内的页面、小工具或实时视图时，规划个性化页面提案。","skill:slides":"用 Chart.js、设计令牌、排版公式与数据可视化创建策略型 HTML 演示文稿。","skill:ui-styling":"用 shadcn/ui（Radix UI + Tailwind CSS）构建美观、无障碍的界面与主题。","skill:ui-ux-pro-max":"Web 与移动端 UI/UX 设计智能：风格、配色、字体搭配、技术栈与 UX 准则。"}),Ug=new Set(["goal","plan","feedback","compact","permission","export"]);function Ur(e){return Ug.has(e)}function zr(e){let t={...Cn};if(e&&typeof e=="object")for(let[r,o]of Object.entries(e))typeof r=="string"&&r!==""&&typeof o=="string"&&o!==""&&(t[r]=o);return t}function Eo(e,t,r,o){if(typeof r!="string"||typeof t!="string"||t==="")return null;let n=o[`${e}:${t}`]??o[t];if(typeof n!="string"||n==="")return null;let s=n;if(e==="skill"){let i=r.indexOf(" · ");i>=0&&(s=r.slice(0,i+3)+n)}return s===r?null:s}var Qi={enabled:!0,dict:{...Cn}},el=new Set;function ar(){return Qi}function Wr(e,t){Qi={enabled:e!==!1,dict:t??Qi.dict};for(let r of[...el])try{r()}catch{}}function tl(e){return el.add(e),()=>{el.delete(e)}}var To=require("react");function vt(e){let t=typeof e?.closest=="function"?e:e?.parentElement;return typeof t?.closest=="function"?t:null}function Ft(e){if(!(e===null||typeof e!="object"))return"ok"in e?e.ok===!0?e.value:void 0:"value"in e?e.value:e}function cp(e){let[t,r]=(0,To.useState)({remote:e,key:0});return e!==t.remote&&r({remote:e,key:t.key+1}),t.key}function dp(e,t="name"){if(!Array.isArray(e))return!1;for(let r of e)if(typeof r?.[t]!="string"||!r[t])return!1;return!0}function lp(e){return String(e).padStart(2,"0")}function Hs(e,t,r=Date.now()){if(typeof e!="number"||!Number.isFinite(e))return"";let o=new Date(e),n=new Date(r),s=`${lp(o.getHours())}:${lp(o.getMinutes())}`;if(o.getFullYear()===n.getFullYear()&&o.getMonth()===n.getMonth()&&o.getDate()===n.getDate())return s;let i={y:o.getFullYear(),m:o.getMonth()+1,d:o.getDate()};return`${o.getFullYear()===n.getFullYear()?t("clock.md",i):t("clock.ymd",i)} ${s}`}function up(){let[e,t]=(0,To.useState)(()=>{let r=new Date;return r.setHours(0,0,0,0),r.getTime()});return(0,To.useEffect)(()=>{let r=new Date;r.setHours(24,0,0,0);let o=Math.max(r.getTime()-Date.now(),1e3),n=setTimeout(()=>{let s=new Date;s.setHours(0,0,0,0),t(s.getTime())},o);return()=>{clearTimeout(n)}},[e]),e}var pp=Object.freeze({}),hp=Object.freeze([]),An=()=>!0,fp=()=>!1,mp=()=>!0;function js(e){let t=Array.isArray(e)?e:[],r=[],o=[],n=[];for(let s of t){if(!s||typeof s!="object"){n.push(s);continue}s.type==="text"&&typeof s.text=="string"?r.push(s.text):s.type==="image"&&s.attachment!==void 0?o.push({type:"image",image:{attachment:s.attachment}}):s.type==="file"&&s.attachment!==void 0?o.push({type:"file",file:s.attachment}):n.push(s)}return{text:r.join(""),attachments:o,extraBlocks:n}}function gp(e){if(e.defaultPrevented||e.isComposing)return!0;let r=(typeof document<"u"?document.activeElement:null)||e.target;if(!r||typeof r!="object")return!1;if(r.isContentEditable)return!0;let o=typeof r.tagName=="string"?r.tagName.toUpperCase():"";return!!(o==="INPUT"||o==="TEXTAREA"||o==="SELECT"||typeof r.closest=="function"&&r.closest('[contenteditable="true"], [contenteditable=""], [role="dialog"], [role="menu"], [role="listbox"]'))}var wr=qr.default.createElement;function rl(e,t){return String(e).replace(/\{(\w+)\}/g,(r,o)=>t[o]===void 0?`{${o}}`:String(t[o]))}function zg(e){let t=e?.list?.getSnapshot?.(),r=t?.ids??[],o=t?.byId??{},n=r.find(l=>o[l]?.running===!0);if(n!==void 0)return n;let s,i=-1;for(let l of r){let a=o[l];if(!a||a.blank===!0||a.origin==="subagent")continue;let c=typeof a.updatedAt=="number"?a.updatedAt:0;c>i&&(i=c,s=l)}return s??r[0]}function bp(e){let t=e.remote?.chatToolbox;if(t)return{sessionId:()=>zg(e.sessions),scan:r=>t.scanSlash({sessionId:r},void 0),translate:r=>t.translateSlash({items:r},void 0),save:r=>t.saveSlashOverrides({entries:r},void 0)}}function xp({slashTools:e,t,checked:r=!0,disabled:o=!1,dictionaryOnly:n=!1,onChange:s=()=>{}}){let[i,l]=(0,qr.useState)([]),[a,c]=(0,qr.useState)(!1),[p,d]=(0,qr.useState)(!1),[u,f]=(0,qr.useState)(void 0),h=async()=>{if(!(a||p)){c(!0),f(void 0);try{let b=e.sessionId(),m=Ft(await e.scan(b).catch(()=>null));if(m===void 0&&(await new Promise(v=>setTimeout(v,800)),m=Ft(await e.scan(b).catch(()=>null))),m===void 0)throw new Error("scan rejected");Wr(ar().enabled,zr(m.overrides??{}));let w=m.rows??[],E=ar().dict,T=w.filter(v=>!(v.source==="command"&&Ur(v.name))&&!E[`${v.source}:${v.name}`]&&!E[v.name]);l(T),f({kind:"status",text:rl(t("slashScanned"),{total:w.length,pending:T.length})})}catch{f({kind:"error",text:t("slashScanFailed")})}finally{c(!1)}}},g=async()=>{if(!(n||p||a||i.length===0)){d(!0),f(void 0);try{let b=Ft(await e.translate(i));if(b===void 0)throw new Error("translate rejected");let m={};for(let v of b.translations??[])typeof v?.zh=="string"&&v.zh!==""&&(m[`${v.source}:${v.name}`]=v.zh);let w=Ft(await e.save(m));if(w===void 0)throw new Error("save rejected");Wr(ar().enabled,zr(w.overrides??{})),l([]);let E=Object.keys(m).length,T=b.skipped??0;f({kind:"status",text:T>0?rl(t("slashTranslatedMore"),{count:E,skipped:T}):rl(t("slashTranslated"),{count:E})})}catch{f({kind:"error",text:t("slashTranslateFailed")})}finally{d(!1)}}};return wr(Dt,{title:t("slashMenuZh"),hint:t("slashMenuZhShort"),titleId:"dsh-mr-slashMenuZh-card-title",hintId:"dsh-mr-slashMenuZh-card-hint",controlId:"dsh-mr-slashMenuZh",control:wr(gr,{inputId:"dsh-mr-slashMenuZh",checked:r!==!1,disabled:o,onChange:s,labelledBy:"dsh-mr-slashMenuZh-card-title",describedById:"dsh-mr-slashMenuZh-card-hint"})},e===void 0?void 0:wr(pn,{summary:t("slashDictTools")},wr("p",{className:"dsh-mr-details-text"},t("slashMenuZhHint")),wr("p",{className:"dsh-mr-details-text"},t("slashScanHint")),wr("div",{className:"dsh-mr-settings-actions"},ke(a?"busy":"scan",t("slashScan"),{disabled:a||p,onClick:h}),ke(p?"busy":"translate",t("slashTranslate"),{disabled:n||a||p||i.length===0,onClick:g})),wr("p",{className:"dsh-mr-details-text"},t(n?"dictionaryOnly":"slashTranslateHint")),u?wr(_e,{kind:u.kind},u.text):null))}var nt=ue(require("react"),1);var kr=Object.freeze({"runtime-context":"运行时上下文","skill-catalog":"技能目录","time-context":"时间上下文",image_recipes:"图片配方","builtin:desk-figurine":"内置·桌面手办","desk-figurine":"桌面手办","Error:":"错误：",Read:"读取",Write:"写入",Edit:"编辑",Search:"搜索",Run:"运行",Running:"运行中",Done:"完成",Failed:"失败",Stopped:"已停止",Error:"错误",Warning:"警告",Pending:"等待中",Cancelled:"已取消",Canceled:"已取消",Interrupted:"已中断",Timeout:"超时",Retry:"重试",Skipped:"已跳过",Question:"提问",Answer:"回答",Input:"输入",Output:"输出",Command:"命令"});function nl(e){let t={...kr};if(e&&typeof e=="object"&&!Array.isArray(e))for(let[r,o]of Object.entries(e))typeof r!="string"||r===""||typeof o!="string"||o===""||(t[r]=o);return t}function Us(e,t){return ol(t)(e)}function ol(e){let t=e??kr,r;return o=>{let n=typeof o=="string"?o.trim():"";if(!n)return null;let s=t[n];if(typeof s=="string"&&s)return s;let i=n.toLowerCase(),l=t[i];if(typeof l=="string"&&l)return l;if(!r){r=new Map;for(let[a,c]of Object.entries(t)){let p=a.toLowerCase();typeof c=="string"&&c&&!r.has(p)&&r.set(p,c)}}return r.get(i)??null}}var Wg={ready:!1,enabled:!0,mode:"bilingual",target:"zh-CN",translator:void 0,dict:{...kr}},Sr={...Wg},sl=new Set,al=new Set,il=null;function Bt(){return Sr}function Er(e={}){Sr={ready:e.ready===void 0?Sr.ready:e.ready!==!1,enabled:e.enabled===void 0?Sr.enabled:e.enabled!==!1,mode:e.mode===void 0?Sr.mode:e.mode==="zh"?"zh":"bilingual",target:typeof e.target=="string"&&e.target.trim()!==""?e.target.trim():Sr.target,translator:typeof e.translator=="boolean"?e.translator:Sr.translator,dict:e.dict??Sr.dict};for(let t of[...al])try{t()}catch{}for(let t of[...sl])try{t()}catch{}}function Rn(e){return sl.add(e),()=>{sl.delete(e)}}function zs(e){return al.add(e),()=>{al.delete(e)}}function Ws(e){il=typeof e=="function"?e:null}function qs(e){if(il===null)return Promise.resolve(null);try{return Promise.resolve(il(e)).catch(()=>!1)}catch{return Promise.resolve(!1)}}function Zs(e){let t=e?.enabled!==!1,r=e?.mode==="zh"?"zh":"bilingual";return t?r==="bilingual"?{enabled:!0,mode:"zh"}:{enabled:!1,mode:r}:{enabled:!0,mode:"bilingual"}}var qg=/^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/;function Ks(e){if(typeof e!="string")return null;let t=e.trim();return t===""||t.length>35?null:qg.test(t)?t:null}var ft=nt.default.createElement,yp=Object.freeze(["chatZh","chatZhMode","chatZhTarget"]);function ll(e){let t=Qe(e?.chatZh)!==!1,r=Qe(e?.chatZhMode)==="zh"?"zh":"bilingual",o=Qe(e?.chatZhTarget),n=typeof o=="string"&&o.trim()!==""?o.trim():"zh-CN";return{enabled:t,mode:r,target:n}}function Gs({form:e,t,suspended:r=!1}){let o=(0,nt.useCallback)(C=>e.subscribe(C),[e]),n=(0,nt.useCallback)(()=>e.getSnapshot(),[e]),s=(0,nt.useSyncExternalStore)(o,n,n),i=(0,nt.useSyncExternalStore)(Rn,Bt,Bt),l=ll(s?.value??{}),a=JSON.stringify(l),[c,p]=(0,nt.useState)(l),[d,u]=(0,nt.useState)(!1),[f,h]=(0,nt.useState)(!1),[g,b]=(0,nt.useState)(void 0);if((0,nt.useEffect)(()=>{d||p(l)},[a,d]),(0,nt.useEffect)(()=>{if(g===void 0||g.kind!=="status")return;let C=setTimeout(()=>b(void 0),2e3);return()=>clearTimeout(C)},[g]),s?.value===void 0&&s?.status!=="ready")return ft(Dt,{title:t("chatZh"),hint:s?.status==="error"?t("unavailable"):t("loading"),titleId:"dsh-mr-chatZh-card-title",hintId:"dsh-mr-chatZh-card-hint"});let m=r||f||s?.writable===!1,w=c.target.trim()===""?"zh-CN":c.target.trim(),E=Ks(w)!==null,T=C=>{p(N=>({...N,...C})),u(!0),b(void 0)},v=async()=>{if(!(f||!E)){h(!0);try{if(!await e.mutate([{op:"set",path:["chatZh"],value:c.enabled},{op:"set",path:["chatZhMode"],value:c.mode},{op:"set",path:["chatZhTarget"],value:w}])){b({kind:"error",text:`${t("chatZhSaveFailed")} — ${t("chatZhSaveHint")}`});return}u(!1),p({enabled:c.enabled,mode:c.mode,target:w}),Er({ready:!0,enabled:c.enabled,mode:c.mode,target:w,dict:Bt().dict}),b({kind:"status",text:t("chatZhSaved")})}catch{b({kind:"error",text:`${t("chatZhSaveFailed")} — ${t("chatZhSaveHint")}`})}finally{h(!1)}}};return ft(Dt,{title:t("chatZh"),hint:t("chatZhShort"),titleId:"dsh-mr-chatZh-card-title",hintId:"dsh-mr-chatZh-card-hint",controlId:"dsh-mr-chatZh",control:ft(gr,{inputId:"dsh-mr-chatZh",checked:c.enabled,disabled:m,onChange:C=>T({enabled:C}),labelledBy:"dsh-mr-chatZh-card-title",describedById:"dsh-mr-chatZh-card-hint"})},ft(br,{className:"dsh-mr-row-segment",title:t("chatZhMode"),titleId:"dsh-mr-chatZhMode-title",titleIsLabel:!1,control:ft(hs,{name:"dsh-mr-chatZhMode",value:c.mode,disabled:m,labelledBy:"dsh-mr-chatZhMode-title",onChange:C=>T({mode:C}),options:[{id:"dsh-mr-chatZhMode-bilingual",value:"bilingual",label:t("chatZhModeBilingual")},{id:"dsh-mr-chatZhMode-zh",value:"zh",label:t("chatZhModeZh")}]})}),ft(br,{className:"dsh-mr-row-input",title:t("chatZhTarget"),hint:t("chatZhTargetHint"),titleId:"dsh-mr-chatZhTarget-title",hintId:"dsh-mr-chatZhTarget-hint",error:E?void 0:t("chatZhTargetInvalid"),errorId:"dsh-mr-chatZhTarget-error",controlId:"dsh-mr-chatZhTarget",control:ft("input",{id:"dsh-mr-chatZhTarget",className:"dsh-mr-input dsh-mr-input-text",type:"text",value:c.target,disabled:m,"aria-invalid":E?void 0:!0,"aria-describedby":E?"dsh-mr-chatZhTarget-hint":"dsh-mr-chatZhTarget-hint dsh-mr-chatZhTarget-error",onChange:C=>T({target:C.target.value})})}),ft(pn,{summary:t("chatZhDictDetails")},ft("p",{className:"dsh-mr-details-text"},t("chatZhHint")),ft("p",{className:"dsh-mr-details-text"},t("chatZhDictHint"))),!r&&i.translator===!1?ft(_e,{kind:"warn"},t(s.value?.translatorMode==="dictionary"?"dictionaryOnly":"chatZhNoTranslator")):null,ft("div",{className:"dsh-mr-card-actions"},ft("span",{className:"dsh-mr-footer-status"},t("chatZhScope")),ke("reset",t("reset"),{disabled:m,onClick:()=>T({enabled:!0,mode:"bilingual",target:"zh-CN"})}),ke(f?"busy":"save",t("chatZhSave"),{disabled:m||!d||!E,onClick:()=>{v()}})),g?ft(_e,{kind:g.kind==="error"?"error":"status"},g.text):null)}var Vs="chat-toolbox",J=Ze.default.createElement,Ys="chat-toolbox",Zg=Object.freeze([...os,"slashMenuZh"]);function Xs(e,t){return String(e).replace(/\{(\w+)\}/g,(r,o)=>t[o]===void 0?`{${o}}`:String(t[o]))}function Sp(e){let t=(0,Ze.useCallback)(o=>e.subscribe(o),[e]),r=(0,Ze.useCallback)(()=>e.getSnapshot(),[e]);return(0,Ze.useSyncExternalStore)(t,r,r)}function Kg(e){let t={};for(let r of ts)t[r]=String(e[r]);for(let r of rs)t[r]=e[r];return t}function Ep(e){let t={};for(let r of Zg)t[r]=Qe(e?.[r])!==!1;return t}function Gg(e){let t={},r={};for(let o of ts){let n=Ya(o,e[o]);n.ok?r[o]=n.value:t[o]=n.error}for(let o of rs)r[o]=e[o]===!0;return{ok:Object.keys(t).length===0,value:r,errors:t}}function Tp({size:e=16}){return J("svg",{viewBox:"0 0 16 16",width:e,height:e,fill:"none","aria-hidden":!0},J("path",{d:"M6 5V4a1.5 1.5 0 0 1 1.5-1.5h1A1.5 1.5 0 0 1 10 4v1",stroke:"currentColor",strokeWidth:1.4,strokeLinecap:"round",strokeLinejoin:"round"}),J("rect",{x:2.5,y:5,width:11,height:8,rx:1.5,stroke:"currentColor",strokeWidth:1.4}),J("path",{d:"M2.5 8.5h11",stroke:"currentColor",strokeWidth:1.2,strokeLinecap:"round"}),J("rect",{x:6.75,y:7.25,width:2.5,height:2.5,rx:.5,stroke:"currentColor",strokeWidth:1.2}))}function Vg({form:e,openPage:t,t:r}){let o=Sp(e),n=Xa(o.value??{}).settings,s=Ep(o.value).sidebarActivityBar,i=o.value===void 0?r("loading"):Xs(r("summary"),{messages:n.maxMessages,redo:n.maxRedo,bar:r(s?"on":"off")});return J("div",{className:"dsh-mr-settings-row"},J("style",null,hn),J("button",{type:"button",className:"dsh-mr-settings-link",onClick:()=>{try{t()}catch{}}},J("span",{className:"dsh-mr-settings-text"},J("span",{className:"dsh-mr-settings-title"},r("settingsRow")),J("span",{className:"dsh-mr-settings-desc"},r("settingsRowDescription"))),J("span",{className:"dsh-mr-settings-value"},i,J(ps))))}var vp=Object.freeze([{id:"tools",label:"sectionTools"},{id:"data",label:"sectionData"},{id:"cleanup",label:"sectionCleanup"}]),wp=e=>`dsh-mr-tab-${e}`,kp=e=>`dsh-mr-panel-${e}`;function Yg({form:e,t,slashTools:r}){let o=Sp(e),{settings:n,issues:s}=Xa(o.value??{}),i=Ep(o.value),[l,a]=(0,Ze.useState)({}),c={...Kg(n),...l},[p,d]=(0,Ze.useState)(()=>Ji()),u=Xi(),[f,h]=(0,Ze.useState)(!1),[g,b]=(0,Ze.useState)(void 0),[m,w]=(0,Ze.useState)(void 0),[E,T]=(0,Ze.useState)(0),v=(0,Ze.useRef)([]),C=(0,Ze.useRef)(null);if((0,Ze.useEffect)(()=>{if(g===void 0)return;let A=setTimeout(()=>b(void 0),2e3);return()=>clearTimeout(A)},[g]),o.value===void 0&&o.status!=="ready")return J("div",{className:"dsh-mr-settings-page"},J("style",null,hn),J("p",{className:"dsh-mr-page-sub"},o.status==="error"?t("unavailable"):t("loading")));let N=o.writable!==!1,M=Gg(c),_=E===1?["maxMessages","maxRedo","maxAgeDays","persist"]:["pruneIntervalMinutes","pruneOnLimit","pruneOnStartup"],S=_.some(A=>Object.hasOwn(l,A)),I=_.every(A=>!M.errors[A]),D=(A,x)=>{a(y=>({...y,[A]:x})),w(void 0),b(void 0)},q=async(A,x)=>{if(!(f||!N)){h(!0),w(void 0),b(void 0);try{if(!await e.mutate(A)){w(t("saveFailed"));return}x||a(y=>{let k={...y};for(let O of _)delete k[O];return k}),b(t(x?"updated":"saved"))}catch{w(t("saveFailed"))}finally{h(!1)}}},F=(A,x)=>q([{op:"set",path:[A],value:x}],!0),L=A=>q(_.map(x=>({op:"set",path:[x],value:A[x]})),!1),P=f||!N,V=Xs(t("summary"),{messages:n.maxMessages,redo:n.maxRedo,bar:i.sidebarActivityBar?t("on"):t("off")}),Y=A=>{let x=Va[A],y=M.errors[A],k=`dsh-mr-${A}-hint`,O=`dsh-mr-${A}-error`;return J(br,{key:A,title:t(A),hint:Xs(t(`${A}Hint`),x),titleId:`dsh-mr-${A}-title`,hintId:k,error:y===void 0?void 0:Xs(t(y),x),errorId:O,controlId:`dsh-mr-${A}`,control:J("input",{id:`dsh-mr-${A}`,className:"dsh-mr-input",type:"number",inputMode:"numeric",step:1,min:x.min,max:x.max,value:c[A],disabled:P,"aria-invalid":y===void 0?void 0:!0,"aria-describedby":y===void 0?k:`${k} ${O}`,onChange:U=>D(A,U.target.value)})})},W=A=>{let x=A==="sidebarActivityBar"&&u,y="dsh-mr-"+A;return J(br,{key:A,title:t(A),hint:t(x?"sidebar.dsBotDisabled":A+"Hint"),titleId:y+"-title",hintId:y+"-hint",controlId:y,control:J(gr,{inputId:y,checked:i[A],disabled:P||x,onChange:k=>F(A,k),labelledBy:y+"-title",describedById:y+"-hint"})})},te=A=>J(br,{key:A,title:t(A),hint:t(`${A}Hint`),titleId:`dsh-mr-${A}-title`,hintId:`dsh-mr-${A}-hint`,controlId:`dsh-mr-${A}`,control:J(gr,{inputId:`dsh-mr-${A}`,checked:c[A]===!0,disabled:P,onChange:x=>D(A,x),labelledBy:`dsh-mr-${A}-title`,describedById:`dsh-mr-${A}-hint`})}),H=A=>J(kd,{key:A,title:t(A),hint:t(`${A}Hint`),titleId:`dsh-mr-${A}-title`,hintId:`dsh-mr-${A}-hint`,controlId:`dsh-mr-${A}`,checked:c[A]===!0,disabled:P,onChange:x=>D(A,x)}),j=A=>{b(void 0),w(void 0),T(A),C.current&&(C.current.scrollTop=0)},$=(A,x)=>{let y=vp.length-1,k;if(A.key==="ArrowRight")k=x===y?0:x+1;else if(A.key==="ArrowLeft")k=x===0?y:x-1;else if(A.key==="Home")k=0;else if(A.key==="End")k=y;else return;A.preventDefault(),j(k);let O=v.current[k];O&&typeof O.focus=="function"&&O.focus()},Z=(A,x,...y)=>J("div",{key:x,id:kp(x),className:"dsh-mr-panel",role:"tabpanel","aria-labelledby":wp(x),hidden:E!==A},y);return J("div",{className:"dsh-mr-settings-page"},J("style",null,hn),J("div",{className:"dsh-mr-page-head"},J("div",{className:"dsh-mr-page-icon"},J(Tp,{size:26})),J("div",{className:"dsh-mr-page-head-text"},J("h2",null,t("settingsNav")),J("p",{className:"dsh-mr-page-sub"},V))),J("details",{className:"dsh-mr-about"},J("summary",null,J(ps,{className:"dsh-mr-about-chevron"}),J("span",null,t("aboutSettings"))),J("p",null,t("settingsDescription"))),N?null:J(_e,{kind:"error"},t("readOnly")),s.length>0?J(_e,{kind:"error"},t("invalidStored")):null,J("div",{className:"dsh-mr-tabs",role:"tablist","aria-label":t("tabsLabel")},vp.map((A,x)=>J("button",{key:A.id,ref:y=>{v.current[x]=y},id:wp(A.id),type:"button",role:"tab",className:"dsh-mr-tab","aria-selected":E===x,"aria-controls":kp(A.id),tabIndex:E===x?0:-1,onClick:()=>j(x),onKeyDown:y=>$(y,x)},t(A.label)))),J("div",{className:"dsh-mr-panels",ref:C},Z(0,"tools",J(Dt,{key:"features",title:t("sectionTools"),titleId:"dsh-mr-features-title"},os.map(W)),J(Dt,{key:"translator",title:t("translatorMode"),titleId:"dsh-mr-translator-title",hint:t("translatorModeHint"),control:J(hs,{name:"dsh-mr-translatorMode",labelledBy:"dsh-mr-translator-title",value:o.value?.translatorMode==="dictionary"?"dictionary":"host",disabled:P||!i.zhEnabled,onChange:A=>F("translatorMode",A),options:[{id:"dsh-mr-translator-host",value:"host",label:t("hostTranslator")},{id:"dsh-mr-translator-dictionary",value:"dictionary",label:t("dictionaryOnly")}]})}),J(xp,{key:"slash",slashTools:i.zhEnabled?r:void 0,t,checked:i.slashMenuZh,disabled:P||!i.zhEnabled,dictionaryOnly:o.value?.translatorMode==="dictionary",onChange:A=>F("slashMenuZh",A)}),J(Gs,{key:"chatZh",form:e,t,suspended:!i.zhEnabled}),J(pn,{key:"diagnostics",summary:t("diagnostic")},J("div",{className:"dsh-mr-card-actions"},J("p",{className:"dsh-mr-details-text"},t("diagnosticHint")),ke("refresh",t("probe.refresh"),{onClick:()=>d(Ji())})),J("div",{"aria-live":"polite"},p.map(({id:A,state:x})=>J(br,{key:A,title:t("probe."+A),titleIsLabel:!1,titleId:"dsh-mr-probe-"+A,control:J("span",{className:x==="missing"?"dsh-mr-row-error":"dsh-mr-page-sub"},t("probe."+x))}))))),Z(1,"data",J(Dt,{key:"limits",title:t("sectionLimits"),titleId:"dsh-mr-limits-card-title"},Y("maxMessages"),Y("maxRedo"),Y("maxAgeDays")),J(Dt,{key:"storage",title:t("sectionStorage"),titleId:"dsh-mr-storage-card-title"},te("persist"))),Z(2,"cleanup",J(Dt,{key:"cleanup",title:t("sectionAutoCleanup"),titleId:"dsh-mr-cleanup-card-title"},J("div",{key:"grid",className:"dsh-mr-toggle-grid"},H("pruneOnLimit"),H("pruneOnStartup")),Y("pruneIntervalMinutes")))),J("footer",{className:"dsh-mr-footer"},m!==void 0?J("span",{className:"dsh-mr-footer-status dsh-mr-footer-status-error",role:"alert"},m):g!==void 0?J("span",{className:"dsh-mr-footer-status dsh-mr-footer-status-ok",role:"status"},g):J("span",{className:"dsh-mr-footer-status"},t(E===0?"switchHint":"saveScopeHint")),E===0?null:J("div",{className:"dsh-mr-footer-actions"},ke("reset",t("reset"),{disabled:P,onClick:()=>L(_r)}),ke(f?"busy":"save",t("save"),{className:"dsh-mr-btn dsh-mr-btn-primary",disabled:P||!S||!I,onClick:()=>L(M.value)}))))}function Xg(e,t=Ys){let r=is(e.slots.entries?.("sidebar.settings")??[]);if(!r)throw new Error("Settings navigation is unavailable");return r(t),!0}function Cp(e,t){let r=e.locale.bind(Vs),o=()=>Xg(e,Ys),n=(s,i)=>{try{i()}catch(l){console.warn(`chat-toolbox: ${s} unavailable in this DSH version: ${l?.message??l}`)}};n("settings.general.item",()=>e.slots.inject("settings.general.item",()=>e.slots.register({name:"settings.general.item",id:"chat-toolbox",order:26,locale:Vs,inject:()=>({form:t,openPage:o})},Vg))),n("settings.section",()=>e.slots.inject("settings.section",()=>e.slots.register({name:"settings.section",id:Ys,order:26,label:()=>r("settingsNav"),locale:Vs,inject:()=>({form:t,slashTools:bp(e)})},Yg))),n("settings.section.icon",()=>e.slots.inject("settings.section.icon",()=>e.slots.register({name:"settings.section.icon",id:Ys,order:26,locale:Vs},Tp)))}var tt=ue(require("react"),1);var In=e=>e!==null&&typeof e=="object"&&!Array.isArray(e),Ao=e=>e.toUpperCase().replace(/[^A-Z0-9_]/g,"_"),Rp=e=>typeof e=="string"&&e!==""&&!e.includes("\0")&&!e.includes("${credential:"),Co=e=>Rp(e)&&e.trim()===e,Np=new Set(["__jsExpr","__proto__","constructor","prototype"]);function Nn(){throw new Error("invalid-json")}function Jg(e){let t=[];for(let[r]of e.matchAll(/[{}]|"(?:[^"\\]|\\.)*"\s*:?/g))if(r==="{")t.push(new Set);else if(r==="}")t.pop();else if(r.endsWith(":")){let o=JSON.parse(r.slice(0,-1)),n=t.at(-1);n.has(o)&&Nn(),n.add(o)}}function Qg(e){typeof e!="string"&&Nn();let t=e.trim(),r;try{r=JSON.parse(t)}catch{Nn()}In(r)||Nn(),Jg(t);let o=["mcpServers","servers"].find(s=>Object.hasOwn(r,s));if(o)(Object.keys(r).length!==1||!In(r[o]))&&Nn(),r=r[o];else if(Object.hasOwn(r,"name")&&!In(r.name)){let{name:s,...i}=r;return[[s,i]]}let n=Object.entries(r);return(!n.length||!n.some(([,s])=>In(s)))&&Nn(),n}function Ap(e,t={}){if(!In(t))return"invalid-fields";let r=new Set,o=e.transport==="stdio";for(let[n,s]of Object.entries(t)){if(!Co(n)||Np.has(n)||!Rp(s)||r.has(Ao(n)))return"invalid-fields";if(r.add(Ao(n)),o){if(/[=\r\n]/.test(n))return"invalid-fields";e.env.push({key:n,value:s,secret:!0})}else{if(!/^[!#$%&'*+.^_`|~\w-]+$/.test(n)||/[\r\n]/.test(s))return"invalid-fields";if(n.toLowerCase()==="authorization"&&/^bearer(?:\s|$)/i.test(s)){let i=/^bearer +([^\s]+)$/i.exec(s)?.[1];if(!i)return"invalid-fields";e.auth="token",e.token=i}else e.headers.push({key:n,value:s,secret:!0})}}}function eb(e,t){if(!In(t))return"invalid-server";if(t.enabled===!1||t.disabled===!0)return"disabled";if(t.enabled!==void 0&&t.enabled!==!0||t.disabled!==void 0&&t.disabled!==!1)return"invalid-server";let r=[t.transport,t.type].filter(s=>s!==void 0).map(s=>s==="http"?"streamable-http":s);if(r.some(s=>s!=="stdio"&&s!=="streamable-http"))return"unsupported";if(new Set(r).size>1)return"invalid-server";e.transport=r[0]??(Object.hasOwn(t,"command")?"stdio":"streamable-http");let o=e.transport==="stdio",n=o?["command","args","env","cwd"]:["url","headers"];if(n.push("type","transport","enabled","disabled"),Object.keys(t).some(s=>!n.includes(s)))return"unsupported";if(o){let{command:s,args:i=[],cwd:l=""}=t;return!Co(s)||!Array.isArray(i)||!i.every(Co)||l!==""&&!Co(l)?"invalid-command":(Object.assign(e,{command:s,args:i,cwd:l}),Ap(e,t.env))}if(!Co(t.url)||!/^https?:\/\//i.test(t.url)||/[\r\n\t]/.test(t.url))return"invalid-url";try{let s=new URL(t.url);if(s.username||s.password)return"invalid-url"}catch{return"invalid-url"}return e.url=t.url,Ap(e,t.headers)}function cl(e,t=[]){let r=Qg(e),o=new Set(Array.from(t,Ao)),n=new Set;for(let[s]of r){if(typeof s!="string")continue;let i=Ao(s);o.has(i)&&n.add(i),o.add(i)}return r.map(([s,i])=>{if(typeof s!="string"||!/^[A-Za-z0-9_-]{1,32}$/.test(s)||Np.has(s))return{name:"",draft:void 0,error:"name-invalid"};let l={name:s,transport:"streamable-http",url:"",headers:[],command:"",args:[],env:[],cwd:"",auth:"none",token:"",clientId:"",scope:""},a=n.has(Ao(s))?"name-taken":eb(l,i);return{name:s,draft:a?void 0:l,error:a}})}var Re=tt.default.createElement,Zr="chat-toolbox-json-import",Op={title:"从 JSON 导入",close:"关闭",preview:"预览",edit:"返回编辑",save:"导入所选",retry:"重试所选",source:"粘贴 MCP 服务器 JSON",loading:"正在读取服务器列表…",headers:"请求头（值已隐藏）",env:"环境变量（值已隐藏）",stop:"关闭会停止后续导入。正在保存的服务器可能已生效，请在连接器列表中核对。",invalid:"无法识别配置。请检查 JSON 格式和服务器列表。",unavailable:"无法获取官方服务器列表，请检查权限后重试。",hint:"导入后将立即启用所选服务器。已有同名配置会跳过。",local:"本地命令",folder:"工作目录",defaultFolder:"宿主默认目录",confirm:"我已核对上述命令，允许它以我的权限在沙箱外运行。",ready:"待导入",done:"已导入",saving:"正在导入…",failed:"保存失败，请检查配置和权限后重试。",conflict:"服务器列表已变化，请重试。","name-taken":"名称冲突，已跳过","name-invalid":"名称无效",unsupported:"包含不支持的字段或类型","invalid-server":"服务器配置无效","invalid-url":"地址无效","invalid-command":"命令无效","invalid-fields":"字段无效",disabled:"已停用，跳过导入"},Mp={title:"Import from JSON",close:"Close",preview:"Preview",edit:"Back to edit",save:"Import selected",retry:"Retry selected",source:"Paste MCP server JSON",loading:"Loading the server list…",headers:"Headers (values hidden)",env:"Environment (values hidden)",stop:"Closing stops remaining imports. The current save may still take effect. Check the server list.",invalid:"Check the JSON syntax and server list.",unavailable:"Could not load the server list. Check permissions and retry.",hint:"Selected servers start on import. Existing names are skipped.",local:"Local command",folder:"Working directory",defaultFolder:"Host default",confirm:"I reviewed this command and allow it to run outside the sandbox with my permissions.",ready:"Pending",done:"Imported",saving:"Importing…",failed:"Save failed. Check the configuration and permissions and retry.",conflict:"The server list changed. Retry to check again.","name-taken":"Name in use, skipped","name-invalid":"Invalid name",unsupported:"Unsupported field or type","invalid-server":"Invalid server","invalid-url":"Invalid URL","invalid-command":"Invalid command","invalid-fields":"Invalid fields",disabled:"Disabled, skipped"},CS=Object.freeze({zh:Op,en:Mp}),tb=`
.ct-json-btn{cursor:pointer;font:inherit;font-size:13px;font-weight:500;border-radius:8px;border:1px solid var(--dsw-alias-border-l2,GrayText);background:transparent;color:inherit;padding:5px 12px;white-space:nowrap}
.ct-json-btn:hover:enabled{background:var(--dsw-alias-interactive-bg-hover,ButtonFace)}
.ct-json-btn:active:enabled{background:var(--dsw-alias-interactive-bg-hover-solid,ButtonShadow)}
.ct-json-btn:disabled{cursor:default;opacity:.5}
.ct-json-btn:focus-visible,.ct-json-body :focus-visible{outline:2px solid var(--dsw-alias-brand-primary,Highlight);outline-offset:2px}
.ct-json-body,.ct-json-item{display:grid;gap:10px;min-width:0;overflow-wrap:anywhere;font-size:13px}
.ct-json-item,.ct-json-body textarea{padding:12px;border-radius:10px;border:1px solid var(--dsw-alias-border-l2,GrayText)}
.ct-json-body textarea{box-sizing:border-box;width:100%;resize:vertical;color:inherit;background:transparent;font:13px/1.5 monospace}
.ct-json-item label{display:flex;align-items:flex-start;gap:6px}
.ct-json-body [role=alert]{color:var(--dsw-alias-state-error-primary,CanvasText)}
.ct-json-body code{white-space:pre-wrap;unicode-bidi:isolate;direction:ltr}
`;async function Ip(e,t){let r=new AbortController,o=()=>r.abort();t.throwIfAborted(),t.addEventListener("abort",o,{once:!0});let n=setTimeout(o,15e3);try{for await(let s of e.watchServers(r.signal)){r.signal.throwIfAborted();let i=s?.value??s;if(s?.ok===!1||!i?.available||!i.revision||!Array.isArray(i.servers))break;return{revision:i.revision,names:i.servers.map(l=>l.name)}}throw new Error("unavailable")}finally{clearTimeout(n),t.removeEventListener("abort",o),o()}}function dl(e,t,r=!1,o){return Re("button",{type:"button",className:"ct-json-btn",onClick:t,disabled:r,...o},e)}function rb({remote:e,t,onClose:r}){let[o,n]=(0,tt.useState)(""),[s,i]=(0,tt.useState)([]),[l,a]=(0,tt.useState)(!1),[c,p]=(0,tt.useState)(""),d=(0,tt.useRef)(null);(0,tt.useEffect)(()=>()=>d.current?.abort(),[]);async function u(T){if(d.current)return;let v=new AbortController;d.current=v,a(!0),p("");try{await T(v.signal)}catch{v.signal.aborted||p("unavailable")}finally{v.signal.aborted||a(!1),d.current=null}}function f(T){let v=C=>{try{return cl(o,C)}catch{return[]}};return v([]).length?Ip(e,T).then(({names:C})=>{T.aborted||i(v(C).map(N=>({...N,selected:N.draft?.transport==="streamable-http"})))}):p("invalid")}function h(T,v){i(C=>C.map((N,M)=>M===T?{...N,...v}:N))}async function g(T){for(let[v,C]of s.entries()){if(!C.selected||C.error||C.status==="done")continue;T.throwIfAborted(),h(v,{status:"saving"});let N="failed";try{let{names:M,revision:_}=await Ip(e,T);T.throwIfAborted();let S=cl(o,M)[v];if(S.error||!S.draft||S.name!==C.name){h(v,{selected:!1,error:S.error??"invalid-server",status:void 0});continue}let I=await e.saveServer(S.draft,_);I?.ok===!0?N="done":I?.error?.code==="connectors/conflict"&&(N="conflict")}catch{if(T.aborted)return}if(T.aborted)return;h(v,{status:N,selected:N!=="done"&&C.draft.transport!=="stdio"})}}let b=s.length>0,m=s.some(T=>["failed","conflict"].includes(T.status)),w=b?Re(tt.default.Fragment,null,dl(t("edit"),()=>i([]),l),dl(t(m?"retry":"save"),()=>u(g),l||!s.some(T=>T.selected))):dl(t("preview"),()=>u(f),l||!o.trim()),E=()=>{d.current?.abort(),r()};return Re(At,{title:t("title"),titleId:Zr,closeLabel:t("close"),onClose:E,footer:w},Re("style",null,tb),Re("div",{className:"ct-json-body"},c&&Re("div",{role:"alert"},t(c)),l&&Re("div",{role:"status"},t(b?"stop":"loading")),!b&&Re(tt.default.Fragment,null,Re("label",{htmlFor:`${Zr}-text`},t("source")),Re("textarea",{id:`${Zr}-text`,rows:9,spellCheck:!1,autoComplete:"off",value:o,disabled:l,placeholder:'{"mcpServers":{"docs":{"url":"https://example.com/mcp"}}}',"aria-invalid":c==="invalid",onChange:T=>{n(T.target.value),p("")}})),b&&Re("div",null,t("hint")),s.map(({draft:T,name:v,selected:C,error:N,status:M},_)=>{let S=T?.transport==="stdio",I=(S?T.env:T?.headers??[]).map(D=>D.key);return T?.auth==="token"&&I.unshift("Authorization"),Re("section",{key:_,className:"ct-json-item"},Re("strong",null,v||`#${_+1}`),I.length>0&&Re("div",null,t(S?"env":"headers")," ",Re("code",null,I.join(", "))),S&&!N&&M!=="done"&&Re(tt.default.Fragment,null,Re("div",null,t("local")," ",Re("code",null,JSON.stringify([T.command,...T.args]))),Re("div",null,t("folder")," ",Re("code",null,T.cwd?JSON.stringify(T.cwd):t("defaultFolder")))),T&&!N&&M!=="done"&&Re("label",null,Re("input",{type:"checkbox",checked:C,disabled:l,id:`${Zr}-${_}`,onChange:D=>h(_,{selected:D.target.checked})}),S?t("confirm"):new URL(T.url).origin),Re("div",{role:"status"},t(N||M||"ready")))})))}function nb({remote:e,t}){let[r,o]=(0,tt.useState)(!1),n=(0,tt.useRef)(null);return(0,tt.useEffect)(()=>{if(typeof document>"u"||typeof MutationObserver>"u")return;let s=!1,i=()=>{if(s)return;let a=document.getElementById("connectors-server-transport-stdio"),c=a?.closest?.('[role="tablist"]');if(c==null||c.querySelector("[data-ct-json-import]"))return;let p=document.createElement("button");p.type="button",p.setAttribute("role","tab"),p.setAttribute("aria-label",t("title")),p.setAttribute("data-ct-json-import",""),p.className=a.className,p.textContent=t("title"),p.addEventListener("click",()=>o(!0)),c.appendChild(p),n.current=p};i();let l=new MutationObserver(i);return l.observe(document.body,{childList:!0,subtree:!0}),()=>{s=!0,l.disconnect(),n.current?.remove(),n.current=null}},[t]),r?Re(rb,{remote:e,t,onClose:()=>o(!1)}):null}function Lp(e,t){e.effect(()=>e.locale.register(Zr,{zh:Op,en:Mp}),"chat-toolbox: JSON import dictionaries"),e.slots.inject("shell.overlay",()=>e.slots.register({name:"shell.overlay",id:Zr,order:20,locale:Zr,inject:()=>({remote:t})},nb))}var Rt=ue(require("react"),1),ir=Rt.default.createElement;function ob({current:e,groups:t},r){if(!e)return null;let{provider:o,model:n}=e,s=t.find(c=>c.id===o)?.models.find(c=>c.id===n)?.reasoning;if(!s)return null;let i=o==="deepseek-account"||o==="deepseek-official",l=s.efforts.filter(({id:c})=>!i||c!=="off"||c===s.defaultEffort);s.defaultEffort===void 0&&l.unshift({id:void 0,name:r("effort.providerDefault")});let a=l.findIndex(c=>c.id===(e.reasoningEffort??s.defaultEffort));return a<0?null:{provider:o,model:n,levels:l,index:a}}var _p=`
  appearance:none; box-sizing:border-box; width:16px; height:24px; border:1px solid #00000012;
  border-radius:6px; box-shadow:0 1px 4px #30174826;
  background:linear-gradient(#ccc,#ccc) 5px center/1px 8px no-repeat,
             linear-gradient(#ccc,#ccc) 9px center/1px 8px no-repeat,white;`,sb=`
[data-toolbox-effort-row] { display:none!important; }
.dct-effort { margin:2px 8px 3px; min-width:0; font-size:13px; line-height:20px; }
.dct-effort-caption { display:flex; align-items:center; justify-content:space-between; gap:8px; }
.dct-effort-caption span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.dct-effort-caption span:last-child { color:var(--dsw-alias-label-tertiary, #8456a6); font-weight:500; }
.dct-effort-track { display:grid; align-items:center; position:relative; height:34px; direction:ltr; }
.dct-effort-track > div { position:absolute; inset-inline:0; height:20px; border-radius:6px;
  background:linear-gradient(112deg,#b277d7 15%,#d6b4e7 37%,#af70d5 53%,#d5afe6 73%,#b67bd9);
  display:flex; justify-content:space-between; align-items:center; padding:0 7px; pointer-events:none; }
.dct-effort-track i { background:#ffffffa8; width:2px; height:8px; border-radius:1px; }
.dct-effort-track input[type=range] { appearance:none; position:relative; width:100%; height:100%;
  padding:0; margin:0; background:transparent; border:0; border-radius:6px; cursor:grab; touch-action:pan-y; }
.dct-effort-track input::-webkit-slider-thumb { ${_p} }
.dct-effort-track input::-moz-range-thumb { ${_p} }
.dct-effort-track input:focus-visible { outline:2px solid #9954cf; outline-offset:1px; }
@media (hover:hover) { .dct-effort-track:hover > div { filter:saturate(1.15); } }
.dct-effort-track input[type=range]:active { cursor:grabbing; filter:drop-shadow(0 1px 2px #55238344); }
.dct-effort-track:has(input:disabled) { opacity:.62; }
.dct-effort-track input[type=range]:disabled { cursor:default; }
[data-model-menu]:has(.dct-effort input[aria-busy=true]) .dct-team:disabled { opacity:1; }
@media (pointer:coarse) { .dct-effort-track { height:44px; } }
`;function ab({directory:e,locked:t,reportFailure:r,t:o}){let n=(0,Rt.useSyncExternalStore)(m=>e.store.subscribe(m),()=>e.store.getSnapshot()),s=ob(n,o),i=(0,Rt.useRef)(null),l=(0,Rt.useRef)(null),a=(0,Rt.useRef)(null),c=(0,Rt.useRef)(null),p=c.current!=null&&n.pending!=null&&c.current.provider===s?.provider&&c.current.model===s?.model&&c.current.reasoningEffort===n.pending.reasoningEffort,d=t||n.pending!=null||s?.levels.length===1;if((0,Rt.useLayoutEffect)(()=>{l.current&&s&&(l.current.value=String(s.index))},[s?.index]),(0,Rt.useLayoutEffect)(()=>{if(!s)return;let{provider:m,model:w,levels:E,index:T}=s,v=l.current,C=i.current.closest("[data-model-menu]"),N=C?.querySelector('button[role="menuitem"]:has([data-model-id]) + button[role="menuitem"]:not([data-model-menu-pane])');if(!N||N.firstElementChild?.textContent!==o("menu.effort")){i.current.hidden=!0;return}i.current.hidden=!1,N.setAttribute("data-toolbox-effort-row","");let M=N.disabled;N.disabled=!0;let _=q=>{if(d||q.key!=="ArrowUp"&&q.key!=="ArrowDown")return;let F=[...C.querySelectorAll("button[role=menuitem]:not(:disabled),button[role=menuitemradio]:not(:disabled),button[role=switch]:not(:disabled),.dct-effort input")],L=F.indexOf(q.target);if(L<0)return;q.preventDefault(),q.stopPropagation();let P=L+(q.key==="ArrowUp"?-1:1);F[(P+F.length)%F.length]?.focus()},S=()=>{let q=E[v.valueAsNumber].name;a.current.textContent=q,v.setAttribute("aria-valuetext",q),v.title=q},I=()=>{v.value=String(T),S()},D=async()=>{let q=v.valueAsNumber;if(d||q===T||e.store.getSnapshot()!==n)return I();let{id:F}=E[q],L=F===void 0?{provider:m,model:w}:{provider:m,model:w,reasoningEffort:F};c.current=L;let P;try{P=await e.select(L)}catch{}c.current=null,i.current&&!P?.ok&&l.current===v&&(I(),r(P?.error?.code==="session/writer-held"?o("error.sessionInUse"):o("error.action",{message:P?.error?.message??o("menu.effort")})))};return C.addEventListener("keydown",_),v.addEventListener("input",S),v.addEventListener("change",D),v.addEventListener("pointercancel",I),()=>{N.removeAttribute("data-toolbox-effort-row"),N.disabled=M,C.removeEventListener("keydown",_),v.removeEventListener("input",S),v.removeEventListener("change",D),v.removeEventListener("pointercancel",I)}}),!s)return null;let{levels:u,index:f,provider:h,model:g}=s,b=u[f].name;return ir("div",{className:"dct-effort",ref:i,hidden:!0},ir("style",null,sb),ir("div",{className:"dct-effort-caption"},ir("span",null,o("menu.effort")),ir("span",{ref:a},b)),ir("div",{className:"dct-effort-track"},ir("div",{"aria-hidden":!0},u.map((m,w)=>ir("i",{key:w}))),ir("input",{type:"range",ref:l,disabled:d&&!p,min:0,max:u.length-1,step:1,"aria-disabled":d,"aria-busy":p,onPointerDown:m=>{p&&m.preventDefault()},onKeyDown:m=>{p&&/^(Arrow|Home|End|Page)/.test(m.key)&&m.preventDefault()},key:JSON.stringify([h,g,u]),defaultValue:f,"aria-label":o("menu.effort"),"aria-valuetext":b,title:b})))}function Dp(e){let t="conversation.input.model.options";e.slots.inject(t,()=>e.slots.register({name:t,id:"chat-toolbox-effort",priority:-1,order:-100,locale:"model",inject:r=>({directory:e.modelDirectories.directoryFor(r)})},ab))}var Ro=ue(require("react"),1),lr=Ro.default.createElement,ib="conversation.input.model.pane";function lb(e,t){let r=e.indexOf("·");return t==="trigger"&&r>=0?e.slice(0,r).trimEnd():e}function cb({model:e,placement:t,resolveText:r}){let o=lb(e.name,t);if(!e.badge)return o;let{tone:n,text:s}=e.badge,i={info:"var(--dsw-alias-state-business-primary,#4074f0)",warning:"var(--dsw-alias-state-warn-primary,#b77800)",success:"var(--dsw-alias-state-success-primary,#169968)",danger:"var(--dsw-alias-state-error-primary,#e54848)"}[n],l=i?{color:i,background:`color-mix(in srgb, ${i} ${n==="warning"?12:10}%, transparent)`}:{solid:{background:"var(--dsw-alias-label-primary,CanvasText)",color:"var(--dsw-alias-bg-layer-3,Canvas)"},neutral:{background:"var(--dsw-alias-bg-module-platform,#8882)",color:"var(--dsw-alias-label-secondary,inherit)"},outline:{border:"0.5px solid var(--dsw-alias-border-l4,#8886)",color:"var(--dsw-alias-label-tertiary,inherit)"},quiet:{color:"var(--dsw-alias-label-tertiary,inherit)"}}[n],a=lr("span",{"data-tone":n,style:{...l,flex:"none",borderRadius:999,fontSize:11,lineHeight:"17px",fontWeight:500,padding:"1px 8px",whiteSpace:"nowrap"}},r(s)),c=lr("span",{style:{minWidth:0,overflow:"hidden",textOverflow:"ellipsis"}},o);return lr("span",{style:{display:"inline-flex",alignItems:"center",gap:4,maxWidth:"100%",whiteSpace:"nowrap"}},t==="trigger"?a:c,t==="trigger"?c:a)}var db=`
.dct-team { display:flex; align-items:center; justify-content:space-between; gap:8px;
  min-height:34px; padding:0 8px; border:0; border-radius:var(--dsw-radius-md); background:transparent;
  color:var(--dsw-alias-label-primary,inherit); font-size:13px; line-height:20px; text-align:left; cursor:pointer; }
.dct-team:enabled:hover,.dct-team:focus-visible { background:var(--dsw-alias-interactive-bg-hover,#8882); }
.dct-team:focus-visible { outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary,#4074f0)); outline-offset:-2px; }
.dct-team:disabled,.dct-team[aria-disabled=true] { cursor:default; opacity:.5; }
.dct-team > span { box-sizing:border-box; width:36px; height:20px; flex:none; padding:2px;
  border-radius:999px; corner-shape:round; background:var(--dsw-alias-border-l3,#ddd); }
.dct-team > span::before { content:''; display:block; width:16px; height:16px; border-radius:50%;
  background:var(--dsw-alias-switch-thumb,white); transition:transform 120ms ease; }
.dct-team[aria-checked=true] > span { background:var(--dsw-alias-brand-primary,#4074f0); }
.dct-team[aria-checked=true] > span::before { transform:translateX(16px); background:var(--dsw-alias-label-primary-foreground,white); }
.dct-team:enabled:active > span { filter:brightness(.93); }
@media (prefers-reduced-motion:reduce) { .dct-team > span::before { transition:none; } }
`;function ub(e){let t=e.useSession(o=>o.subagent!==null),r=e.useSessions(o=>o.byId[e.sessionId]?.origin==="subagent");return t||r?null:lr(pb,e)}function pb({useProjection:e,t,locked:r,dismiss:o,reportFailure:n,actions:s,openPane:i}){let l=e("agentTeam"),a=e("modelSelection"),[c,p]=(0,Ro.useState)(!1);if(!l)return null;let d=t("command.title");if(!s?.selectTeamMode||!s.requestDisableConfirmation)return lr("button",{type:"button",role:"menuitem",disabled:r,onClick:()=>i({key:"agent-team",title:d})},d," ",t(l.enabled?"mode.on":"mode.off"));let u=async()=>{if(!(r||c||!a)){if(l.enabled&&a.lastUsed!==null){o(),s.requestDisableConfirmation();return}p(!0);try{let f=await s.selectTeamMode(!l.enabled);f!==null&&n(t("mode.failed",{message:f}))}catch(f){n(t("mode.failed",{message:f instanceof Error?f.message:String(f)}))}finally{p(!1)}}};return lr(Ro.default.Fragment,null,lr("style",null,db),lr("button",{className:"dct-team",type:"button",role:"switch","aria-checked":l.enabled,"data-model-menu-pane":"agent-team",disabled:r||!a,"aria-disabled":c||r||!a,title:t("mode.description"),onClick:u},d,lr("span",{"aria-hidden":!0})))}function Pp(e){let t="conversation.input.model.label";e.slots.inject(t,()=>e.slots.register({name:t,inject:()=>({resolveText:o=>e.locale.resolveText(o)})},cb));let r="conversation.input.model.options";e.inject(["remote.agentTeams"],o=>o.slots.inject(r,()=>o.slots.register({name:r,id:"agent-team",priority:-1,locale:"agent-team",inject:n=>({actions:o.slots.entriesOfSlot(ib).find(s=>s.options.key==="agent-team")?.inject?.(n)})},ub)))}var jt=ue(require("react"),1);var Ht=ue(require("react"),1),Fp=require("react-dom"),Js=Ht.default.createElement,hb=4e3,fb=8e3,$p=3,mb=0;function Qs(){let[e,t]=(0,Ht.useState)([]),r=(0,Ht.useRef)();(0,Ht.useEffect)(()=>{let s=r.current=new Map;return()=>{r.current=null;for(let i of s.values())clearTimeout(i)}},[]);let o=(0,Ht.useCallback)(s=>{let i=r.current;i?.has(s)&&(clearTimeout(i.get(s)),i.delete(s),t(l=>l.filter(a=>a.id!==s)))},[]),n=(0,Ht.useCallback)((s,i)=>{let l=r.current;if(!l||typeof i!="string"||i==="")return;if(l.size===$p){let p=l.keys().next().value;clearTimeout(l.get(p)),l.delete(p)}let a=++mb,c=setTimeout(()=>o(a),s==="error"?fb:hb);c?.unref?.(),l.set(a,c),t(p=>[...p.slice(1-$p),{id:a,kind:s,text:i}])},[o]);return{toasts:e,push:n,dismiss:o}}function ea({toasts:e,onDismiss:t,closeLabel:r}){let o=Js("div",{className:"dsh-ct-toasts",role:"status","aria-live":"polite"},e.map(n=>Js("div",{key:n.id,className:`dsh-ct-toast dsh-ct-toast-${n.kind}`,role:n.kind==="error"?"alert":void 0},Js("span",{className:"dsh-ct-toast-text"},n.text),Js("button",{type:"button",className:"dsh-ct-toast-close","aria-label":r,onClick:()=>t(n.id)},"×"))));return typeof document>"u"||document.body===null?o:(0,Fp.createPortal)(o,document.body)}var Bp=`
/* ---------- Toasts ---------- */
.dsh-ct-toasts{position:fixed;right:20px;bottom:20px;z-index:10002;display:flex;flex-direction:column;align-items:flex-end;gap:8px;max-width:min(380px,calc(100vw - 40px));pointer-events:none}
.dsh-ct-toast{pointer-events:auto;display:flex;align-items:flex-start;gap:8px;box-sizing:border-box;padding:10px 10px 10px 12px;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:10px;background:var(--dsw-alias-bg-layer-1,Canvas);box-shadow:0 6px 20px color-mix(in srgb,var(--dsw-alias-label-primary,CanvasText) 14%,transparent);color:var(--dsw-alias-label-primary,CanvasText);font-size:13px;line-height:20px;animation:dsh-ct-toast-in .18s ease-out}
.dsh-ct-toast-ok{border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary,#16a34a) 35%,var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent)))}
.dsh-ct-toast-error{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 40%,var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent)));color:var(--dsw-alias-state-error-primary,#dc2626)}
.dsh-ct-toast-text{min-width:0;overflow-wrap:anywhere}
.dsh-ct-toast-close{flex:none;display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;padding:0;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-tertiary,GrayText);font-size:15px;line-height:1;cursor:pointer;transition:background-color .16s ease,color .16s ease}
.dsh-ct-toast-close:hover{background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas)));color:var(--dsw-alias-label-primary,CanvasText)}
.dsh-ct-toast-close:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:1px}
@keyframes dsh-ct-toast-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:reduce){
  .dsh-ct-toast{animation:none}
}
`;var Mo=ue(require("react"),1);var Tr=ue(require("react"),1);var ul=Object.freeze({id:48,name:60,description:200,prompt:8e3}),Hp=Object.freeze({name:64,description:1024,whenToUse:1024,body:1e5}),gb=/^[a-z0-9]+(?:-[a-z0-9]+)*$/,bb=e=>typeof e=="string"?e.trim():"";function xb(e,t,r,o){let n={},s={};for(let[i,l]of t){let a=bb(e?.[i]);a?i===r&&(a.length>l||!gb.test(a))?n[i]="pattern":a.length>l?n[i]="too-long":s[i]=a:i!==o&&(n[i]="required")}return Object.keys(n).length?{ok:!1,errors:n}:{ok:!0,values:s}}var{id:yb,name:vb,description:wb,prompt:kb}=ul,Sb=Object.entries({id:yb,name:vb,description:wb,base:1/0,prompt:kb});function pl(e){let t=xb(e,Sb,"id","description");return t.ok?{ok:!0,expert:t.values}:t}async function Nt(e,t,r,o){let n=e?.[t];if(typeof n!="function")throw new Error(`missing remote method: ${t}`);let s=r===void 0?await n.call(e,o):await n.call(e,r,o);if(s!==null&&typeof s=="object"&&s.ok===!0)return s.value;if(s!==null&&typeof s=="object"&&!("ok"in s))return s;let i=s!==null&&typeof s=="object"?s.error:void 0,l=new Error(String(i?.message??i?.code??"remote call failed"));throw l.code=String(i?.code??""),l.details=i?.details??{},l}var Ke=Tr.default.createElement,Eb=["id","name","description","base","prompt"];function Tb(e,t,r){let{experts:o}=JSON.parse(e.replace(/^\uFEFF/,""))??{};if(!Array.isArray(o)||!o.length)throw new Error(r("hubTransferInvalid"));let n=new Set;return o.map((s,i)=>{let{expert:l}=pl(s);if(!l||n.has(l.id)||Object.keys(s).some(a=>!Eb.includes(a))||s.description!==void 0&&typeof s.description!="string")throw new Error(`${r("hubTransferInvalid")} (#${i+1})`);if(!t.some(a=>a.id===l.base&&a.broken===void 0))throw new Error(`${r("hubExpertErrorBaseUnknown")} (${l.id} → ${l.base})`);return n.add(l.id),l})}async function Cb(e){let{experts:t}=await Nt(e,"expertsOverview"),r=[];for(let{id:o}of t){let n=await Nt(e,"expertsRead",{id:o,kind:"expert"}),{expert:s}=pl(n);if(n.kind!=="expert"||s?.id!==o)throw new Error("Invalid expert");r.push(s)}if(!r.length)throw new Error("Empty backup");return JSON.stringify({experts:r},null,2)}function Ab(e){let t=document.createElement("a"),r=URL.createObjectURL(new Blob([e],{type:"application/json"}));try{t.href=r,t.download="experts.json",t.click()}finally{setTimeout(()=>URL.revokeObjectURL(r),1e3)}}function jp({host:e,overview:t,t:r,push:o}){let[n,s]=(0,Tr.useState)(null),[i,l]=(0,Tr.useState)(!1),a=(0,Tr.useRef)(!1),c=w=>r(`hubTransfer${w}`),p=new Set(t.experts.map(w=>w.id)),d=n?.entries??[],u=d.filter(w=>p.has(w.id)),f=n?.busy,h=()=>{a.current||s(null)};async function g(){l(!0);try{let w=await Cb(e.remote);e.reload&&Ab(w)}catch{o("error",c("ExportError"))}finally{l(!1)}}async function b(w){let E=w.target.files?.[0];if(!(!E||a.current)){w.target.value="",a.current=!0,s({busy:!0});try{s({entries:Tb(await E.text(),t.presets,r)})}catch(T){s({error:T instanceof SyntaxError?c("Invalid"):T.message})}finally{a.current=!1}}}async function m(){if(a.current||!e.reload)return;a.current=!0,s({...n,busy:!0,error:void 0});let w=[...d],E=[],T=0,v=0;try{let C=await Nt(e.remote,"expertsOverview"),N=new Set(C.experts.map(M=>M.id));for(let M of d){if(!e.reload)return;N.has(M.id)&&!(n.replace&&p.has(M.id))?v++:((await Nt(e.remote,"expertsSave",{expert:M})).expert.status!=="registered"&&E.push(M.id),T++),w.shift()}s(null),o("ok",`${c("Done")} ${T} · ${c("Skipped")} ${v}`)}catch{s({entries:w,error:`${c("Failed")} ${c("Done")} ${T} · ${w[0]?.id}`})}finally{a.current=!1,E.length&&o("error",`${c("Inactive")} · ${E.join(", ")}`),e.reload?.()}}return Ke("div",{className:"dsh-ct-hub-transfer"},Ke("button",{type:"button",className:"dsh-mr-btn","data-expert-transfer":"import",disabled:!t.available,onClick:()=>s({})},c("Import")),Ke("button",{type:"button",className:"dsh-mr-btn","data-expert-transfer":"export",disabled:i||!p.size,onClick:g},c("Export")),n&&Ke(At,{title:c("Import"),titleId:"dsh-ct-expert-import",closeLabel:r("hubCloseDialog"),onClose:h,busy:f,footer:Ke(Tr.default.Fragment,null,Ke("button",{type:"button",className:"dsh-mr-btn",disabled:f,onClick:h},r("hubExpertsCancel")),Ke("button",{type:"button",className:"dsh-mr-btn dsh-mr-btn-primary",onClick:m,disabled:f||!d.length||!n.replace&&u.length===d.length},f?r("hubExpertsSaving"):c("Confirm")))},Ke("label",{className:"dsh-ct-hub-field"},c("File"),Ke("input",{type:"file",accept:".json,application/json",disabled:f,onChange:b})),n.error&&Ke(_e,{kind:"error"},n.error),d.length>0&&Ke("ol",{className:"dsh-ct-hub-preview"},d.map(w=>Ke("li",{key:w.id},Ke("details",null,Ke("summary",null,`${w.name} (${w.id} · ${w.base})`,p.has(w.id)&&Ke("span",{className:"dsh-ct-hub-badge dsh-ct-hub-badge-warn"},c("Conflict"))),w.description&&Ke("p",null,w.description),Ke("pre",{className:"dsh-ct-hub-code"},w.prompt))))),u.length>0&&Ke("label",null,Ke("input",{type:"checkbox",checked:!!n.replace,disabled:f,onChange:w=>s({...n,replace:w.target.checked})}),`${c("Overwrite")} · ${u.length}`)))}var Up=ue(require("react"),1),On=Up.default.createElement;function hl(e,...t){return On("svg",{viewBox:"0 0 16 16",width:e,height:e,fill:"none",stroke:"currentColor",strokeWidth:1.3,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":!0,focusable:"false"},...t)}function zp({size:e=16}){return hl(e,On("circle",{cx:8,cy:5.4,r:2.5}),On("path",{d:"M3.4 13.6c.6-2.6 2.3-4 4.6-4s4 1.4 4.6 4"}))}function Wp({size:e=16}){return hl(e,On("path",{d:"M8 2.4 13.6 5.4 8 8.4 2.4 5.4Z"}),On("path",{d:"M2.4 8.4 8 11.4l5.6-3M2.4 11.2 8 14.2l5.6-3"}))}function qp({size:e=16}){return hl(e,On("path",{d:"M9.2 1.8 4 9h3.6L6.8 14.2 12 7H8.4Z"}))}var Ye=ue(require("react"),1);var Cr=require("react");var Rb=1600;function Zp({text:e,label:t,copiedLabel:r,className:o,onError:n}){let[s,i]=(0,Cr.useState)(!1),l=(0,Cr.useRef)(void 0);(0,Cr.useEffect)(()=>()=>{l.current!==void 0&&clearTimeout(l.current)},[]);let a=(0,Cr.useCallback)(async()=>{try{let c=typeof navigator>"u"?void 0:navigator.clipboard;if(c===void 0||typeof c.writeText!="function")throw new Error("clipboard unavailable");await c.writeText(e),i(!0),l.current!==void 0&&clearTimeout(l.current),l.current=setTimeout(()=>{i(!1)},Rb),l.current?.unref?.()}catch{n?.()}},[n,e]);return ke(s?"done":"copy",s?r:t,{className:o,onClick:()=>{a()}})}var ie=Ye.default.createElement,No=e=>String(e?.message??e),ml=e=>ie("p",{className:"dsh-ct-hub-status"},e),fl=(e,t,r="",o)=>ie("button",{type:"button",className:`dsh-mr-btn${r}`,onClick:t,disabled:o},e),Ar=(e,t,r,o)=>ke(e,t,{onClick:r,disabled:o,className:"dsh-mr-btn dsh-ct-hub-btn-sm"});function Io(e,t,r,o,n){return ie("section",{className:"dsh-ct-hub-section"},ie("div",{className:"dsh-ct-hub-section-head"},ie("h3",{className:"dsh-ct-hub-section-title"},e),ie("span",{className:"dsh-ct-hub-section-count"},String(t.length)),n),t.length?ie("div",{className:"dsh-ct-hub-grid"},t):ie("div",{className:"dsh-ct-hub-empty"},ml(r),o))}function Oo({key:e,Icon:t,kind:r,name:o,subtitle:n,badges:s,description:i,detail:l},...a){return ie("article",{key:e,className:"dsh-ct-hub-item dsh-ct-card"},ie("div",{className:"dsh-ct-hub-item-head"},ie("span",{className:`dsh-ct-hub-avatar${r?` dsh-ct-hub-avatar-${r}`:""}`,"aria-hidden":!0},ie(t)),ie("div",{className:"dsh-ct-hub-item-text"},ie("h4",{className:"dsh-ct-hub-item-name"},o),n===void 0?null:ie("span",{className:"dsh-ct-hub-item-id",title:n},n))),s,i===void 0?null:ie("p",{className:"dsh-ct-hub-item-desc"},i),l===void 0?null:ie("p",{className:"dsh-ct-hub-item-desc"},l),ie("div",{className:"dsh-ct-hub-item-actions"},...a))}function Nb(e){return ie(Ye.default.Fragment,null,ie("p",{className:"dsh-ct-hub-status",role:"status"},e("hubLoading")),ie("div",{className:"dsh-ct-hub-grid","aria-hidden":!0},[0,1,2,3,4,5].map(t=>ie("div",{key:t,className:"dsh-ct-hub-item dsh-ct-skeleton"},ie(Sd)))))}function Ib(e,t,r,o){let n=(0,Ye.useRef)(),[s,i]=(0,Ye.useState)({}),[l,a]=(0,Ye.useState)(null);(0,Ye.useEffect)(()=>{let f=n.current={remote:e};return()=>{f.dialog=null}},[e]),(0,Ye.useEffect)(()=>{let f=n.current,h={host:f,sessionId:r,request:t.request?.(r)};f.scope=h,a(f.dialog??null);let g=0;return f.reload=async()=>{let b=++g;i(m=>m.scope===h?{...m,loading:!0}:{scope:h,loading:!0});try{let m=await Nt(e,`${t.kind}sOverview`,h.request);if(b!==g)return;for(let w of t.collections)if(!dp(m?.[w],t.key))throw new Error(`Invalid ${w} list`);i({scope:h,overview:m,loading:!1}),o?.(m)}catch(m){b===g&&i(w=>({...w,error:No(m),loading:!1}))}},f.reload(),()=>{g++,f.scope=void 0,f.reload=void 0,f.dialog?.scope===h&&(f.dialog=null)}},[e,t,r,o]);let{scope:c}=s,p=c?.host,d=p&&p.remote===e&&c.sessionId===r,u=l&&l.host.remote===e&&(!l.scope||d&&l.scope===c)?l:null;return{...d?s:{scope:c,loading:!0},dialog:u,setPopup:a}}function ta({spec:e,remote:t,t:r,startSession:o,sessionId:n,toasts:s,onOverview:i,search:l}){let{scope:a,loading:c,overview:p,error:d,dialog:u,setPopup:f}=Ib(t,e,n,i),h=a?.host,g=Qs(),{toasts:b,push:m,dismiss:w}=s??g,[E,T]=(0,Ye.useState)(l?.query??""),v=P=>{l&&(l.query=P),T(P)},C=(0,Ye.useRef)(null),N=(P,V)=>r(e.prefix+P,V),M=()=>{v(""),C.current?.focus?.()};function _(P){h.dialog=P,f(P)}function S(){h.dialog?.token===u.token&&!h.dialog.busy&&_(null)}async function I(P,V,Y,W){if(!a||h.scope!==a||h.dialog?.busy||h.remote!==t||P==="create"&&e.disableCreate(p))return;let te={};if(P==="create")return _({host:h,mode:P,token:te,fields:e.create(p)});let H={host:h,scope:a,mode:P,key:V,token:te,loading:P!=="remove"};if(_(H),!!H.loading)try{let j=e.readRequest?.(p,V,Y)??{[e.key]:V,...a.request,...W?{project:W}:{}},$=await Nt(t,`${e.kind}sRead`,j);if(h.dialog!==H)return;if($?.[e.key]!==V||Y&&$.kind!==Y)throw new Error(`Unexpected ${e.kind} details`);let Z=P==="edit"?{fields:e.edit($)}:{value:$};_({...H,loading:!1,...Z})}catch(j){if(h.dialog!==H)return;P==="detail"?_({...H,loading:!1,error:No(j)}):(_(null),m("error",`${N("LoadFailed")}: ${No(j)}`))}}let D=P=>ke("add",N("New"),{onClick:()=>I("create"),disabled:e.disableCreate(p),className:P?"dsh-mr-btn dsh-mr-btn-primary":"dsh-mr-btn"}),q=(0,Ye.useMemo)(()=>{if(!p)return null;let P=E.trim().toLowerCase(),V=(...Y)=>!P||Y.some(W=>typeof W=="string"&&W.toLowerCase().includes(P));return e.list({host:h,overview:p,t:r,matches:V,open:I,add:D(!1),startSession:o,push:m})},[e,p,r,E,a,o,m]);async function F(){let P=h.dialog;if(!h.reload||P?.token!==u.token||P.loading||P.busy)return;let V=P.mode==="remove",Y={...P,busy:!0,errors:{},hostError:void 0};_(Y);try{let W=V?await Nt(t,`${e.kind}sRemove`,{[e.key]:u.key}):await Nt(t,`${e.kind}sSave`,{[e.kind]:P.fields});if(!h.reload)return;h.dialog===Y&&_(null),!V&&e.saved?e.saved(W,r,m):m("ok",N(V?"Removed":"Saved")),h.reload()}catch(W){if(!h.reload)return;if(V)h.dialog===Y&&_(u),m("error",`${N("RemoveFailed")}: ${No(W)}`);else if(h.dialog===Y){let te=W?.details?.errors,H=te&&typeof te=="object"?{errors:te}:{hostError:e.failure?.(W,r)??No(W)};_({...Y,busy:!1,...H})}}}function L(){let{mode:P,key:V,value:Y,busy:W=!1,fields:te}=u,H={closeLabel:r("hubCloseDialog"),onClose:S},j=`dsh-ct-hub-${e.kind}`;if(P==="remove"){let A=e.removeName?.(p,V)??V;return ie(_u,{title:N("RemoveTitle",{name:A}),titleId:`${j}-remove-title`,message:N("RemoveMessage",{name:A}),confirmLabel:N("RemoveConfirm"),cancelLabel:N("Cancel"),closeLabel:H.closeLabel,busy:W,onCancel:S,onConfirm:F})}if(P==="detail"){let{title:A,content:x,body:y}=Y===void 0?{title:V}:e.detail(Y,V,p,r);return ie(At,{...H,title:A,titleId:`${j}-detail-title`,footer:ie(Ye.default.Fragment,null,typeof x=="string"&&x?ie(Zp,{text:x,label:r("hubCopy"),copiedLabel:r("hubCopied"),className:"dsh-mr-btn dsh-ct-dialog-foot-start",onError:()=>m("error",r("hubCopyFailed"))}):null,fl(N("Close"),S))},u.loading?ml(r("hubLoading")):null,u.error===void 0?null:ie(_e,{kind:"error"},`${r(e.readError)}: ${u.error}`),y)}let $=(A,x)=>{let y=h.dialog;y?.token!==u.token||y.busy||_({...y,fields:{...y.fields,[A]:x}})};function Z(A,x,{tag:y="input",hint:k,disabled:O,options:U,suffix:G=A}={}){let ee=`${j}-${G}`,pe=e.limits[A],Ne=typeof te[A]=="string"?te[A].length:0,$e=u.errors?.[A],ge=typeof $e=="string"?`${ee}-error`:void 0,bt=ge&&e.errors[`${A}.${$e}`];return ie("div",{className:"dsh-ct-hub-field"},ie("div",{className:"dsh-ct-hub-field-head"},ie("label",{htmlFor:ee},x),pe===void 0?null:ie("span",{className:`dsh-ct-hub-count${Ne>pe?" dsh-ct-hub-count-over":""}`},`${Ne} / ${pe}`)),ie(y,{id:ee,type:y==="input"?"text":void 0,value:te[A],disabled:W||O,"aria-invalid":ge&&!0,"aria-describedby":ge,onChange:Mt=>$(A,Mt.target.value)},U),k===void 0?null:ie("p",{className:"dsh-ct-hub-field-hint"},k),ge?ie("p",{id:ge,className:"dsh-ct-hub-field-error",role:"alert"},bt?r(bt):$e):null)}return ie(At,{...H,title:N(P==="create"?"New":"Edit"),titleId:`${j}-form-title`,busy:W,footer:u.loading?void 0:ie(Ye.default.Fragment,null,fl(N("Cancel"),S,"",W),fl(N(W?"Saving":"Save"),F," dsh-mr-btn-primary",W))},u.loading?ml(r("hubLoading")):ie(Ye.default.Fragment,null,e.form({t:r,field:Z,mode:P,overview:p,fields:te,update:$,busy:W}),u.hostError===void 0?null:ie(_e,{kind:"error"},u.hostError)))}return ie("div",{className:"dsh-ct-hub-tab"},ie("div",{className:"dsh-ct-hub-toolbar"},ie("input",{ref:C,className:"dsh-ct-hub-search",type:"search",value:E,placeholder:N("Search"),"aria-label":N("Search"),onChange:P=>v(P.target.value)}),E===""?null:Ar("clear",r("hubSearchClear"),M),D(!0),ke(c?"busy":"refresh",r(c?"hubRefreshing":"hubRefresh"),{onClick:()=>h.reload?.(),disabled:c})),e.notice?.(p,r),d===void 0?null:ie(_e,{kind:"error"},`${N("LoadFailed")}: ${d}`),p===void 0&&c?Nb(r):q,u&&L(),s===void 0?ie(ea,{toasts:b,onDismiss:w,closeLabel:r("hubCloseToast")}):null)}var je=Mo.default.createElement;var Gp={registered:"hubExpertsStatusRegistered",broken:"hubExpertsStatusBroken",unregistered:"hubExpertsStatusUnregistered",pending:"hubExpertsStatusPending"},Kp={standard:"Standard",ptc:"Ptc",minimal:"Minimal",cordis:"Cordis"};function ra(e,t){let r=e.name===void 0&&Object.hasOwn(Kp,e.id)&&Kp[e.id];return r?{name:t(`hubPreset${r}Name`),description:t(`hubPreset${r}Description`)}:{name:e.name??e.id??"",description:e.description}}function Vp(e,t){return je("span",{className:`dsh-ct-hub-badge${e==="registered"?"":e==="pending"?" dsh-ct-hub-badge-warn":" dsh-ct-hub-badge-error"}`},t(Gp[e]??"hubExpertsStatusPending"))}function Ob({host:e,overview:t,t:r,matches:o,open:n,add:s,startSession:i,push:l}){async function a(f){if(typeof i!="function")return l("error",r("hubExpertsStartFailed"));try{await i(f)}catch(h){l("error",`${r("hubExpertsStartFailed")}: ${String(h?.message??h)}`)}}let c=(f,h)=>ke("use",r("hubExpertsUse"),{onClick:()=>a(f),disabled:h,className:"dsh-mr-btn dsh-ct-hub-btn-use dsh-ct-hub-btn-sm"}),p=(f,h)=>Ar("info",r("hubExpertsDetail"),()=>n("detail",f,h)),d=[],u=[];for(let f of t.experts){if(!o(f.id,f.name,f.description))continue;let h=je("div",{className:"dsh-ct-hub-badges"},je("span",{className:"dsh-ct-hub-badge"},`${r("hubExpertsBase")}: ${f.base}`),Vp(f.status,r));d.push(Oo({key:f.id,Icon:zp,kind:"expert",name:f.name,subtitle:f.presetId,badges:h,description:f.description,detail:f.detail},c(f.presetId,f.status!=="registered"),p(f.id,"expert"),Ar("edit",r("hubExpertsEdit"),()=>n("edit",f.id,"expert")),Ar("remove",r("hubExpertsRemove"),()=>n("remove",f.id))))}for(let f of t.presets){let{name:h,description:g}=ra(f,r);if(!o(f.id,h,g))continue;let b=je("div",{className:"dsh-ct-hub-badges"},f.isDefault?je("span",{className:"dsh-ct-hub-badge"},r("hubExpertsDefault")):null,f.broken===void 0?null:je("span",{className:"dsh-ct-hub-badge dsh-ct-hub-badge-error"},r("hubExpertsBroken")));u.push(Oo({key:f.id,Icon:Wp,name:h,subtitle:f.id,badges:b,description:g,detail:f.broken},c(f.id,f.broken!==void 0),p(f.id,"preset")))}return je(Mo.default.Fragment,null,t.available?null:je(_e,{kind:"warn"},r("hubExpertsUnavailable")),Io(r("hubExpertsMine"),d,r(t.experts.length?"hubExpertsNoMatch":"hubExpertsEmptyMine"),t.experts.length?null:s,je(jp,{host:e,overview:t,t:r,push:l})),Io(r("hubExpertsHost"),u,r(t.presets.length?"hubExpertsNoMatch":"hubExpertsEmptyHost")))}function Mb(e,t,r,o){let n=e.kind==="preset",s=n?ra(e,o):e,i=n?e.content:e.prompt,l=n?void 0:r?.presets?.find(p=>p.id===e.base),a=typeof e.prompt=="string"?e.prompt.length:e.promptLength??0,c=je(Mo.default.Fragment,null,je("p",{className:"dsh-ct-hub-item-id"},n?e.id:e.presetId),e.kind==="expert"?je("div",{className:"dsh-ct-hub-badges"},je("span",{className:"dsh-ct-hub-badge"},`${o("hubExpertsBase")}: ${l?ra(l,o).name:e.base}`),Vp(e.status,o),je("span",{className:"dsh-ct-hub-badge"},o(a===1?"hubExpertsPromptLengthOne":"hubExpertsPromptLength",{count:a}))):null,s.description===void 0?null:je("p",{className:"dsh-ct-hub-item-desc dsh-ct-hub-detail-desc"},s.description),e.broken===void 0?null:je(_e,{kind:"error"},e.broken),je("pre",{className:"dsh-ct-hub-code"},i||o("hubExpertsNoContent")));return{title:s.name??t,content:i,body:c}}function Lb({t:e,field:t,mode:r,overview:o}){let n=[je("option",{key:"",value:""},""),...(o?.presets??[]).map(s=>je("option",{key:s.id,value:s.id},`${ra(s,e).name}（${s.id}）`))];return je(Mo.default.Fragment,null,t("id",e("hubExpertsFieldId"),{disabled:r==="edit",hint:e("hubExpertsFieldIdHint")}),t("name",e("hubExpertsFieldName")),t("description",e("hubExpertsFieldDescription")),t("base",e("hubExpertsFieldBase"),{tag:"select",options:n}),t("prompt",e("hubExpertsPrompt"),{tag:"textarea",hint:e("hubExpertsPromptHint")}))}var _b={kind:"expert",key:"id",prefix:"hubExperts",readError:"hubExpertsLoadFailed",list:Ob,detail:Mb,form:Lb,limits:ul,collections:["experts","presets"],disableCreate:e=>e?.available!==!0,readRequest(e,t,r){return(r==="expert"?e.presets:e.experts).some(n=>n.id===t)?{id:t,kind:r}:{id:t}},create({presets:e,defaultId:t}){return{id:"",name:"",description:"",base:(e.find(o=>o.id===t)??e[0])?.id??"",prompt:""}},saved(e,t,r){let o=e?.expert?.status;if(o==="registered")return r("ok",t("hubExpertsSaved"));r(o==="unregistered"||o==="broken"?"error":"ok",t("hubExpertsSavedStatus",{status:t(Gp[o]??"hubExpertsStatusPending")}))},edit:e=>({id:e.id,name:e.name??"",description:e.description??"",base:e.base??"",prompt:e.prompt??""}),removeName:(e,t)=>e?.experts.find(r=>r.id===t)?.name,failure:(e,t)=>String(e?.code??"").endsWith("expert-base-unknown")?t("hubExpertErrorBaseUnknown"):void 0,errors:{"id.required":"hubExpertErrorIdRequired","id.pattern":"hubExpertErrorIdPattern","name.required":"hubExpertErrorNameRequired","name.too-long":"hubExpertErrorNameTooLong","description.too-long":"hubExpertErrorDescriptionTooLong","base.required":"hubExpertErrorBaseRequired","prompt.required":"hubExpertErrorPromptRequired","prompt.too-long":"hubExpertErrorPromptTooLong"}};function Yp({remote:e,t,startSession:r,toasts:o,onOverview:n,search:s}){return je(ta,{spec:_b,remote:e,t,startSession:r,toasts:o,onOverview:n,search:s})}var Mn=ue(require("react"),1);var Ce=Mn.default.createElement;function Xp(e,t){return Ce("div",{className:"dsh-ct-hub-badges"},e.managed?Ce("span",{className:"dsh-ct-hub-badge"},t("hubSkillManaged")):null,e.pendingDiscovery===!0?Ce("span",{className:"dsh-ct-hub-badge dsh-ct-hub-badge-warn"},t("hubSkillPendingDiscovery")):null,e.modelInvocable===!1?Ce("span",{className:"dsh-ct-hub-badge"},t("hubSkillUserOnly")):null)}var gl=e=>e?.manifestWarning!==void 0||void 0;function Db(e,t){return Ce(Mn.default.Fragment,null,Ce("p",{className:"dsh-ct-hub-status"},t(e?.sessionScoped===!0?"hubSkillsScopeSession":"hubSkillsScopeRegistry")),e?.warning==="session-catalog-failed"?Ce(_e,{kind:"warn"},t("hubSkillsSessionFallback")):null,e?.projectsIncomplete?Ce(_e,{kind:"warn"},t("hubSkillProjectsIncomplete")):null,gl(e)?Ce(_e,{kind:"warn"},t("hubSkillManifestWarning")):null)}function Pb({overview:e,t,matches:r,open:o,add:n}){let[s,i]=Mn.default.useState("All"),l=Ce("div",{className:"dsh-ct-hub-transfer",role:"group","aria-label":t("hubSkillScope"),onKeyDown:d=>{d.key==="Escape"&&i("All")}},["All","Global","Project"].map(d=>Ce("button",{type:"button",key:d,"aria-pressed":s===d,className:`dsh-mr-btn${s===d?" dsh-mr-btn-primary":""}`,onClick:()=>i(d)},t(`hubSkillScope${d}`)))),a=[],c=e.skills.filter(d=>s==="All"||s==="Project"==!!d.project);for(let d of c)r(d.name,d.description,d.whenToUse)&&a.push(Oo({key:JSON.stringify([d.name,d.project]),Icon:qp,kind:"skill",name:d.name,subtitle:d.path,badges:Xp(d,t),description:d.description},Ar("info",t("hubSkillDetail"),()=>o("detail",d.name,void 0,d.project)),d.managed?Ar("remove",t("hubSkillRemove"),()=>o("remove",d.name),gl(e)):null));let p=c.length?"hubSkillNoMatch":s==="All"?"hubSkillsEmpty":`hubSkill${s}Empty`;return Io(t("hubSkillsCatalog"),a,t(p),p==="hubSkillsEmpty"?n:null,l)}function $b(e,t,r,o){let n=i=>Ce("p",{className:"dsh-ct-hub-item-desc dsh-ct-hub-detail-desc"},i),s=Ce(Mn.default.Fragment,null,e.path===void 0?null:Ce("p",{className:"dsh-ct-hub-item-id"},e.path),e.managed===!0||e.pendingDiscovery===!0||e.modelInvocable===!1?Xp(e,o):null,e.description===void 0||e.description===""?null:n(e.description),e.whenToUse===void 0||e.whenToUse===""?null:Ce("div",{className:"dsh-ct-hub-detail-note"},Ce("span",{className:"dsh-ct-hub-detail-label"},o("hubSkillWhenToUseLabel")),n(e.whenToUse)),e.truncated?Ce(_e,{kind:"warn"},o("hubSkillTruncated")):null,e.content===void 0?Ce("p",{className:"dsh-ct-hub-status"},o("hubSkillNoFile")):Ce("pre",{className:"dsh-ct-hub-code"},e.content));return{title:e.name??t,content:e.content,body:s}}function Fb({t:e,field:t,fields:r,update:o,busy:n}){let s=(i,l)=>Ce("label",null,Ce("input",{type:"checkbox",checked:r[i],disabled:n||void 0,onChange:a=>o(i,a.target.checked)}),e(l));return Ce(Mn.default.Fragment,null,t("name",e("hubSkillFieldName"),{hint:e("hubSkillFieldNameHint")}),t("description",e("hubSkillFieldDescription"),{hint:e("hubSkillFieldDescriptionHint")}),t("whenToUse",e("hubSkillFieldWhenToUse"),{suffix:"when-to-use"}),t("body",e("hubSkillFieldBody"),{tag:"textarea",hint:e("hubSkillFieldBodyHint")}),Ce("div",{className:"dsh-ct-hub-checks"},s("userInvocable","hubSkillUserInvocable"),s("modelInvocable","hubSkillModelInvocable")))}var Bb={kind:"skill",key:"name",prefix:"hubSkill",readError:"hubSkillReadFailed",list:e=>Ce(Pb,e),notice:Db,detail:$b,form:Fb,limits:Hp,collections:["skills"],request:e=>e?{sessionId:e}:{},disableCreate:gl,create:()=>({name:"",description:"",whenToUse:"",body:"",userInvocable:!0,modelInvocable:!0}),errors:{"name.required":"hubSkillErrorNameRequired","name.pattern":"hubSkillErrorNamePattern","description.required":"hubSkillErrorDescriptionRequired","description.too-long":"hubSkillErrorDescriptionTooLong","whenToUse.too-long":"hubSkillErrorWhenToUseTooLong","body.required":"hubSkillErrorBodyRequired","body.too-long":"hubSkillErrorBodyTooLong"}};function Jp({remote:e,t,sessionId:r,toasts:o,search:n}){return Ce(ta,{spec:Bb,remote:e,t,sessionId:typeof r=="string"?r:void 0,toasts:o,search:n})}var Qp=`
.dsh-ct-hub{min-width:0;color:var(--dsw-alias-label-primary,CanvasText)}
.dsh-ct-hub-summary{margin:0 0 12px;color:var(--dsw-alias-label-secondary,GrayText);font-size:13px;line-height:20px}
.dsh-ct-hub-tab{display:flex;flex-direction:column;gap:16px;container-type:inline-size;overflow-wrap:anywhere}
.dsh-ct-hub-status{margin:0;color:var(--dsw-alias-label-secondary,GrayText);font-size:13px;line-height:20px}

/* ---------- Toolbar ---------- */
.dsh-ct-hub-toolbar{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:6px;flex:none;margin:0 0 -6px;padding:6px 2px 8px;background:var(--dsw-alias-bg-layer-1,Canvas)}
.dsh-ct-hub-toolbar{flex-wrap:wrap;justify-content:flex-end}
.dsh-ct-hub-toolbar .dsh-ct-hub-search{flex:1 1 142px}
.dsh-ct-hub-toolbar input::-webkit-search-cancel-button{display:none}
.dsh-ct-hub-item-actions [data-ct-icon=info]:first-child{margin-inline-end:auto}
@container (max-width:272px){
  .dsh-ct-hub-toolbar .dsh-ct-hub-search{flex-basis:100%}
  .dsh-ct-hub-toolbar .dsh-ct-hub-btn-sm{margin-inline-end:auto}
}

/* ---------- Sections and cards ---------- */
.dsh-ct-hub-section{display:flex;flex-direction:column;gap:8px}
.dsh-ct-hub-section-head{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}
.dsh-ct-hub-transfer{margin-inline-start:auto;display:flex;gap:6px;flex-wrap:wrap}
.dsh-ct-hub-transfer .dsh-mr-btn{font-size:12px;padding:4px 9px}
.dsh-ct-hub-preview{overflow-wrap:anywhere;max-height:35vh;overflow:auto;padding-inline-start:22px}
.dsh-ct-hub-preview summary{cursor:pointer}
.dsh-ct-hub-section-title{margin:0;font-size:14px;line-height:20px;font-weight:600}
.dsh-ct-hub-section-count{color:var(--dsw-alias-label-tertiary,GrayText);font:500 12px/18px var(--dsw-font-mono,monospace)}
.dsh-ct-hub-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));gap:12px}
.dsh-ct-hub-item{display:flex;flex-direction:column;gap:9px;min-width:0;padding:16px 16px 10px;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:12px;background:var(--dsw-alias-bg-layer-1,Canvas)}
.dsh-ct-hub-item-head{display:flex;align-items:flex-start;gap:10px;min-width:0}
.dsh-ct-hub-avatar{flex:none;display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:10px;background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas)));color:var(--dsw-alias-label-secondary,GrayText)}
.dsh-ct-hub-avatar svg{width:20px;height:20px}
.dsh-ct-hub-avatar-expert{background:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 12%,transparent);color:var(--dsw-alias-link,#2563eb)}
.dsh-ct-hub-avatar-skill{background:color-mix(in srgb,var(--dsw-alias-state-success-primary,#16a34a) 14%,transparent);color:color-mix(in srgb,var(--dsw-alias-state-success-primary,#16a34a) 80%,var(--dsw-alias-label-primary,CanvasText))}
.dsh-ct-hub-item-text{display:flex;flex-direction:column;gap:2px;min-width:0}
.dsh-ct-hub-item-name{margin:0;font-size:14px;line-height:20px;font-weight:600;overflow-wrap:anywhere}
.dsh-ct-hub-item-id{color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px;overflow-wrap:anywhere}
.dsh-ct-hub-avatar-skill+.dsh-ct-hub-item-text .dsh-ct-hub-item-id{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dsh-ct-hub-badges{display:flex;flex-wrap:wrap;gap:6px;overflow-wrap:anywhere}
.dsh-ct-hub-badges:empty{display:none}
.dsh-ct-hub-badge{padding:1px 7px;border-radius:5px;background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas)));color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px}
.dsh-ct-hub-badge-warn{color:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 78%,var(--dsw-alias-label-primary,#111827))}
.dsh-ct-hub-badge-error{color:var(--dsw-alias-state-error-primary,#dc2626)}
.dsh-ct-hub-item-desc{margin:0;color:var(--dsw-alias-label-secondary,GrayText);font-size:13px;line-height:20px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
.dsh-ct-hub-item-actions{display:flex;align-items:center;gap:4px;flex-wrap:wrap;margin-top:auto;padding-top:6px;border-top:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent))}
.dsh-ct-hub-btn-use{margin-inline-end:auto;color:var(--dsw-alias-link,#2563eb);border-color:transparent;background:color-mix(in srgb,currentColor 9%,transparent)}
.dsh-ct-hub-empty{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px;border:1px dashed var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:12px}

/* ---------- Dialog content and form fields ---------- */
/* The dialog body scrolls, so a document shown in it is never cut off. */
.dsh-ct-hub-code{margin:0;padding:10px;border-radius:8px;background:var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas));color:var(--dsw-alias-label-secondary,GrayText);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;line-height:18px;white-space:pre-wrap;overflow-wrap:anywhere}
.dsh-ct-hub-detail-desc{display:block;-webkit-line-clamp:unset;overflow:visible}
.dsh-ct-hub-detail-note{display:flex;flex-direction:column;gap:2px}
.dsh-ct-hub-detail-label{color:var(--dsw-alias-label-tertiary,GrayText);font-size:11px;line-height:16px}
.dsh-ct-hub-field{display:flex;flex-direction:column;gap:4px;overflow-wrap:anywhere}
.dsh-ct-hub-field label{color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px}
.dsh-ct-hub-field-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.dsh-ct-hub-count{color:var(--dsw-alias-label-tertiary,GrayText);font-size:11px;line-height:16px;font-variant-numeric:tabular-nums}
.dsh-ct-hub-count-over{color:var(--dsw-alias-state-error-primary,#dc2626)}
.dsh-ct-hub-field input,.dsh-ct-hub-field select,.dsh-ct-hub-field textarea{box-sizing:border-box;width:100%;padding:6px 9px;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:8px;background:var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas));color:var(--dsw-alias-label-primary,CanvasText);font:inherit;font-size:13px;line-height:20px}
.dsh-ct-hub-field textarea{min-height:120px;resize:vertical}
.dsh-ct-hub-field input:focus,.dsh-ct-hub-field select:focus,.dsh-ct-hub-field textarea:focus{outline:none;border-color:var(--dsw-alias-link,#2563eb);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-link,#2563eb) 18%,transparent)}
.dsh-ct-hub-field input:disabled{opacity:.6;cursor:default}
.dsh-ct-hub-field-hint{margin:0;color:var(--dsw-alias-label-tertiary,GrayText);font-size:12px;line-height:18px}
.dsh-ct-hub-field-error{margin:0;color:var(--dsw-alias-state-error-primary,#dc2626);font-size:12px;line-height:18px}
.dsh-ct-hub-checks{display:flex;flex-wrap:wrap;gap:16px;color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:20px}
.dsh-ct-hub-checks label{display:inline-flex;align-items:center;gap:6px;cursor:pointer}
`;var eh="chat-toolbox",Kr=jt.default.createElement,Hb=[{tab:"experts",label:"hubTabExperts",order:1e3},{tab:"skills",label:"hubTabSkills",order:1001}],jb=()=>()=>{},th=()=>{};function Ub(e){let[t,r]=(0,jt.useState)(),[o,n]=(0,jt.useState)(),s=(0,jt.useCallback)(({available:i,presetCount:l})=>{Number.isInteger(l)&&n({available:i,count:l})},[]);return(0,jt.useEffect)(()=>{let i=!1;return Nt(e,"hubStatus").then(l=>{i||r(l)}).catch(()=>{}),()=>{i=!0}},[e]),{onOverview:s,status:t&&{skills:t.skills,experts:o??t.experts}}}function rh(e){let t=cp(e.remote);return Kr(zb,{...e,key:`${t}:${e.tab}`})}function zb({remote:e,t,startSession:r,sessionId:o,selection:n,tab:s="experts",search:i}){let l=(0,jt.useCallback)(b=>n.subscribe(b),[n]),a=s==="skills"&&typeof n?.subscribe=="function"&&typeof n.getSnapshot=="function",c=jt.default.useSyncExternalStore(a?l:jb,a?()=>n.getSnapshot()?.sessionId:th,th),p=o??c,{onOverview:d,status:u}=Ub(e),f=Qs(),h=u?.experts?.count??0,g=s==="experts"?u?.experts?.available&&t(h===1?"hubExpertsSummaryOne":"hubExpertsSummary",{count:h}):(u?.skills?.registry||u?.skills?.sessionCatalog)&&t("hubSkillsSummary");return Kr("div",{className:"dsh-ct-hub"},Kr("style",null,hn,Qp,yn,Bp),g&&Kr("p",{className:"dsh-ct-hub-summary"},g),s==="experts"?Kr(Yp,{remote:e,t,startSession:r,toasts:f,onOverview:d,search:i}):Kr(Jp,{remote:e,t,sessionId:p,toasts:f,search:i}),Kr(ea,{toasts:f.toasts,onDismiss:f.dismiss,closeLabel:t("hubCloseToast")}))}function bl(e,t){let r=e.locale.bind(eh),o=typeof e.uiWorkspace?.startSession=="function"?i=>e.uiWorkspace.startSession(void 0,{agentPreset:i}):void 0,n=e.uiWorkspace?.selection,s=[];for(let{tab:i,label:l,order:a}of Hb){let c={query:""};try{s.push(e.slots.inject("plugins.tab",()=>e.slots.register({name:"plugins.tab",id:`chat-toolbox-${i}`,order:a,locale:eh,label:()=>r(l),inject:()=>({remote:t,startSession:o,selection:n,tab:i,search:c})},rh)))}catch{console.warn(`chat-toolbox: plugins.tab unavailable for ${i}`)}}return()=>{for(let i of[...s].reverse())try{typeof i=="function"&&i()}catch{}}}function nh(e){let t=new Map,r=!1;return{set:(s,i,l)=>{if(r||t.get(s)?.key===i)return;let a=t.get(s),c={key:i};t.set(s,c),c.ready=(async()=>{a&&(await a.ready,await a.fiber?.dispose()),!(r||!i||t.get(s)!==c)&&(c.fiber=e.inject(["slots"],p=>l(p)),await c.fiber)})().catch(()=>console.warn("chat-toolbox: unavailable client surface",s))},dispose:async()=>{r=!0,await Promise.allSettled([...t.values()].map(async s=>{await s.ready,await s.fiber?.dispose()})),t.clear()}}}var Gr="cubic-bezier(0.16, 1, 0.3, 1)",na=`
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
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary,GrayText));
  white-space: nowrap;
}

.dsh-mr-source {
  max-width: 100%;
  overflow-wrap: anywhere;
  color: var(--dsw-alias-label-secondary, GrayText);
  font-size: var(--dsh-content-font-size-secondary, 13px);
}

.dsh-mr-actions {
  opacity: 0.55;
  transition: opacity 80ms ease;
}

.dsh-mr-user-row:is(:hover, :focus-within) .dsh-mr-actions,
.dsh-mr-actions[data-busy='true'] {
  opacity: 1;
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
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary,GrayText));
  cursor: pointer;
  transition: background-color 100ms ease, color 100ms ease, opacity 100ms ease, transform 120ms ${Gr};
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
    background: var(--dsw-alias-interactive-bg-hover, color-mix(in srgb, var(--dsw-alias-label-primary,CanvasText) 7%, transparent));
    color: var(--dsw-alias-label-secondary,GrayText);
  }
}

.dsh-mr-action:focus-visible {
  outline: var(--dsw-focus-ring-width, 1.5px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary,Highlight)));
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
  color: var(--dsw-alias-label-secondary,GrayText);
  cursor: pointer;
  transition: background-color 100ms ease, color 100ms ease, opacity 100ms ease, transform 120ms ${Gr};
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
    background: var(--dsw-alias-interactive-bg-hover, color-mix(in srgb, var(--dsw-alias-label-primary,CanvasText) 7%, transparent));
    color: var(--dsw-alias-label-primary,CanvasText);
  }
}

.dsh-mr-header-btn:focus-visible {
  outline: var(--dsw-focus-ring-width, 1.5px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary,Highlight)));
  outline-offset: 2px;
}

.dsh-mr-header-btn[aria-disabled='true'] {
  opacity: 0.45;
  cursor: default;
}

${yn}

.dsh-mr-versions {
  --mr-accent: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, Highlight));
  --mr-line: var(--dsw-alias-border-l2, color-mix(in srgb, currentColor 14%, transparent));
  --mr-muted: var(--dsw-alias-label-secondary, GrayText);
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
  gap: 16px;
  color: var(--dsw-alias-label-primary, CanvasText);
  font-size: var(--dsh-content-font-size-secondary, 13px);
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.dsh-mr-versions-list {
  margin: 0;
  padding: 2px;
  max-height: min(46vh, 420px);
  overflow: auto;
  overscroll-behavior: contain;
  list-style: none;
  border-radius: var(--dsw-radius-sm, 8px);
}

.dsh-mr-versions-list:focus-visible {
  outline: 2px solid var(--dsw-focus-ring-color, var(--mr-accent));
  outline-offset: -2px;
}

.dsh-mr-versions-list li {
  position: relative;
  padding: 8px 8px 8px 24px;
  border-radius: var(--dsw-radius-sm, 8px);
  color: var(--mr-muted);
  font-size: 12px;
  cursor: pointer;
}

.dsh-mr-versions-list li::before,
.dsh-mr-versions-list li::after {
  content: '';
  position: absolute;
  left: 11px;
  top: 0;
  bottom: 0;
  width: 1px;
  background: var(--mr-line);
}

.dsh-mr-versions-list li:first-child::before { top: 17px; }
.dsh-mr-versions-list li:last-child::before { bottom: calc(100% - 17px); }
.dsh-mr-versions-list li::after {
  top: 13px;
  left: 7px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  border: 1px solid currentColor;
  background: var(--dsw-alias-bg-layer-1, Canvas);
}
.dsh-mr-versions-list li[aria-current='true']::after { background: var(--mr-accent); }
.dsh-mr-versions-list li[aria-selected='true']::after { border-color: var(--mr-accent); }
.dsh-mr-versions-list[aria-disabled='true'] li { cursor: default; }
.dsh-mr-versions-list:not([aria-disabled='true']) li:hover {
  background: var(--dsw-alias-interactive-bg-hover, color-mix(in srgb, currentColor 7%, transparent));
}
.dsh-mr-versions-list li[aria-selected='true'] {
  background: color-mix(in srgb, var(--mr-accent) 12%, transparent);
}
.dsh-mr-versions-name {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--dsh-content-font-size-secondary, 13px);
  color: var(--dsw-alias-label-primary, CanvasText);
  font-weight: 500;
}
.dsh-mr-versions-meta { display: flex; flex-wrap: wrap; gap: 0 8px; }
.dsh-mr-versions strong { color: var(--mr-accent); font-weight: 500; }
.dsh-mr-versions-compare { padding: 6px 0; }
.dsh-mr-versions-compare h4 { font-size: inherit; margin: 0 0 4px; }
.dsh-mr-versions-compare section + section { border-top: 1px solid var(--mr-line); padding-top: 10px; }
.dsh-mr-versions-compare span { color: var(--mr-muted); font-size: 12px; }
.dsh-mr-versions-compare p { white-space: pre-wrap; margin: 6px 0 10px; }
@media (max-width: 560px) {
  .dsh-mr-versions { grid-template-columns: minmax(0, 1fr); gap: 8px; }
  .dsh-mr-versions-list { max-height: 25vh; }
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
  border: 0.5px solid var(--dsw-alias-border-l1,color-mix(in srgb,CanvasText 8%,transparent));
  border-radius: var(--dsw-radius-md, 12px);
  background: var(--dsw-specific-menu, var(--dsw-alias-bg-layer-1,Canvas));
  backdrop-filter: var(--dsw-menu-backdrop-filter, none);
  box-shadow: var(--dsw-elevation-soft, 0 2px 10px color-mix(in srgb, var(--dsw-alias-label-primary,CanvasText) 8%, transparent));
  animation: dsh-mr-dock-in 180ms ${Gr};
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
  background: var(--dsw-alias-bg-layer-2, color-mix(in srgb, var(--dsw-alias-label-primary,CanvasText) 4%, transparent));
}

.dsh-mr-dock-row + .dsh-mr-dock-row {
  border-top: 0.5px solid var(--dsw-alias-border-l1,color-mix(in srgb,CanvasText 8%,transparent));
}

.dsh-mr-dock-badge {
  flex: none;
  padding: 1px 6px;
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-state-business-tertiary, color-mix(in srgb, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary,Highlight)) 14%, transparent));
  color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary,Highlight));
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
  color: var(--dsw-alias-label-primary,CanvasText);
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
  border: 0.5px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-specific-selector, var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas)));
  color: var(--dsw-alias-label-primary,CanvasText);
  font-size: 12px;
  font-weight: 500;
  line-height: 18px;
  cursor: pointer;
  transition: background-color 100ms ease, opacity 100ms ease, transform 120ms ${Gr};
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
    background: var(--dsw-alias-interactive-bg-hover-solid, color-mix(in srgb, var(--dsw-alias-label-primary,CanvasText) 8%, var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas))));
  }
}

.dsh-mr-dock-btn:focus-visible {
  outline: var(--dsw-focus-ring-width, 1.5px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary,Highlight)));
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
  border: 0.5px solid var(--dsw-alias-border-inverted, var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent)));
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-tooltip-bg, var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas)));
  color: var(--dsw-alias-tooltip-label, var(--dsw-alias-label-primary,CanvasText));
  font-size: 12px;
  line-height: 18px;
  pointer-events: none;
  box-shadow: var(--dsw-elevation-soft, 0 4px 14px color-mix(in srgb, var(--dsw-alias-label-primary,CanvasText) 12%, transparent));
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
  border: 1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));
  border-radius: var(--dsw-radius-md, 12px);
  background: var(--dsw-specific-input-major, var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas)));
  color: var(--dsw-alias-label-primary,CanvasText);
  font-size: 13px;
  line-height: 19px;
  box-shadow: var(--dsw-elevation-panel, 0 8px 24px color-mix(in srgb, var(--dsw-alias-label-primary,CanvasText) 14%, transparent));
  animation: dsh-mr-toast-in 200ms ${Gr};
  transition: opacity 150ms ease, transform 150ms ${Gr};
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
  background: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary,Highlight));
  transform-origin: left;
  animation: dsh-mr-toast-progress linear forwards;
}

.dsh-mr-toast[data-tone='warning'] .dsh-mr-toast-progress {
  background: var(--dsw-alias-state-warn-primary, var(--dsw-alias-state-business-primary,Highlight));
}

.dsh-mr-toast[data-tone='error'] .dsh-mr-toast-progress {
  background: var(--dsw-alias-state-error-primary, var(--dsw-alias-state-business-primary,Highlight));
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
  color: var(--dsw-alias-state-success-primary,SeaGreen);
}

.dsh-mr-toast[data-tone='warning'] .dsh-mr-toast-icon {
  color: var(--dsw-alias-state-warn-primary,DarkOrange);
}

.dsh-mr-toast[data-tone='error'] .dsh-mr-toast-icon {
  color: var(--dsw-alias-state-error-primary,Firebrick);
}

.dsh-mr-toast-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1 1 auto;
}

.dsh-mr-toast-title {
  color: var(--dsw-alias-label-primary,CanvasText);
  font-weight: 500;
  overflow-wrap: anywhere;
}

.dsh-mr-toast[data-tone='error'] .dsh-mr-toast-title {
  color: var(--dsw-alias-state-error-primary,Firebrick);
}

.dsh-mr-toast-sub {
  color: var(--dsw-alias-label-secondary,GrayText);
  font-size: 12px;
  line-height: 17px;
  overflow-wrap: anywhere;
}

.dsh-mr-toast-warn {
  color: var(--dsw-alias-state-warn-label, var(--dsw-alias-state-warn-primary,DarkOrange));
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
  border: 0.5px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-specific-selector, var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas)));
  color: var(--dsw-alias-label-primary,CanvasText);
  font-size: 12px;
  font-weight: 500;
  line-height: 18px;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 100ms ease, opacity 100ms ease, transform 120ms ${Gr};
}

.dsh-mr-toast-btn:active:not(:disabled) {
  transform: scale(0.96);
}

.dsh-mr-toast-btn[data-primary='true'] {
  border-color: transparent;
  background: var(--dsw-alias-button-primary-fill, var(--dsw-alias-brand-primary,Highlight));
  color: var(--dsw-alias-label-primary-inverted, var(--dsw-alias-bg-base,Canvas));
}

@media (hover: hover) {
  .dsh-mr-toast-btn:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover-solid, var(--dsw-alias-bg-layer-1,Canvas));
  }
  .dsh-mr-toast-btn[data-primary='true']:hover:not(:disabled) {
    background: var(--dsw-alias-button-primary-hover, var(--dsw-alias-brand-primary,Highlight));
  }
}

.dsh-mr-toast-btn:focus-visible {
  outline: var(--dsw-focus-ring-width, 1.5px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary,Highlight)));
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
  color: var(--dsw-alias-label-secondary,GrayText);
  cursor: pointer;
  transition: background-color 100ms ease, color 100ms ease;
}

@media (hover: hover) {
  .dsh-mr-toast-close:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover, color-mix(in srgb, var(--dsw-alias-label-primary,CanvasText) 7%, transparent));
    color: var(--dsw-alias-label-primary,CanvasText);
  }
}

.dsh-mr-toast-close:focus-visible {
  outline: var(--dsw-focus-ring-width, 1.5px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary,Highlight)));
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
`;var Xe=ue(require("react"),1);function oa(){return Xe.default.createElement("svg",{viewBox:"0 0 16 16",width:15,height:15,fill:"none","aria-hidden":!0},Xe.default.createElement("path",{d:"M6 4.2L2.8 7.4L6 10.6",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round",strokeLinejoin:"round"}),Xe.default.createElement("path",{d:"M3.2 7.4H9.6C11.7 7.4 13.4 9.1 13.4 11.2C13.4 12.1 13.1 12.9 12.6 13.5",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round"}))}function oh(){return Xe.default.createElement("svg",{viewBox:"0 0 16 16",width:15,height:15,fill:"none","aria-hidden":!0},Xe.default.createElement("rect",{x:5.2,y:5.2,width:8.2,height:8.2,rx:1.8,stroke:"currentColor",strokeWidth:1.4}),Xe.default.createElement("path",{d:"M10.8 5.2V3.8C10.8 2.9 10.1 2.2 9.2 2.2H3.8C2.9 2.2 2.2 2.9 2.2 3.8V9.2C2.2 10.1 2.9 10.8 3.8 10.8H5.2",stroke:"currentColor",strokeWidth:1.4,strokeLinecap:"round"}))}function sa(){return Xe.default.createElement("svg",{viewBox:"0 0 16 16",width:15,height:15,fill:"none","aria-hidden":!0},Xe.default.createElement("path",{d:"M3.2 8.4L6.4 11.6L12.8 4.8",stroke:"currentColor",strokeWidth:1.6,strokeLinecap:"round",strokeLinejoin:"round"}))}function sh(){return Xe.default.createElement("svg",{viewBox:"0 0 16 16",width:16,height:16,fill:"none","aria-hidden":!0},Xe.default.createElement("circle",{cx:8,cy:8,r:6.2,stroke:"currentColor",strokeWidth:1.5}),Xe.default.createElement("path",{d:"M8 4.8V8.4",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round"}),Xe.default.createElement("circle",{cx:8,cy:11,r:.85,fill:"currentColor"}))}function ah(){return Xe.default.createElement("svg",{viewBox:"0 0 16 16",width:14,height:14,fill:"none","aria-hidden":!0},Xe.default.createElement("path",{d:"M4.5 4.5L11.5 11.5M11.5 4.5L4.5 11.5",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round"}))}function aa(){return Xe.default.createElement("svg",{viewBox:"0 0 16 16",width:15,height:15,fill:"none","aria-hidden":!0},Xe.default.createElement("circle",{cx:8,cy:8,r:5.8,stroke:"currentColor",strokeWidth:1.7,strokeOpacity:.25}),Xe.default.createElement("path",{d:"M8 2.2A5.8 5.8 0 0 1 13.8 8",stroke:"currentColor",strokeWidth:1.7,strokeLinecap:"round"}))}var xl=`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%23000' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M13.6 7.9c0 2.4-2.5 4.3-5.6 4.3-.8 0-1.5-.1-2.2-.4L3 13.4l.6-2.1C2.5 10.3 2.4 9.1 2.4 7.9c0-2.4 2.5-4.3 5.6-4.3s5.6 1.9 5.6 4.3Z'/%3E%3C/svg%3E")`;var ia=ue(require("react"),1);var yl="sidebarPanel",Wb="chat-toolbox/panel-unpin",Ln="chat-toolbox.panel-unpin",_n="data-chat-toolbox-panel-menu",qb="data-chat-toolbox-panel-menu-styles",vl=`
[${_n}] {
  min-width: 0 !important;
}
`,Zb=10,wl="M9.96976 1.70572L13.1554 3.93629L10.9019 8.12317L11.5158 11.605L10.7192 12.7427L2.52767 7.00693L3.3243 5.86922L6.80612 5.25528L9.96976 1.70572Z",kl="M6.05285 9.47511C6.27284 9.16094 6.70586 9.08458 7.02003 9.30457C7.3342 9.52455 7.41055 9.95757 7.19057 10.2717L3.98587 14.4708L3.21223 13.9291L6.05285 9.47511Z";function Sl({size:e=16}){return ia.default.createElement("svg",{xmlns:"http://www.w3.org/2000/svg",viewBox:"0 0 16 16",width:e,height:e,fill:"none",strokeWidth:1,"aria-hidden":"true",focusable:"false"},ia.default.createElement("path",{d:wl,fill:"currentColor",stroke:"currentColor",strokeLinejoin:"round"}),ia.default.createElement("path",{d:kl,fill:"currentColor"}))}function El(e,t=Ln){return!e||typeof e.inject!="function"||typeof e.register!="function"?()=>{}:e.inject("contextMenu.icon",()=>e.register({name:"contextMenu.icon",key:t},Sl))}function Dn(e){let t=vt(e)?.closest("button[aria-label]");if(!t||typeof t.parentElement?.closest!="function")return null;let r=t.parentElement.closest("nav");if(!r||typeof r.closest!="function"||!r.closest(He))return null;let o=r.parentElement;if(!o||typeof o.hasAttribute!="function"||!o.hasAttribute(vo))return null;let n=t;for(;n.parentElement&&n.parentElement!==r;)n=n.parentElement;return n.parentElement===r?n:null}function Vr(e){if(!e||typeof e.querySelectorAll!="function")return null;let t=e.querySelectorAll("button");if(!t||t.length<2)return null;let r=t[t.length-1];return r===t[0]||typeof r.getAttribute=="function"&&r.getAttribute("aria-haspopup")?null:r}function la(e){let t=Dn(e);if(!t||!Vr(t))return null;let r=ca(t);return r===""?null:{label:r,nav:t.parentElement,row:t}}function ca(e){return e?.querySelector?.("button[aria-label]")?.getAttribute?.("aria-label")??""}function da(){return typeof document>"u"||!document.body||typeof document.body.querySelector!="function"?null:document.body.querySelector(ji)}function lh(e){if(typeof e!="string"||e==="")return null;let t=da();return t?ch(t,e):null}function ch(e,t){let r=e&&e.isConnected!==!1?e:typeof document>"u"?null:document;if(!r||typeof r.querySelectorAll!="function")return null;for(let o of r.querySelectorAll("button[aria-label]")){if(o.getAttribute?.("aria-label")!==t)continue;let n=Dn(o);if(n)return n}return null}function Kb(){if(typeof document>"u"||!document.head||typeof document.createElement!="function")return()=>{};let e=document.createElement("style");return e.setAttribute(qb,""),e.textContent=vl,document.head.appendChild(e),()=>{e.remove()}}function ih(e=_n){if(typeof document>"u"||!document.body||typeof document.body.querySelectorAll!="function")return!1;let t=!1;for(let r of document.body.querySelectorAll($s))typeof r.hasAttribute=="function"&&r.hasAttribute(e)||(r.setAttribute(e,""),t=!0);return t}function Gb(e=_n){if(!(typeof document>"u"||!document.body||typeof document.body.querySelectorAll!="function"))for(let t of document.body.querySelectorAll(`[${e}]`))typeof t.removeAttribute=="function"&&t.removeAttribute(e)}function Vb(e,t,r=_n){if(typeof document>"u"||typeof MutationObserver!="function"||!document.body)return()=>{};let o=e?.active;if(!o||typeof o.subscribe!="function"||typeof o.getSnapshot!="function")return()=>{};let n=null,s=()=>{ih(r),!n&&(n=new MutationObserver(a=>{a.some(p=>[...p.addedNodes??[]].some(d=>d?.nodeType===1&&(d.matches?.($s)===!0||d.querySelector?.($s)!=null)))&&ih(r)}),n.observe(document.body,{childList:!0,subtree:!0}))},i=()=>{n?.disconnect(),n=null,Gb(r)},l=o.subscribe(()=>{let a=o.getSnapshot();a!=null&&a.kind===t?s():i()});return()=>{l?.(),i()}}function Tl({contextMenus:e,t,kind:r=yl,id:o=Wb,order:n=Zb,iconKey:s=Ln}){if(!e||typeof e.register!="function"||typeof e.open!="function")return()=>{};if(typeof document>"u"||typeof document.addEventListener!="function")return()=>{};let i=typeof t=="function"?t:h=>h,l;try{l=e.register({id:o,target:r,order:n,resolve:h=>{let g=h?.row?.isConnected===!1?ch(h.nav,h.label):h?.row,b=Vr(g);return b?[{id:"unpin",label:i("panel.unpin"),icon:{key:s},run:()=>{b.click()}}]:[]}})}catch{return()=>{}}let a=(h,g,b)=>{h.preventDefault(),h.stopPropagation(),e.open({kind:r,value:g},b)},c=(h,g,b)=>{if(g||b)return{x:g,y:b};let m=h.row?.getBoundingClientRect?.();return{x:m?.left??0,y:m?.bottom??0}},p=h=>{if(!h||h.defaultPrevented||typeof h.button=="number"&&h.button!==2)return;let g=la(h.target);g&&a(h,g,c(g,h.clientX,h.clientY))},d=h=>{if(!h||h.defaultPrevented||h.repeat||h.ctrlKey||h.altKey||h.metaKey||!(h.key==="ContextMenu"||h.key==="F10"&&h.shiftKey))return;let g=la(h.target);g&&a(h,g,c(g,0,0))},u=Kb(),f=Vb(e,r);return document.addEventListener("contextmenu",p,!0),document.addEventListener("keydown",d,!0),()=>{document.removeEventListener("contextmenu",p,!0),document.removeEventListener("keydown",d,!0),f(),u();try{l()}catch{}}}var ua="panelPins",Cl=50,Yb=80,Xb=400,Jb=150,Qb=2e3;function Yr(e){if(!Array.isArray(e))return[];let t=new Set;for(let r of e)typeof r!="string"||r===""||t.add(r);return[...t]}function Rr(e){try{return Yr(e?.getSnapshot?.()?.value?.[ua])}catch{return[]}}async function Lo(e,t){let r=Yr(t);try{return await e?.mutate?.([{op:"set",path:[ua],value:r}])===!1?null:r}catch{return null}}function Al(e){if(typeof document>"u"||typeof document.addEventListener!="function")return()=>{};let t=Rr(e),r=!1,o=null,n=!1,s=null,i=null,l=null,a=null,c=null,p=Promise.resolve(),d=new Set,u=v=>{t=v,p=p.then(()=>Lo(e,v)).then(()=>{},()=>{})},f=v=>{typeof v!="string"||v===""||t.includes(v)||u([...t,v])},h=v=>{let C=vt(v?.target)?.closest("button[aria-label]");if(!C)return;let N=Dn(C);!N||Vr(N)!==C||f(ca(N))};document.addEventListener("click",h,!0);let g=typeof document.activeElement=="object"?document.activeElement:null,b=()=>{if(r||c||typeof MutationObserver!="function"||!document.body)return;let v,C,N;function M(){c.disconnect(),v=da(),C=v??document.body.querySelector(He)??document.body,c.observe(C,{childList:!0,subtree:!0,attributeFilter:["aria-label","data-sidebar-scrollport"]}),N=Bs(c,C,{childList:!0,attributeFilter:["data-sidebar-scrollport"]})}c=new MutationObserver((_=[])=>{if(!r){if(N()||v&&(v.isConnected===!1||!v.parentElement?.hasAttribute("data-sidebar-scrollport")))M();else if(v){if(_.length&&!_.some(S=>S.target===v||v.contains?.(S.target)))return}else{if(C.isConnected!==!1&&_.length&&!_.some(S=>S.attributeName==="data-sidebar-scrollport"||Array.from(S.addedNodes??[]).some(I=>I.matches?.("nav, "+He)||I.childElementCount&&I.querySelector?.("nav, "+He))))return;M()}!v||!t.length||a!==null||(a=setTimeout(()=>{if(a=null,r||!v||v.isConnected===!1)return;let S=new Set(Array.from(v.children,ca)),I=t.filter(D=>!S.has(D));I.length!==t.length&&u(I)},Jb))}}),M()},m=()=>{if(r)return;let v=document.activeElement;v&&v!==g&&typeof v.closest=="function"&&v.closest(He)!==null&&(g&&typeof g.focus=="function"?g.focus({preventScroll:!0}):typeof v.blur=="function"&&v.blur()),l=setTimeout(b,Xb)},w=0,E=()=>{if(i=null,r)return;if(t.length===0||w>=Yb){m();return}if(w+=1,da()===null){i=setTimeout(E,Cl);return}let v=t.filter(C=>!d.has(C));for(let C of v){let N=lh(C);if(!N){d.add(C);continue}let M=Vr(N);if(d.add(C),!!M){M.click(),i=setTimeout(E,Cl);return}}m()},T=()=>{r||n||(n=!0,s=null,t=Yr([...t,...Rr(e)]),i=setTimeout(E,Cl))};return dh(e)?T():typeof e?.subscribe=="function"?(o=e.subscribe(()=>{dh(e)&&(o?.(),o=null,T())}),s=setTimeout(T,Qb)):T(),()=>{r=!0,o?.(),o=null,document.removeEventListener("click",h,!0),i!==null&&clearTimeout(i),l!==null&&clearTimeout(l),a!==null&&clearTimeout(a),s!==null&&clearTimeout(s),c?.disconnect(),c=null}}function dh(e){try{let t=e?.getSnapshot?.()?.value;return typeof t=="object"&&t!==null}catch{return!1}}var uh="dsh-chat-toolbox.settingsPinned",ph="data-chat-toolbox-settings-hidden";function hh(e,t,r){let o=!1;try{o=globalThis.localStorage?.getItem(uh)==="1"}catch{}let n,s,i,l=!1;function a(){if(s?.isConnected)return s.click();!i?.isConnected||l||(l=!0,i.click())}function c(){n?s?.setAttribute(ph,""):s?.removeAttribute(ph)}function p(){n?.remove(),n=void 0,c(),s=i=void 0,l=!1}return{clear:p,visible:()=>!!n,owns:d=>!!(d&&d===(n??s)),cancelOpen(){l=!1},attach(d){let u=Array.from(d.querySelectorAll("button")).find(f=>/^(设置|設定|Settings|설정)(?:\s*(?:Ctrl|Cmd|⌘|Control|Meta)|$)/i.test((f.textContent??"").trim()));return!u||(s=u,c(),!l)?!1:(l=!1,u.click(),!0)},sync(d,u,f){if(!o){n?.remove(),n=void 0,c();return}if(i=d.flatMap(h=>Array.from(h.querySelectorAll("button[aria-haspopup='menu']"))).find(f),!i)return p();n?.isConnected||(n=document.createElement("button"),n.type="button",n.title=e("sidebar.dock.settings"),n.setAttribute("aria-label",n.title),n.setAttribute(t,"settings"),n.innerHTML='<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M10 2h4l.7 2.6 2 .9 2.5-1.3 2.6 4.4-2.2 1.9v3l2.2 1.9-2.6 4.4-2.5-1.3-2 .9L14 22h-4l-.7-2.6-2-.9-2.5 1.3-2.6-4.4 2.2-1.9v-3L2.2 8.6l2.6-4.4 2.5 1.3 2-.9Z"/><circle cx="12" cy="12" r="3.3"/></svg>',n.addEventListener("click",a),u().appendChild(n)),c()},action(d,u){return{id:d?"pin":"unpin",label:e(d?"sidebar.dock.pinSettings":"sidebar.dock.unpin"),icon:{key:u},run(){o=d;try{globalThis.localStorage?.setItem(uh,d?"1":"0")}catch{}r()}}}}}var wt="data-chat-toolbox-dock-state",_o="docked",Jr="menu",Pn="--dsh-mr-dock-count",Qr="--dsh-mr-status-count",rt="data-chat-toolbox-status-dock";var Rl="data-chat-toolbox-dock-menu",Ut="data-chat-toolbox-dock-host",Xr="data-chat-toolbox-update-active",Ol="data-chat-toolbox-update-icon";function bh(e,t){if(e?.tagName!=="BUTTON"||e.parentElement!==t||!t||e.closest?.(ko)||e.classList?.contains("bt-settings-trigger")||e.hasAttribute?.("aria-haspopup")||e.hasAttribute?.("aria-pressed")||e.hasAttribute?.("aria-expanded")||e.getAttribute?.("aria-hidden")==="true"||(e.getAttribute?.("role")||"button")!=="button"||!e.getAttribute?.("aria-label")?.trim()||e.children?.length!==2)return null;let[r,o]=e.children;if(r.tagName!=="SPAN"||o.tagName!=="SPAN"||!o.textContent?.trim()||r.getAttribute("aria-hidden")!=="true")return null;let n=e.hasAttribute("aria-disabled");return!(n&&r.children?.length===1&&r.children[0].tagName==="SPAN")&&!r.querySelector?.("svg")?null:n?"update":"status"}function Do(e){let t=e?.children?.[1],o=Array.from(t?.children??[]).some(n=>n.matches?.(Sn)||n.hasAttribute?.("data-inset")||n.matches?.('button[aria-haspopup="dialog"]'))?t:e?.children?.[0];return o?.tagName==="DIV"?o:null}function fh(e){let t=e?.parentElement?.parentElement;return t?.matches?.(yr)&&bh(e,Do(t))}var ex=new Set(["checking","downloading","verifying","installing"]),Nl={checking:"Checking for updates…",available:"New version",downloading:"{percent}%",verifying:"Verifying update…",installing:"Preparing to restart…",ready:"Install and restart",error:"Retry update",failed:"Retry update",unavailable:"Update unavailable"},tx="{label}: {version}",rx=`Downloading update: {percent}%
Target version: {version}`,nx={configuration:"desktop.update.configurationFailed",check:"desktop.update.checkFailed","check-network":"desktop.update.checkNetworkFailed",download:"desktop.update.downloadFailed","download-space":"desktop.update.downloadSpaceFailed","download-permission":"desktop.update.downloadPermissionFailed","download-busy":"desktop.update.downloadBusyFailed","download-network":"desktop.update.downloadNetworkFailed",install:"desktop.update.installFailed","install-network":"desktop.update.installNetworkFailed","stop-failed":"desktop.update.stopFailed","tasks-changed":"desktop.update.tasksChanged","tasks-unavailable":"desktop.update.tasksUnavailable","fullscreen-timeout":"desktop.update.fullscreenTimeout"},cr="data-chat-toolbox-dock-menu-row",fa="chat-toolbox-dock-menu-label",dr="data-chat-toolbox-dock-menu-pin",Po="sidebarDock",Ml=`
[data-chat-toolbox-settings-hidden] { display: none !important; }
[${cr}] {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 8px;
  /* Auto width + stretch lets the measured native horizontal margins be
     subtracted from the popup width instead of overflowing at 100% + margin. */
  width: auto;
  align-self: stretch;
  margin: 0;
  padding: 4px 8px;
  border-radius: var(--dsw-radius-md, 8px);
  background: transparent;
  color: var(--dsw-alias-label-primary,CanvasText);
  font: inherit;
  font-size: 14px;
  line-height: 22px;
  /* This row is a <div>, unlike the native <button> items: without an explicit
     start alignment the label (which flex-grows over the remaining width)
     centers under the menu's inherited text-align and its text starts
     further right than the native labels. */
  text-align: start;
  justify-content: flex-start;
  /* The row runs the entry's own button on click (the pin glyph inside it
     stops propagation, so it only pins). */
  cursor: pointer;
}

[${cr}]:hover {
  background: var(--dsw-alias-interactive-bg-hover,color-mix(in srgb,CanvasText 7%,transparent));
}

.${fa} {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-align: start;
}

/* The entry's own icon: same glyph and size as its nav-bar button. Its
   inline gap is the row's flex gap alone — adding a margin here would double
   the icon-to-label spacing against the native menu items. */
[${cr}] > svg {
  flex: none;
  width: 16px;
  height: 16px;
}

/* On hover or focus, reveal the pin without increasing the row's 22px height. */
[${dr}] {
  flex: none;
  display: none;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  min-width: 22px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-secondary,GrayText);
  cursor: pointer;
}

[${cr}]:hover [${dr}],
[${cr}]:focus-within [${dr}] {
  display: inline-flex;
}

[${cr}]:focus-visible,
[${dr}]:focus-visible {
  outline: var(--dsw-focus-ring-width, 1.5px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary,Highlight));
  outline-offset: -2px;
}

[${dr}]:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover,color-mix(in srgb,CanvasText 7%,transparent));
  color: var(--dsw-alias-label-primary,CanvasText);
}

[${dr}] svg {
  width: 14px;
  height: 14px;
}
`,ox=150,mh=2e3,sx=30,ax=/sign\s?-?in|sign\s?-?out|设置|Settings|登录|登入|退出|登出|サインイン|サインアウト|로그인|로그아웃|ログイン/i;function Il(e){return e!==null&&typeof e=="object"&&e.nodeType===1}function Ll(e){return vt(e)?.closest(kn)??null}function $o(e){if(!Il(e)||typeof e.querySelector!="function"||e.matches?.(ko))return null;for(let r of e.querySelectorAll(wo))if(!r.closest?.("button"))return null;let t=Array.from(e.querySelectorAll("button")).filter(r=>!r.closest?.(ko)&&r.closest?.(kn)===e);return t.find(r=>r.getAttribute?.("aria-label"))??(t.length===1?t[0]:null)}function pa(e){let t=$o(e);return!t||typeof t.getAttribute!="function"?"":t.getAttribute("aria-label")||t.getAttribute("title")||(t.textContent??"").trim()}function ha(e,t){if(e==="")return!0;let r=Yr(t);return r.length===0||!r.includes(e)}function _l(e=globalThis.document?.body?.querySelectorAll?.(yr)){let t=[];for(let r of e??[]){let o=Do(r);for(let n of o?.children??[])bh(n,o)&&t.push(n)}return t}var gh=new WeakMap;function Dl(e){if(!e||typeof e.entries!="function")return null;let t=[];try{t=e.entries("sidebar.settings")??[]}catch{return null}for(let r of t){if(!r||typeof r.inject!="function")continue;let o=gh.get(r);if(o)return o;let n;try{n=r.inject()}catch{continue}let s=n?.desktopUpdate??n?.hooks?.desktopUpdate;if(n&&typeof n.openDesktopUpdate=="function"){let i={open:n.openDesktopUpdate,update:s};return gh.set(r,i),i}}return null}function Pl(e,t){let r=e&&typeof e=="object"?e:{},o=r.presentation,n=r.failed===!0,s=o?.phase,i=o?.configurationError;if(!n&&(o===void 0||s==="idle"&&i===void 0))return null;let l=(h,g,b)=>{if(typeof t=="function")try{let m=t(h,g);if(typeof m=="string"&&m!==h)return m}catch{}return String(b??h).replaceAll(/\{(\w+)\}/g,(m,w)=>g&&w in g?String(g[w]):m)},a=n||s==="error",p=a?"desktop.update.retry":i!==void 0?"desktop.channel.unavailable":{checking:"desktop.update.checking",available:"desktop.update.available",downloading:"desktop.update.progress",verifying:"desktop.update.verifying",installing:"desktop.update.installing",ready:"desktop.update.ready"}[s];if(!p)return null;let d=l(p,{percent:o?.percent??0},a?Nl.failed:i!==void 0?Nl.unavailable:Nl[s]),u=d;if(n)u=d;else if(s==="error"){let h=o?.failure??"install",g=nx[h];g&&(u=l(g,void 0,d))}else if(i!==void 0){let g={read:"desktop.update.configuration.read",format:"desktop.update.configuration.format",channel:"desktop.update.configuration.channel",cleanup:"desktop.update.configuration.cleanup"}[i]??"desktop.update.configurationFailed";u=l(g,void 0,d)}else s==="checking"||s==="verifying"||s==="installing"?u=o?.version??d:s==="downloading"&&o?.version!==void 0?u=l("desktop.update.downloadDetail",{percent:o?.percent??0,version:o.version},rx):o.version!==void 0&&(u=l("desktop.update.versionDetail",{label:d,version:o.version},tx));let f=r.opening===!0||i===void 0&&ex.has(s);return{label:d,detail:u,busy:f,available:!0,disabled:r.opening===!0||f&&s!=="downloading"}}function $l(e){let t=typeof document<"u"?document.documentElement:null;return!t||typeof t.setAttribute!="function"?()=>{}:(e===!0?t.setAttribute(Xr,""):t.removeAttribute?.(Xr),()=>{t.removeAttribute?.(Xr)})}function Fl(e){if(!e||!Number.isFinite(e.itemLeft))return null;let t={},r={};e.marginLeft&&(t.marginLeft=e.marginLeft),e.marginRight&&(t.marginRight=e.marginRight),Number.isFinite(e.itemHeight)&&e.itemHeight>0&&(t.minHeight=`${Math.round(e.itemHeight)}px`);let o=Number.isFinite(e.textLeft)?e.textLeft-e.itemLeft:null;if(Number.isFinite(e.iconLeft)&&Number.isFinite(e.iconWidth)){let n=e.iconLeft-e.itemLeft;n>=0&&(t.paddingLeft=`${n}px`),o!=null&&(t.gap=`${Math.max(0,o-(n+e.iconWidth))}px`),r.width=`${e.iconWidth}px`,r.height=`${e.iconWidth}px`}else o!=null&&(t.paddingLeft=`${Math.max(0,o-24)}px`);return{row:t,icon:r}}function ix(e,t){if(!t||typeof t.createTreeWalker!="function"||typeof t.createRange!="function")return null;let r;try{r=t.createTreeWalker(e,4,null)}catch{return null}let o=r?.nextNode();for(;o;){let s=(o.nodeValue??"").search(/\S/);if(s>=0)try{let i=t.createRange();return i.setStart(o,s),i.setEnd(o,s+1),i.getBoundingClientRect()?.left??null}catch{return null}o=r.nextNode()}return null}function lx(e,t){let r=e?.querySelector?.("button");if(!r||typeof r.getBoundingClientRect!="function")return null;let o=r.getBoundingClientRect();if(!o||!(o.width>0)||!(o.height>0))return null;let n=r.ownerDocument,s=t&&typeof t.getComputedStyle=="function"?t.getComputedStyle(r):null,i=r.querySelector?.("svg"),l=i&&typeof i.getBoundingClientRect=="function"?i.getBoundingClientRect():null,a=ix(r,n);return{itemLeft:o.left,itemHeight:o.height,marginLeft:s?.marginLeft,marginRight:s?.marginRight,iconLeft:l&&l.width>0?l.left:void 0,iconWidth:l&&l.width>0?l.width:void 0,textLeft:a??void 0}}function ma({form:e,t,settingsT:r,slots:o,active:n,contextMenus:s,iconKey:i=Ln}={}){if(typeof document>"u"||!document.body)return()=>{};let l=typeof t=="function"?t:(x,y)=>{let k=x;for(let[O,U]of Object.entries(y??{}))k=k.replaceAll(`{${O}}`,String(U));return k},a={disposed:!1,occupants:new Map,status:new Map,host:null,updateIcon:null,updateSource:null,updateSources:new Set,settings:[],updateUnsubscribe:null,updateSlotsUnsubscribe:null,updateCopy:null,releaseUpdateAttr:null,suspended:!1,botMarker:null,botObserver:null,pins:Rr(e),writes:Promise.resolve(),observer:null,scanTimer:null,menuObserver:null,menuTimer:null,menuStyle:null,pendingUntil:0,accountTrigger:null,unregister:null,menuReady:!1},c=(x,y)=>{a.writes=a.writes.then(async()=>{let k=Rr(e),O=y?k.includes(x)?k:[...k,x]:k.filter(U=>U!==x);O.length===k.length&&O.every((U,G)=>U===k[G])||await Lo(e,O)}).then(()=>{},()=>{})},p=(x,y)=>{x!==""&&(a.pins=y?[...new Set([...a.pins,x])]:a.pins.filter(k=>k!==x),S(),c(x,y))},d=()=>typeof document.body.querySelectorAll!="function"?[]:[...document.body.querySelectorAll(kn)],u=()=>{if(a.host?.isConnected)return a.host;if(typeof document>"u"||!document.body||typeof document.createElement!="function")return null;let x=document.createElement("div");return x.setAttribute(Ut,""),document.body.appendChild(x),a.host=x,x},f=(x,y,k)=>{let O=typeof t=="function"?t("sidebar.dock.status"):"Status indicator. Cannot be pinned.",U=`${En(y,k)}
${O}`;x.title!==U&&(x.title=U),x.getAttribute("aria-description")!==O&&x.setAttribute("aria-description",O)},h=(x,y)=>{let k=x.getAttribute?.("aria-label")||x.getAttribute?.("title")||(x.textContent??"").trim();y.getAttribute?.("aria-label")!==k&&y.setAttribute("aria-label",k),f(y,x,k);let O=x.getAttribute?.("aria-disabled")==="true"||x.disabled===!0;O&&y.getAttribute("aria-disabled")!=="true"?y.setAttribute("aria-disabled","true"):!O&&y.hasAttribute("aria-disabled")&&y.removeAttribute("aria-disabled");let U=x.querySelector?.("svg");if(!U||typeof U.cloneNode!="function"||y.children.length>0)return;let G=U.cloneNode(!0);G.setAttribute?.("width","18"),G.setAttribute?.("height","18"),G.setAttribute?.("aria-hidden","true"),y.appendChild(G)},g=(x,y)=>{if(!y||typeof y.createElement!="function")return null;let k=y.createElement("button");if(k.type="button",k.setAttribute(rt,""),h(x,k),k.children.length===0&&typeof y.createElement=="function"){let O=y.createElement("span");O.setAttribute?.("aria-hidden","true"),O.textContent="•",k.appendChild(O)}return k.addEventListener("click",()=>{k.getAttribute("aria-disabled")==="true"||x.disabled||x.getAttribute?.("aria-disabled")==="true"||!a.disposed&&!a.suspended&&a.status.get(x)===k&&x.isConnected!==!1&&fh(x)&&typeof x.click=="function"&&x.click()}),k},b=()=>{let x=new Set(_l(a.settings)),y=a.updateFace?.update?[...x].filter(G=>fh(G)==="update"):[];for(let G of y)x.delete(G);for(let[G,ee]of a.status)x.has(G)&&G.isConnected!==!1&&ee.isConnected!==!1||(ee.remove(),G.removeAttribute?.(rt),a.status.delete(G));let k=new Set(a.updateCopy?y:[]);for(let G of a.updateSources)k.has(G)||G.removeAttribute?.(rt);a.updateSources=k,a.updateSource=k.values().next().value??null;for(let G of k)G.hasAttribute(rt)||G.setAttribute(rt,"");let O=x.size?u():null;if(!O)return;let U=O.ownerDocument??document;for(let G of x){let ee=a.status.get(G);if(ee){h(G,ee);continue}let pe=g(G,U);pe&&(O.appendChild(pe),G.setAttribute(rt,""),a.status.set(G,pe))}},m=(x,y)=>{if(!x||typeof x.createElementNS!="function")return null;let k=x.createElementNS("http://www.w3.org/2000/svg","svg");if(k.setAttribute("viewBox","0 0 16 16"),k.setAttribute("width","18"),k.setAttribute("height","18"),k.setAttribute("fill","none"),k.setAttribute("aria-hidden","true"),y){let O=x.createElementNS("http://www.w3.org/2000/svg","circle");O.setAttribute("cx","8"),O.setAttribute("cy","8"),O.setAttribute("r","6"),O.setAttribute("stroke","currentColor"),O.setAttribute("stroke-width","1.5"),O.setAttribute("opacity","0.25");let U=x.createElementNS("http://www.w3.org/2000/svg","path");U.setAttribute("d","M8 2a6 6 0 0 1 6 6"),U.setAttribute("stroke","currentColor"),U.setAttribute("stroke-width","1.5"),U.setAttribute("stroke-linecap","round"),k.appendChild(O),k.appendChild(U)}else{let O=x.createElementNS("http://www.w3.org/2000/svg","path");O.setAttribute("d","M8 2.6v7.6M4.9 7.4L8 10.5l3.1-3.1"),O.setAttribute("stroke","currentColor"),O.setAttribute("stroke-width","1.5"),O.setAttribute("stroke-linecap","round"),O.setAttribute("stroke-linejoin","round");let U=x.createElementNS("http://www.w3.org/2000/svg","path");U.setAttribute("d","M3 11.4v1.2c0 .6.4 1 1 1h8c.6 0 1-.4 1-1v-1.2"),U.setAttribute("stroke","currentColor"),U.setAttribute("stroke-width","1.5"),U.setAttribute("stroke-linecap","round"),k.appendChild(O),k.appendChild(U)}return k},w=()=>{let x=a.updateIcon,y=a.updateCopy;if(!x)return;if(!y){x.style?.setProperty?.("display","none","important");return}x.style?.removeProperty?.("display"),x.getAttribute("aria-label")!==y.label&&x.setAttribute("aria-label",y.label),f(x,a.updateSource,y.detail);let k=a.updateView?.presentation?.phase??(a.updateView?.failed?"error":"unknown");x.getAttribute("data-update-phase")!==k&&x.setAttribute("data-update-phase",k);let O=y.disabled===!0;O&&x.getAttribute("aria-disabled")!=="true"?x.setAttribute("aria-disabled","true"):!O&&x.hasAttribute("aria-disabled")&&x.removeAttribute("aria-disabled");let U=y.busy===!0&&a.updateView?.presentation?.phase!=="downloading";if(x.getAttribute("data-update-spinning")!==String(U)){x.setAttribute("data-update-spinning",String(U));let G=m(x.ownerDocument??document,U);if(G){for(let ee of[...x.children])ee.remove();x.appendChild(G)}}},E=()=>{if(a.updateIcon?.isConnected)return a.updateIcon;let x=u();if(!x)return null;let k=(x.ownerDocument??document).createElement("button");return k.type="button",k.setAttribute(rt,""),k.setAttribute(Ol,""),k.addEventListener("click",()=>{if(!(a.disposed||a.suspended||!a.updateCopy||a.updateCopy.disabled))try{a.updateFace?.open?.()}catch{}}),x.appendChild(k),a.updateIcon=k,k},T=()=>{let x=a.updateFace?.update;if(!x||typeof x.getSnapshot!="function")return null;try{return x.getSnapshot()}catch{return null}},v=()=>{a.suspended||a.disposed||(a.updateView=T(),a.updateCopy=Pl(a.updateView,r),a.menuReady&&F.sync(a.settings.map(Do).filter(Boolean),u,P),a.updateCopy&&E(),b(),w(),N(),M())},C=()=>{if(a.suspended||a.disposed)return;let x=Dl(o);if(x?.update!==a.updateFace?.update){try{a.updateUnsubscribe?.()}catch{}a.updateUnsubscribe=null,a.updateFace=x;let y=x?.update;y&&typeof y.subscribe=="function"&&(a.updateUnsubscribe=y.subscribe(v))}else a.updateFace=x;v()},N=()=>{let x=!!a.updateCopy;x&&!a.releaseUpdateAttr?a.releaseUpdateAttr=$l(!0):!x&&a.releaseUpdateAttr&&(a.releaseUpdateAttr(),a.releaseUpdateAttr=null)},M=()=>{let x=0;for(let U of a.occupants.keys())U.isConnected!==!1&&U.getAttribute?.(wt)===_o&&(x+=1);let y=a.settings.some(U=>Array.from(Do(U)?.children??[]).some(G=>G.tagName==="SPAN"&&G.firstElementChild?.matches?.(".dshRemoteAccountEntry, .dshRemoteSidebarEntry.isAccountRow"))),k=a.status.size+(a.updateCopy?1:0)+Number(y)+Number(F.visible()),O=document.documentElement;a.totalCount!==x+k&&(a.totalCount=x+k,O?.style?.setProperty?.(Pn,String(a.totalCount))),a.statusCount!==k&&(a.statusCount=k,O?.style?.setProperty?.(Qr,String(k)))},_=()=>{j(),F.clear(),a.accountTrigger=null,a.suspended=!0,a.totalCount=a.statusCount=void 0;for(let[y,k]of a.status)k.remove(),y.removeAttribute?.(rt);a.status.clear();for(let y of a.occupants.keys())y.isConnected&&y.removeAttribute?.(wt);a.occupants.clear(),a.updateIcon?.remove(),a.updateIcon=null;for(let y of a.updateSources)y.removeAttribute?.(rt);a.updateSources.clear(),a.updateSource=null,a.settings=[],a.host?.remove(),a.host=null,a.releaseUpdateAttr?.(),a.releaseUpdateAttr=null;let x=document.documentElement;x?.style?.removeProperty?.(Pn),x?.style?.removeProperty?.(Qr)},S=()=>{if(a.disposed)return;let x=typeof n=="function"&&n()===!1,y=x?null:Yi(document);if(y!==a.botMarker&&(a.botObserver?.disconnect(),a.botMarker=y,y&&typeof MutationObserver=="function"&&(a.botObserver??=new MutationObserver(()=>{a.botMarker&&!a.botMarker.matches?.(sr)&&S()}),a.botObserver.observe(y,{attributeFilter:["class"]}))),x||y)return _();a.settings=Array.from(document.body.querySelectorAll?.(yr)??[]);let k=a.occupants;a.occupants=new Map;for(let O of d()){let U=pa(O);if(!U)continue;a.occupants.set(O,U);let G=ha(U,a.pins)?_o:Jr;O.getAttribute?.(wt)!==G&&O.setAttribute?.(wt,G)}for(let O of k.keys())a.occupants.has(O)||O.removeAttribute?.(wt);a.suspended=!1,C()},I=[kn,yr,sr].join(", "),D="main, [data-slot='main'], [data-sidebar-list-area]",q=(x=[])=>{if(a.disposed)return;if(a.botMarker?.isConnected===!1)return S();let y=!x.length,k=!1;for(let{target:O,attributeName:U,addedNodes:G,removedNodes:ee}of x){let pe=O.nodeType===1?O:O.parentElement;if(U==="data-bt-layout"||U==="data-bt-motion")return S();if(!pe||pe.closest?.(Hr)||pe.closest?.("["+Ut+"]"))continue;if(pe.closest?.(D)){if(!a.suspended){for(let $e of G??[])if($e.nodeType===1&&$e.matches?.(sr))return S()}continue}let Ne=pe.closest?.(yr);if(Ne&&a.settings.includes(Ne)){k=!0;continue}if(Ne||pe.closest?.(kn)||a.occupants.has(pe)||a.settings.includes(pe)){y=!0;continue}for(let $e of[G,ee])for(let ge of $e??[])ge===a.host?ge.isConnected===!1&&(y=!0):ge.nodeType===1&&(ge.matches?.(I)||ge.children?.length&&ge.querySelector?.(I))&&(y=!0)}k&&!a.suspended&&v(),!(!y||a.scanTimer!==null)&&(a.scanTimer=setTimeout(()=>{a.scanTimer=null,S()},ox))},F=hh(l,rt,()=>{a.disposed||a.suspended||(v(),a.accountTrigger?.getAttribute("aria-expanded")==="true"&&V(),j())});if(s&&typeof s.register=="function"&&typeof s.open=="function")try{a.unregister=s.register({id:"chat-toolbox/dock-unpin",target:Po,order:10,resolve:x=>{if(x?.settings)return[F.action(x.pin,i)];let y=x?.label??"";return y===""?[]:[{id:"unpin",label:l("sidebar.dock.unpin"),icon:{key:i},run:()=>p(y,!0)}]}}),a.menuReady=!0}catch{a.menuReady=!1}let L=x=>{if(!x||x.defaultPrevented||a.suspended)return;let y=x.target?.closest?.("button");if(a.menuReady&&F.owns(y)){x.preventDefault(),x.stopPropagation();let G=y.getBoundingClientRect(),ee=!F.visible(),pe=()=>{a.disposed||a.suspended||s.open({kind:Po,value:{settings:!0,pin:ee}},{x:x.clientX||G.left,y:x.clientY||G.bottom})};if(!ee)return pe();V(),j(),setTimeout(pe,0);return}if(typeof x.button=="number"&&x.button!==2)return;let k=Ll(x.target);if(!k||k.getAttribute?.(wt)!==_o)return;let O=pa(k);if(O==="")return;if(x.preventDefault(),x.stopPropagation(),!a.menuReady){p(O,!0);return}let U=typeof k.getBoundingClientRect=="function"?k.getBoundingClientRect():null;s.open({kind:Po,value:{label:O}},{x:x.clientX||(U?.left??0),y:x.clientY||(U?.bottom??0)})},P=x=>{let y=x?.closest?.("button[aria-haspopup='menu']");if(!y||y.closest(ko))return null;let k=Do(y.closest(yr)),O=y.closest("[data-inset]");return k&&(y===k.children[0]||O&&(O.parentElement===k||O.parentElement?.matches?.(Sn)&&O.parentElement.parentElement===k)&&(y.parentElement===O||y.parentElement?.parentElement===O))||y.closest(".bt-settings-row")&&y.classList?.contains("bt-settings-trigger")?y:null},V=()=>{let x=a.accountTrigger;if(!(!x||x.isConnected===!1||typeof x.click!="function")&&!(typeof x.getAttribute=="function"&&x.getAttribute("aria-expanded")==="false"))try{x.click()}catch{}},Y=x=>{if(typeof x.setAttribute!="function"||F.attach(x)||(x.setAttribute(Rl,""),!a.menuStyle))return;let y=x.ownerDocument??(typeof document<"u"?document:null);if(!y||typeof y.createElement!="function")return;let O=Fl(lx(x,typeof window<"u"?window:globalThis));for(let[U,G]of a.occupants){if(G===""||ha(G,a.pins))continue;let ee=y.createElement("div");if(ee.setAttribute(cr,""),ee.setAttribute("role","menuitem"),ee.setAttribute("aria-label",G),O?.row)for(let[Te,zt]of Object.entries(O.row))ee.style?.setProperty?.(Te,zt);let pe=$o(U)?.querySelector("svg");if(pe&&typeof pe.cloneNode=="function"){let Te=pe.cloneNode(!0);if(Te.setAttribute("width","16"),Te.setAttribute("height","16"),Te.setAttribute("aria-hidden","true"),O?.icon)for(let[zt,rr]of Object.entries(O.icon))Te.style?.setProperty?.(zt,rr);ee.appendChild(Te)}let Ne=y.createElement("span");Ne.className=fa,Ne.textContent=G,ee.appendChild(Ne);let $e=()=>{let Te=$o(U);Te&&typeof Te.click=="function"&&Te.click()};ee.addEventListener("click",$e),ee.tabIndex=0,ee.addEventListener("keydown",Te=>{Te.target!==ee||Te.key!=="Enter"&&Te.key!==" "||(Te.preventDefault(),$e())});let ge=y.createElement("button");ge.type="button",ge.setAttribute(dr,"");let bt=l("sidebar.dock.pin",{name:G});ge.title=bt,ge.setAttribute("aria-label",bt);let Mt=W(y);Mt&&ge.appendChild(Mt),ge.addEventListener("click",Te=>{Te.preventDefault(),Te.stopPropagation(),p(G,!1),ee.remove(),V()}),ee.appendChild(ge),x.appendChild(ee)}},W=x=>{if(!x||typeof x.createElementNS!="function")return null;let y=x.createElementNS("http://www.w3.org/2000/svg","svg");if(!y||typeof y.setAttribute!="function")return null;y.setAttribute("viewBox","0 0 16 16"),y.setAttribute("width","16"),y.setAttribute("height","16"),y.setAttribute("fill","none"),y.setAttribute("stroke-width","1"),y.setAttribute("aria-hidden","true");let k=x.createElementNS("http://www.w3.org/2000/svg","path");k.setAttribute("d",wl),k.setAttribute("fill","currentColor"),k.setAttribute("stroke","currentColor"),k.setAttribute("stroke-linejoin","round");let O=x.createElementNS("http://www.w3.org/2000/svg","path");return O.setAttribute("d",kl),O.setAttribute("fill","currentColor"),y.appendChild(k),y.appendChild(O),y},te=x=>{if(!Il(x)||!x.matches?.("[role='menu']")||x.closest?.(wo)||typeof x.querySelectorAll!="function")return!1;let y=x.querySelectorAll("button");if(!y||y.length===0||y.length>sx)return!1;for(let k of y){let O=(k.textContent??"").trim();if(ax.test(O))return!0}return!1},H=x=>{if(a.suspended||!x||x.defaultPrevented)return;let y=P(x.target);j(),y&&(!a.menuReady&&!Array.from(a.occupants.keys()).some(k=>k.getAttribute(wt)===Jr)||(a.pendingUntil=Date.now()+mh,a.accountTrigger=y,a.menuObserver?.observe(document.body,{childList:!0,subtree:!0}),a.menuTimer=setTimeout(j,mh)))};function j(){a.pendingUntil&&(F.cancelOpen(),a.pendingUntil=0,a.menuObserver?.disconnect(),clearTimeout(a.menuTimer),a.menuTimer=null)}let $=x=>{if(!(a.disposed||a.suspended||!a.pendingUntil||Date.now()>a.pendingUntil)){for(let y of x)for(let k of y.addedNodes??[])if(!(!Il(k)||k.hasAttribute?.(Rl))){if(te(k))return Y(k),j();if(!k.closest?.(wo)){for(let O of k.querySelectorAll?.("[role='menu']")??[])if(!O.hasAttribute?.(Rl)&&te(O))return Y(O),j()}}}};if(S(),typeof document.createElement=="function"&&document.head){let x=document.createElement("style");x.setAttribute("data-chat-toolbox-dock-menu",""),x.textContent=Ml,document.head.appendChild(x),a.menuStyle=x}typeof MutationObserver=="function"&&(a.observer=new MutationObserver(q),a.observer.observe(document.body,{childList:!0,subtree:!0,characterData:!0,attributes:!0,attributeFilter:["aria-label","aria-disabled","aria-haspopup","aria-keyshortcuts","data-shortcut","disabled","title","data-slot","data-bt-layout","data-bt-motion","role","aria-pressed","aria-expanded","aria-hidden","hidden","inert"]}),a.menuObserver=new MutationObserver($)),document.addEventListener("contextmenu",L,!0),document.addEventListener("click",H,!0);let Z=typeof e?.subscribe=="function"?e.subscribe(()=>{a.pins=Rr(e),S()}):()=>{};if(o&&typeof o.subscribe=="function")try{a.updateSlotsUnsubscribe=o.subscribe("sidebar.settings",C)}catch{}let A=()=>{if(!a.disposed){a.disposed=!0,a.scanTimer!==null&&clearTimeout(a.scanTimer),a.observer?.disconnect(),a.menuObserver?.disconnect(),document.removeEventListener("contextmenu",L,!0),document.removeEventListener("click",H,!0);try{Z()}catch{}try{a.updateUnsubscribe?.()}catch{}try{a.updateSlotsUnsubscribe?.()}catch{}try{a.unregister?.()}catch{}a.menuStyle?.remove(),a.menuStyle=null,a.accountTrigger=null,a.botObserver?.disconnect(),a.botObserver=a.botMarker=null,_()}};return A.refresh=S,A}var yh=`:not(:has(${sr}))`,Ot="&",Ul=e=>`html${yh} :is(${e.replaceAll("&[data-windows-titlebar]","html[data-windows-titlebar]").replaceAll("& ","")})`,cx=`${He} > div`,ct=`${Ot} ${cx}:has([data-sidebar-scrollport])`,xh=`${ct} > div:has(> [data-sidebar-scrollport])`,lt=`${ct} [${vo}] > nav`,vh=`${ct} > div:has(> button[data-sidebar-toggle]):has([data-slot='sidebar.brand.name'])`,Hl=`${vh} > button[data-sidebar-toggle]`,Jt=`${ct} > div:has(> [data-slot='sidebar.session.action'])`,dx=`${Jt} > [data-slot='sidebar.session.action'] > button:first-child`,wh=`${ct} > div > div:has(> [data-slot='sidebar.settings'])`,Fo="[data-slot='sidebar'] [data-sidebar-toggle]",kh="&[data-windows-titlebar] [data-sidebar-collapsed='true']:not([data-sidebar-drawer])",Sh=`${kh} > div:has(> [data-slot='sidebar'])`,ux=`${kh} > div:has(> div [data-slot='main'])`,Ir=`${Sh} > [data-slot='sidebar'] > div:not(:has([data-sidebar-scrollport]))`,Bo=`${Ir} > div:has(> [data-slot='sidebar.session.action'])`,jl=`${Ir} > div:has(> button[data-sidebar-toggle])`,Ho=`${jl} > button[data-sidebar-toggle]`,ga=`${Ir} > div:has(> div > nav)`,It=`${ga} > div > nav`,jo=`${Ir} > div:has(> div > [data-slot='sidebar.settings'])`,Eh=`${jo} > div:has(> [data-slot='sidebar.settings'])`,Fn=`:is(${ct}, ${Ir}) button.bt-return`,px=`${lt}, ${It}`,Hn=`[data-slot='${vr}'][${wt}]`,ba=`${ct} > div > div:has(> ${Hn})`,it=`${ba} > ${Hn}`,xa=`${jo} > div:has(> ${Hn})`,ot=`${xa} > ${Hn}`,hx=46,ur=`${hx}px`,$n=e=>`calc(${e}px + var(${Pn}, 0) * 40px)`,fx=[`${Ot} body > [${Ut}] > button[${rt}]`],Nr=(e="")=>fx.map(t=>t+e).join(`,
`),mx=`&[${Xr}] ${Fo} [role='img']`,Bn="data-mr-sidebar-snap",nn=`${Ot} [data-sidebar-collapsed='true']:not([data-sidebar-drawer]) [data-slot='sidebar'] > div:not(:has([data-sidebar-scrollport]))`,tn=`${nn} nav`,gx=`${nn} [data-slot='sidebar.settings']`,ya=`${nn} ${Hn}`,va=`${nn} [data-slot='sidebar.session.action']`,bx=["button[aria-haspopup='menu']","button[aria-haspopup='dialog']","button.bt-settings-trigger"],Uo=`div:is(:first-child:not(:has([data-slot='settings.notice'])), :nth-child(2):has(> ${Sn}, > button[aria-haspopup], > [data-inset]))`,xx=[gx,`${wh} > [data-slot='sidebar.settings']`,`${Eh} > [data-slot='sidebar.settings']`].map(e=>`${e} > ${Uo}`),Th=`:is(${bx.join(", ")})`,Qt=`:is(${ct}, ${nn}) [data-slot='sidebar.settings'] > ${Uo}`,wa=`:is([data-slot='sidebar.settings'] > ${Uo}, ${Sn})`,yx=`${Qt} ${wa} > [data-inset]`,vx=[`${wa} > button:first-child`,`${wa} > [data-inset] > button`,`${wa} > [data-inset] > :is(span, div):not(:has(> ${Hr})) > button`].join(", "),zl=`${Qt} button:is(${vx})${Th}`,Bl=e=>zl+e,en="span:has(> :is(.dshRemoteAccountEntry, .dshRemoteSidebarEntry.isAccountRow))",wx=`${Qt} > button[${rt}]`,kx=`&[${Bn}]:not([data-platform='darwin'])`,Ch=`${kx} [data-animating]:not([data-sidebar-drawer])`,rn=`${Ch} [data-slot='sidebar'] > div`,Ah=[`${lt} button:first-of-type`,`${It} button:first-of-type`,`${tn} button:first-of-type`,Hl,Ho,`${nn} [data-sidebar-toggle]`,`${Jt} [data-slot='sidebar.session.action'] button:not(:first-child)`,`${Bo} [data-slot='sidebar.session.action'] button:not(:first-child)`,`${va} button:not(:first-child)`,zl,`${it} button:first-of-type`,`${ot} button:first-of-type`,`${ya} button:first-of-type`,Fn,Nr()],Sx=Ah.join(`,
`),Ex=`${rn} nav button:first-of-type,
${rn} [data-slot='sidebar.session.action'] button:first-child,
${rn} [data-slot='sidebar.settings'] > ${Uo} > ${Th},
${rn} ${Hn} button:first-of-type,
${rn} [data-sidebar-toggle],
${Ot} body > [${Ut}] > button[${rt}]`,Rh=Ul(px),Nh=Ul(`${lt}, ${tn}`),Ih=Ul(Ah.join(", ")),Wl=`
@keyframes dsh-mr-status-spin {
  to { transform: rotate(360deg); }
}

/* Suspend an existing host immediately while its debounced cleanup runs. */
html:has(${sr}) body > [${Ut}] {
  display: none !important;
}

html${yh} {
/* The Host can continue updating its own inline geometry while the tooltip is
   pinned. Removing our marker immediately reveals the latest Host position. */
${Ot} [data-side][data-mr-session-tip] {
  position: fixed !important;
  inset: var(--dsh-mr-tip-inset) !important;
  transform: none !important;
}

/* Windows caption menu (应用 / 编辑): the desktop preload positions it with
   --dsh-windows-menu-start (48px expanded, 84px collapsed by the host sidebar).
   The activity bar keeps the caption's left edge free in both states, so pin
   the menu flush left at the rail's icon inset and never shift it on toggle.
   DS Bot mode replaces the activity bar with its own team view and puts its
   sidebar switch (.bt-title-toggle) at the caption's left edge, so there the
   host's own offset must stand: skip the pin whenever DS Bot mode is active. */
&[data-windows-titlebar],
&[data-windows-titlebar]:has([data-sidebar-collapsed='true']) {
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
${ct} {
  --dsh-mr-activity-bar-fill: var(--dsw-specific-sidebar-fill);
  position: relative;
}

/* Paint the column with that fill (z-index 0: above the sidebar's own
   background, below nav at 1 and the toggle/settings controls at 2). The
   divider is a separate opaque 1px rule at a fixed x instead of a subpixel
   border: 0.5px borders are rasterized across two device pixels and look
   blurred. It sits at 45px — the last physical pixel INSIDE the 46px band —
   not at 46px, which is the first pixel of the centre column. Painting at 46
   let the composer/status-bar surfaces (higher stacking contexts) cover the
   bottom half of the line, so it appeared to end above the account avatar. */
${ct}::before {
  content: '';
  position: absolute;
  z-index: 0;
  inset-block: 0;
  inset-inline-start: 0;
  box-sizing: border-box;
  width: 46px;
  background: var(--dsh-mr-activity-bar-fill);
  pointer-events: none;
}

${ct}::after {
  content: '';
  position: absolute;
  z-index: 40;
  top: 0;
  bottom: 0;
  inset-inline-start: 45px;
  width: 1px;
  background: var(--dsw-alias-border-l3,color-mix(in srgb,CanvasText 20%,transparent));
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

${xh} {
  position: static;
  container-type: normal;
  /* Offset the content column to make room for the icon column. */
  padding-inline-start: 46px;
}

/* The region's bottom fade goes with the released containing block: anchored to
   the root it would paint its gradient over the account button. The region no
   longer scrolls either, so it has nothing left to fade. */
${xh} > span[aria-hidden='true'] {
  display: none;
}

/* The scrolling viewport no longer owns the navigation row: the nav is lifted
   into the icon column and the workspace list keeps the full height. Its own
   size/scroll-state containment must go too, or it becomes the navigation's
   containing block in the region's place. */
${Ot} [data-slot='sidebar'] > div [data-sidebar-scrollport]:has([data-slot='sidebar.workspaces']) {
  grid-template-rows: 8px 0 2px minmax(0, 1fr);
  align-content: stretch;
  container-type: normal;
  overflow-x: clip;
  overflow-y: clip;
}

${lt} {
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

  padding: 48px 0 48px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
}

${lt}::-webkit-scrollbar,
${It}::-webkit-scrollbar {
  display: none;
}

${lt} > div,
${It} > div {
  position: relative;
}

${lt} > div > :nth-child(n + 2) {
  display: none;
}

${lt} button,
${It} button {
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

${lt} button > span:not(:first-child) {
  display: none;
}

${lt} > div:has(button[aria-current='page'])::before,
${It} > div:has(button[aria-current='page'])::before {
  content: '';
  position: absolute;
  inset-block: 9px;
  inset-inline-start: -2px;
  width: 2px;
  border-radius: 1px;
  background: var(--dsw-alias-state-business-primary,Highlight);
  pointer-events: none;
}

/* Head of the column: the existing collapse toggle, moved out of the brand row
   into the first activity-bar slot and drawn as a chat bubble. It keeps its own
   click handler and accessible name, so it is one button serving both
   purposes: expand while collapsed, collapse while expanded. */
${Hl} {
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
  color: var(--dsw-alias-label-primary,CanvasText);
}

/* Hide the host's own glyphs. The declaration is marked important because the
   collapsed rail swaps its mark for a panel icon on hover through a more
   specific rule. */
${Fo} > svg,
${Fo} > span:not([data-slot]) {
  display: none !important;
}

${Fo}::before {
  content: '';
  width: 18px;
  height: 18px;
  background-color: currentColor;
  -webkit-mask-image: ${xl};
  mask-image: ${xl};
  -webkit-mask-position: center;
  mask-position: center;
  -webkit-mask-size: 18px 18px;
  mask-size: 18px 18px;
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
}

/* Foot of the column: the account/settings launcher leaves the sidebar flow and
   anchors to the bottom of the icon column. */
${wh} {
  position: absolute;
  z-index: 2;
  bottom: 8px;
  /* Center the 40px launcher box in the 46px band: (46 - 40) / 2 = 3px. Its
     36px button then centres with margin-inline: auto. */
  inset-inline-start: 3px;
  width: 40px;
  align-items: center;
}

${Bl(" > :not(:first-child)")} {
  display: none !important;
}

${yx} {
  flex: 0 0 36px !important;
  width: 36px !important;
  min-width: 36px !important;
  margin-inline: auto !important;
}

/* The icon stays 36px. Only the host-owned notification containing block
   uses the space to its inline end. Limit containment to a nonempty slot;
   the native stack still owns its width cap, depth, focus and hidden state. */
${ct}:has(${Hr} > *) {
  container-type: inline-size;
}
${ct} [data-slot='sidebar.settings'] > ${Uo} [data-inset] > div:has(> ${Hr}) {
  inset-inline: 47px auto;
  inline-size: max(0px, calc(100cqi - 48px));
  max-inline-size: 280px;
}

/* Footer actions (DS Bot's "Back to DS Bot") share the foot area with the
   account launcher. Lifting the launcher into the icon column left them in the
   sidebar flow below the full-height workspace region, i.e. off screen. Pin them
   into the column just above the account button, and push the additive session
   actions (import) up one slot to make room. */
${ct} > div > div:has(button.bt-return):not(:has([data-slot='sidebar.settings'])) {
  position: absolute;
  z-index: 2;
  inset-block-end: ${$n(52)};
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

${ct}:has(button.bt-return) > div:has(> [data-slot='sidebar.session.action']) {
  inset-block-end: ${$n(92)};
}

/* Brand row and New Session keep clear of the icon column. */
${vh} {
  padding-inline-start: 46px;
}

/* Keep additive session actions at the foot of the column. */

${Jt} {
  position: absolute;
  z-index: 2;
  inset-block: 0 ${$n(52)};

  inset-inline-start: 3px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: center;
  width: 40px;

  margin: 0 !important;
  padding: 0;
  pointer-events: none;
}

${Jt} > [data-slot='sidebar.session.action'] {
  position: static;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  width: 40px;
}

${Jt} > [data-slot='sidebar.session.action'] > *,
${Jt} > :not([data-slot='sidebar.session.action']) {
  pointer-events: auto;
}

${dx},
${va} > button:first-child {
  display: none !important;
}

/* Flatten the host's import card and the Classic Agent return pill. Both get
   their glyph, focus and press treatment from the shared button rules. */
${Fn},
${Jt} > [data-slot='sidebar.session.action'] > button:not(:first-child) {
  background: transparent;
}

${Fn}:hover,
${Jt} > [data-slot='sidebar.session.action'] > button:not(:first-child):hover {
  background: var(--dsw-alias-interactive-bg-hover,color-mix(in srgb,CanvasText 7%,transparent));
}

${Fn} > .bt-return-name,
${Fn} > .bt-return-swap {
  display: none;
}

${Fn} > .bt-mark {
  width: 18px !important;
  height: 18px !important;
}

${Ot} [data-slot='sidebar'] [data-sidebar-scrollport] > div:has(> [data-slot='sidebar.workspaces']) {
  height: 100%;
  min-height: 0;
}

${Ot} [data-slot='sidebar'] [data-sidebar-scrollport] > div > [data-slot='sidebar.workspaces'] > * {
  flex: 1 1 0%;
  height: 100%;
  max-height: 100%;
  min-height: 0;
}

${Ot} [data-slot='sidebar'] [data-sidebar-scrollport] [data-slot='sidebar.workspaces'] [data-sidebar-list-area] {
  overflow-y: auto;
}

/* Windows caption collapse: AppFrame computes a zero-width sidebar track and
   SidebarRoot hides panelList/footArea with CSS-module selectors. Give the
   existing sidebar column a visible 46px box instead of changing the frame's
   inline grid tracks (the third track belongs to the live right panel). The
   centre's stretch size subtracts this margin, moving BOTH its normal-flow
   header and its content clear of the rail. Its selector must look through the
   MainPanel wrapper: the frame child is CenterColumn, while [data-slot=main]
   is its grandchild, not its direct child. */
${Sh} {
  box-sizing: border-box;
  width: ${ur};
  overflow: visible;
  background: var(--dsw-specific-sidebar-fill);
  /* The crisp divider is painted once by the rail ::after rule below. */
  border-inline-end: 0;
}

/* Same x and same opaque 1px color as the expanded ::after divider: the last
   pixel inside the rail, never under the centre column's surfaces. */
${Ir}::after {
  content: '';
  position: absolute;
  z-index: 40;
  top: 0;
  bottom: 0;
  inset-inline-start: 45px;
  width: 1px;
  background: var(--dsw-alias-border-l3,color-mix(in srgb,CanvasText 20%,transparent));
  pointer-events: none;
}

${ux} {
  margin-inline-start: ${ur};
}

${Ir} {
  position: relative;
  box-sizing: border-box;
  width: ${ur};
  height: 100%;
  padding: 0;
}

/* The expanded activity bar's first control sits at y=48-84 and the panel list
   starts at y=88. Windows instead fixes the same chat/collapse toggle in the
   caption (y=2-38), so collapsing moved the whole navigation up by 46px. Put
   the toggle back into the rail's first 36px slot in both states. */
${jl} {
  flex: none;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  box-sizing: border-box;
  width: ${ur};
  height: 44px;
  margin: 0;
  padding: 8px 0 0;
  overflow: visible;
}

${Ho} {
  position: static;
  flex: none;
  width: 36px;
  height: 36px;
  margin: 0;
  border-radius: var(--dsw-radius-md, 12px);
  color: var(--dsw-alias-label-primary,CanvasText);
}

${Ho}::before {
  width: 18px;
  height: 18px;
  -webkit-mask-size: 18px 18px;
  mask-size: 18px 18px;
}

${Bo} {
  order: 2;
  flex: none;
  align-items: center;
  box-sizing: border-box;
  width: ${ur};
  margin: 0 0 ${$n(52)};
}

${Ir}:has(button.bt-return) > div:has(> [data-slot='sidebar.session.action']) {
  margin-bottom: ${$n(92)};
}

${ga} {
  order: 1;
  position: static;
  flex: 1 1 auto;
  min-height: 0;
  margin-top: 4px;
}

${ga} > div {
  flex: 1 1 auto;
  min-height: 0;
}

${ga} > span[aria-hidden='true'] {
  display: none;
}

${It} {
  position: static;
  box-sizing: border-box;
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  width: ${ur};
  min-height: 0;
  margin: 0;
  padding: 0 0 ${$n(52)};
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
}

/* Restore the footer that the Windows collapsed host hides, and pin the real
   settings/account launcher (plus any additive footer actions) to the rail. */
${jo} {
  position: absolute;
  z-index: 31;
  inset-inline: 0;
  bottom: 8px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: ${ur};
}

${Eh} {
  display: flex;
  justify-content: center;
  width: 36px;
}

/* Host SettingsRoot sets different vertical margins on .triggerRow in wide
   (4px 0) vs collapsed rail (8px 0 10px), shifting the account button by 6px
   on toggle and crowding it against the 52px import action while collapsed.
   Pin both states to 4px 0 so the 36x36 account button stays fixed at
   bottom: 12px with a uniform 4px gap below the import action. */
/* Remote compact mode appends a portal beside the launcher. Keep its original
   button, focus and click handlers, but take it out of the horizontal row. */
${Qt} > ${en} {
  position: absolute !important;
  bottom: 40px;
  left: calc(50% - 18px);
  width: 36px;
  max-width: none !important;
  height: 36px;
  margin: 0;
}
${Qt} > ${en} > div,
${Qt} > ${en} :is(.dshRemoteAccountEntryButton, .dshRemoteModeButton, .dshRemoteExitLink) {
  display: flex !important;
  justify-content: center;
  align-items: center;
  width: 36px !important;
  height: 36px !important;
  margin: 0 !important;
  padding: 0 !important;
  border: 0 !important;
}
${Qt} > ${en} :is(.dshRemoteSidebarLabel, .dshRemoteUpdateSuffix),
${Qt} > ${en} button.dshRemoteModeButton + .dshRemoteExitLink {
  display: none !important;
}
${Qt} > ${en} div.dshRemoteModeButton + .dshRemoteExitLink {
  position: absolute;
  inset: 0;
  color: transparent !important;
  background: transparent;
}
${Qt} > ${en} .dshRemoteComputerIcon { margin: 0 !important; }
${Ot}:has([data-slot='sidebar.settings'] > div > span > :is(.dshRemoteAccountEntry, .dshRemoteSidebarEntry.isAccountRow)) body > [${Ut}] {
  bottom: 92px;
}
${xx.join(`,
`)} {
  position: relative;
  justify-content: center;
  margin: 4px 0;
}

${Bl(".bt-settings-trigger > .bt-settings-trigger-label")} {
  display: none;
}

/* --- sidebar entry dock -----------------------------------------------------
   Plugin buttons contributed to the sidebar footer (ds-harness-remote's
   「Remote」seat and any other plugin's) dock into the icon column above the
   account launcher. src/client/sidebar-entry.js marks each footer occupant
   with [data-chat-toolbox-dock-state]: "docked" paints here, "menu" is
   unpinned and lives in the account (avatar) menu instead.

   The occupant wrapper is a 40px nowrap row: one item on a 40px row is far
   below the host footer-lane contract's 112px labelled seat, so a labelled
   entry (Remote renders name + exit link when there is room) renders itself
   icon-only through the host's own logic — no per-plugin styling needed. The
   lane stacks those rows vertically, one 4px gap above the avatar exactly like
   the nav's own 4px icon spacing, and the docked-entry count
   (--dsh-mr-dock-count, set by the dock module) shifts the neighbouring pinned
   stacks (session import, DS Bot's return action) above the column. */
${ba} {
  position: absolute;
  z-index: 2;
  inset-inline-start: 3px;
  /* Leave room for the fixed status host (update / connection icons) between
     this lane and the account button: each status icon is a 36px box + 4px. */
  inset-block-end: calc(52px + var(${Qr}, 0) * 40px);
  box-sizing: border-box;
  width: 40px;
  flex-direction: column;
  flex-wrap: nowrap;
  align-items: center;
  gap: 4px;
  margin: 0;
  padding: 0;
}

${it},
${ot} {
  display: flex;
  flex-direction: row;
  flex-wrap: nowrap;
  justify-content: center;
  align-items: center;
  width: 40px;
  min-width: 0;
  margin: 0;
}

${ot} {
  width: ${ur};
}

${ba} > [data-slot='${vr}'][${wt}='${Jr}'],
${xa} > [data-slot='${vr}'][${wt}='${Jr}'] {
  display: none !important;
}

${it} > *,
${ot} > * {
  margin: 0;
  max-width: 100%;
}

/* ds-harness-remote keeps a 42px isWide root even though this dock hides
   its label and forces the button to 36px. With the root's extra 6px sitting
   below the top-aligned button, Remote→update measured 10px while
   update→avatar was 4px. Flatten the entry root to the same 36px box as the
   status icon so both neighbours of the update button share the lane's 4px
   rhythm. */
${it} > .dshRemoteSidebarEntry,
${ot} > .dshRemoteSidebarEntry {
  flex: none;
  box-sizing: border-box;
  width: 36px;
  height: 36px;
  min-width: 0;
  margin: 0;
}

${it} button,
${ot} button {
  width: 36px;
  height: 36px;
  min-height: 36px;
  min-width: 0;
  flex: none;
  margin: 0;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0;
  border: 0;
  border-inline: 0;
  border-radius: var(--dsw-radius-md, 12px);
  background: transparent;
  background-clip: border-box;
  color: var(--dsw-alias-label-primary,CanvasText);
  font: inherit;
  font-size: 14px;
  line-height: 22px;
  cursor: pointer;
  overflow: hidden;
}

${it} button:hover:not(:disabled),
${ot} button:hover:not(:disabled) {
  background-color: var(--dsw-alias-interactive-bg-hover,color-mix(in srgb,CanvasText 7%,transparent));
}

${it} button:focus-visible,
${ot} button:focus-visible {
  outline: var(--dsw-focus-ring-width, 1.5px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary,Highlight));
  outline-offset: -2px;
}

/* Icon-only: the accessible name and the host tooltip carry the label. Keep
   the first child (a badge/dot wrapper) and hide label text after it. */
${it} button > span:not(:first-child),
${it} .dshRemoteSidebarLabel,
${it} .dshRemoteExitLink,
${ot} button > span:not(:first-child),
${ot} .dshRemoteSidebarLabel,
${ot} .dshRemoteExitLink {
  display: none;
}

${it} svg,
${ot} svg {
  width: 18px;
  height: 18px;
  flex: none;
}

${xa} {
  position: static;
  box-sizing: border-box;
  width: ${ur};
  flex-direction: column;
  flex-wrap: nowrap;
  align-items: center;
  gap: 4px;
  /* In the rail this lane is in flow inside the pinned foot; reserve the
     fixed status host's height below it so Remote never overlaps the update
     icon (the wide lane is absolutely positioned and uses inset-block-end). */
  margin: 0 0 calc(var(${Qr}, 0) * 40px);
  padding: 0;
}

/* --- status buttons in the icon lane ----------------------------------------
   DSH renders transient status controls beside the account launcher: the
   desktop update indicator (新版本 / 下载中 … / 重试), the connection
   indicator, and any future sibling of the same shape. sidebar-entry.js
   marks them with [data-chat-toolbox-status-dock] and paints an icon in the
   footer lane. The source pill is hidden, the icon matches the Remote button
   above it, and there is deliberately no pin/unpin affordance: status is not
   a launcher and must not enter panelPins or the context/account menus. */
/* Generic status sources cloned into the fixed host are hidden in place. */
${wx} {
  display: none !important;
}

${mx} {
  display: none !important;
}

/* Stable body-level stack: fixed so React sidebar re-renders and width
   transitions cannot move or remove it. The dock measures the account button
   and writes the left/bottom offsets; defaults match the 46px band. */
${Ot} body > [${Ut}] {
  position: fixed;
  z-index: 40;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  width: 36px;
  /* Same centre as the expanded toggle/account box: (46 - 36) / 2 = 5px. */
  left: 5px;
  bottom: 52px;
  margin: 0;
  padding: 0;
  pointer-events: none;
}

${Ot} body > [${Ut}] > button {
  pointer-events: auto;
}

/* The collapsed host moves the update state into a non-interactive blue dot
   inside the expand toggle. The dock owns the real update icon in BOTH states,
   so suppress that dot to avoid a duplicate indicator. */
${Fo} [${rt}] {
  display: none !important;
}

${Nr()} {
  background: transparent;
  overflow: hidden;
}

${Nr(" > span")} {
  font-size: 18px;
  line-height: 1;
}

${Nr("[data-update-spinning='true'] > svg")} {
  animation: dsh-mr-status-spin 1s linear infinite;
}

@media (prefers-reduced-motion: reduce) {
  ${Nr("[data-update-spinning='true'] > svg")} {
    animation: none;
  }
}

/* --- one icon-button contract in every sidebar state -----------------------
   DSH's own wide controls are 28px with secondary ink, while the rail switches
   to 36px and primary ink. Its panel gaps and glyph sizes change too. The
   activity bar already hides every label, so those differences can only make
   identical commands grow, shrink and change colour during a toggle. Pin the
   complete box and paint here, after the per-seat layout rules, without touching
   the 46px band, the nav anchors, the divider or the footer count variables. */
${Sx} {
  box-sizing: border-box !important;
  display: inline-flex !important;
  flex: 0 0 36px !important;
  align-items: center !important;
  justify-content: center !important;
  width: 36px !important;
  height: 36px !important;
  min-width: 36px !important;
  max-width: 36px !important;
  min-height: 36px !important;
  max-height: 36px !important;
  margin: 0 !important;
  padding: 0 !important;
  gap: 0 !important;
  border: 0 !important;
  border-radius: var(--dsw-radius-md, 12px) !important;
  background-color: transparent !important;
  background-image: none !important;
  background-clip: border-box !important;
  color: var(--dsw-alias-label-primary,CanvasText) !important;
  opacity: 1 !important;
  transform: none !important;
  font: inherit;
  font-size: 14px;
  line-height: 22px;
  text-align: center;
  cursor: pointer;
  -webkit-appearance: none;
  appearance: none;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 120ms ease, color 120ms ease !important;
  transition-delay: 0s !important;
  button:is(:hover, :active):not(:disabled):not([aria-disabled="true"]):is(&),
  button[aria-expanded='true']:is(&) {
    background-color: var(--dsw-alias-interactive-bg-hover,color-mix(in srgb,CanvasText 7%,transparent)) !important;
    color: var(--dsw-alias-label-primary,CanvasText) !important;
    transform: none !important;
  }
  button:focus-visible:is(&) {
    outline: var(--dsw-focus-ring-width, 1.5px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary,Highlight));
    outline-offset: -2px;
  }
  button:is(:disabled, [aria-disabled='true']):is(&) {
    opacity: 0.48 !important;
    cursor: default;
  }
}

${zl} {
  display: flex !important;
  margin-inline: auto !important;
  font-size: 0 !important;
  overflow: hidden !important;
}

/* Remote renders a second, labelled exit button beside its mode button when
   the wide entry has enough room. It is not the docked icon and must stay
   hidden even though the shared contract uses !important on the primary
   button's display. */
${it} button.dshRemoteExitLink,
${ot} button.dshRemoteExitLink,
${ya} button.dshRemoteExitLink {
  display: none !important;
  width: 0 !important;
  height: 0 !important;
  min-width: 0 !important;
  min-height: 0 !important;
  margin: 0 !important;
  padding: 0 !important;
  overflow: hidden !important;
  pointer-events: none !important;
}

/* Panel wrappers, gaps and glyph boxes use the same rhythm in the expanded
   column, the Windows rail and the host's ordinary narrow rail. */
${lt},
${It},
${tn} {
  gap: 4px;
}

${lt} > div,
${It} > div,
${tn} > div {
  flex: none;
  width: 36px;
  margin: 0;
  border: 0;
}

${tn} {
  margin-bottom: 0;
}

${lt} button > span:first-child,
${It} button > span:first-child,
${tn} button > span:first-child,
${Jt} [data-slot='sidebar.session.action'] button > span,
${Bo} [data-slot='sidebar.session.action'] button > span,
${va} button > span,
${it} button > span:first-child,
${ot} button > span:first-child,
${ya} button > span:first-child,
${Nr(" > span:first-child")} {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  min-width: 0;
  margin: 0;
  padding: 0;
  color: inherit;
  opacity: 1;
  transform: none;
  transition: none;
}

${lt} button svg,
${It} button svg,
${tn} button svg,
${Jt} [data-slot='sidebar.session.action'] button svg,
${Bo} [data-slot='sidebar.session.action'] button svg,
${va} button svg,
${it} button svg,
${ot} button svg,
${ya} button svg,
${Bl(".bt-settings-trigger svg")},
${Nr(" > svg")} {
  display: block;
  flex: none;
  width: 18px !important;
  height: 18px !important;
  min-width: 18px;
  min-height: 18px;
  max-width: 18px;
  max-height: 18px;
  margin: 0;
  padding: 0;
  color: inherit;
  opacity: 1;
  transform: none;
  transition: none;
}

/* The chat/collapse glyph is a mask rather than an SVG. The old Windows rail
   used 20px while the expanded state used 18px; use one optical size. */
${Hl}::before,
${Ho}::before,
${nn} [data-sidebar-toggle]::before {
  flex: none;
  width: 18px !important;
  height: 18px !important;
  -webkit-mask-size: 18px 18px !important;
  mask-size: 18px 18px !important;
  opacity: 1;
  transform: none;
  transition: none;
}

/* A collapse commit keeps the already-icon-only activity controls painted at
   full opacity and at their final geometry. The host fades each direct shell
   child and animates the rail in from x=49; disabling only the button animation
   cannot cancel a parent opacity transition. Scope this to the short snap mark
   installed by mountSidebarSnapGuard, so ordinary workspace behaviour outside
   a sidebar toggle is unchanged. */
${rn} > * {
  opacity: 1 !important;
  transform: none !important;
  transition: none !important;
  animation: none !important;
}

${Ex} {
  transform: none !important;
  transition: none !important;
  animation: none !important;
}

/* Non-Windows narrow rails share the same discrete swap; macOS keeps its
   native fully-hidden collapse and is deliberately excluded. */
${Ch},
${rn} {
  transition: none !important;
}

/* The host fades and slides the collapsed rail's controls in (.railIn:
   opacity 0 plus a 49px translation). The activity bar now occupies the same
   coordinates in both states, so that entry animation reads as the navigation
   blinking out and back in. Keep the controls visually stable and let only the
   column track animate. */
${lt},
${It},
${ba},
${it},
${xa},
${ot},
${Nr()},
${jl},
${Ho},
${Bo} > [data-slot='sidebar.session.action'] > *,
${jo},
${jo} > div {
  animation: none !important;
}

/* The centre column is drawn above the sidebar while the frame's grid track
   animates from 0 to the expanded width. Before the track passes 56px, that
   white window edge therefore covers the rail instead of being covered by it.
   The sidebar toggle is a discrete state swap: suppress only the track and root
   width transitions for that commit, so the rail and the centre change place
   atomically. Other frame transitions (right panel, fold, viewport) keep their
   animation. */
&[data-windows-titlebar][${Bn}] [data-animating]:not([data-sidebar-drawer]) {
  transition: none !important;
}

&[data-windows-titlebar][${Bn}] [data-animating]:not([data-sidebar-drawer]) [data-slot='sidebar'] > div {
  transition: none !important;
}
}
`;var Pe=ue(require("react"),1),Oh=require("react");var zo=ue(require("react"),1);function jn(e,t,r,o,n){return t!==null?n("error.subagentUnsupported"):r?n("error.targetNotFound"):o?e.busySessionId!=null||e.undoing||e.purging?n("error.busy"):"":n("error.forbidden")}function Un({className:e,label:t,blocked:r,busy:o,trigger:n,onClick:s,t:i,children:l}){return zo.default.createElement(mr,{className:e,label:o?i("recalling"):r||t,side:"bottom",disabled:!!r||o,busy:o,"data-recall-trigger":n,onClick:s},o?zo.default.createElement("span",{className:"dsh-mr-spinner"},zo.default.createElement(aa)):zo.default.createElement(oa),l)}function Tx(e,t,r){let{source:o}=e.data,n=[o?.displayName,o?.label,o?.title,o?.name].find(a=>typeof a=="string"&&a.trim()),s=o?.kind,i=n||(s==="schedule"||s==="system"?r("source."+s):typeof s=="string"&&s!=="user"?s:""),l=i?Pe.default.createElement("span",{className:"dsh-mr-source"},i):null;return typeof t!="function"?l:t("conversation.chat.user.before",{source:o,kind:e.kind},{fallback:l})??l}var Wo=(0,Pe.memo)(function({sessionId:t,node:r,renderFactorySlot:o,loadImage:n,renderSlotChain:s,useSession:i,useChat:l,useAccess:a,recallStore:c,onRecallMessage:p,t:d}){let u=r.data,f=(0,Pe.useMemo)(()=>js(u.content),[u.content]),h=(0,Pe.useMemo)(()=>({text:f.text,attachments:f.attachments,extraBlocks:f.extraBlocks,...u.referenceLabels===void 0?{}:{referenceLabels:u.referenceLabels}}),[f,u.referenceLabels]),g=(0,Pe.useMemo)(()=>({...pp,...u.referenceLabels===void 0?{}:{sessionLabels:u.referenceLabels},...u.skillNames===void 0?{}:{skillNames:u.skillNames}}),[u.referenceLabels,u.skillNames]),b=i(W=>W.subagent),m=i(W=>W.removed),w=typeof a=="function"?a:An,E=w("session/fork"),T=w("session/prompt"),C=(typeof l=="function"?l:mp)(W=>{let te=W?.order,H=W?.nodes;if(!Array.isArray(te)||!H)return!0;for(let j=te.length-1;j>=0;j-=1){let $=H.get(te[j]);if($&&($.kind==="user"||$.kind==="steering")&&$.data?.source?.kind==="user")return $.data.seq===u.seq}return!0}),N=u.source?.kind==="user"&&Number.isSafeInteger(u.seq),M=(0,Oh.useSyncExternalStore)(W=>c.subscribe(W),()=>c.getSnapshot()),_=`seq:${u.seq}`,S=M.busySessionId===t&&M.busyTargetKey===_,I=jn(M,b,m,E!==!1&&T!==!1,d),[D,q]=(0,Pe.useState)(!1),F=(0,Pe.useRef)(null);(0,Pe.useEffect)(()=>()=>{F.current!==null&&clearTimeout(F.current)},[]);let L=(0,Pe.useCallback)(()=>{let W=h.text;typeof navigator>"u"||typeof navigator.clipboard?.writeText!="function"||Promise.resolve(navigator.clipboard.writeText(W)).then(()=>{q(!0),F.current!==null&&clearTimeout(F.current),F.current=setTimeout(()=>{q(!1)},1600)},()=>{})},[h.text]),P=up(),V=Hs(u.time,d,P),Y=r.kind==="steering"?d(C?"recall.steeringTooltip":"recall.steeringTooltipWithLater"):d(C?"recall.tooltip":"recall.tooltipWithLater");return Pe.default.createElement("div",{className:"dsh-mr-user-row","data-chat-steering-batch":r.kind==="steering"&&u.batchStart===!0?"start":void 0},Tx(r,s,d),o("conversation.chat.user.content",{content:h,loadImage:n,facts:g,interactive:!0}),Pe.default.createElement("div",{className:"dsh-mr-actions","data-busy":S?"true":void 0},V!==""?Pe.default.createElement("span",{className:"dsh-mr-time"},V):null,Pe.default.createElement(mr,{className:"dsh-mr-action",label:d(D?"copied":"copy"),side:"bottom",onClick:L},Pe.default.createElement(D?sa:oh)),N&&Pe.default.createElement(Un,{className:"dsh-mr-action",trigger:"message",label:Y,blocked:I,busy:S,t:d,onClick:()=>{p(t,u.seq)}})))});var mt=ue(require("react"),1),Mh=require("react");var Cx=Object.freeze({collapseWhitespace:!0,trimWhitespace:!0});function ql({sessionId:e,renderFactorySlot:t,useSession:r,useProjection:o,useAccess:n,recallStore:s,onRecallPending:i,t:l}){let a=o("inbox"),c=r(b=>b.subagent),p=r(b=>b.removed),u=(typeof n=="function"?n:An)("session/prompt"),f=(0,mt.useMemo)(()=>{let b=a?.["next-step"];return!Array.isArray(b)||b.length===0?hp:b.filter(m=>m?.source?.kind==="user")},[a]),h=(0,Mh.useSyncExternalStore)(b=>s.subscribe(b),()=>s.getSnapshot());if(f.length===0)return null;let g=jn(h,c,p,u!==!1,l);return mt.default.createElement("div",{className:"dsh-mr-dock","data-message-recall-pending-dock":""},mt.default.createElement("div",{className:"dsh-mr-dock-panel"},mt.default.createElement("ul",{className:"dsh-mr-dock-list","aria-label":l("pending.count",{n:f.length})},f.map(b=>{let m=js(b.content),w=m.text.replace(/\s+/g," ").trim(),E=m.attachments.length,T=E===1?l("pending.withAttachmentsOne"):E>1?l("pending.withAttachments",{n:E}):"",v=E<=1?l("pending.attachmentOnlyOne"):l("pending.attachmentOnly",{n:E}),C=w!==""?`${w}${T}`:v,N=w!==""&&typeof t=="function"?mt.default.createElement(mt.default.Fragment,null,t("conversation.user.text",{text:m.text,facts:Cx,interactive:!1,ellipsis:!0}),T!==""?mt.default.createElement("span",null,T):null):C,M=`item:${b.id}`,_=h.busySessionId===e&&h.busyTargetKey===M;return mt.default.createElement("li",{key:b.id,className:"dsh-mr-dock-row"},mt.default.createElement("span",{className:"dsh-mr-dock-badge"},l("pending.label")),mt.default.createElement("span",{className:"dsh-mr-dock-preview",title:C},N),mt.default.createElement(Un,{className:"dsh-mr-dock-btn",trigger:"pending-steering",blocked:g,busy:_,t:l,label:l("pending.recall")+" "+C,onClick:()=>{i(e,String(b.id))}},mt.default.createElement("span",null,l(_?"recalling":"pending.recall"))))}))))}var on=ue(require("react"),1),_h=require("react");var Ue=ue(require("react"),1);var me=Ue.default.createElement;function Ax(){return me("svg",{viewBox:"0 0 16 16",width:15,height:15,fill:"none",stroke:"currentColor",strokeWidth:1.4,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":!0},me("path",{d:"M2 2.8v3.3h3.3M2.2 6a6 6 0 1 1 .6 5M8 4.7V8l2.3 1.5"}))}function Rx({versions:e,currentId:t}){if(!Array.isArray(e))throw new Error("Missing versions");if(!e.length)return null;let r=[...e].sort((s,i)=>s.at-i.at||+!!s.parentId-+!!i.parentId).map((s,i)=>({...s,number:i+1})),o=new Map(r.map(s=>[s.id,s])),n=o.get(t);if(!n||o.size!==r.length||r.some(s=>!s.id))throw new Error("Invalid version list");return r.length===1?null:{rows:r.reverse(),byId:o,current:n}}function Nx({history:e,selected:t,onSelect:r,disabled:o,t:n}){let{rows:s,byId:i,current:l}=e,a=(0,Ue.useId)(),c=(0,Ue.useRef)(null),p=s.indexOf(t);(0,Ue.useEffect)(()=>{c.current?.children[p]?.scrollIntoView?.({block:"nearest"})},[p]);let d=u=>{if(o||u.isComposing)return;let f={ArrowDown:p+1,ArrowUp:p-1,Home:0,End:s.length-1}[u.key];typeof f=="number"&&(u.preventDefault(),u.stopPropagation(),s[f]&&r(s[f]))};return me("ol",{ref:c,className:"dsh-mr-versions-list",role:"listbox",tabIndex:0,"aria-label":n("versions.list"),"aria-activedescendant":a+p,"aria-disabled":o||void 0,onKeyDown:d},s.map((u,f)=>{let h=i.get(u.parentId),g=Hs(u.at,n);return me("li",{key:u.id,id:a+f,role:"option","aria-selected":u===t,"aria-current":u===l||void 0,"data-version-id":u.id,onClick:o?void 0:()=>{c.current?.focus({preventScroll:!0}),r(u)}},me("span",{className:"dsh-mr-versions-name"},"V"+u.number+"  ",u.title||n("versions.untitled")),me("span",{className:"dsh-mr-versions-meta"},g&&me("span",null,g),u===l?me("strong",null,n("versions.current")):u.archived&&me("span",null,n("versions.archived"))),h&&me("span",null,n("versions.parent",{n:h.number})))}))}function Ix({current:e,selected:t,t:r}){let o=(s,i)=>me("section",null,me("h4",null,r(i)," V"+s.number),me("div",null,s.title||r("versions.untitled")),me("span",null,r("versions.count",{n:s.messageCount})),me("p",null,s.preview||r("versions.noPreview"))),n=t.messageCount-e.messageCount;return me("div",{className:"dsh-mr-versions-compare","aria-live":"polite"},o(e,"versions.current"),t!==e&&o(t,"versions.selected"),t!==e&&me("strong",null,n===0?r("versions.sameCount"):r("versions.delta",{n:(n>0?"+":"")+n})))}function Ox({sessionId:e,versions:t,restoreVersion:r,openSession:o,blocked:n,onClose:s,t:i}){let l=(0,Ue.useId)(),[a,c]=(0,Ue.useState)(0),[p,d]=(0,Ue.useState)(null),[u,f]=(0,Ue.useState)(null),[h,g]=(0,Ue.useState)("loading"),b=(0,Ue.useRef)(null),m=(0,Ue.useRef)(null),w=h==="restoring";(0,Ue.useEffect)(()=>{let M=new AbortController;b.current=M;let{signal:_}=M;async function S(){g("loading");try{let I=await t({sessionId:e},_);if(_.aborted)return;let D=Rx(I);if(!D)return g("empty");d(D);let q=D.byId.get(D.current.parentId);f(q??D.rows.find(F=>F!==D.current)),g("ready")}catch{_.aborted||g("loadError")}}return S(),()=>{M.abort()}},[e,t,a]);let E=()=>{b.current?.abort(),s()},T=async()=>{let{signal:M}=b.current;if(!(M.aborted||n||w||u===p.current)){g("restoring");try{if(m.current?.versionId!==u.id){let _=await r({sessionId:e,versionId:u.id},M);if(M.aborted)return;if(!_?.sessionId)throw new Error("Missing restored session");m.current={versionId:u.id,sessionId:_.sessionId}}if(await o(m.current.sessionId,M)===!1)throw new Error("Session unavailable");M.aborted||E()}catch{M.aborted||g(m.current?.versionId===u.id?"openError":"restoreError")}}},v=M=>{f(M),g(m.current?.versionId===M.id?"openError":"ready")},C=h==="loadError",N=p&&u&&h!=="loading"&&!C&&h!=="empty";return me(At,{title:i("versions.title"),titleId:l,closeLabel:i("versions.close"),onClose:E,footer:me(Ue.default.Fragment,null,me("button",{type:"button",className:"dsh-mr-toast-btn",onClick:E},i("versions.cancel")),C&&me("button",{type:"button",className:"dsh-mr-toast-btn",onClick:()=>c(a+1)},i("versions.retry")),N&&u!==p.current&&me("button",{type:"button",className:"dsh-mr-toast-btn","data-primary":"true",disabled:w||!!n,onClick:T},i(w?"versions.restoring":h==="openError"?"versions.open":"versions.restore")))},N?me(Ue.default.Fragment,null,me("div",{className:"dsh-mr-versions"},me(Nx,{history:p,selected:u,onSelect:v,disabled:w,t:i}),me(Ix,{current:p.current,selected:u,t:i})),me("p",{className:"dsh-ct-dialog-message"},i("versions.scope")),n&&me("span",{role:"status"},n),(h==="restoreError"||h==="openError")&&me("span",{role:"alert"},i("versions."+h))):me("div",{role:C?"alert":"status",className:"dsh-ct-dialog-message"},i("versions."+h)))}function Lh(e){let[t,r]=(0,Ue.useState)(!1);return me(Ue.default.Fragment,null,me(mr,{className:"dsh-mr-header-btn",label:e.unavailable||e.t("versions.title"),"data-recall-trigger":"versions",disabled:!!e.unavailable,onClick:()=>r(!0)},me(Ax)),t&&!e.unavailable&&me(Ox,{...e,onClose:()=>r(!1)}))}function Zl({sessionId:e,useSession:t,useProjection:r,useChat:o,useAccess:n,recallStore:s,onRecallLatest:i,versions:l,restoreVersion:a,uiWorkspace:c,openSession:p=typeof c?.openSession=="function"?u=>c.openSession(u):void 0,t:d}){let u=t(M=>M.subagent),f=t(M=>M.removed),h=r("inbox"),g=typeof n=="function"?n:An,b=g("session/fork"),m=g("session/prompt"),E=(typeof o=="function"?o:fp)(M=>{let _=M?.order,S=M?.nodes;if(!Array.isArray(_)||!S)return!1;for(let I=_.length-1;I>=0;I-=1){let D=S.get(_[I]);if(D&&(D.kind==="user"||D.kind==="steering")&&D.data?.source?.kind==="user")return!0}return!1}),T=(0,on.useMemo)(()=>{let M=h?.["next-step"],_=h?.["next-turn"];return Array.isArray(M)&&M.some(S=>S?.source?.kind==="user")||Array.isArray(_)&&_.some(S=>S?.source?.kind==="user")},[h]),v=(0,_h.useSyncExternalStore)(M=>s.subscribe(M),()=>s.getSnapshot()),C=jn(v,u,f,b!==!1&&m!==!1,d),N=!!e&&[l,a,p].every(M=>typeof M=="function");return on.default.createElement(on.default.Fragment,null,(E||T)&&on.default.createElement(Un,{className:"dsh-mr-header-btn",trigger:"header-latest",blocked:C,t:d,label:d(T?"header.recallPending":"header.recallLast"),busy:v.busySessionId===e&&v.busyTargetKey==="latest",onClick:()=>{i(e)}}),N&&on.default.createElement(Lh,{key:e,sessionId:e,versions:l,restoreVersion:a,openSession:p,blocked:C,t:d,unavailable:u!==null?d("versions.subagent"):f?d("error.targetNotFound"):""}))}var sn=ue(require("react"),1);var Mx={original:"M2.8 13.5 8 2.5l5.2 11M4.6 9.7h6.8",bilingual:"M1 13.5 4.5 5 8 13.5M2.2 10.5h4.6M10.9 1.8v1.9M7.6 3.7h7.1M13 3.7c-.6 3.2-2.2 5.4-4.7 6.7M9 5.5c1.2 2.2 3.1 4 5.7 4.9",zh:"M8 1.6v2.3M1.8 4h12.4M11.4 4c-.9 4.9-3.9 8.1-9.2 10M4.1 6.2c1.8 3.9 5.2 6.3 9.7 7.8"};function Lx({mode:e}){return sn.default.createElement("svg",{viewBox:"0 0 16 16",width:15,height:15,fill:"none","aria-hidden":!0,focusable:!1},sn.default.createElement("path",{d:Mx[e],stroke:"currentColor",strokeWidth:1.4,strokeLinecap:"round",strokeLinejoin:"round"}))}function Kl({t:e,shortcut:t,disabled:r=!1}){let o=(0,sn.useSyncExternalStore)(Rn,Bt,Bt),n=o.enabled===!1?"original":o.mode,s=[e(n==="original"?"chatZh.toggleOff":n==="zh"?"chatZh.toggleZh":"chatZh.toggleBilingual"),typeof t=="string"&&t.trim(),o.translator===!1&&e("chatZh.dictionaryMode")].filter(Boolean).join(" · ");return sn.default.createElement(mr,{className:"dsh-mr-header-btn",disabled:r,label:s,side:"bottom",onClick:()=>{let i=Zs(o);Er({enabled:i.enabled,mode:i.mode,target:o.target,dict:o.dict}),qs({chatZh:i.enabled,chatZhMode:i.mode}).then(l=>{l===!1&&Er({enabled:o.enabled,mode:o.mode,target:o.target,dict:o.dict})})}},sn.default.createElement(Lx,{mode:n}))}var Ee=ue(require("react"),1),Ph=require("react");function _x(e){let t=String(e),r=Math.max(t.lastIndexOf("/"),t.lastIndexOf("\\"));return r>=0?t.slice(r+1):t}function Dh(e,t=3){let r=e.slice(0,t).map(_x);return e.length>t?`${r.join("、")}…`:r.join("、")}function Gl(e,t){if(e.kind==="error")return{title:t(e.errorKey||"error.failed"),subtitle:"",warning:""};if(e.kind==="restored")return{title:t("toast.restored"),subtitle:"",warning:""};let r,o=Math.max(0,(e.removedMessageCount??1)-1);e.kind==="pending-recalled"?r=t("toast.pendingRecalled"):o===1?r=t("toast.recalledMultipleOne"):o>1?r=t("toast.recalledMultiple",{n:o}):r=t("toast.recalledSingle");let n=[];e.draftStatus==="filled"?n.push(t("toast.backfilled")):e.draftStatus==="preserved"&&n.push(t("toast.draftPreserved"));let s=e.attachmentCount??0;s===1?n.push(t("toast.attachmentsNoteOne")):s>1&&n.push(t("toast.attachmentsNote",{n:s}));let i=e.lostDraftAttachmentCount??0;i===1?n.push(t("toast.lostDraftAttachmentsOne")):i>1&&n.push(t("toast.lostDraftAttachments",{n:i})),e.archiveWarning&&n.push(t("toast.archiveWarning"));let l=(e.cleanedCount??0)+(e.purgedCount??0);l>0&&n.push(t("toast.cleanedCreated",{n:l}));let a=[];e.hadToolCalls&&a.push(t("toast.toolsWarning"));let c=Array.isArray(e.untracked?.created)?e.untracked.created:[],p=Array.isArray(e.untracked?.modified)?e.untracked.modified:[],d=Array.isArray(e.untracked?.deleted)?e.untracked.deleted:[];return c.length>0&&a.push(t("toast.untrackedCreated",{n:c.length,names:Dh(c)})),p.length+d.length>0&&a.push(t("toast.untrackedChanges",{n:p.length+d.length,names:Dh([...p,...d])})),{title:r,subtitle:n.join(" · "),warning:a.join(" ")}}function Vl({recallStore:e,onUndo:t,onReplaceDraft:r,onPurgeResidues:o,onDismiss:n,t:s}){let i=(0,Ph.useSyncExternalStore)(C=>e.subscribe(C),()=>e.getSnapshot()),{toast:l,undoing:a,purging:c}=i,[p,d]=(0,Ee.useState)(!1),u=l?.id??null,f=l?.durationMs??2e3,h=l?.kind==="error"&&l.canUndo||!!l?.untracked&&["created","modified","deleted"].some(C=>(l.untracked[C]?.length??0)>0);if((0,Ee.useEffect)(()=>{d(!1)},[u]),(0,Ee.useEffect)(()=>{if(u===null||p||a||c||h)return;let C=setTimeout(()=>{n()},f);return()=>{clearTimeout(C)}},[u,f,p,a,c,h,n]),(0,Ee.useEffect)(()=>{if(u===null||a||typeof window>"u")return;let C=N=>{N.key==="Escape"&&(gp(N)||n())};return window.addEventListener("keydown",C),()=>{window.removeEventListener("keydown",C)}},[u,a,n]),!l)return null;let{title:g,subtitle:b,warning:m}=Gl(l,s),w=l.tone??"success",E=l.draftStatus==="preserved"&&(!!l.pendingDraftText||Array.isArray(l.pendingAttachments)&&l.pendingAttachments.length>0),T=!!l.canUndo,v=Array.isArray(l.untracked?.created)&&l.untracked.created.length>0;return Ee.default.createElement("div",{className:"dsh-mr-overlay","data-message-recall-overlay":""},Ee.default.createElement("div",{className:"dsh-mr-toast","data-tone":w,"data-paused":p||a||c||h?"true":void 0,role:w==="error"?"alert":"status","aria-live":w==="error"?"assertive":"polite","aria-atomic":!0,onMouseEnter:()=>{d(!0)},onMouseLeave:()=>{d(!1)},onFocusCapture:()=>{d(!0)},onBlurCapture:C=>{C.currentTarget.contains(C.relatedTarget)||d(!1)}},Ee.default.createElement("span",{className:"dsh-mr-toast-icon","aria-hidden":!0},Ee.default.createElement(w==="success"?sa:sh)),Ee.default.createElement("div",{className:"dsh-mr-toast-body"},Ee.default.createElement("span",{className:"dsh-mr-toast-title"},g),b!==""?Ee.default.createElement("span",{className:"dsh-mr-toast-sub"},b):null,m!==""?Ee.default.createElement("span",{className:"dsh-mr-toast-warn"},m):null),Ee.default.createElement("div",{className:"dsh-mr-toast-actions"},E?Ee.default.createElement("button",{type:"button",className:"dsh-mr-toast-btn",disabled:a||c,onClick:r},s("toast.replaceDraft")):null,v?Ee.default.createElement("button",{type:"button",className:"dsh-mr-toast-btn",disabled:a||c,onClick:()=>{o()}},s(c?"toast.cleaning":"toast.cleanup")):null,T?Ee.default.createElement("button",{type:"button",className:"dsh-mr-toast-btn","data-primary":"true",disabled:a||c,onClick:()=>{t()}},a?Ee.default.createElement("span",{className:"dsh-mr-spinner"},Ee.default.createElement(aa)):Ee.default.createElement(oa),Ee.default.createElement("span",null,s(a?"toast.undoing":"toast.undo"))):null,Ee.default.createElement("button",{type:"button",className:"dsh-mr-toast-close","aria-label":s("toast.close"),disabled:a||c,onClick:n},Ee.default.createElement(ah))),Ee.default.createElement("span",{className:"dsh-mr-toast-progress","aria-hidden":!0,style:{animationDuration:`${f}ms`}})))}var we="__chat-toolbox-ungrouped__";function er(e){return Array.isArray(e)?e:[]}function ka(e){return typeof e=="string"&&e!==""}function Or(e){return er(e).filter(t=>t!==null&&typeof t=="object"&&!Array.isArray(t))}function Sa(e,t){let r=typeof e?.title=="string"?e.title.trim():"";return r&&r!=="default-workspace"?r:(typeof t=="function"?t("workspace.defaultName"):"")||r||e?.path||""}function Yl(e,t,r){if(t===we)return typeof r=="function"?r("workspace.ungrouped"):"Ungrouped";let o=Or(e).find(n=>n.workspaceId===t);return o?Sa(o,r)||o.path||String(t):""}function Ea(e){let t=e?.byId;if(!(!t||typeof t!="object"))for(let r of Object.keys(t)){let o=t[r];if((o?.retainedBy?.mainView??0)>0)return o.id}}function Mr(e){let t=new Map;for(let r of er(e)){let o=r?.workspaceId;if(ka(o))for(let n of er(r?.sessionIds))t.has(n)||t.set(n,o)}return t}function Xl(e,t,r=[],o=Mr(e),n=Ea(t)){let s=new Set(er(r));return er(t?.ids).some(i=>{if(o.has(i)||s.has(i))return!1;let l=t?.byId?.[i];return!l||l.origin==="subagent"?!1:!l.blank||i===n})}function qo(e,t,r=[],o,n){let s=Or(e).map(i=>i.workspaceId).filter(ka);return Xl(e,t,r,o,n)&&s.push(we),s}function Ta(e,t,r){if(!Array.isArray(e)||e.length===0)return;if(e.length===1)return e[0];let o=e.indexOf(t);if(o===-1)return e[0];let n=r>0?1:-1;return e[(o+n+e.length)%e.length]}function Dx(e,t,r){if(e.length===0)return we;let o=t.indexOf(r);if(o>=0){let n=new Set(e);for(let s=1;s<t.length;s++){let i=t[o+s];if(n.has(i))return i;let l=t[o-s];if(n.has(l))return l}}return e[0]}function Ca(e,t,r,o=Date.now(),n=[],s=Mr(t)){let i=Ea(r),l=qo(t,r,n,s,i??null),a=i===void 0?void 0:s.get(i),c=e?.view,p=e?.lastMainId,d=e?.initialized===!0,u=e?.pendingView,f=e?.pendingSince??0;return d||(c=a??(i!==void 0?we:l[0]??we),p=i,d=!0),u&&(l.includes(u)?i!==void 0&&(a??we)===u||o-f>15e3?u=void 0:c=u:u=void 0),!u&&i!==p&&(i!==void 0&&(c=a??we),p=i),l.includes(c)?c===we&&a!==void 0&&er(e?.order).every(h=>h===we)&&(c=a):i!==void 0&&a===void 0&&l.includes(we)?c=we:a!==void 0&&l.includes(a)?c=a:c=Dx(l,er(e?.order),c),{view:c,lastMainId:p,initialized:d,order:l,pendingView:u,pendingSince:f}}function $h(e,t,r,o){let n=new Set(er(r)),s,i=-1/0;for(let l of er(e)){let a=t?.byId?.[l];if(!a||a.blank||a.origin==="subagent"||n.has(l)||o?.has(l))continue;let c=Number(a.updatedAt)||0;(s===void 0||c>i||c===i&&l<s)&&(s=l,i=c)}return s}function Jl(e,t,r=[]){if(!(!e||e.workspaceId===we))return $h(e.sessionIds,t,r)}function Ql(e,t,r=[]){return $h(t?.ids,t,r,Mr(e))}function Aa(e,{workspaces:t,sessions:r,archivedIds:o}){if(e===we){let i=Ql(t,r,o);return i?{kind:"session",sessionId:i}:null}let n=Or(t).find(i=>i.workspaceId===e);if(!n)return null;let s=Jl(n,r,o);return s?{kind:"session",sessionId:s}:{kind:"workspace",workspaceId:e}}function Px(e){return e===""?we:e}function Ra(e,t,r){if(typeof e!="string")return!0;if(e.startsWith("workspace:"))return!1;if(e.startsWith("session:")){let o=e.slice(8),n=r.get(o);return t===we?n===void 0:n===t}return e.startsWith("overflow:")?Px(e.slice(9))===t:!0}function ec({workspaces:e,sessions:t,t:r},o=Mr(e)){let n=new Map,s=new Map;function i(a,c,p){if(typeof c!="string"||!c)return;let d=a.get(c);d===void 0?a.set(c,p):d instanceof Set?d.add(p):d!==p&&a.set(c,new Set([d,p]))}function l(a,c){typeof a=="string"&&(i(n,a,c),i(n,a.split(/[\\/]/).filter(Boolean).pop(),c))}for(let a of Or(e)){let c=a.workspaceId;ka(c)&&(i(n,Sa(a,r),c),i(n,a.title,c),l(a.path,c))}i(n,r?.("workspace.ungrouped"),we);for(let[a,c]of Object.entries(t?.byId??{})){let p=o.has(a);p||l(c?.cwd,we);let d=p?o.get(a):we;ka(d)&&!c?.blank&&typeof c?.title=="string"&&i(s,c.title.trim(),d)}return a=>{let c=er(a).filter(d=>typeof d=="string").map(d=>d.trim()),p;for(let d of[n,s]){for(let u of c){let f=d.get(u);if(f===void 0)continue;let h=f instanceof Set?f:new Set([f]);if(p=p?new Set([...p].filter(g=>h.has(g))):h,!p.size)return}if(p?.size===1)return p.values().next().value}}}function Fh(e,t){return ec(t)(e)}var Zo=()=>{};function $x(e,t){if(!e?.matches('[role="menuitem"]'))return;let o=e.closest('[role="menu"]')?.style.getPropertyValue("position-anchor");if(!o)return;let s=e.parentElement.parentElement.querySelectorAll('button[role="menuitem"]');if(!(s.length!==2||s[0]!==e||!s[1].hasAttribute("aria-label"))){for(let i of t.querySelectorAll(`${He} nav button[aria-haspopup="menu"][aria-expanded="true"]`))if(i.parentElement.style.getPropertyValue("anchor-name")===o)return i.closest("nav")}}function Bh({sessions:e,uiWorkspace:t},r=globalThis.document){if(!r?.addEventListener||!e?.list||!t?.openSession)return Zo;let o,n,s="[data-slot='main.conversation']",i=l=>{let a=l.target?.closest?.("button"),c=a?.closest("nav")??$x(a,r),p=(c??a)?.closest(He),d=p?.closest(wn)??p?.parentElement?.parentElement;if(!d||d.hasAttribute("data-sidebar-drawer")||a.disabled||l.defaultPrevented)return;let u=d.getAttribute("data-sidebar-collapsed")==="true";if(a.matches("[data-sidebar-toggle]")){if(n!=null&&cancelAnimationFrame(n),n=void 0,u&&o&&!d.querySelector(s)){let h=o;o=void 0,e.list.getSnapshot().byId?.[h]&&t.openSession(h)}return}if(!c?.matches(Nh)||a.hasAttribute("aria-haspopup")||a.getAttribute("aria-disabled")==="true"||a!==a.parentElement.querySelector("button"))return;let f=Ea(e.list.getSnapshot());(d.querySelector(s)||!o)&&(o=f),!(u||n!=null)&&(n=requestAnimationFrame(()=>{n=void 0,!(!d.isConnected||d.hasAttribute("data-sidebar-drawer")||d.querySelector(s)||d.getAttribute("data-sidebar-collapsed")==="true")&&d.querySelector(`${He} [data-sidebar-toggle]`)?.click()}))};return r.addEventListener("click",i,!0),()=>{r.removeEventListener("click",i,!0),n!=null&&cancelAnimationFrame(n)}}function tc(){if(!globalThis.document?.body||typeof MutationObserver!="function")return Zo;let e=document.documentElement,t,r=()=>e.removeAttribute(Bn),o=new MutationObserver(n=>{n.some(s=>s.attributeName==="data-sidebar-collapsed")&&(e.setAttribute(Bn,""),clearTimeout(t),t=setTimeout(r,250))});return o.observe(document.body,{attributes:!0,subtree:!0,attributeFilter:["data-sidebar-collapsed"]}),()=>{o.disconnect(),clearTimeout(t),r()}}function rc(){if(!globalThis.window?.addEventListener)return Zo;let e=t=>{let r=Number(t.deltaY);if(t.defaultPrevented||t.ctrlKey||!r||Math.abs(t.deltaX??0)>Math.abs(r))return;let o=vt(t.target)?.closest("nav");if(!o?.matches(Rh))return;let n=o.scrollHeight-o.clientHeight,s=o.scrollTop??0;n>=1&&(r>0?s<n-.5:s>.5)&&t.stopPropagation()};return window.addEventListener("wheel",e,{capture:!0,passive:!0}),()=>window.removeEventListener("wheel",e,{capture:!0})}function Hh(e,t){if(!globalThis.document?.addEventListener)return Zo;let r,o,n,s;function i(d){d!==n&&(s?.(),n=d,s=d&&t(d,l))}function l(){(!r?.isConnected||!r.matches(e))&&(r=null),(!o?.isConnected||!o.matches(e))&&(o=null),i(r||o)}let a=d=>{let u=d.type==="focusin",f=vt(d.target)?.closest("button");!f||f===(u?r:o)||!f.closest(He+", [data-chat-toolbox-dock-host]")||!f.matches(e)||(u?r=f:o=f,i(f))},c=d=>{let u=d.type==="focusout",f=u?r:o;!f?.contains(d.target)||d.relatedTarget?.nodeType&&f.contains(d.relatedTarget)||(u?r=null:o=null,l())},p={pointerover:a,focusin:a,pointerout:c,focusout:c};for(let[d,u]of Object.entries(p))document.addEventListener(d,u,!0);return()=>{for(let[d,u]of Object.entries(p))document.removeEventListener(d,u,!0);s?.()}}function Fx(e,t){let r=e.ownerDocument;if(!r?.body||r.activeElement!==e||!e.matches(":focus-visible")||e.hasAttribute("aria-describedby"))return;let o=r.createElement("div");o.className="dsh-mr-tooltip",o.setAttribute("role","tooltip"),o.textContent=t,r.body.appendChild(o);let n=e.getBoundingClientRect();o.style.left=`${Math.max(8,Math.min(n.right+8,r.documentElement.clientWidth-o.offsetWidth-8))}px`,o.style.top=`${Math.max(8,Math.min(n.top,r.documentElement.clientHeight-o.offsetHeight-8))}px`;let s=()=>{o.remove(),r.removeEventListener("keydown",i,!0),r.removeEventListener("scroll",s,!0),e.removeEventListener("blur",s)},i=l=>{l.key==="Escape"&&s()};return r.addEventListener("keydown",i,!0),r.addEventListener("scroll",s,!0),e.addEventListener("blur",s),s}function nc(){return Hh(Ih,e=>{let t=e.getAttribute("title"),r=t||e.getAttribute("aria-label")||e.textContent?.trim();if(!r)return;let o=En(e,r);o!==t&&e.setAttribute("title",o);let n=Fx(e,o);return()=>{n?.(),!(o===t||e.getAttribute("title")!==o)&&(t===null?e.removeAttribute("title"):e.setAttribute("title",t))}})}function Bx(e){let t=e.getAttribute("aria-describedby")?.trim();for(let n of t?t.split(/\s+/):[]){let s=document.getElementById(n)?.closest(zi);if(s&&!s.contains(e))return s}let r=e.getAttribute("aria-label")?.trim();if(!r)return null;let o=null;for(let n of document.body.querySelectorAll(zi))if(!(n.contains(e)||n.textContent.trim()!==r||!n.offsetHeight)){if(o)return null;o=n}return o}function oc(){return typeof MutationObserver!="function"?Zo:Hh(Ui,(e,t)=>{let r,o;function n(){r?.removeAttribute("data-mr-session-tip"),r?.style.removeProperty("--dsh-mr-tip-inset")}function s(){let a=Bx(e);if(r!==a&&n(),r=a,!r)return;let c=e.getBoundingClientRect(),p=Math.max(12,Math.min(c.left,window.innerWidth-r.offsetWidth-12)),d=c.top>=r.offsetHeight+18?`auto auto ${window.innerHeight-c.top+6}px`:`${Math.max(12,Math.min(c.bottom+6,window.innerHeight-r.offsetHeight-12))}px auto auto`;r.style.setProperty("--dsh-mr-tip-inset",`${d} ${p}px`),r.setAttribute("data-mr-session-tip",""),o=r.style.cssText}function i({target:a,attributeName:c,addedNodes:p,removedNodes:d}){if(a===r&&c==="style")return r.style.cssText!==o;if(a===e||a===r||a===document.documentElement||c==="data-side"||c&&a.contains(e)||vt(a)?.closest("[data-side]"))return!0;for(let u of[p,d])for(let f of u)if(f.matches?.("[data-side]")||f.querySelector?.("[data-side]"))return!0;return!1}let l=new MutationObserver(a=>{if(!e.isConnected)return t();a.some(i)&&(e.matches(Ui)?s():t())});return l.observe(document.documentElement,{childList:!0,attributeFilter:["style"]}),l.observe(document.body,{childList:!0,subtree:!0,characterData:!0,attributeFilter:["data-side","style","aria-label","aria-describedby","role","id","data-slot","data-sidebar-collapsed"]}),window.addEventListener("resize",s),s(),()=>{l.disconnect(),window.removeEventListener("resize",s),n()}})}var kt=ue(require("react"),1);function jh(e){let t=new Set,r=new Map,o=c=>`chat-toolbox.workspace-unread.v1:${c}`,n=new Set,s=new Set;function i(c){if(!r.has(c)){let p=!1;try{p=e?.localStorage?.getItem(o(c))==="1"}catch{}r.set(c,p)}return r.get(c)}function l(c,p){if(i(c)!==p){r.set(c,p);try{p?e?.localStorage?.setItem(o(c),"1"):e?.localStorage?.removeItem(o(c))}catch{}}}function a(){for(let c of t)c()}return{update(c,p,d,u){let f=new Set(Array.isArray(d)?d:[]),h=new Set;n=new Set;let g;for(let b of Array.isArray(c.ids)?c.ids:[]){let m=c.byId?.[b];if(!m||m.origin==="subagent"||f.has(b))continue;let w=p.get(b)??we;u&&m.retainedBy?.mainView>0&&(g=w),m.running===!0?(h.add(b),n.add(w)):m.running===!1&&s.has(b)&&l(w,!0)}s=h,g&&l(g,!1),a()},visit(c){l(c,!1),a()},snapshot:c=>(n.has(c)?1:0)|(i(c)?2:0),subscribe(c){return t.add(c),()=>t.delete(c)},dispose:()=>t.clear()}}var zn="chatToolboxWorkspaceSwitcher",sc="chat-toolbox/workspace-switcher",Go="chat-toolbox.workspace-switcher",qn="chat-toolbox.workspace-switcher-current",tr="data-chat-toolbox-workspace-switcher",Uh="data-chat-toolbox-workspace-view",Ko="data-chat-toolbox-workspace-hidden",Wn="data-chat-toolbox-workspace-name",Wh="data-chat-toolbox-workspace-more",qh="data-chat-toolbox-workspace-plus",Na="data-chat-toolbox-search-result",Hx="data-chat-toolbox-workspace-switcher-styles",Oa=4,CE=140+4*Oa,jx=300;var Ux=48,zx=260,Ma=180,Wx=kt.default.createElement("svg",{viewBox:"0 0 16 16",width:16,height:16,fill:"none","aria-hidden":!0},kt.default.createElement("path",{d:"M2.2 4.4C2.2 3.63 2.83 3 3.6 3h3.1l1.5 1.6h4.2c.77 0 1.4.63 1.4 1.4v5.4c0 .77-.63 1.4-1.4 1.4H3.6c-.77 0-1.4-.63-1.4-1.4V4.4Z",stroke:"currentColor",strokeWidth:1.25,strokeLinejoin:"round"})),qx=kt.default.createElement("svg",{viewBox:"0 0 16 16",width:16,height:16,fill:"none","aria-hidden":!0},kt.default.createElement("path",{d:"m3.4 8.2 3 3 6.2-6.4",stroke:"currentColor",strokeWidth:1.5,strokeLinecap:"round",strokeLinejoin:"round"}));function Vo({icon:e}){let t=e?.key===qn?qx:Wx;return e?.activity?kt.default.createElement(kt.default.Fragment,null,t,kt.default.createElement(Zx,e.activity)):t}function Zx({subscribe:e,getSnapshot:t,label:r,unreadLabel:o}){let n=kt.default.useSyncExternalStore(e,t,t);return kt.default.createElement(kt.default.Fragment,null,kt.default.createElement("span",{className:"dsh-mr-ws-activity",hidden:!(n&1),role:"img","aria-label":r,title:r}),(n&2)!==0&&kt.default.createElement("i",{className:"dsh-mr-ws-unread",role:"img","aria-label":o,title:o}))}function ac(e,t,r=Date.now()){if(!Number.isFinite(t)||t===0)return{direction:0,accumulated:0,resetAt:r+Ma};if(r<(e?.lockedUntil??0))return{direction:0,accumulated:0};let o=(e?.accumulated??0)+t;return Math.abs(o)<Ux?{direction:0,accumulated:o,resetAt:r+Ma}:{direction:o>0?1:-1,accumulated:0,lockedUntil:r+zx,resetAt:r+Ma}}function Ia(e){try{return e?.getSnapshot?.()}catch{return}}function zh(e){return!e||typeof e.click!="function"?!1:(e.click(),!0)}var Kx='<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><circle cx="3" cy="8" r="1.25" fill="currentColor"/><circle cx="8" cy="8" r="1.25" fill="currentColor"/><circle cx="13" cy="8" r="1.25" fill="currentColor"/></svg>',Gx='<svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true"><path d="M8 3.2v9.6M3.2 8h9.6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';function La(e){let{workspaces:t,sessions:r,uiWorkspace:o,contextMenus:n,remoteAccess:s,slots:i,minSidebarWidth:l=jx,t:a=R=>R,document:c=globalThis.document,window:p=globalThis.window,onError:d=(R,z)=>console.warn(`chat-toolbox: ${R}`,z)}=e;if(!c||typeof c.querySelector!="function")return()=>{};let u=!1,f={view:void 0,lastMainId:void 0,initialized:!1,order:[]},h=null,g=null,b=null,m=null,w=null,E=null,T=!1,v={accumulated:0,lockedUntil:0,resetAt:0},C=null,N=new Set,M,_,S,I,D,q,F=!1,L=new Map,P=new Set,V=new Set,Y=null,W=null,te=null,H,j=null,$,Z,A=()=>Ia(t?.list)??{},x=()=>A().items??[],y=()=>Ia(r?.list)??{byId:{},ids:[]};function k(){let R=A();return{workspaces:R.items??[],sessions:y(),archivedIds:R.archivedSessionIds??[]}}function O(){let{workspaces:R,sessions:z,archivedIds:re}=k();return qo(R,z,re)}let U=()=>Ia(n?.active),G=()=>{if($)return $;try{for(let R of i?.entries?.("root")??[]){if(typeof R?.store?.create!="function")continue;let z=R.store.create();if(typeof z?.actions?.setSidebar=="function")return $=z,z}}catch{}},ee=()=>Or(x()).find(R=>R.workspaceId===f.view),pe=()=>Yl(x(),f.view,a),Ne=0;async function $e(R){let z=++Ne,re=Aa(R,k());if(f={...f,pendingView:re?R:void 0,pendingSince:re?Date.now():0},!!re)try{if((re.kind==="session"?await o?.openSession?.(re.sessionId):await o?.openWorkspace?.(re.workspaceId))===!1)throw new Error("Navigation declined");!u&&z===Ne&&Wa()&&Lr.visit(R)}catch(ae){if(u||z!==Ne)return;H=R,d("workspace switch navigation failed",ae)}}function ge(){!b||!p||typeof p.requestAnimationFrame!="function"||(b.setAttribute("data-switching",""),j!==null&&clearTimeout(j),j=setTimeout(()=>b?.removeAttribute("data-switching"),180))}function bt(R,z=O()){if(z.includes(R)){if(R===f.view&&R!==H){f.pendingView||Lr.visit(R),n?.close?.();return}H=void 0,f={...f,view:R,order:z},U()?.kind===zn&&n?.close?.(),$e(R),ge(),Lt("selection")}}function Mt(R){let z=O();if(z.length<2)return;let re=Ta(z,f.view,R);re&&re!==f.view&&bt(re,z)}function Te(R){if(R.defaultPrevented||R.ctrlKey||R.metaKey||R.altKey||U()!==null||!vt(R.target)?.closest(`[${Wn}]`)||Math.abs(Number(R.deltaX??0))>Math.abs(Number(R.deltaY??0)))return;let z=Number(R.deltaY??0);if(!Number.isFinite(z)||z===0)return;let re=R.deltaMode===1?z*16:R.deltaMode===2?z*400:z;R.preventDefault(),R.stopPropagation();let ae=ac(v,re,Date.now());v={...v,...ae},C!==null&&clearTimeout(C),C=setTimeout(()=>{v.accumulated=0},Ma),ae.direction!==0&&Mt(ae.direction)}function zt(){if(!n||typeof n.open!="function"||!b)return;let R=b.getBoundingClientRect();n.open({kind:zn,value:{workspaceId:f.view}},{x:R.left,y:R.bottom})}function rr(R){let z=f.view;if(!z||z===we)return!1;try{let ae=s?.source?.("workspace",z,R)?.getSnapshot?.();return typeof ae=="boolean"?ae:!0}catch{return!0}}function ce(R,z,re){if(!R||R.querySelector("svg"))return;let ae=z?.querySelector?.("svg");ae?R.replaceChildren(ae.cloneNode(!0)):R.innerHTML=re}function ye(R,z,re){R&&(re==null?R.hasAttribute(z)&&R.removeAttribute(z):R.getAttribute(z)!==re&&R.setAttribute(z,re))}function Wt(){let R=U();ye(b,"aria-expanded",R?.kind===zn?"true":null);let z=R?.kind==="workspace"&&R.value?.workspaceId===f.view;ye(m,"aria-expanded",z?"true":null)}function Kn(R,z,re,ae,se){if(!R)return;let Fe=re?"":"none";R.style.display!==Fe&&(R.style.display=Fe),re&&(ye(R,"aria-label",ae),ye(R,"data-tooltip",En(se,ae)),ce(R,se,z==="more"?Kx:Gx))}function Ua(){let R=ee();if(!R||!n||!m)return;let z=m.getBoundingClientRect();n.open({kind:"workspace",value:{workspaceId:R.workspaceId,path:R.path,displayTitle:pe()}},{x:z.left,y:z.bottom})}async function za(R){R?.stopPropagation?.();let z=ee();if(z)try{await o?.startSession?.(z.workspaceId)}catch(re){u||d("workspace session creation failed",re)}}function le(R){R?.stopPropagation?.(),Ua()}function be(R){for(let z of R.children??[])z!==h&&z.tagName==="SPAN"&&qt(z,!0)}function Me(){clearTimeout(Y),Y=null,W?.remove?.(),W=null,te=null}function Je(R){Me(),c.body&&(te=R,Y=setTimeout(()=>{if(u||R!==te||!R.isConnected)return;let z=R.getAttribute("data-tooltip");if(!z||R.style.display==="none")return;let re=R.getBoundingClientRect(),ae=c.createElement("div");ae.className="dsh-mr-tooltip",ae.setAttribute("role","tooltip"),ae.textContent=z,ae.style.left=`${Math.max(8,re.left+re.width/2)}px`,ae.style.top=`${re.bottom+8}px`,ae.style.transform="translateX(-50%)",c.body.appendChild(ae),W=ae},500))}function Ge(R){if(!R)return;let z=()=>Je(R),re=()=>{te===R&&Me()};R.addEventListener("pointerenter",z),R.addEventListener("focus",z),R.addEventListener("pointerleave",re),R.addEventListener("blur",re),R.addEventListener("click",Me)}function St(){wc(),Me(),h?.remove?.(),h=null,b=null,m=null,w=null,g=null}function wc(){if(g)for(let R of g.children??[])R!==h&&R.tagName==="SPAN"&&R.removeAttribute(Ko)}function Gn(R,z){if(D=R?.querySelector('input[type="text"]'),!D||!z.length)return St(),!1;if(g===R&&h?.isConnected)return be(R),!0;h&&St(),g=R,be(R),h=c.createElement("div"),h.setAttribute(tr,""),h.innerHTML=`
      <button type="button" data-chat-toolbox-workspace-name aria-haspopup="menu"></button>
      <span class="dsh-mr-ws-actions">
        <button type="button" data-chat-toolbox-workspace-more aria-haspopup="menu" aria-label=""></button>
        <button type="button" data-chat-toolbox-workspace-plus aria-label=""></button>
      </span>`,b=h.querySelector(`[${Wn}]`),m=h.querySelector(`[${Wh}]`),w=h.querySelector(`[${qh}]`),b.setAttribute("data-context-menu-trigger",""),m.setAttribute("data-context-menu-trigger","");let re=c.createElement("span");re.className="dsh-mr-ws-name",b.appendChild(re);let ae=c.createElement("span");return ae.className="dsh-mr-ws-chevron",ae.setAttribute("aria-hidden","true"),ae.innerHTML='<svg viewBox="0 0 12 12" width="10" height="10"><path d="M3 4.5L6 7.5L9 4.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',b.appendChild(ae),b.addEventListener("click",zt),b.addEventListener("wheel",Te,{passive:!1}),m.addEventListener("click",le),w.addEventListener("click",za),Ge(m),Ge(w),R.insertBefore(h,R.firstChild),!0}function qt(R,z){R.hasAttribute(Ko)!==z&&(z?R.setAttribute(Ko,""):R.removeAttribute(Ko))}function Vn(R){L.delete(R),R.removeAttribute(Na),V.has(R)||qt(R,!1)}function kc(){for(let R of V)qt(R,!1);V.clear();for(let R of L.keys())Vn(R);P.clear(),F=!1,q=S=I=void 0,c.documentElement?.removeAttribute?.(Uh)}function rf(R){let z=V;V=new Set;let re=(fe,Be)=>{Be&&V.add(fe),qt(fe,Be)},ae=[],se,Fe="workspace:"+(f.view===we?"":f.view);for(let fe of R.querySelectorAll(Wi)){let Be=fe.getAttribute?.("data-row-key");Be&&(L.has(fe)&&L.delete(fe),fe.hasAttribute(Na)&&fe.removeAttribute(Na),re(fe,!Ra(Be,f.view,_)),Be.startsWith("workspace:")&&(ae.push(fe),Be===Fe&&(se??=fe)))}let We=new Set;for(let fe=se?.parentElement;fe;fe=fe.parentElement)We.add(fe);se&&se.getAttribute("aria-expanded")!=="true"&&zh(se);for(let fe of ae){let Be=fe.parentElement;if(!Be)continue;let pr=We.has(Be);re(Be,fe!==se&&(f.view===we||!pr)),pr&&fe!==se&&fe.getAttribute("aria-expanded")!=="true"&&zh(fe)}for(let fe of z)V.has(fe)||qt(fe,!1);return se}function Sc(R,z,re){if(!!!D?.value?.trim()){if(F)for(let se of L.keys())Vn(se);F=!1,q=void 0,P.clear();return}if(R||!F){for(let se of L.keys())(!S.contains(se)||!se.matches(jr)||se.hasAttribute("data-row-key"))&&Vn(se);for(let se of S.querySelectorAll(jr))!se.hasAttribute("data-row-key")&&!L.has(se)&&P.add(se)}F=!0;for(let se of P){if(!S.contains(se)||se.hasAttribute("data-row-key")||!se.matches(jr))continue;ye(se,Na,"");let Fe=[...se.querySelectorAll("span")].filter(We=>!We.children.length).map(We=>We.textContent??"");L.set(se,Fe)}for(let se of z?L.keys():P){let Fe=L.get(se);Fe&&(q??=ec({...re??k(),t:a},_),qt(se,q(Fe)!==f.view))}P.clear()}function nf(){if(!Number.isFinite(l)||l<=0)return;let R=G();if(!R)return;let z=Number(Ia(R)?.layoutInfo?.sidebar);if(!Number.isFinite(z)||z===0||z>=l){Z=void 0;return}let re=c.querySelector?.(wn);if(!(re?.getAttribute?.("data-sidebar-collapsed")==="true"||re?.hasAttribute?.("data-sidebar-drawer"))&&Z!==z){Z=z;try{R.actions.setSidebar(l)}catch{}}}let Lr=jh(p),Jo,Wa=()=>!c.hidden&&c.hasFocus?.()!==!1;function Yn(){if(!u){if(!_||N.has("workspaces")){let R=A();_=Mr(R.items),Jo=R.archivedSessionIds}Lr.update(y(),_,Jo,Wa())}}function Ec(R){return{key:R===f.view?qn:Go,activity:{label:a("workspace.running"),unreadLabel:a("workspace.unread"),getSnapshot:()=>Lr.snapshot(R),subscribe:Lr.subscribe}}}function Tc(R){if(u)return;let z=R.has("tree");(z||R.has("layout"))&&nf();let re=R.has("workspaces")||!_,ae=re||R.has("sessions"),se;(ae||R.has("selection")||f.pendingView)&&(se=k(),re&&(_=Mr(se.workspaces),Jo=se.archivedIds,Lr.update(se.sessions,_,Jo,Wa())),ae&&(q=void 0),f=Ca(f,se.workspaces,se.sessions,void 0,se.archivedIds,_));let Fe=I!==f.view;if(!(z||re||Fe)){R.has("menu")&&Wt(),S&&(ae||R.has("search")||R.has("result"))&&Sc(!1,ae,se);return}let fe=se?.workspaces??x(),Be=c.querySelector(So);if(!Gn(Be,fe)){kc(),I=f.view;return}let pr=Be.closest?.(He)??c,dt=pr.querySelector?.(Fs)??pr,Qo=dt!==S;S=dt,I=f.view;let df=rf(dt);Sc(z||Qo,ae||Fe,se);let qa=[...df?.querySelectorAll?.("button")??[]],Rc=qa.find(Xn=>Xn.hasAttribute?.("data-context-menu-trigger"))??qa[0],ln=Yl(fe,f.view,a);if(ye(c.documentElement,Uh,f.view),b){let Xn=b.querySelector(".dsh-mr-ws-name");Xn&&Xn.textContent!==ln&&(Xn.textContent=ln),ye(b,"aria-label",`${a("workspace.switch")}: ${ln}`);let uf=Or(fe).find(pf=>pf.workspaceId===f.view);ye(b,"data-tooltip",uf?.path??ln)}Wt(),Kn(m,"more",rr("workspace/rename")||rr("workspace/delete")||!!Rc,a("workspace.moreActions",{name:ln}),Rc),Kn(w,"plus",rr("session/create"),a("workspace.newSessionIn",{name:ln}),qa.at(-1))}function Lt(R){if(u||(N.add(R),T))return;T=!0;let z=()=>{T=!1,M=void 0;let re=N;N=new Set,Tc(re)};typeof p?.requestAnimationFrame=="function"?M=p.requestAnimationFrame(z):queueMicrotask(z)}function of(){E?.disconnect(),E=null,St(),kc(),an?.remove?.(),an=null}let Cc=null;try{Cc=n?.register?.({id:sc,target:zn,order:10,resolve:()=>{let R=k(),{workspaces:z,sessions:re,archivedIds:ae}=R,se=Mr(z);return Or(z).filter(Fe=>typeof Fe.workspaceId=="string"&&Fe.workspaceId!=="").map(Fe=>({id:`workspace:${Fe.workspaceId}`,label:Sa(Fe,a),icon:Ec(Fe.workspaceId),run:()=>bt(Fe.workspaceId)})).concat(Xl(z,re,ae,se)?[{id:`workspace:${we}`,label:a("workspace.ungrouped"),icon:Ec(we),run:()=>bt(we)}]:[])}})}catch(R){d("workspace switcher menu registration failed",R)}let an=null;c.head&&(an=c.createElement("style"),an.setAttribute(Hx,""),an.textContent=Vx,c.head.appendChild(an));let Ac=R=>{vt(R.target)?.matches?.(`${So} input[type="text"]`)&&Lt("search")};c.addEventListener?.("input",Ac,!0);let sf=t?.list?.subscribe?.(()=>Lt("workspaces")),af=r?.list?.subscribe?.(()=>{Yn(),Lt("sessions")});p?.addEventListener?.("focus",Yn),c.addEventListener?.("visibilitychange",Yn);let lf=n?.active?.subscribe?.(()=>Lt("menu")),cf=G()?.subscribe?.(()=>Lt("layout"));if(typeof MutationObserver=="function"&&c.body){let ae=function(){E.disconnect(),z=c.querySelector(He)??c.body,E.observe(z,{childList:!0,subtree:!0,characterData:!0,attributes:!0,attributeFilter:["data-row-key","role"]}),re=Bs(E,z,{childList:!0})},R=[So,Wi,jr,Fs,"["+tr+"]","input"].join(", "),z,re;E=new MutationObserver(se=>{if(!z.isConnected||re()||z===c.body&&c.querySelector(He)){ae();for(let We of L.keys())P.add(We);Lt("tree")}for(let We of se){let fe=We.type==="characterData"?We.target.parentElement:We.target;if(!fe||!z.contains(fe)||h?.contains(fe))continue;let Be=fe.closest?.(jr);if(We.type==="attributes"){(We.attributeName==="data-row-key"||Be||L.has(fe))&&Lt("tree");continue}if(Be&&!Be.hasAttribute("data-row-key")&&S?.contains(Be)&&(P.add(Be),Lt("result")),We.type!=="characterData"){Be?.matches(np)&&Lt("tree");for(let pr of[We.addedNodes,We.removedNodes])for(let dt of pr??[])if(!(dt.nodeType!==1||dt===h&&dt.isConnected)){if(L.size&&pr===We.addedNodes&&(L.has(dt)&&P.add(dt),dt.childElementCount))for(let Qo of dt.querySelectorAll(jr))L.has(Qo)&&P.add(Qo);(fe===g||dt.matches(R)||dt.childElementCount&&dt.querySelector(R))&&Lt("tree")}}}}),ae()}return Tc(new Set(["tree","workspaces"])),function(){u||(u=!0,M!==void 0&&p?.cancelAnimationFrame?.(M),N.clear(),Lr.dispose(),p?.removeEventListener?.("focus",Yn),c.removeEventListener?.("visibilitychange",Yn),_=void 0,C!==null&&clearTimeout(C),j!==null&&clearTimeout(j),sf?.(),af?.(),lf?.(),cf?.(),Cc?.(),c.removeEventListener?.("input",Ac,!0),of())}}var Vx=`
:is(button, [role="menuitem"]):has(.dsh-mr-ws-activity) {
  position: relative;
  padding-inline-end: 30px;
}

.dsh-mr-ws-unread {
  position: absolute;
  inset-inline-end: 11px;
  top: calc(50% - 4px);
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--dsw-alias-state-success-primary, #16a34a);
}

:is(button, [role="menuitem"]):has(.dsh-mr-ws-unread) { font-weight: 600; }
:is(button, [role="menuitem"]):has(.dsh-mr-ws-activity:not([hidden]) + .dsh-mr-ws-unread) {
  padding-inline-end: 44px;
}
.dsh-mr-ws-activity:not([hidden]) + .dsh-mr-ws-unread { inset-inline-end: 28px; }

.dsh-mr-ws-activity:not([hidden]) {
  position: absolute;
  inset-inline-end: 9px;
  top: calc(50% - 6px);
  box-sizing: border-box;
  width: 12px;
  height: 12px;
  border: 1.5px solid var(--dsw-alias-state-business-primary, Highlight);
  border-right-color: transparent;
  border-radius: 50%;
}

@keyframes dsh-mr-ws-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: no-preference) {
  .dsh-mr-ws-activity:not([hidden]) { animation: dsh-mr-ws-spin .8s linear infinite; }
}

[${tr}] {
  display: contents;
}

[${tr}] button {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  height: 28px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm, 8px);
  background: transparent;
  color: var(--dsw-alias-label-secondary,GrayText);
  font: inherit;
  cursor: pointer;
  transition: background-color 120ms var(--ds-ease-in-out, ease), color 120ms ease;
}

[${Wn}] {
  flex: 0 0 100% !important;
  min-width: 24px;
  max-width: none;
  justify-content: flex-start !important;
  gap: 4px;
  padding: 0 4px !important;
  color: var(--dsw-alias-label-tertiary,GrayText) !important;
  text-align: start;
}

.dsh-mr-ws-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 14px;
  line-height: 20px;
}

.dsh-mr-ws-chevron {
  display: inline-flex;
  flex: none;
  margin-inline-start: auto;
  opacity: 0.72;
  transition: transform 150ms var(--ds-ease-in-out, ease);
}

[${Wn}][aria-expanded='true'] .dsh-mr-ws-chevron {
  transform: rotate(180deg);
}

[${Wn}][data-switching] .dsh-mr-ws-name {
  color: var(--dsw-alias-label-secondary,GrayText);
}

.dsh-mr-ws-actions {
  display: inline-flex;
  align-items: center;
  flex: none;
  gap: ${Oa}px;
}

/* Normalize all five controls (our two plus the stock search/view/add) to the
   same 28px box and one 4px rhythm. The stock search wrapper and header-action
   cluster otherwise add different gaps/margins around their children. */
[data-sidebar-workspace-header]:has(> [${tr}]) {
  flex-wrap: wrap;
  justify-content: flex-start;
  height: auto !important;
  flex-shrink: 0;
  gap: ${Oa}px;
}

[data-sidebar-workspace-header] > .dsh-mr-ws-actions,
[data-sidebar-workspace-header] > [class*='headerActions'] {
  gap: ${Oa}px;
}

/* Collapsed search: flatten the stock searchSlot > search wrappers and the
   view/add cluster so all five buttons are direct flex items of the header.
   Their own widths/margins can no longer introduce extra gaps. Once search
   expands, the :has() selector stops matching and the stock layout returns. */
[data-sidebar-workspace-header]:not(:has(input[tabindex='0'])) > [class*='searchSlot'],
[data-sidebar-workspace-header]:not(:has(input[tabindex='0'])) > [class*='headerActions'] {
  display: contents !important;
}

[data-sidebar-workspace-header] > [class*='searchSlot'] {
  margin-left: 0;
}

[data-sidebar-workspace-header]:not(:has(input[tabindex='0'])) [class*='search']:has(> input[type='text']) {
  display: flex;
  align-items: center;
  flex: none;
  width: 28px;
  height: 28px;
  margin: 0;
  padding: 0;
}

[data-sidebar-workspace-header] [class*='searchSlot'] input[tabindex='-1'] {
  position: absolute;
}

[data-sidebar-workspace-header] [class*='searchButton'],
[data-sidebar-workspace-header] [class*='iconButton'],
[${Wh}],
[${qh}] {
  width: 28px;
  min-width: 28px;
  height: 28px;
  min-height: 28px;
  margin: 0;
  padding: 0;
}

[data-sidebar-workspace-header] > [class*='headerActions'] {
  max-width: none;
  overflow: visible;
}

[${tr}] button:hover:not([aria-disabled='true']),
[${tr}] button[aria-expanded='true'] {
  background: var(--dsw-alias-interactive-bg-hover,color-mix(in srgb,CanvasText 7%,transparent));
  color: var(--dsw-alias-label-primary,CanvasText);
}

[${tr}] button:focus-visible {
  outline: var(--dsw-focus-ring-width, 1.5px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary,Highlight));
  outline-offset: -2px;
}

[${tr}] button[aria-disabled='true'] {
  opacity: 0.4;
  cursor: default;
}

[${Ko}] {
  display: none !important;
}

/* The wide search input receives tabindex=0 only while expanded. Hide the
   account chrome then, matching the stock title/actions collapse. */
[data-sidebar-workspace-header]:has(input[tabindex='0']) [${Wn}],
[data-sidebar-workspace-header]:has(input[tabindex='0']) .dsh-mr-ws-actions {
  display: none !important;
}

@media (prefers-reduced-motion: reduce) {
  [${tr}] button,
  .dsh-mr-ws-chevron { transition: none; }
}
`;var _a=`
.dsh-chat-zh-line{display:block;flex-basis:100%;min-width:0;margin:2px 0 0 22px;color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px;white-space:normal;word-break:break-word}
`;var Zh=yn+`
  /* ---------- Composer button ---------- */
  .dsh-pe-button{position:relative;display:inline-flex;align-items:center;justify-content:center;flex:none;width:30px;height:30px;padding:0;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary,GrayText);cursor:pointer;outline-offset:2px;transition:background-color .18s ease,color .18s ease,box-shadow .18s ease,transform .12s ease}
  .dsh-pe-disabled-anchor{display:inline-flex;border-radius:var(--dsw-radius-sm,8px);cursor:default}
  .dsh-pe-disabled-anchor:focus-visible,.dsh-pe-rule-option:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-link,#2563eb));outline-offset:-2px}
  .dsh-pe-disabled-anchor button{pointer-events:none}
  .dsh-pe-progress{position:absolute;right:0;bottom:calc(100% + 6px);width:max-content;max-width:min(250px,70vw);padding:5px 9px;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-1,Canvas);color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px;pointer-events:none;z-index:2}
  .dsh-pe-button:hover:not([aria-disabled='true']){background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas)));color:var(--dsw-alias-link,#2563eb);box-shadow:0 0 0 1px color-mix(in srgb,var(--dsw-alias-link,#2563eb) 22%,transparent),0 2px 10px -2px color-mix(in srgb,var(--dsw-alias-link,#2563eb) 45%,transparent)}
  .dsh-pe-button:hover:not([aria-disabled='true']) .dsh-pe-icon-sparkle{transform:scale(1.14) rotate(8deg)}
  .dsh-pe-icon-sparkle{display:block;transition:transform .22s ease}
  .dsh-pe-button[aria-disabled='true']{opacity:.45;cursor:default}
  .dsh-pe-button:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:2px}
  .dsh-pe-button:active:not([aria-disabled='true']){transform:scale(.92)}
  .dsh-pe-button--busy{color:var(--dsw-alias-link,#2563eb)}
  .dsh-pe-button--busy:hover{color:var(--dsw-alias-state-error-primary,Firebrick);background:color-mix(in srgb,var(--dsw-alias-state-error-primary,Firebrick) 10%,transparent);box-shadow:0 0 0 1px color-mix(in srgb,var(--dsw-alias-state-error-primary,Firebrick) 25%,transparent)}
  .dsh-pe-button--undo{color:var(--dsw-alias-state-success-primary,SeaGreen)}
  .dsh-pe-button--undo:hover{color:var(--dsw-alias-state-success-primary,SeaGreen);background:color-mix(in srgb,var(--dsw-alias-state-success-primary,SeaGreen) 12%,transparent);box-shadow:0 0 0 1px color-mix(in srgb,var(--dsw-alias-state-success-primary,SeaGreen) 30%,transparent),0 2px 10px -2px color-mix(in srgb,var(--dsw-alias-state-success-primary,SeaGreen) 45%,transparent)}
  .dsh-pe-spinner{animation:dsh-pe-spin .8s linear infinite;transform-origin:center}
  @keyframes dsh-pe-spin{to{transform:rotate(360deg)}}
  @media (prefers-reduced-motion:reduce){.dsh-pe-spinner{animation-duration:2.4s}.dsh-pe-icon-sparkle{transition:none}.dsh-pe-button{transition:none}}

  /* ---------- Rule badge and picker ---------- */
  .dsh-pe-owner-anchor{position:absolute;width:1px;height:1px;overflow:hidden;pointer-events:none}
  .dsh-pe-control{position:relative;display:inline-flex;align-items:center;flex:none}
  .dsh-pe-rule-corner{position:absolute;right:-3px;bottom:-4px;display:inline-flex;z-index:1}
  .dsh-pe-rule-corner .dsh-pe-disabled-anchor{border-radius:3px}
  .dsh-pe-rule-trigger{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;width:15px;height:15px;padding:0;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 12%,transparent));border-radius:3px;background:color-mix(in srgb,var(--dsw-alias-label-primary,CanvasText) 6%,var(--dsw-alias-bg-layer-2,Canvas));color:var(--dsw-alias-label-secondary,GrayText);font:600 10px/1 var(--dsw-font-family,system-ui,sans-serif);cursor:pointer;transition:background-color .16s ease,color .16s ease,border-color .16s ease}
  .dsh-pe-active-rule{overflow:hidden;white-space:nowrap}
  .dsh-pe-active-rule[data-compact='true']{font-size:8px;letter-spacing:-.04em}
  .dsh-pe-rule-trigger:active:not(:disabled),.dsh-pe-rule-option:active:not(:disabled){opacity:.7}
  .dsh-pe-rule-actions{border-top:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));padding-top:5px}
  .dsh-pe-rule-actions button{box-sizing:border-box;white-space:normal}
  .dsh-pe-rule-actions svg{flex:none}
  .dsh-pe-rule-trigger:hover:not(:disabled),.dsh-pe-rule-trigger.is-open{background:var(--dsw-alias-link,#2563eb);border-color:var(--dsw-alias-link,#2563eb);color:#fff}
  .dsh-pe-rule-trigger:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:1px}
  .dsh-pe-rule-trigger:disabled{opacity:.55;cursor:default}
  .dsh-pe-rule-picker{box-sizing:border-box;display:flex;flex-direction:column;gap:6px;max-height:min(440px,calc(100vh - 96px));padding:10px;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:12px;background:var(--dsw-alias-bg-layer-1,#fff);box-shadow:0 12px 36px rgba(15,23,42,.2);color:var(--dsw-alias-label-primary,CanvasText);font-size:13px}
  .dsh-pe-rule-picker-title{padding:2px 6px 4px;color:var(--dsw-alias-label-secondary,GrayText);font-size:11px;line-height:16px;font-weight:600}
  .dsh-pe-rule-list{display:flex;flex-direction:column;gap:2px;min-height:0;overflow-y:auto;overscroll-behavior:contain}
  .dsh-pe-rule-option{display:flex;align-items:center;gap:9px;width:100%;min-height:34px;padding:5px 8px;border:0;border-radius:8px;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
  .dsh-pe-rule-option.is-highlighted,.dsh-pe-rule-option:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(37,99,235,.08))}
  .dsh-pe-rule-option.is-active{color:var(--dsw-alias-link,#2563eb);font-weight:600}
  .dsh-pe-rule-badge{display:inline-flex;align-items:center;justify-content:center;flex:none;min-width:24px;height:20px;padding:0 5px;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:6px;color:var(--dsw-alias-label-secondary,GrayText);font-size:10px;line-height:1}
  .dsh-pe-rule-option.is-active .dsh-pe-rule-badge{border-color:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 40%,transparent);color:var(--dsw-alias-link,#2563eb)}
  .dsh-pe-rule-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .dsh-pe-rule-check{flex:none;color:var(--dsw-alias-link,#2563eb)}
  .dsh-pe-rule-hint{padding:5px 6px 1px;border-top:1px solid var(--dsw-alias-border-l1,color-mix(in srgb,CanvasText 8%,transparent));color:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary,GrayText));font-size:11px;line-height:16px}
  .dsh-pe-rule-error{margin:0;padding:4px 6px;color:var(--dsw-alias-state-error-primary,Firebrick);font-size:12px;line-height:18px}
  .dsh-pe-sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
  @media(max-width:480px){.dsh-pe-rule-picker{max-height:min(400px,calc(100vh - 72px))}}
  @media (prefers-reduced-motion:reduce){.dsh-pe-rule-trigger{transition:none}}

  /* ---------- Tooltip ---------- */
  .dsh-pe-tooltip{position:fixed;z-index:10004;max-width:min(280px,calc(100vw - 16px));padding:6px 10px;border-radius:8px;background:var(--dsw-alias-tooltip-bg,#1f2937);box-shadow:0 4px 16px rgba(0,0,0,.25);color:var(--dsw-alias-tooltip-label,#fff);font-size:12px;line-height:18px;pointer-events:none;animation:dsh-pe-tooltip-in .16s ease}
  .dsh-pe-tooltip::after{content:'';position:absolute;left:50%;margin-left:-4px;width:8px;height:8px;transform:rotate(45deg);background:inherit}
  .dsh-pe-tooltip--above::after{bottom:-4px}
  .dsh-pe-tooltip--below::after{top:-4px}
  @keyframes dsh-pe-tooltip-in{from{opacity:0}to{opacity:1}}
  @media (prefers-reduced-motion:reduce){.dsh-pe-tooltip{animation:none}}

  /* ---------- Toast ---------- */
  .dsh-pe-toast{position:fixed;z-index:10000;left:50%;bottom:28px;transform:translateX(-50%);display:flex;align-items:center;gap:10px;max-width:calc(100vw - 32px);padding:10px 10px 10px 14px;border:1px solid var(--dsw-alias-toast-border,#374151);border-radius:12px;background:var(--dsw-alias-toast-bg,#1f2937);box-shadow:0 4px 16px rgba(0,0,0,.25);color:var(--dsw-alias-toast-label,#fff);font-size:13px;line-height:20px;animation:dsh-pe-toast-in .22s cubic-bezier(.2,.9,.3,1.15)}
  @keyframes dsh-pe-toast-in{from{opacity:0;transform:translate(-50%,10px)}to{opacity:1;transform:translate(-50%,0)}}
  .dsh-pe-toast-icon{flex:none;display:inline-flex;align-items:center;justify-content:center}
  .dsh-pe-toast-error{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,Firebrick) 45%,#374151)}
  .dsh-pe-toast-error .dsh-pe-toast-icon{color:var(--dsw-alias-state-error-primary,Firebrick)}
  .dsh-pe-toast-success{border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary,SeaGreen) 45%,#374151)}
  .dsh-pe-toast-success .dsh-pe-toast-icon{color:var(--dsw-alias-state-success-primary,SeaGreen)}
  .dsh-pe-toast-info{border-color:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 45%,#374151)}
  .dsh-pe-toast-info .dsh-pe-toast-icon{color:var(--dsw-alias-link,#2563eb)}
  .dsh-pe-toast-body{display:flex;flex-direction:column;gap:6px;min-width:0;flex:1}
  .dsh-pe-toast-text{min-width:0;overflow-wrap:anywhere}
  .dsh-pe-toast-toggle{padding:0;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;text-decoration:underline;text-decoration-style:dotted;text-underline-offset:3px}
  .dsh-pe-toast-toggle:focus-visible,.dsh-pe-toast-copy:focus-visible{outline:2px solid var(--dsw-focus-ring-color,#93c5fd);outline-offset:2px;border-radius:4px}
  .dsh-pe-toast-detail{display:flex;flex-direction:column;align-items:flex-start;gap:6px;padding:8px 10px;border:1px solid color-mix(in srgb,#fff 16%,transparent);border-radius:8px;background:color-mix(in srgb,#000 18%,transparent);font-size:12px;line-height:18px}
  .dsh-pe-toast-detail code{padding:1px 6px;border-radius:5px;background:color-mix(in srgb,#fff 12%,transparent);font-family:var(--dsw-font-mono,ui-monospace,SFMono-Regular,Consolas,monospace);font-size:11px;overflow-wrap:anywhere}
  .dsh-pe-toast-copy{padding:2px 8px;border:1px solid color-mix(in srgb,#fff 24%,transparent);border-radius:6px;background:transparent;color:inherit;font:inherit;font-size:11px;line-height:16px;cursor:pointer}
  .dsh-pe-toast-copy:hover{background:color-mix(in srgb,#fff 10%,transparent)}
  .dsh-pe-toast.is-expanded{align-items:flex-start;max-width:min(560px,calc(100vw - 32px))}
  .dsh-pe-toast.is-expanded>.dsh-pe-toast-icon{margin-top:2px}
  @media(max-width:480px){.dsh-pe-toast{bottom:16px;max-width:calc(100vw - 24px)}.dsh-pe-toast.is-expanded{max-width:calc(100vw - 24px)}}
  @media (prefers-reduced-motion:reduce){.dsh-pe-toast{animation:none}}

  /* ---------- General settings row ---------- */
  .dsh-pe-settings-row{display:flex;flex-direction:column;width:100%;border-bottom:.5px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent))}
  .dsh-pe-settings-link{display:flex;align-items:center;justify-content:space-between;gap:24px;width:100%;padding:16px 0;border:0;background:transparent;color:var(--dsw-alias-label-primary,CanvasText);font:inherit;text-align:left;cursor:pointer;border-radius:8px;transition:background-color .16s ease}
  .dsh-pe-settings-link:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(38,49,72,.06))}
  .dsh-pe-settings-link:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:2px}
  .dsh-pe-settings-text{display:flex;flex-direction:column;gap:4px;min-width:0}
  .dsh-pe-settings-title{font-size:14px;line-height:22px}
  .dsh-pe-settings-desc{color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px}
  .dsh-pe-settings-value{display:inline-flex;align-items:center;gap:6px;flex:none;color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px;padding:4px 10px;border:1px solid var(--dsw-alias-border-l1,color-mix(in srgb,CanvasText 8%,transparent));border-radius:999px;background:var(--dsw-alias-bg-layer-1,Canvas)}
  .dsh-pe-settings-value-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}

  /* ---------- Settings page ---------- */
  .dsh-pe-settings-page{display:flex;flex-direction:column;gap:14px;width:100%;max-width:760px;container-type:inline-size;color:var(--dsw-alias-label-primary,CanvasText);overflow-wrap:anywhere}
  .dsh-pe-header{display:flex;flex-direction:row;align-items:flex-start;gap:14px}
  .dsh-pe-header-icon{flex:none;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:12px;background:var(--dsw-alias-bg-layer-1,Canvas)}
  .dsh-pe-head{display:flex;flex-direction:column;gap:6px;min-width:0}
  .dsh-pe-head h2{margin:0;font-size:20px;line-height:28px;font-weight:600}
  .dsh-pe-head p{margin:0;color:var(--dsw-alias-label-secondary,GrayText);font-size:13px;line-height:20px}

  .dsh-pe-panel{display:flex;flex-direction:column;gap:16px;padding:16px;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:12px;background:var(--dsw-alias-bg-layer-1,Canvas);box-shadow:none}
  .dsh-pe-panel-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
  .dsh-pe-panel-head .dsh-pe-head{flex:1 1 260px;min-width:0;gap:3px}
  .dsh-pe-panel-head .dsh-pe-head p{font-size:12px;line-height:18px}
  .dsh-pe-panel-head .dsh-pe-head strong{font-size:14px;line-height:20px;font-weight:600}
  .dsh-pe-panel-controls{display:flex;flex-wrap:wrap;align-items:center;gap:4px;max-width:100%}
  .dsh-pe-summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px 18px;padding:10px 12px;border-radius:9px;background:color-mix(in srgb,var(--dsw-alias-label-primary,CanvasText) 4%,transparent)}
  .dsh-pe-summary-row{display:grid;gap:2px;align-content:start;min-width:0}
  .dsh-pe-summary-label{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary,GrayText)}
  .dsh-pe-summary-value{font-size:13px;line-height:20px;color:var(--dsw-alias-label-primary,CanvasText);word-break:break-word}
  .dsh-pe-summary-prompt{grid-column:1/-1;grid-template-columns:auto minmax(0,1fr);gap:12px;padding-top:8px;border-top:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent))}
  .dsh-pe-summary-prompt .dsh-pe-summary-value{white-space:pre-wrap;font-family:inherit}

  .dsh-pe-preferences{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
  .dsh-pe-context-card{display:flex;flex-direction:column;gap:12px;min-width:0;padding:16px;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:12px;background:var(--dsw-alias-bg-layer-1,Canvas)}
  .dsh-pe-preferences-title{color:var(--dsw-alias-label-primary,CanvasText);font-size:14px;line-height:20px;font-weight:600}
  .dsh-pe-context-toggle,.dsh-pe-document-limit{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 8px;align-items:start}
  .dsh-pe-context-toggle-text{display:contents}
  .dsh-pe-context-toggle-text .dsh-pe-hint{grid-area:2/1/3/-1}
  .dsh-pe-context-toggle-title{color:var(--dsw-alias-label-primary,CanvasText);font-size:13px;line-height:20px;font-weight:500;cursor:pointer}
  .dsh-pe-context-toggle .dsh-pe-switch{flex:none;margin-top:2px}
  .dsh-pe-document-limit{align-items:center;padding-top:10px;border-top:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent))}
  .dsh-pe-document-limit-select{flex:none;min-width:0;width:92px;max-width:100%;margin-inline-start:auto;height:32px;padding:0 8px;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:8px;background:var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas));color:var(--dsw-alias-label-primary,CanvasText);font:inherit;font-size:13px;cursor:pointer}
  .dsh-pe-document-limit-select:disabled{opacity:.5;cursor:default}
  .dsh-pe-document-limit-select:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:2px}
  .dsh-pe-shortcut-preference{display:flex;flex-direction:column;gap:8px;padding-top:12px;border-top:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent))}
  .dsh-pe-shortcut-binding{display:flex;align-items:center;gap:4px;flex-wrap:wrap}
  .dsh-pe-shortcut-keys{display:inline-flex;align-items:center;min-height:26px;max-width:100%;padding:2px 9px;margin-inline-end:6px;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-bottom-width:2px;border-radius:6px;background:var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas));color:var(--dsw-alias-label-primary,CanvasText);font:500 12px/18px var(--dsw-font-mono,ui-monospace,Consolas,monospace)}
  .dsh-pe-shortcut-button{min-height:28px;max-width:100%;overflow-wrap:anywhere}
  .dsh-pe-shortcut-button[aria-pressed='true']{border-color:var(--dsw-alias-link,#2563eb);color:var(--dsw-alias-link,#2563eb);background:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 9%,transparent)}
  .dsh-pe-shortcut-message{margin:0;flex-basis:100%}
  /* ---------- Draft review ---------- */
  .dsh-ct-dialog-panel:has(.dsh-pe-diff){max-width:900px;color:var(--dsw-alias-label-primary,CanvasText);font-family:var(--dsw-font-family,system-ui,sans-serif)}
  .dsh-ct-dialog-panel:has(.dsh-pe-diff) .dsh-ct-dialog-close:is(:hover,:focus-visible)::after{content:attr(aria-label);position:absolute;right:42px;padding:3px 8px;font-size:12px;line-height:18px;border-radius:6px;background:var(--dsw-alias-tooltip-bg,#1f2937);color:var(--dsw-alias-tooltip-label,#fff)}
  .dsh-pe-diff{font-size:var(--dsh-content-font-size-sm,14px);line-height:1.6}
  .dsh-pe-diff-hint{margin:0 0 12px;color:var(--dsw-alias-label-secondary,GrayText);font-size:12px}
  .dsh-pe-diff-head,.dsh-pe-diff-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border-bottom:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent))}
  .dsh-pe-diff-head{position:sticky;top:0;z-index:1;background:var(--dsw-alias-bg-layer-1,Canvas);font-size:13px;line-height:20px}
  .dsh-pe-diff-head strong{padding:6px 10px}
  .dsh-pe-diff-cell{display:flex;align-items:flex-start;gap:4px;padding:8px 6px 8px 10px;color:var(--dsw-alias-label-secondary,GrayText);min-width:0;--choice:var(--dsw-alias-state-error-primary,#dc2626)}
  .dsh-pe-diff-cell+.dsh-pe-diff-cell{border-left:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));--choice:var(--dsw-alias-state-success-primary,#168447)}
  .dsh-pe-diff-text{flex:1;min-width:0;white-space:pre-wrap;overflow-wrap:anywhere;tab-size:2}
  .dsh-pe-diff-text code{font:inherit;color:var(--dsw-alias-link,#2563eb);background:var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas));border-radius:4px;padding:1px 4px}
  .dsh-pe-diff-row.is-changed .dsh-pe-diff-cell{color:var(--dsw-alias-label-primary,CanvasText)}
  .dsh-pe-diff-cell :is(del,ins){background:color-mix(in srgb,var(--choice) 15%,transparent);text-decoration-color:var(--choice);text-underline-offset:2px}
  .dsh-pe-diff-cell.is-chosen{background:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 7%,transparent);box-shadow:inset 3px 0 var(--dsw-alias-link,#2563eb)}
  .dsh-pe-diff-cell button[aria-pressed=true]{background:var(--dsw-alias-link,#2563eb);color:var(--dsw-alias-label-on-accent,#fff)}
  .dsh-pe-diff-absent{font-size:12px;color:var(--dsw-alias-label-secondary,GrayText)}
  .dsh-pe-diff-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:flex-end}
  @media(max-width:520px){.dsh-pe-diff-cell{flex-direction:column;padding:6px}.dsh-pe-diff-cell button{align-self:flex-end}.dsh-pe-diff-actions{gap:4px}.dsh-pe-diff-actions button{padding-inline:7px}}
  @media(forced-colors:active){.dsh-pe-diff-cell.is-chosen{outline:2px solid Highlight;outline-offset:-2px}}

  .dsh-pe-switch{position:relative;display:inline-flex;flex:none;width:36px;height:20px;cursor:pointer}
  .dsh-pe-switch input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
  .dsh-pe-switch-track{position:absolute;inset:0;border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-label-primary,CanvasText) 18%,transparent);transition:background-color .16s ease}
  .dsh-pe-switch-track::after{content:'';position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.18);transition:transform .16s ease}
  .dsh-pe-switch input:checked+.dsh-pe-switch-track{background:var(--dsw-alias-link,#2563eb)}
  .dsh-pe-switch input:checked+.dsh-pe-switch-track::after{transform:translateX(16px)}
  .dsh-pe-switch input:focus-visible+.dsh-pe-switch-track{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:2px}
  .dsh-pe-switch input:disabled{cursor:default}
  .dsh-pe-switch input:disabled+.dsh-pe-switch-track{opacity:.5}

  .dsh-pe-select-wrap{position:relative;display:inline-flex;align-items:center;flex:none;max-width:100%}
  .dsh-pe-select-chevron{position:absolute;right:9px;top:50%;transform:translateY(-50%);pointer-events:none;color:var(--dsw-alias-label-secondary,GrayText);display:inline-flex}
  .dsh-pe-profile-select{box-sizing:border-box;appearance:none;height:34px;width:178px;max-width:100%;padding:0 30px 0 12px;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:10px;background:var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas));color:var(--dsw-alias-label-primary,CanvasText);font:inherit;font-size:13px;line-height:20px;overflow:hidden;text-overflow:ellipsis;cursor:pointer;transition:border-color .16s ease,box-shadow .16s ease,background-color .16s ease}
  .dsh-pe-profile-select:hover:not(:disabled){border-color:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 45%,var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent)))}
  .dsh-pe-profile-select:disabled{opacity:.5;cursor:default}
  .dsh-pe-icon-btn{display:inline-flex;align-items:center;justify-content:center;flex:none;width:32px;height:32px;padding:0;border:1px solid transparent;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary,GrayText);font:inherit;cursor:pointer}
  .dsh-pe-icon-btn:where(:not(.dsh-pe-icon-btn-danger,.dsh-pe-icon-btn-primary)):hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas)));color:var(--dsw-alias-link,#2563eb)}
  .dsh-pe-icon-btn:active:not(:disabled){opacity:.7}
  .dsh-pe-icon-btn svg{width:16px;height:16px}
  #dsh-pe-add-profile:enabled,#dsh-pe-edit-profile[aria-expanded=true]{background:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 10%,transparent);color:var(--dsw-alias-link,#2563eb)}
  .dsh-pe-icon-btn:disabled{opacity:.5;cursor:default}
  .dsh-pe-model-status{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
  .dsh-pe-profile-select:focus-visible,.dsh-pe-icon-btn:focus-visible,.dsh-pe-btn:focus-visible,.dsh-pe-field input:focus-visible,.dsh-pe-field select:focus-visible,.dsh-pe-field textarea:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:2px}

  .dsh-pe-badge{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:32px;padding:5px 12px;border:1px solid var(--dsw-alias-border-l1,color-mix(in srgb,CanvasText 8%,transparent));border-radius:999px;background:var(--dsw-alias-bg-layer-1,Canvas);color:var(--dsw-alias-link,#2563eb);font-size:13px;line-height:20px;font-weight:500;white-space:nowrap}
  .dsh-pe-badge-warn{border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 35%,var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent)));background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 10%,var(--dsw-alias-bg-layer-1,Canvas));color:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 78%,var(--dsw-alias-label-primary,#111827))}

  .dsh-pe-editor{display:flex;flex-direction:column;gap:14px;padding-top:14px;border-top:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent))}
  .dsh-pe-prompt-box{display:flex;flex-direction:column;gap:10px;padding:12px;border:1px solid var(--dsw-alias-border-l1,color-mix(in srgb,CanvasText 8%,transparent));border-radius:8px;background:color-mix(in srgb,var(--dsw-alias-label-primary,CanvasText) 3%,var(--dsw-alias-bg-layer-1,Canvas))}
  .dsh-pe-prompt-box textarea{background:var(--dsw-alias-bg-layer-1,Canvas)}
  .dsh-pe-fields{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}
  .dsh-pe-field{display:flex;flex-direction:column;gap:6px;min-width:0}
  .dsh-pe-field-wide{grid-column:1/-1}
  .dsh-pe-field label{color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px}
  .dsh-pe-field input,.dsh-pe-field select,.dsh-pe-field textarea{box-sizing:border-box;width:100%;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:8px;background:var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas));color:var(--dsw-alias-label-primary,CanvasText);font:inherit;font-size:13px;line-height:20px;padding:8px 10px;transition:border-color .16s ease,box-shadow .16s ease,background-color .16s ease}
  .dsh-pe-field input:hover:not(:disabled):not([readonly]),.dsh-pe-field select:hover:not(:disabled),.dsh-pe-field textarea:hover:not(:disabled):not([readonly]){border-color:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 45%,var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent)))}
  .dsh-pe-field input:focus,.dsh-pe-field select:focus,.dsh-pe-field textarea:focus{outline:none;border-color:var(--dsw-alias-link,#2563eb);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-link,#2563eb) 18%,transparent)}
  .dsh-pe-field textarea{min-height:220px;resize:vertical;white-space:pre-wrap}
  .dsh-pe-field input[readonly],.dsh-pe-field textarea[readonly]{color:var(--dsw-alias-label-secondary,GrayText);cursor:default;background:var(--dsw-alias-bg-layer-1,Canvas)}
  .dsh-pe-field input[aria-invalid='true'],.dsh-pe-field select[aria-invalid='true'],.dsh-pe-field textarea[aria-invalid='true']{border-color:var(--dsw-alias-state-error-primary,Firebrick);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-state-error-primary,Firebrick) 15%,transparent)}
  .dsh-pe-hint{margin:0;color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px}
  .dsh-pe-hint-warn{color:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 78%,var(--dsw-alias-label-primary,#111827))}
  .dsh-pe-char-count{margin:0;text-align:right;color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px;font-variant-numeric:tabular-nums}
  .dsh-pe-actions{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:8px;position:sticky;bottom:0;z-index:2;padding:10px 0 2px;background:var(--dsw-alias-bg-layer-1,Canvas);border-top:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent))}
  .dsh-pe-icon-btn-danger{color:var(--dsw-alias-state-error-primary,#dc2626);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 38%,var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent)))}
  .dsh-pe-icon-btn-danger:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 10%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 55%,var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent)));box-shadow:0 2px 10px -2px color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 35%,transparent)}
  .dsh-pe-icon-btn-danger-confirm{background:var(--dsw-alias-state-error-primary,#dc2626);border-color:transparent;color:#fff;box-shadow:0 0 0 2px color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 28%,transparent)}
  .dsh-pe-icon-btn-danger-confirm:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 84%,#000);border-color:transparent;color:#fff}
  .dsh-pe-icon-btn-primary{background:var(--dsw-alias-link,#2563eb);border-color:transparent;color:#fff}
  .dsh-pe-icon-btn-primary:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 86%,#000);border-color:transparent;color:#fff;box-shadow:0 4px 12px -2px color-mix(in srgb,var(--dsw-alias-link,#2563eb) 45%,transparent)}
  .dsh-pe-icon-btn-primary:disabled{background:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 45%,transparent);color:#fff;opacity:.7}
  @media(pointer:coarse){.dsh-pe-icon-btn{width:40px;height:40px}}
  .dsh-pe-actions-status{margin:0 auto 0 0}
  .dsh-pe-actions .dsh-pe-badge{margin-right:auto}
  .dsh-pe-actions-note{text-align:right}

  .dsh-pe-btn{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:32px;padding:5px 12px;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary,CanvasText);font:inherit;font-size:13px;line-height:20px;cursor:pointer;transition:background-color .16s ease,border-color .16s ease,color .16s ease,box-shadow .16s ease,transform .1s ease}
  .dsh-pe-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,rgba(38,49,72,.06))}
  .dsh-pe-btn:active:not(:disabled){transform:translateY(.5px)}
  .dsh-pe-btn:disabled{opacity:.5;cursor:default;box-shadow:none}
  .dsh-pe-btn-secondary{border-color:color-mix(in srgb,var(--dsw-alias-label-primary,#111827) 18%,var(--dsw-alias-border-l2,#d1d5db));background:color-mix(in srgb,var(--dsw-alias-label-primary,#111827) 10%,var(--dsw-alias-bg-layer-1,#fff));color:var(--dsw-alias-label-primary,CanvasText);font-weight:500;box-shadow:0 1px 2px rgba(0,0,0,.05)}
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
  .dsh-pe-notice{display:flex;align-items:flex-start;gap:8px;padding:9px 12px;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:8px;font-size:12px;line-height:18px;animation:dsh-pe-notice-in .18s ease}
  @keyframes dsh-pe-notice-in{from{opacity:0;transform:translateY(-3px)}to{opacity:1;transform:none}}
  @media (prefers-reduced-motion:reduce){.dsh-pe-notice{animation:none}}
  .dsh-pe-notice-icon{flex:none;margin-top:2px;display:inline-flex}
  .dsh-pe-notice-ok{color:color-mix(in srgb,var(--dsw-alias-state-success-primary,#16a34a) 78%,var(--dsw-alias-label-primary,#111827));border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary,SeaGreen) 35%,var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent)));background:color-mix(in srgb,var(--dsw-alias-state-success-primary,SeaGreen) 8%,transparent)}
  .dsh-pe-notice-ok .dsh-pe-notice-icon{color:var(--dsw-alias-state-success-primary,SeaGreen)}
  .dsh-pe-notice-error{color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 85%,var(--dsw-alias-label-primary,#111827));border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,Firebrick) 35%,var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent)));background:color-mix(in srgb,var(--dsw-alias-state-error-primary,Firebrick) 8%,transparent)}
  .dsh-pe-notice-error .dsh-pe-notice-icon{color:var(--dsw-alias-state-error-primary,Firebrick)}
  .dsh-pe-notice-warn{color:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 78%,var(--dsw-alias-label-primary,#111827));border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 35%,var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent)));background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 8%,transparent)}
  .dsh-pe-notice-warn .dsh-pe-notice-icon{color:var(--dsw-alias-state-warn-primary,#d97706)}

  .dsh-pe-readonly{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px}
  .dsh-pe-readonly-item{display:flex;flex-direction:column;gap:4px;padding:12px;border:1px solid var(--dsw-alias-border-l1,color-mix(in srgb,CanvasText 8%,transparent));border-radius:8px;background:var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas))}
  .dsh-pe-readonly-item span:first-child{color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px}
  .dsh-pe-readonly-item span:last-child{font-size:13px;line-height:20px}
  .dsh-pe-prompt-head{display:flex;align-items:center;justify-content:space-between;gap:12px}
  .dsh-pe-prompt-head strong{font-size:13px;line-height:20px;font-weight:600}
  .dsh-pe-loading{display:flex;align-items:center;gap:8px;padding:12px 0;color:var(--dsw-alias-label-secondary,GrayText);font-size:13px}
  .dsh-pe-loading::before{content:'';flex:none;width:14px;height:14px;border-radius:50%;border:2px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-top-color:var(--dsw-alias-link,#2563eb);animation:dsh-pe-spin .8s linear infinite}
  @media (prefers-reduced-motion:reduce){
    .dsh-pe-btn,.dsh-pe-profile-select,.dsh-pe-switch-track,.dsh-pe-switch-track::after{transition:none}
    .dsh-pe-loading::before{animation:none}
  }
  @media (forced-colors:active){.dsh-pe-switch input{opacity:1}.dsh-pe-switch-track{display:none}}
  .dsh-pe-preview{display:flex;flex-direction:column;gap:8px;margin-top:14px;padding:14px;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:10px;background:var(--dsw-alias-bg-layer-1,Canvas)}
.dsh-pe-preview-head{display:flex;flex-direction:column;gap:2px}
.dsh-pe-preview-head strong{font-size:13px;font-weight:600}
.dsh-pe-preview-label{color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px}
.dsh-pe-preview-input,.dsh-pe-preview-output{box-sizing:border-box;width:100%;padding:8px 10px;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:8px;background:var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas));color:inherit;font:inherit;font-size:13px;line-height:20px;resize:vertical}
.dsh-pe-preview-input:focus{outline:none;border-color:var(--dsw-alias-link,#2563eb);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-link,#2563eb) 18%,transparent)}
.dsh-pe-preview-output{min-height:120px;color:var(--dsw-alias-label-secondary,GrayText);cursor:default;background:var(--dsw-alias-bg-layer-1,Canvas)}
.dsh-pe-preview-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.dsh-pe-preview-result{display:flex;flex-direction:column;gap:6px}
@container (max-width:680px){
  .dsh-pe-panel,.dsh-pe-context-card{gap:10px;padding:14px}
  .dsh-pe-panel-head{gap:8px}
  .dsh-pe-panel-controls{width:100%}
  .dsh-pe-select-wrap{flex:1 1 140px;min-width:0}
  .dsh-pe-profile-select{width:100%;min-width:0}
}
@container (max-width:539px){
  .dsh-pe-preferences{grid-template-columns:minmax(0,1fr)}
}
@container (max-width:490px){
  .dsh-pe-fields,.dsh-pe-readonly,.dsh-pe-summary{grid-template-columns:minmax(0,1fr)}
  .dsh-pe-summary-row{grid-template-columns:minmax(0,38%) minmax(0,1fr);gap:12px}
  .dsh-pe-summary-prompt{grid-template-columns:1fr;gap:4px}
  .dsh-pe-select-wrap{flex-basis:100%}
  .dsh-pe-panel,.dsh-pe-context-card{padding:12px}
  .dsh-pe-prompt-head{flex-wrap:wrap}
}
@media(max-width:767px){.dsh-pe-settings-link{gap:12px}.dsh-pe-settings-value{max-width:46%;text-align:right}}
`;var Yx="data-dsh-message-recall-styles",Xx=`
[data-connectors] > div > h3 + div:has(button):not(:has(input, fieldset, [role="tablist"])) {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: 1fr;
  max-inline-size: 100%;
}
[data-connectors] [role="tablist"]:has(> #connectors-server-transport-stdio + #connectors-server-transport-streamable-http + button[data-ct-json-import]) {
  --dsh-segment-count: 3 !important;
}
`,Jx=`
[role="menu"] > [role="presentation"][class$="_viewport"]:has(button[role="menuitem"] span[class$="_itemName"] + span[class$="_itemDesc"]) {
  max-height: min(480px, 60dvh);
  overflow-y: auto;
  overscroll-behavior-y: contain;
  scrollbar-width: auto;
  scrollbar-color: var(--dsh-scrollbar-thumb) transparent;
}
`,Qx=`
.dsh-pt-status {
  min-inline-size:0; max-inline-size:100%; font-size:12px; line-height:1.5;
  color:var(--dsw-alias-label-secondary, GrayText); font-variant-numeric:tabular-nums;
  overflow-wrap:anywhere;
}
.dsh-pt-status summary {
  cursor:pointer; padding:2px 5px; border-radius:5px; user-select:none;
}
.dsh-pt-status summary span { display:inline-block; max-inline-size:100% }
.dsh-pt-status summary span + span { margin-inline-start:10px }
.dsh-pt-status summary:hover { background:var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.10)) }
.dsh-pt-status summary:active { background:var(--dsw-alias-interactive-bg-hover-solid, rgba(127,127,127,.16)) }
.dsh-pt-status summary:focus-visible { outline:2px solid var(--dsw-alias-brand-primary, Highlight); outline-offset:1px }
.dsh-pt-status dl { display:flex; flex-wrap:wrap; gap:2px 14px; margin:4px 5px 0 }
.dsh-pt-status dl div { display:flex; flex-wrap:wrap; gap:4px }
.dsh-pt-status dd { margin:0; color:var(--dsw-alias-label-primary, CanvasText) }
.dsh-pt-status .dsh-pt-note { margin:2px 5px 4px }
.dsh-pt-status[open] { max-inline-size:min(100%, 540px) }
.dsh-pt-status[open] summary span + span { display:none }
@media (max-width: 760px) {
  .dsh-pt-status summary .dsh-pt-elapsed { display:none }
}
`,ey=`${na}${_a}${Zh}${Ed}${Xx}${Jx}${Qx}`;function ic(){if(typeof document>"u"||!document.head)return()=>{};let e=document.createElement("style");return e.setAttribute(Yx,""),e.textContent=ey,document.head.appendChild(e),()=>{e.remove()}}function ty(e){return/[\s\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]/.test(e)}var ry=/^[A-Za-z0-9][A-Za-z0-9_-]*$/;function Yo(e,t,r){let o=[];for(let l of e)l.hasSvg||l.hasKbd||o.push(String(l.text??"").trim());if(o.length===0)return null;if(o.length===1)return{name:o[0],descriptionIndex:-1};if(o.length>=3){let l=o[1];return o[o.length-1].toLowerCase()===l.toLowerCase()?{name:l,descriptionIndex:-1}:{name:l,descriptionIndex:o.length-1}}let n=o[0],s=o[1];if(s.toLowerCase()===n.toLowerCase())return{name:n,descriptionIndex:-1};let i=r!=null&&(r[`${t}:${n}`]!==void 0||r[n]!==void 0);return t==="command"&&(ty(n)||ry.test(s)&&!i)?{name:s,descriptionIndex:-1}:{name:n,descriptionIndex:1}}function Da(e=ar){if(typeof document>"u"||typeof MutationObserver!="function"||!document.body)return()=>{};let t=new Map,r=null,o=!1,n=(d,u,f)=>{let h=Ps(d);if(!h)return;let g=[];for(let v of d.children){if(!Zi(v))continue;let C=v.textContent??"",N=t.get(v);g.push({el:v,current:C,text:N?.rendered===C?N.original:C})}let b=Yo(g,h,u);if(!b||b.descriptionIndex<0||h==="command"&&Ur(b.name))return;let{el:m,current:w,text:E}=g[b.descriptionIndex],T=Eo(h,b.name,E,u);T!==null&&(w!==T&&(m.textContent=T),f.set(m,{original:E,rendered:T}))},s=(d=new Map)=>{for(let[u,{original:f,rendered:h}]of t)if(!d.has(u)&&u.isConnected!==!1&&u.textContent===h)try{u.textContent=f}catch{}t=d},i=()=>{if(o)return;let d=e();if(!d||d.enabled===!1)return s();let u=new Map,f=d.dict??{},h;try{h=document.body.querySelectorAll(Tn)}catch{return}for(let g of h){let b;try{b=g.querySelectorAll(qi)}catch{continue}for(let m of b)try{n(m,f,u)}catch{}}s(u)},l=()=>{o||r!==null||(r=setTimeout(()=>{r=null,i()},0))},a=d=>d.nodeType===1&&(d.matches?.(Tn)||d.querySelector?.(Tn)),c=new MutationObserver(d=>{if(!(o||r!==null))for(let{target:u,addedNodes:f,removedNodes:h}of d){if((u.nodeType===1?u:u.parentElement)?.closest?.(Tn))return l();for(let b of f??[])if(a(b))return l();if(t.size){for(let b of h??[])if(a(b))return l()}}});c.observe(document.body,{childList:!0,subtree:!0,characterData:!0});let p=tl(i);return i(),()=>{o=!0,p(),c.disconnect(),r!==null&&(clearTimeout(r),r=null),s()}}var ny=/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/,oy=/[A-Za-z]/,sy=/^(?:[a-z][a-z0-9+.-]*:\/\/|www\.)/i,ay=/^(?:[A-Za-z]:[\\/]|\\\\|\/|~[\\/]|\.{1,2}[\\/])/,iy=/^(?:--?[A-Za-z]|-[A-Za-z]\b)/,ly=/^[A-Za-z0-9_./\\-]+\.[A-Za-z0-9]+$/,cy=/^[A-Za-z0-9_$@#.:\\/-]+$/,dy=/[`"{}[\]<>|$=]/,uy=/\*/,py=/(?:^|\s)--?[A-Za-z][\w-]*/,hy=/\b[A-Z][A-Z0-9]+_[A-Z0-9_]+\b/,fy=/^[\w.$-]+:\s*[A-Z][A-Z0-9_]*$/,my=/^(?:npm|npx|pnpm|yarn|bun|node|deno|python[23]?|pip[23]?|uv|git|gh|ls|ll|cd|cat|grep|rg|rm|rmdir|mv|cp|mkdir|touch|echo|export|curl|wget|tar|docker|sudo|chmod|chown|cmake|cargo|rustc|tsc|pytest|jest|vitest|esbuild|vite|pwsh|powershell|bash|sh|zsh|brew|apt|apt-get|choco|winget|scoop|sed|awk|xargs)\s/,gy=/\s+·\s+/,lc=1200;function cc(e){let t=typeof e=="string"?e.trim():"";return t===""?"empty":t.length<4?"short":t.length>lc?"long":sy.test(t)?"url":ay.test(t)?"path":iy.test(t)?"flag":oy.test(t)?ny.test(t)?"cjk":ly.test(t)?"file":dy.test(t)?"code":uy.test(t)?"glob":hy.test(t)||fy.test(t)?"identifier":py.test(t)?"flag":my.test(t)?"command":null:"no-latin"}function Kh(e,t){return Us(e,t)!==null?"dict":Pa(e)?"translate":"skip"}function Pa(e){return cc(e)===null&&!cy.test(e.trim())}function $a(e){return typeof e!="string"||e===""?[]:e.split(gy).map(t=>t.trim()).filter(t=>t!=="")}function Fa(e){if(typeof e!="string")return null;let t=/^(error|错误)\s*[:：]\s*([\s\S]+)$/i.exec(e.trim());if(!t)return null;let r=t[2].trim();return r===""?null:{prefix:t[1],prefixZh:"错误：",rest:r}}var dc=Object.freeze([15e3,6e4,3e5,9e5,36e5]),uc=6,pc=6e4,by=3;function xy(e){if(Array.isArray(e))return e;if(!e||typeof e!="object")return[];if("ok"in e){if(e.ok!==!0){let t=e.error?.code??e.error?.message??"unavailable",r=new Error("translation request rejected");throw r.code=String(t),r}return e.value?.translations??[]}return e.translations??[]}function hc(e){let t=typeof e?.code=="string"?e.code:"",r=typeof e?.message=="string"?e.message:"";return/TRANSLATION_TIMEOUT|TIMEOUT|ABORT/i.test(t)||/timeout|timed out/i.test(r)?"timeout":/TRANSLATION_UNAVAILABLE|UNAVAILABLE|SESSION_INACTIVE/i.test(t)||/unavailable|not configured|not available|fetch failed|ENOTFOUND|ECONN/i.test(r)?"unavailable":"failed"}function Ba(e={}){let{translate:t,onResult:r=()=>{},debounceMs:o=350,breakerMs:n=pc,now:s=()=>Date.now(),setTimer:i=(y,k)=>setTimeout(y,k),clearTimer:l=y=>clearTimeout(y)}=e,a=(y,k)=>Number.isSafeInteger(y)&&y>0?y:k,c=a(e.batchSize,20),p=a(e.concurrency,2),d=a(e.maxPerMinute,8),u=a(e.maxAttempts,uc),f=e.cacheLimit===0?0:a(e.cacheLimit,2e3),h=Array.isArray(e.retryDelays)&&e.retryDelays.length&&e.retryDelays.every(y=>Number.isFinite(y)&&y>=0)?e.retryDelays:dc,g=new Map,b=new Set,m=new Set,w=new Map,E=new Map,T=new Set,v=[],C=0,N=0,M=0,_=null,S=null,I=null,D=0,q=0,F=!1;function L(y,k,O){try{r(y,k,O)}catch{}}let P=y=>g.get(y),V=(y,k)=>{for(w.delete(y),E.delete(y),g.has(y)&&g.delete(y),g.set(y,k);g.size>f;){let O=g.keys().next().value;g.delete(O)}},Y=()=>{let y=s()-6e4;for(;v.length>0&&v[0]<=y;)v.shift();return v.length<d?0:Math.max(250,v[0]+6e4-s())},W=y=>{F||!b.size||_!==null||(_=i(()=>{_=null,A()},y??o))},te=y=>{let k=(w.get(y)??0)+1;w.set(y,k),E.set(y,k>=u?1/0:s()+h[Math.min(k,h.length)-1])},H=()=>{S!==null&&(l(S),S=null),I=null},j=()=>{if(F)return;let y=s(),k=N>y?N:1/0;if(k===1/0)for(let O of E.values())O<k&&(k=O);if(k===1/0){H();return}S!==null&&I<=k||(H(),I=k,S=i(()=>{S=null,I=null,$()},Math.max(0,k-y)))},$=()=>{if(F)return;let y=s();if(N>y){j();return}N=0;for(let[k,O]of E)O>y||(E.delete(k),!g.has(k)&&!m.has(k)&&b.add(k));j(),W()},Z=async(y,k)=>{let O=typeof AbortController=="function"?new AbortController:null;O&&T.add(O);try{let U=await t(y,O?.signal);if(k!==C)return;let G=new Map;for(let ee of xy(U))!ee||typeof ee.text!="string"||G.set(ee.text,ee);M=0;for(let ee of y){if(k!==C)return;let pe=G.get(ee),Ne=pe&&typeof pe.zh=="string"?pe.zh.trim():"";Ne!==""?(V(ee,Ne),L(ee,Ne,null)):(te(ee),L(ee,null,pe?.error??"failed"))}}catch(U){if(k===C){let G=hc(U);(G==="unavailable"||++M>=by)&&(N=s()+n);for(let ee of y){if(k!==C)return;te(ee),L(ee,null,G)}}}finally{if(k===C){O&&T.delete(O);for(let U of y)m.delete(U);D--,j(),A()}}};function A(){if(!F){if(N>s()){j();return}for(;D<p&&b.size>0;){let y=Y();if(y>0){W(y);return}let k=[];for(let O of b)if(k.push(O),b.delete(O),m.add(O),k.length>=c)break;v.push(s()),q+=1,D+=1,Z(k,C)}}}function x(){C++,_!==null&&(l(_),_=null),H(),b.clear(),m.clear(),w.clear(),E.clear(),N=M=D=0;let y=[...T];T.clear();for(let k of y)k.abort()}return{enqueue(y){if(F||typeof y!="string"||y===""||g.has(y)||b.has(y)||m.has(y))return;let k=E.get(y);if(!(k!==void 0&&k>s())){if(k!==void 0&&E.delete(y),N>s()){E.set(y,0),j();return}b.add(y),W()}},get:P,flush(){F||(_!==null&&(l(_),_=null),$(),A())},stats(){return{requests:q,cached:g.size,pending:b.size,inflight:m.size,active:D,parked:E.size,breaker:N>s()}},cancel:x,clear(){g.clear(),x()},reset(){N=0,M=0;for(let y of E.keys())!g.has(y)&&!m.has(y)&&b.add(y);w.clear(),E.clear(),H(),W()},dispose(){F=!0,x()}}}var Zn="data-dsh-zh-line",fc="dsh-chat-zh-line";function Gh(e,t){let r=e?.parentElement?.closest?.(ap);if(!r||typeof r.querySelectorAll!="function")return null;let o;try{o=r.querySelectorAll(ip)}catch{return null}let n=typeof t=="string"?t.trim():"",s=(e.nodeValue??"").trim();for(let i of o){let l=i.getAttribute?.("data-shimmer-text");if(l===n||l===s)return i}return null}function Ha(e){let t=new Map,r=new Map,o=n=>{if(n)try{typeof n.remove=="function"?n.remove():n.parentNode?.removeChild?.(n)}catch{}};return{showLine(n,s){let i=typeof s=="string"?s.trim():"";if(!i){this.hideLine(n);return}let l=t.get(n);if(l)if(l.isConnected===!1)t.delete(n);else{l.textContent!==i&&(l.textContent=i);return}if(!e||typeof e.createElement!="function"||typeof n?.appendChild!="function")return;let a=e.createElement("span");a.setAttribute(Zn,""),a.className=fc,a.textContent=i,n.appendChild(a),t.set(n,a)},hideLine(n){let s=t.get(n);s!==void 0&&(o(s),t.delete(n))},hideAllLines(){for(let n of t.values())o(n);t.clear()},rows(){return[...t.keys()]},applyText(n,s,i){if(!n||typeof s!="string"||s==="")return;let l=r.get(n),a=typeof i=="string"?i:l?.original;a!==void 0&&(l?.original!==a||l?.applied!==s)&&r.set(n,{original:a,applied:s});let c=Gh(n,a);n.nodeValue!==s&&(n.nodeValue=s),c&&c.getAttribute("data-shimmer-text")!==s.trim()&&c.setAttribute("data-shimmer-text",s.trim())},forgetText(n){r.delete(n)},isApplied(n){let s=r.get(n);return s!==void 0&&s.applied===n.nodeValue},sourceText(n){let s=r.get(n);return s&&n.nodeValue===s.applied?s.original:(s&&r.delete(n),n.nodeValue??"")},rewritten(){return[...r.keys()]},restoreText(n){let s=r.get(n);if(s===void 0)return;r.delete(n);let i=n?.nodeValue;if(s.applied!==null&&i!==s.applied)return;let l=Gh(n);try{n.nodeValue=s.original}catch{}l?.setAttribute("data-shimmer-text",s.original.trim())},restoreAllTexts(){for(let n of r.keys())this.restoreText(n)},lineCount(){return t.size},textCount(){return r.size},dispose(){this.hideAllLines(),this.restoreAllTexts()}}}var Vh=["pre","code","kbd","svg","input","textarea","script","style","[data-text-interaction-source]","[data-shimmer-decoration]","[data-context-injection-body]","[data-step-process-body]","[data-system-prompt-body]",`[${Zn}]`].join(", "),yy=new Set(["PRE","CODE","KBD","SVG","INPUT","TEXTAREA","SCRIPT","STYLE"]),Yh=["data-variant","data-state","data-context-source","data-context-summary","data-chat-flow-kind"],Xh=["data-disclosure-header","data-text-interaction-source","data-shimmer-decoration","data-context-injection-body","data-step-process-body","data-system-prompt-body"],vy=["data-preview","data-open","data-expanded","data-chat-node-key",...Yh,...Xh],mc=`${yo}, [data-shimmer-text]`;function ja(e,t){if(!e||!t)return!1;if(e.contains)return e.contains(t);for(let r=t;r;r=r.parentElement)if(r===e)return!0;return!1}function gc(e,t,r){e.has(t)||e.set(t,new Set),e.get(t).add(r)}function bc(e,t,r){let o=e.get(t);o?.delete(r)&&!o.size&&e.delete(t)}function wy(e,t){let r=/^(\s*)([\s\S]*?)(\s*)$/.exec(e);return r?`${r[1]}${t}${r[3]}`:t}function ky(e){let t=new Set,r=[];for(let o of e){let n=typeof o=="string"?o.trim():"";n===""||t.has(n)||(t.add(n),r.push(n))}return r.join(" · ")}function Sy(e){return typeof e?.getAttribute!="function"||typeof e.hasAttribute!="function"?!1:e.getAttribute("data-variant")==="think"&&!e.hasAttribute("data-preview")}function xc(e={}){let t=e.document??(typeof document>"u"?void 0:document),r=e.MutationObserver??(typeof MutationObserver=="function"?MutationObserver:void 0),o=e.getState??Bt;if(!t||!t.body||typeof r!="function")return()=>{};let n=Ha(t),s=new Set,i=!1,l=!1,a=null,c=!1,p,d=!1,u,f=[],h,g=!1,b=new Map,m=new Map,w=new Map,E=new Map,T=new Set,v=new Set,C=Ba({translate:e.translate??(async()=>({translations:[]})),onResult:(H,j,$)=>{if($&&!s.has($)){s.add($);try{console.warn(`chat-toolbox: chat zh translation failed (${$})`)}catch{}}if(j&&E.has(H)){for(let Z of E.get(H))T.add(Z);L()}},debounceMs:e.debounceMs}),N=H=>{if(typeof H?.querySelector!="function")return H;try{return H.querySelector(yo)??H}catch{}return H},M=(H,j,$)=>{let Z=typeof H=="string"?H.trim():"";if(Z==="")return null;let A=h(Z);if(A!==null)return A;let x=Fa(Z);if(x!==null){let O=M(x.rest,j,$);return O===null?null:`${x.prefixZh}${O}`}let y=O=>{let U=C.get(O);return U!==void 0?U:(j&&($.add(O),C.enqueue(O)),null)},k=$a(Z);if(k.length>1){let O=!1,U=k.map(G=>{let ee=h(G);if(ee!==null)return O=!0,ee;if(!Pa(G))return G;let pe=y(G);return pe===null?G:(O=!0,pe)});return O?U.join(" · "):null}return Pa(Z)?y(Z):null},_=(H,j)=>{let $=H?.childNodes;if(!(!$||typeof $[Symbol.iterator]!="function"))for(let Z of $){if(!Z)continue;if(Z.nodeType===3){j.push(Z);continue}if(Z.nodeType!==1)continue;let A=typeof Z.tagName=="string"?Z.tagName.toUpperCase():"";if(!yy.has(A)){if(typeof Z.matches=="function")try{if(Z.matches(Vh))continue}catch{}_(Z,j)}}},S=H=>{if(typeof H?.closest!="function")return H?.parentElement??null;try{let j=H.closest(Ki);if(j)return j;let $=H.closest(Gi);if($)return $.parentElement??$}catch{}return H.parentElement??null},I=H=>{if(typeof H?.closest=="function")try{let j=H.closest(sp);if(j)return j}catch{}return S(H)},D=()=>{b.clear(),m.clear(),w.clear(),E.clear(),T.clear(),v.clear(),g=!1},q=(H,j)=>{let $=new Set;for(let Z of T){let A=b.get(Z);if(A){for(let U of A.fragments)bc(E,U,Z);for(let U of A.rewritten)bc(m,U,Z),$.add(U);A.pieces.length&&(bc(w,A.host,Z),v.add(A.host)),b.delete(Z)}if(!ja(t.body,Z)||!Z.matches($t))continue;let x=I(Z),y=x&&!Sy(Z)?N(Z):null,k={host:x,scope:y,fragments:new Set,rewritten:[],pieces:[]};if(b.set(Z,k),!y)continue;let O=[];_(y,O);for(let U of O){let G=n.sourceText(U),ee=M(G,j,k.fragments);ee!==null&&(H==="zh"?(gc(m,U,Z),k.rewritten.push(U),n.applyText(U,wy(G,ee),G)):k.pieces.push(ee))}for(let U of k.fragments)gc(E,U,Z);k.pieces.length&&(gc(w,x,Z),v.add(x))}T.clear();for(let Z of $)m.has(Z)||n.restoreText(Z);for(let Z of v){let A=w.get(Z);if(!A){n.hideLine(Z);continue}let x=[...A].sort((y,k)=>y.compareDocumentPosition(k)&2?1:-1);n.showLine(Z,ky(x.flatMap(y=>b.get(y).pieces)))}v.clear()},F=()=>{if(l)return;let H=o()??{};if(H.enabled===!1||H.ready===!1){n.hideAllLines(),n.restoreAllTexts(),c&&C.cancel(),c=!1,D();return}let j=H.mode==="zh"?"zh":"bilingual",$=H.translator!==!1,Z=Object.entries(H.dict??kr),A=!h||Z.length!==f.length||Z.some(([x,y],k)=>x!==f[k][0]||y!==f[k][1]);if(A&&(f=Z,h=ol(Object.fromEntries(Z))),!c||g){let x;try{x=t.body.querySelectorAll($t)}catch{return}for(let y of x)T.add(y);if(!i){i=!0;try{x.length===0&&t.body.querySelector(Vi)&&console.warn("chat-toolbox: chat zh row anchors not found; the guard stays passive")}catch{}}}if(g||A||j!==u||H.target!==p||$!==d)for(let x of b.keys())T.add(x);H.target!==p&&C.clear(),!$&&d?C.cancel():(!c||$&&!d)&&C.reset(),j!==u&&j==="bilingual"&&n.restoreAllTexts(),p=H.target,d=$,u=j,c=!0,g=!1,q(j,$)},L=()=>{l||a!==null||(a=setTimeout(()=>{a=null,F()},0))},P=H=>H?.nodeType===1&&H.hasAttribute(Zn),V=(H,j=!1)=>{let $=H?.closest?.($t);if(!$)return;let Z=H.closest(Vh);for(;$&&$!==t.body;){let A=b.get($);(j||!A||A.scope&&!ja($,A.scope)||ja(A.scope,H)&&!ja(A.scope,Z))&&T.add($),$=$.parentElement?.closest?.($t)}},Y=H=>{if(H.nodeType!==1)return!1;let j=H.matches(mc);if((b.has(H)||H.matches($t))&&T.add(H),H.childElementCount===0)return j;for(let $ of H.querySelectorAll(`${$t}, ${mc}`))$.matches($t)&&T.add($),$.matches(mc)&&(j=!0);return j},W=new r(H=>{if(!l){if(!c){let j=o()??{};j.enabled!==!1&&j.ready!==!1&&L();return}for(let j of H){let $=j.target;if(!$){g=!0;continue}if(j.type==="characterData"){n.isApplied($)||V($.parentElement);continue}if(P($))continue;if(j.type==="attributes"){let k=j.attributeName;if(b.has($)&&T.add($),k==="data-chat-node-key"||Yh.includes(k)&&(b.has($)||$.matches($t))){let O=$===t.body?b.keys():$.querySelectorAll($t);for(let U of O)T.add(U)}V($,Xh.includes(k));continue}let Z=!1,A=!1,x=j.addedNodes??[],y=j.removedNodes??[];for(let k of[...x,...y])P(k)||(Z=!0,Y(k)&&(A=!0));y.length&&w.has($)&&Array.from(y).some(P)&&v.add($),Z&&V($,A)}(g||T.size||v.size)&&L()}});W.observe(t.body,{childList:!0,subtree:!0,characterData:!0,attributes:!0,attributeFilter:vy});let te=zs(F);return F(),()=>{l=!0,te(),W.disconnect(),a!==null&&(clearTimeout(a),a=null),C.dispose(),D(),n.dispose()}}var yc="data-forge-review-failure",Xo=`[${yc}][role="status"]`,Ey=new Map([["gitlab.com",["GitLab","glab","https://docs.gitlab.com/cli/"]],["github.com",["GitHub","gh","https://cli.github.com/"]]]);function Ty(e){return/\uFFFD{2,}/u.test(e)?"damaged":/operable program or batch file|或批处理文件|\b(?:glab|gh) (?:was not found|is not recognized)|spawn (?:glab|gh) ENOENT/i.test(e)?"missing":null}function Cy(e,t,r,o,n){let s=e.ownerDocument,i=s.createElement("span");i.className="dsh-mr-review";let l=s.createElement("span"),a=Ey.get(r),c=`无法读取 ${r} 的评审列表。${o==="damaged"?"错误信息存在乱码。":"请检查命令行工具路径。"}`;l.textContent=c,i.append(l),t.after(i);let p=new AbortController;if(a){let[d,u,f]=a,h=s.createElement("button");h.type="button",h.title=`重新检查宿主 PATH 中的 ${u}`;let g=s.createElement("a");g.href=f,g.target="_blank",g.rel="noopener noreferrer",g.textContent="安装说明",i.append(h,g);async function b(){if(p.signal.aborted||h.disabled)return;h.disabled=!0,h.textContent="检测中…",g.hidden=!0;let m;try{m=(await n(p.signal))?.[u]}catch{}p.signal.aborted||(h.disabled=!1,h.textContent="重新检测",g.hidden=m!==!1,m===!1?l.textContent=`${d} 评审列表读取失败。宿主 PATH 中未找到 ${u}，请安装或在配置中指定完整路径。若不用 ${d}，可在插件管理中停用对应的评审提供方。`:m===!0?l.textContent=`${c}宿主 PATH 中已找到 ${u}。请核对配置路径和登录状态，再刷新列表。`:l.textContent=`${c}暂时无法检测 ${u}，请稍后重试。`)}h.onclick=b,b()}return()=>{p.abort(),i.remove()}}function Jh(e,t=globalThis.document,r=globalThis.MutationObserver){if(!t?.body||!t.head||!r)return()=>{};let o=t.createElement("style");o.textContent=`
    ${Xo} > span:first-child:has(+ .dsh-mr-review) { display:none }
    .dsh-mr-review > span { display:block; margin-bottom:4px; line-height:1.55 }
    .dsh-mr-review > :is(button,a) { font:inherit; color:inherit; background:none; border:0; padding:0; margin-right:12px; cursor:pointer; text-decoration:underline; text-underline-offset:3px }
    .dsh-mr-review > :is(button,a):hover { color:var(--dsw-accent, LinkText) }
    .dsh-mr-review > :is(button,a):active { opacity:.7 }
    .dsh-mr-review > :is(button,a):focus-visible { outline:2px solid currentColor; outline-offset:2px }
    .dsh-mr-review > button:disabled { opacity:.6; cursor:wait }
  `,t.head.append(o);let n=new Map;function s(a){let c=n.get(a),p=a.firstElementChild,d=a.getAttribute(yc),u=p?.textContent;if(a.isConnected&&a.matches(Xo)&&p?.tagName==="SPAN"&&d&&u){if(c&&c.original===p&&c.text===u&&c.host===d)return;let f=Ty(u);if(f){c?.dispose(),n.set(a,{original:p,text:u,host:d,dispose:Cy(a,p,d,f,e)});return}}c?.dispose(),n.delete(a)}function i(a){a.matches?.(Xo)&&s(a),a.querySelectorAll(Xo).forEach(s)}let l=new r(a=>{for(let c of a){let p=c.target.nodeType===3?c.target.parentElement:c.target,d=p?.closest?.(Xo);d?s(d):n.has(p)&&s(p);for(let u of c.addedNodes)u.nodeType===1&&!d&&i(u)}for(let c of n.keys())c.isConnected||s(c)});return i(t.body),l.observe(t.body,{subtree:!0,childList:!0,characterData:!0,attributeFilter:[yc]}),()=>{l.disconnect();for(let a of n.values())a.dispose();n.clear(),o.remove()}}var gt="chat-toolbox",Ay=15e3,Ry=1e3,Ny="data-dsh-toolbox-activity-bar";var Qh=Object.freeze({...pi({}),slashMenuZh:!0,slashZhOverrides:{},chatZh:!0,chatZhMode:"bilingual",chatZhTarget:"zh-CN",chatZhDict:{},chatZhTranslator:void 0});function ef(e){if(e===null||typeof e!="object")return null;if("ok"in e&&e.ok===!1){let o=e.error;return{error:String(o?.code??o?.message??"rejected")}}let t=Ft(e);return t===null||typeof t!="object"?null:Object.keys(Qh).some(o=>o in t)?{value:t}:null}function vc(e){let t=e?.slashZhOverrides,r=e?.chatZhDict,o=e?.chatZhTarget;return{...pi(e),slashMenuZh:e?.zhEnabled!==!1&&e?.slashMenuZh!==!1,slashZhOverrides:t&&typeof t=="object"?t:{},chatZh:e?.zhEnabled!==!1&&e?.chatZh!==!1,chatZhMode:e?.chatZhMode==="zh"?"zh":"bilingual",chatZhTarget:typeof o=="string"&&o.trim()!==""?o.trim():"zh-CN",chatZhTranslator:typeof e?.chatZhTranslator=="boolean"?e.chatZhTranslator:void 0,chatZhDict:r&&typeof r=="object"?r:{}}}function tf(e,t,r){let o=new AbortController,{signal:n}=o,s=null,i=null,l=!1,a=null,c=null,p=u=>{if(typeof r=="function")try{r(u)}catch{}},d=async()=>{if(n.aborted)return;let u=i??{...Qh};try{let b=ef(await e.uiOptions(n));if(n.aborted)return;b?.value!==void 0?(u=vc(b.value),i=u,c!==null&&(c=null,p({event:"ui-options",ok:!0}))):b?.error!==void 0&&c!==b.error&&(c=b.error,p({event:"ui-options",ok:!1,error:b.error}))}catch(b){if(n.aborted)return;let m=String(b?.code??b?.message??b);c!==m&&(c=m,p({event:"ui-options",ok:!1,error:m}))}let f=u===i,h=JSON.stringify(u);if(h!==s||f&&!l){p({event:"ui-options-apply",bytes:h.length});try{t(u,f),s=h,l=f}catch(b){s=null,p({event:"apply-failed",error:String(b?.message??b)}),console.warn(`chat-toolbox: applying ui options failed: ${b?.message??b}`)}}let g=l&&s!==null;n.aborted||(a=setTimeout(d,g?Ay:Ry))};return d(),()=>{o.abort(),clearTimeout(a)}}var Iy=["remote","slots","locale","sessions","workspaces","uiWorkspace","conversation"];function Oy(e){let t=Qc({remote:{recall:(o,n)=>e.remote.chatToolbox.recall(o,n),finalizeArchive:(o,n)=>e.remote.chatToolbox.finalizeArchive(o,n),undoRecall:(o,n)=>e.remote.chatToolbox.undoRecall(o,n),purgeResidues:(o,n)=>e.remote.chatToolbox.purgeResidues(o,n),archiveChild:(o,n)=>e.remote.chatToolbox.archiveChild(o,n)},sessions:e.sessions,workspaces:e.workspaces,uiWorkspace:e.uiWorkspace,conversation:e.conversation});e.effect(()=>()=>{t.dispose()},"chat-toolbox: controller lifecycle");let r={versions:async(o,n)=>Ft(await e.remote.chatToolbox.versions(o,n)),restoreVersion:async(o,n)=>Ft(await e.remote.chatToolbox.restoreVersion(o,n)),uiWorkspace:e.uiWorkspace,openSession:t.openVersionSession,recallStore:t.store,onRecallMessage:t.recallMessage,onRecallPending:t.recallPending,onRecallLatest:t.recallLatest,onUndo:t.undoRecall,onReplaceDraft:t.replaceDraftFromToast,onPurgeResidues:t.purgeResidues,onDismiss:t.dismissToast};e.slots.inject("conversation.chat.node",()=>{let o=[];try{o.push(e.slots.register({name:"conversation.chat.node",key:"user",priority:-10,locale:gt,children:{"conversation.chat.user.before":{kind:"chain",scope:"session"}},inject:()=>({...r,ownsBeforeSlot:!0})},Wo))}catch{o.push(e.slots.register({name:"conversation.chat.node",key:"user",priority:-10,locale:gt,inject:()=>({...r,ownsBeforeSlot:!1,renderSlotChain:()=>null})},Wo))}return o.push(e.slots.register({name:"conversation.chat.node",key:"steering",priority:-10,locale:gt,inject:()=>({...r,ownsBeforeSlot:!1,renderSlotChain:()=>null})},Wo)),()=>{for(let n=o.length-1;n>=0;n-=1)o[n]()}}),e.slots.inject("conversation.input.dock",()=>e.slots.register({name:"conversation.input.dock",id:"chat-toolbox-pending-steering",order:15,locale:gt,inject:()=>r},ql)),e.slots.inject("conversation.session.header.utilities",()=>e.slots.register({name:"conversation.session.header.utilities",id:"chat-toolbox-latest",order:40,locale:gt,inject:()=>r},Zl)),e.slots.inject("shell.overlay",()=>e.slots.register({name:"shell.overlay",id:"chat-toolbox-toast",order:20,locale:gt,inject:()=>r},Vl))}function My(e){e.effect(()=>Da(),"chat-toolbox: slash-menu zh guard"),e.effect(()=>xc({translate:(t,r)=>e.remote.chatToolbox.translateChat({texts:t},r)}),"chat-toolbox: chat zh guard"),e.effect(()=>Jh(async t=>Ft(await e.remote.chatToolbox.reviewTools(t))),"chat-toolbox: review diagnostics"),e.slots.inject("conversation.session.header.utilities",()=>e.slots.register({name:"conversation.session.header.utilities",id:"chat-toolbox-chat-zh",order:45,locale:gt,inject:()=>({})},Kl))}function Ly(e){e.effect(()=>Bh(e),"chat-toolbox: panel navigation"),e.effect(()=>{if(!globalThis.document?.head)return()=>{};let t=document.createElement("style");return t.setAttribute(Ny,""),t.textContent=Wl,document.head.appendChild(t),()=>t.remove()},"chat-toolbox: activity bar style");for(let t of[tc,rc,nc,oc])e.effect(()=>t(),"chat-toolbox: sidebar guard");e.inject(["contextMenus"],t=>{t.effect(()=>El(e.slots),"chat-toolbox: panel menu icon"),t.effect(()=>e.slots.inject("contextMenu.icon",()=>e.slots.register({name:"contextMenu.icon",key:Go},Vo)),"chat-toolbox: workspace switcher folder icon"),t.effect(()=>e.slots.inject("contextMenu.icon",()=>e.slots.register({name:"contextMenu.icon",key:qn},Vo)),"chat-toolbox: workspace switcher current icon"),t.effect(()=>Tl({contextMenus:t.contextMenus,t:e.locale.bind(gt)}),"chat-toolbox: panel context menu"),t.effect(()=>La({workspaces:e.workspaces,sessions:e.sessions,uiWorkspace:e.uiWorkspace,contextMenus:t.contextMenus,remoteAccess:e.get("remoteAccess"),slots:e.slots,t:e.locale.bind(gt)}),"chat-toolbox: single workspace view")}),e.inject(["configForms"],t=>{let r=eo(t.configForms.get(gt),"tools");r&&(t.effect(()=>Al(r),"chat-toolbox: launcher pin persistence"),t.inject(["contextMenus"],o=>{o.effect(()=>ma({form:r,t:e.locale.bind(gt),settingsT:e.locale.bind("settings"),slots:e.slots,active:()=>!0,contextMenus:o.contextMenus}),"chat-toolbox: sidebar entry dock")}))})}function _y(e){e.effect(()=>e.locale.register(gt,{zh:{..._s,...Li,...Bi,..._i},en:{...Ds,...Pi,...Hi,...$i}}),"chat-toolbox: dictionaries"),e.effect(()=>ic(),"chat-toolbox: stylesheet"),e.slots.inject("conversation.composer.dock",()=>e.slots.register({name:"conversation.composer.dock",id:li,order:ci,locale:gt,inject:()=>({locale:e.locale.getSnapshot().active})},ui)),e.inject(["modelDirectories"],Dp),e.inject(["modelDirectories"],Pp),e.inject(["remote.connectors","remote.mcpManager"],i=>{Lp(i,i.remote.connectors)});let t=nh(e);e.effect(()=>t.dispose,"chat-toolbox: feature scopes");let r,o,n,s=()=>{let i=r?.zhEnabled===!1&&o?.zhEnabled===!0,l=vc({...r,...i&&{chatZh:!0,slashMenuZh:!0},...o}),a=!!(r||o),c=JSON.stringify([l,o?.translatorMode,a]);c!==n&&(n=c,Er({ready:a,enabled:l.chatZh,mode:l.chatZhMode,target:l.chatZhTarget,translator:o?.translatorMode==="dictionary"?!1:l.chatZhTranslator,dict:nl(l.chatZhDict)}),Wr(l.slashMenuZh,zr(l.slashZhOverrides)),t.set("recall",l.recallEnabled,Oy),t.set("sidebar",l.sidebarActivityBar,Ly),t.set("zh",l.zhEnabled,My),t.set("enhancer",l.enhancerEnabled,p=>rp(p,p.remote.promptEnhancer)),t.set("hub",l.hubEnabled,p=>{p.effect(()=>bl(p,p.remote.chatToolbox),"chat-toolbox: hub surfaces")}))};e.inject(["configForms"],i=>{let l;try{l=eo(i.configForms.get(gt),"tools","zh","retention")}catch{return}l&&(i.effect(()=>(Ws(a=>l.mutate([{op:"set",path:["chatZh"],value:a?.chatZh!==!1},{op:"set",path:["chatZhMode"],value:a?.chatZhMode==="zh"?"zh":"bilingual"}])),()=>Ws(null)),"chat-toolbox: chat zh config writer"),i.effect(()=>{let a=()=>{let p=l.getSnapshot()?.value;!p||typeof p!="object"||(o=p,s())},c=l.subscribe(a);return a(),()=>{c?.(),o=void 0,n=void 0}},"chat-toolbox: live configuration"),Cp(i,l))}),e.effect(()=>tf(e.remote.chatToolbox,(i,l)=>{l&&(r=i),s()}),"chat-toolbox: ui options tracker")}async function Dy(e){let t=await e.remote.$mount(Vc),r=e.inject(["remote.chatToolbox","remote.promptEnhancer","slots","locale","sessions","workspaces","uiWorkspace","conversation"],_y),o=async()=>{try{await r.dispose()}finally{await t()}};try{await r}catch(n){throw await o(),n}return o}

return module.exports;}});
