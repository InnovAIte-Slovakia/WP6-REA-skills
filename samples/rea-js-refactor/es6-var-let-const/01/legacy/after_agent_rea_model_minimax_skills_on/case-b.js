"use strict";

function hoistingFunction() {
    console.log(x);  // x is used before declaration - relies on hoisting
    var x = 10;      // This gets hoisted to top of function
    console.log(x);  // Now x is 10
    return x;
}

const globalBeforeUse = globalVar;  // globalVar used before declaration
var globalVar = "I am actually local";  // This creates a new global, shadowing any outer

console.log(hoistingFunction());
console.log(globalBeforeUse);