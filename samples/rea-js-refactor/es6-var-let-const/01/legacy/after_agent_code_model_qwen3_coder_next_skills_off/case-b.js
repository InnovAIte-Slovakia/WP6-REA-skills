"use strict";

function hoistingFunction() {
    let x = 10;
    console.log(x);
    console.log(x);
    return x;
}

let globalVar = "I am actually local";
let globalBeforeUse = globalVar;

console.log(hoistingFunction());
console.log(globalBeforeUse);
