var byline = require("byline");
var js2xml = require("./json2xml.js");


var input = [];
var stream = byline(process.stdin);
stream.on("data", function(line) {
	input.push(line + "");
}).on("end", function() {
	console.log(js2xml.toXml(JSON.parse(input.join("\n"))));
});


