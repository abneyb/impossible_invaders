const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const c=vm.createContext({document:{querySelector:()=>({})},window:{addEventListener(){}}});vm.runInContext(fs.readFileSync('autopilot.js','utf8'),c);
const run=s=>vm.runInContext(s,c);
assert.equal(run('escapePlan({px:320,level:30,bombs:[]},320,1/60)'),null);
assert.equal(run('escapePlan({px:320,level:30,bombs:[{x:318,y:560,h:12}]},320,1/60).complete'),false);
assert.notEqual(run('escapePlan({px:320,level:30,bombs:[{x:318,y:560,h:12}]},320,1/60).move'),0);
assert.equal(run('escapePlan({px:320,level:30,bombs:[{x:318,y:350,h:12}]},320,1/60).complete'),true);
console.log('4 escape assertions passed');
