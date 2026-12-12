"use strict";

// Run with: node scripts/enrich-tool-content.mjs --write
// Generates a tool-specific educational section from the canonical registry.
// Review generated copy before deployment; do not treat word count as an approval guarantee.
import fs from "node:fs";
import path from "node:path";

const root=process.cwd();
const catalog=JSON.parse(fs.readFileSync(path.join(root,"tools.json"),"utf8"));
const esc=s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const mode=process.argv.includes("--write");
if(!mode){console.log("Dry run. Use --write to update tool pages.");process.exit(0);}

function explain(t){
 const slug=t.slug, from=t.from||"", to=t.to||"", category=t.category||"utility";
 if(t.kind==="image"||t.kind==="heic"||t.kind==="ico"||t.kind==="compress"||t.kind==="passport"||t.kind==="imageedit"){
  return {
   process:"The browser reads the selected image through its file and image APIs. Where supported, the page decodes pixels and uses a canvas or browser encoder to create the requested output. No file-processing upload endpoint is used by this local workflow. The final format can change file size, transparency, metadata and compression characteristics.",
   formula:"Image conversion is not a single arithmetic formula. The browser decodes the source into pixels, applies any requested resize or edit, then encodes those pixels using the destination format. Lossy formats may discard visual information; PNG can preserve transparency while JPEG cannot.",
   sample:"For example, converting a 1200 × 800 WEBP image to PNG keeps the pixel dimensions unless a resize option is selected. The resulting PNG may be larger because PNG stores image data differently. Transparent pixels can remain transparent when both the source and destination support alpha."
  };
 }
 if(slug.includes("csv")||slug.includes("json")||slug.includes("yaml")||slug.includes("xml")||t.kind==="jsoncsv"){
  return {
   process:"The page reads the supplied text in memory, parses it according to the source format, maps the parsed values into the destination structure, and serializes the result for display or download. Parsing and serialization happen in the current browser tab.",
   formula:"This is a structured-data transformation rather than a numeric conversion. For CSV, the first row is commonly interpreted as field names and subsequent rows become records. Quoted delimiters and escaped quotes must be handled as syntax, not as ordinary separators. JSON represents arrays, objects, strings, numbers, booleans and null values.",
   sample:"For example, a CSV header of name,city followed by Ada,London can become a JSON object with name set to Ada and city set to London. Check headers, empty cells, duplicate column names and numeric-looking strings before using the result in an application."
  };
 }
 if(slug.includes("base64")||slug.includes("url-")||t.kind==="text"||t.kind==="textutil"){
  return {
   process:"The tool reads text from the input control and applies a browser-native JavaScript transformation. The result is shown in the page so it can be copied or downloaded. Input is not sent to a ZeroUpload conversion server by this operation.",
   formula:"For Base64, the encoder represents groups of 8-bit bytes using 6-bit values mapped to a 64-character alphabet. UTF-8 conversion is important for non-ASCII text. Base64 is an encoding scheme, not encryption. URL encoding instead escapes characters that have special meaning in URL components.",
   sample:"For example, the ASCII text Hello becomes SGVsbG8= in Base64. Decoding that valid Base64 value returns Hello. Do not place passwords, access tokens or confidential data in Base64 on the assumption that it is protected."
  };
 }
 if(t.kind==="unit"||t.kind==="mathutil"||t.kind==="timestamp"){
  return {
   process:"The calculator reads the entered number and selected units or options, validates the input, applies the relevant conversion or calculation, and formats the result. The calculation is performed by JavaScript in the browser.",
   formula:"A unit conversion generally multiplies the input by a fixed conversion factor or divides by that factor for the reverse direction. For example, inches to centimetres uses 2.54 centimetres per inch; kilograms to pounds uses approximately 2.20462262185 pounds per kilogram. Other calculators use the formula shown with the relevant tool.",
   sample:"For example, 10 inches multiplied by 2.54 gives 25.4 centimetres. The reverse conversion divides 25.4 by 2.54 to return 10 inches. Results may be rounded for display, so use the unrounded value when the tool provides it and verify critical calculations independently."
  };
 }
 return {
  process:"The tool validates the supplied values, applies its documented operation in JavaScript and displays a result in the current browser session. The operation does not require a ZeroUpload account or a file-processing upload endpoint.",
  formula:"The exact calculation depends on the selected task and its inputs. Where the tool uses a standard conversion factor or mathematical relationship, the page should state that relationship and any assumptions. Check units, date conventions, rounding and optional inputs before interpreting the result.",
  sample:"For example, enter a realistic test value with a known expected result, run the calculation, and compare the output with an independent reference. Testing both a typical value and a boundary value can help reveal empty-input, sign, rounding or range issues."
 };
}
function make(t){
 const x=explain(t), title=esc(t.title), desc=esc(t.description), a=esc(t.from||"input"), b=esc(t.to||"result");
 const how=`<h2>How to use ${title}</h2><p>Start by reading the accepted input type and any limits shown beside the controls. Use a copy of the source when working with an important file or dataset. Follow these steps:</p><ol><li>Open the tool page and check that your browser supports the required format or feature.</li><li>Choose the source file, enter the value, or paste the text requested by the interface. Confirm that the input is complete and uses the expected units or encoding.</li><li>Select the conversion or calculation action. Wait for the status message to confirm that processing has finished.</li><li>Review the result in the page. Check dimensions, field names, units, formatting or other relevant properties rather than assuming every source is identical.</li><li>Copy or download the output if the tool provides that option. Open the saved result in its intended application and keep the original until you are satisfied.</li></ol>`;
 const mechanism=`<h2>How it works and the underlying method</h2><p>${esc(x.process)}</p><h3>Formula or processing details</h3><p>${esc(x.formula)}</p><p>${desc} The exact behavior is determined by the tool controls and the browser capabilities available at the time of use. If a format is unsupported, the page should report the limitation rather than silently treating an invalid input as a successful conversion.</p>`;
 const cases=`<h2>Common use cases and example</h2><p>${esc(x.sample)}</p><h3>When this tool is useful</h3><p>${title} can help with routine personal, study and development workflows: preparing a file for another application, checking a value before entering it elsewhere, testing sample data, or performing a one-off transformation without installing a desktop utility. Developers can use it to inspect small examples while debugging. Students and everyday users can use it to understand how a conversion behaves before applying it to a larger task.</p><p>For reliable results, begin with a small sample and compare the output with the expected structure. Large files and images can require substantial memory. Browser tabs may be suspended on mobile devices, and different browsers can implement format support differently.</p>`;
 const faqs=[
  ["Is "+t.title+" free to use?","Yes. The tool is available without a ZeroUpload account. Your normal internet or mobile data charges may still apply."],
  ["Is my input uploaded to ZeroUpload?","The supported operation is designed to run in your browser and does not use a ZeroUpload file-processing upload endpoint. The website still loads page assets and may contact hosting, security, advertising or public library providers."],
  ["Why might my result differ?","Input format, browser support, device resources, rounding, encoding and destination-format limitations can affect output. Review the result and verify important values independently."],
  ["Can I use the result for an official or critical purpose?","Treat the output as a utility result, not a certification. Check the relevant authority or application requirements and independently verify critical calculations or files."]
 ];
 const faqHtml=faqs.map(([q,a])=>`<div class="faq"><h3>${esc(q)}</h3><p>${esc(a)}</p></div>`).join("");
 const schema={"@context":"https://schema.org","@type":"FAQPage","mainEntity":faqs.map(([q,a])=>({"@type":"Question",name:q,acceptedAnswer:{"@type":"Answer",text:a}}))};
 return `<section class="tool-editorial-generated" data-generated-tool-content="v1">${how}${mechanism}${cases}<h2>Frequently asked questions</h2>${faqHtml}<script type="application/ld+json">${JSON.stringify(schema)}</script><h2>Privacy, accuracy and limitations</h2><p>Supported processing is performed in the browser, but visiting the website still creates ordinary network requests for site resources and may involve third-party services. Do not use a browser utility as the only copy of an important file. Check the <a href="/privacy/">Privacy Policy</a> for information about advertising, cookies and service providers, and the <a href="/terms/">Terms of Use</a> for service limitations.</p></section>`;
}
let changed=0, skipped=0;
for(const t of catalog){
 const file=path.join(root,t.slug,"index.html");
 if(!fs.existsSync(file)){console.warn("Missing page: "+t.slug);skipped++;continue;}
 let html=fs.readFileSync(file,"utf8");
 if(html.includes('data-generated-tool-content="v1"')){skipped++;continue;}
 const articleEnd=html.indexOf("</article>");
 if(articleEnd<0){console.warn("No article element: "+t.slug);skipped++;continue;}
 html=html.slice(0,articleEnd)+make(t)+html.slice(articleEnd);
 fs.writeFileSync(file,html);changed++;
}
console.log(JSON.stringify({changed,skipped,total:catalog.length},null,2));
