"use strict";

function hoistingFunction() {
    let x;           // Declare x at the top to preserve hoisting behavior
    console.log(x);  // x is undefined (same behavior as before)
    x = 10;          // Assign value
    console.log(x);  // Now x is 10
    return x;
}

const globalVar = "I am actually local";  // Moved before use to avoid TDZ
const globalBeforeUse = globalVar;  // Now references the declared variable

console.log(hoistingFunction());
console.log(globalBeforeUse);
