
var readline = require("readline");
var js2xml = require("./json2xml.js");


var input = [];
var stream = readline.createInterface({
	input: process.stdin,
	crlfDelay: Infinity
});
stream.on("line", function(line) {
	if (line.length === 0) return; 
	input.push(line + "");
}).on("close", function() {
	console.log(js2xml.toXml(JSON.parse(input.join("\n"))));
});
