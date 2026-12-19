'use strict';
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const THREE=require('../vendor/three.min.js');

// Only local game sources are compiled. Every match has its own closure and clock.
const files=['../src/track','adapter','../src/race','../src/weapons','session'];
const build=require('node:vm').compileFunction('"use strict";\n'+files.map(file=>
  readFileSync(join(__dirname,file+'.js'),'utf8')).join('\n'),['THREE','grid','route','expert']);
module.exports=(grid,route,expert)=>build(THREE,grid,route,expert);
