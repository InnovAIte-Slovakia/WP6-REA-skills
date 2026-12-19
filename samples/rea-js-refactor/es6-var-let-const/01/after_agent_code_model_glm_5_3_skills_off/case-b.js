"use strict";

function myFunction() {
    let x;
    console.log(x);
    x = 10;
    console.log(x);
    return x;
}

let globalVar;
const globalBeforeUse = globalVar;
globalVar = "I am actually local";

console.log(myFunction());
console.log(globalBeforeUse);
