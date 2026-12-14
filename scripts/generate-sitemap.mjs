"use strict";

import fs from "node:fs";
import path from "node:path";

const ROOT=process.cwd();
const BASE="https://zeroupload.online";
const SKIP=new Set([".git",".github","node_modules","scripts"]);
const PRIORITY=new Map([["index.html","1.0"],["developer-tools/index.html","0.8"],["calculators/index.html","0.8"]]);
const REQUIRED=["about/index.html","contact/index.html","privacy/index.html","terms/index.html"];
const EXPECTED_TOOLS=JSON.parse(fs.readFileSync(path.join(ROOT,"tools.json"),"utf8")).filter(item=>item.type!=="hub").map(item=>item.slug);
