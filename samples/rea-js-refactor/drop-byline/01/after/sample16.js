



var progArgs = process.argv.slice(2);

if (!progArgs[0]) {
	console.error("Experimental: XPath2 support"+
	"\r\nUsage: xml | xml-extract2 <xPath>\r\n\r\n" + 
	"Samples:\t\n" + 
	"echo '<a><b/></a>' | xml-extract2 ' //*' # notice space in xPath param \r\n" + 
	"echo '<a><b>text</b></a>' | xml-extract2 ' //*/text()' -r \r\n");

	process.exit(1);
}
var xPathParam = progArgs[0];

if (xPathParam.charAt(0) !== " ") { 
	console.error("WARNING: start your xPath with whitespace\r\n" 
			+ "to avoid MINGW (POSIX) path conversion on xPath parameters.\r\n" 
			+ "see: http://www.mingw.org/wiki/Posix_path_conversion");
	
}


var input=[];
var readline = require("readline");
var stream = readline.createInterface({
    input: process.stdin,
    crlfDelay: Infinity
});
stream.on("line", function(line) {
    if (line.length === 0) return; 
    input.push(line+"");
}).on("close", function(){
	xmlExtract2(input.join("\n"));
});

var xmlExtract2 = function(markup) {
	
	var fs = require("fs");
	var path = require("path");
	var util = require("util");

	var currentScriptDir = path.dirname(process.argv[1]);

	require("jsdom").env({
		html : markup,
		src : [
			fs.readFileSync(path.resolve(currentScriptDir, "jquery-2.0.3.js"), "utf-8"),
			fs.readFileSync(path.resolve(currentScriptDir, "jquery.xpath.js"), "utf-8")
		],
		done : function(errors, window) {
			var nl = window.jQuery.xpath(window.document, xPathParam);
			
			var r = window.jQuery.makeArray(nl);
			var a = r.map(function(x) {
				
				return (window.jQuery.prop(x, "outerHTML") || x.nodeValue || x); 
			});
			
			console.log(JSON.stringify(a,null,"\t"));
		
		}
	});
};
