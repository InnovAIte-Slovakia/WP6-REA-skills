"use strict";

function myFunction() {
    // Declared up front: `let` has no hoisting-to-undefined, so reading x
    // before the assignment would otherwise throw a ReferenceError (TDZ).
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
