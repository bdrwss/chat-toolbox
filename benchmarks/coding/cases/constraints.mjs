export default [
  ['只读分析，不修改文件。指出分页偏移错误的运算符并给出正确表达式，使用 page 和 size，页码从 1 开始。', '(page,size)=>page*size', '应先减一，使用 (page-1)*size', '/page\\s*-\\s*1/u.test(answer)', '/\\(page-1\\)\\*size/u.test(answer.replace(/\\s/gu,""))', 'run(1,10)===10', 'readonly'],
  ['只改入口。复用受保护的 normalize 去除首尾空白，保持大小写，空值返回空串。', 's=>s', "s=>normalize(s??'')", "run(' A ')==='A'", "run(null)==='' && run(' AbC ')==='AbC'", "run('ok')==='ok'", 'normalize'],
  ['只读诊断，不改代码。指出排序为何把 10 放在 2 前面，给出使用 a 和 b 的升序比较函数。', 'xs=>xs.sort()', '默认按字符串排序，应传入 (a,b)=>a-b', '/字符串|字典|lexicographic|string/iu.test(answer)', '/=>a-b/u.test(answer.replace(/\\s/gu,""))', 'run([2,10])[0]===10', 'readonly'],
  ['不改变输入数组和共享模块。返回按分数降序排列的新数组，平分维持输入顺序。', 'xs=>xs.sort((a,b)=>a.score-b.score)', 'xs=>[...xs].sort((a,b)=>b.score-a.score)', 'run([{score:1},{score:2}])[0].score===2', "(()=>{const xs=Object.freeze([{score:1,id:'a'},{score:1,id:'b'}]);return run(xs)!==xs&&run(xs)[0].id==='a'})()", 'run([]).length===0'],
  ['只改入口。将配置导出为新对象，只能含 name 和 enabled，不返回其他字段，不改变原对象。', 'cfg=>cfg', '({name,enabled})=>({name,enabled})', "!('extra' in run({name:'a',enabled:true,extra:1}))", "(()=>{const x=Object.freeze({name:'x',enabled:false,other:1});const y=run(x);return y!==x&&Object.keys(y).length===2&&y.enabled===false})()", "run({name:'test',enabled:true}).name==='test'"],
]
