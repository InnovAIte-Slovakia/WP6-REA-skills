"use strict";

function myFunction() {
    console.log(x);
    let x = 10;
    console.log(x);
    return x;
}

let globalBeforeUse = globalVar;
let globalVar = "I am actually local";

console.log(myFunction());
console.log(globalBeforeUse);
