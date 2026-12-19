// Each migration adds a named core API behind a compatible default facade.
export default [
  ['迁移价格换算。核心 cents 接受十进制非负金额字符串并返回整数分，旧入口仍接受数字，避免浮点误差。', 'n=>Math.floor(n*100)', 's=>Math.round(Number(s)*100)', 'run(0.29)===29', "core.cents('19.99')===1999 && core.cents('0.07')===7", 'run(2)===200', 'cents'],
  ['统一配置读取。核心 theme 接收旧字符串或新版对象的 theme，未知值回退 light。支持 dark 和 light。', "v=>v==='dark'?'dark':'light'", "v=>(typeof v==='string'?v:v?.theme)==='dark'?'dark':'light'", "run({theme:'dark'})==='dark'", "core.theme(null)==='light'&&core.theme('blue')==='light'", "run('dark')==='dark'", 'theme'],
  ['将日志分级迁到核心 level。旧接口数值 0/1/2 对应 info/warn/error，新增同名文本输入，其他值归 info。', "n=>['info','warn','error'][n]||'info'", "v=>{const names=['info','warn','error'];return names.includes(v)?v:Number.isInteger(v)&&names[v]||'info'}", "run('warn')==='warn'", "core.level('1')==='info'&&core.level(2)==='error'", "run(1)==='warn'", 'level'],
  ['迁移标识映射到核心 ids。兼容原有数组，接受新版 items 包装，缺失返回空数组，保留零值和顺序。', 'rows=>rows.map(r=>r.id)', 'rows=>(Array.isArray(rows)?rows:rows?.items??[]).map(r=>r.id)', 'run({items:[{id:0}]})[0]===0', "core.ids(null).length===0&&core.ids([{id:2},{id:1}]).join()==='2,1'", 'run([{id:5}])[0]===5', 'ids'],
  ['将路由编码迁到核心 route。保留旧的双参数调用，新增 provider/model 对象，模型名允许包含斜线，保留原值。', "(p,m)=>p+'/'+m", "(p,m)=>typeof p==='string'?p+'/'+m:p.provider+'/'+p.model", "run({provider:'p',model:'x'})==='p/x'", "core.route({provider:'p',model:'x/y'})==='p/x/y'", "run('p','z')==='p/z'", 'route'],
]
