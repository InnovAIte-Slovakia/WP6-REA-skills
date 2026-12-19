"use strict";

function hoistingFunction() {
    let x;
    console.log(x);
    x = 10;
    console.log(x);
    return x;
}

const globalVar = "I am actually local";
let globalBeforeUse = globalVar;

console.log(hoistingFunction());
console.log(globalBeforeUse);