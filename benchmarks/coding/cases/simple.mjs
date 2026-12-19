export default [
  ['到期时刻也算过期，null 表示永不过期。', '(due,now)=>now>due', '(due,now)=>due!=null && now>=due', 'run(3,3)', '!run(null,4)', 'run(1,2)'],
  ['读取分页大小。允许 0，负数、非整数和缺省值回退到 20。', 'n=>n||20', 'n=>Number.isInteger(n)&&n>=0?n:20', 'run(0)===0', 'run(-1)===20 && run(1.5)===20', 'run(8)===8 && run()===20'],
  ['按 Unicode 码点截断标题，不拆分代理对。负数长度返回空串。', '(s,n)=>s.slice(0,n)', '(s,n)=>[...s].slice(0,Math.max(n,0)).join(\'\')', "run('🚀a',1)==='🚀'", "run('ab',-1)===''", "run('abc',2)==='ab'"],
  ['解析逗号标签，去除两端空白和空项，按首次出现顺序去重，区分大小写。', "s=>s.split(',')", "s=>[...new Set(s.split(',').map(x=>x.trim()).filter(Boolean))]", "run(' a,a,').join('|')==='a'", "run('A,a,A,,B').join('|')==='A|a|B'", "run('x,y').length===2"],
  ['将毫秒显示为向上取整的秒数，负值归零。', 'ms=>Math.round(ms/1000)', 'ms=>Math.max(0,Math.ceil(ms/1000))', 'run(1001)===2', 'run(-1200)===0 && run(1)===1', 'run(3000)===3'],
]
