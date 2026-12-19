"use strict";

function myFunction() {
    console.log(x);
    var x = 10;
    console.log(x);
    return x;
}

const globalBeforeUse = globalVar;
var globalVar = "I am actually local";

console.log(myFunction());
console.log(globalBeforeUse);
