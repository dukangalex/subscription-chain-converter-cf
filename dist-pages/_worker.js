// node_modules/js-yaml/dist/js-yaml.mjs
var NOT_RESOLVED = /* @__PURE__ */ Symbol("NOT_RESOLVED");
function defineScalarTag(tagName, options) {
  return {
    tagName,
    nodeKind: "scalar",
    implicit: options.implicit ?? false,
    matchByTagPrefix: options.matchByTagPrefix ?? false,
    implicitFirstChars: options.implicitFirstChars ?? null,
    resolve: options.resolve,
    checkPattern: options.checkPattern ?? ((source) => options.resolve(source, false, tagName) !== NOT_RESOLVED),
    identify: options.identify,
    represent: options.represent ?? ((data) => String(data)),
    representTagName: options.representTagName ?? (() => tagName)
  };
}
function defineSequenceTag(tagName, options) {
  const carrierIsResult = options.finalize === void 0;
  return {
    tagName,
    nodeKind: "sequence",
    implicit: false,
    matchByTagPrefix: options.matchByTagPrefix ?? false,
    create: options.create,
    addItem: options.addItem,
    finalize: options.finalize ?? ((carrier) => carrier),
    carrierIsResult,
    identify: options.identify,
    represent: options.represent ?? ((data) => data),
    representTagName: options.representTagName ?? (() => tagName)
  };
}
function defineMappingTag(tagName, options) {
  const carrierIsResult = options.finalize === void 0;
  return {
    tagName,
    nodeKind: "mapping",
    implicit: false,
    matchByTagPrefix: options.matchByTagPrefix ?? false,
    create: options.create,
    addPair: options.addPair,
    has: options.has,
    keys: options.keys,
    get: options.get,
    finalize: options.finalize ?? ((carrier) => carrier),
    carrierIsResult,
    identify: options.identify,
    represent: options.represent ?? ((data) => data),
    representTagName: options.representTagName ?? (() => tagName)
  };
}
var strTag = defineScalarTag("tag:yaml.org,2002:str", {
  resolve: (source) => source,
  identify: (data) => typeof data === "string"
});
var NULL_VALUES$1 = [
  "",
  "~",
  "null",
  "Null",
  "NULL"
];
var nullCoreTag = defineScalarTag("tag:yaml.org,2002:null", {
  implicit: true,
  implicitFirstChars: [
    "",
    "~",
    "n",
    "N"
  ],
  resolve: (source) => {
    if (NULL_VALUES$1.indexOf(source) !== -1) return null;
    return NOT_RESOLVED;
  },
  identify: (object) => object === null,
  represent: () => "null"
});
var nullJsonTag = defineScalarTag("tag:yaml.org,2002:null", {
  implicit: true,
  implicitFirstChars: ["n"],
  resolve: (source, isExplicit) => {
    if (source === "null" || isExplicit && source === "") return null;
    return NOT_RESOLVED;
  },
  identify: (object) => object === null,
  represent: () => "null"
});
var NULL_VALUES = [
  "",
  "~",
  "null",
  "Null",
  "NULL"
];
var nullYaml11Tag = defineScalarTag("tag:yaml.org,2002:null", {
  implicit: true,
  implicitFirstChars: [
    "",
    "~",
    "n",
    "N"
  ],
  resolve: (source) => {
    if (NULL_VALUES.indexOf(source) !== -1) return null;
    return NOT_RESOLVED;
  },
  identify: (object) => object === null,
  represent: () => "null"
});
var TRUE_VALUES$2 = [
  "true",
  "True",
  "TRUE"
];
var FALSE_VALUES$2 = [
  "false",
  "False",
  "FALSE"
];
var boolCoreTag = defineScalarTag("tag:yaml.org,2002:bool", {
  implicit: true,
  implicitFirstChars: [
    "t",
    "T",
    "f",
    "F"
  ],
  resolve: (source) => {
    if (TRUE_VALUES$2.indexOf(source) !== -1) return true;
    if (FALSE_VALUES$2.indexOf(source) !== -1) return false;
    return NOT_RESOLVED;
  },
  identify: (object) => Object.prototype.toString.call(object) === "[object Boolean]",
  represent: (object) => object ? "true" : "false"
});
var TRUE_VALUES$1 = ["true"];
var FALSE_VALUES$1 = ["false"];
var boolJsonTag = defineScalarTag("tag:yaml.org,2002:bool", {
  implicit: true,
  implicitFirstChars: ["t", "f"],
  resolve: (source) => {
    if (TRUE_VALUES$1.indexOf(source) !== -1) return true;
    if (FALSE_VALUES$1.indexOf(source) !== -1) return false;
    return NOT_RESOLVED;
  },
  identify: (object) => Object.prototype.toString.call(object) === "[object Boolean]",
  represent: (object) => object ? "true" : "false"
});
var TRUE_VALUES = [
  "true",
  "True",
  "TRUE",
  "y",
  "Y",
  "yes",
  "Yes",
  "YES",
  "on",
  "On",
  "ON"
];
var FALSE_VALUES = [
  "false",
  "False",
  "FALSE",
  "n",
  "N",
  "no",
  "No",
  "NO",
  "off",
  "Off",
  "OFF"
];
var boolYaml11Tag = defineScalarTag("tag:yaml.org,2002:bool", {
  implicit: true,
  implicitFirstChars: [
    "y",
    "Y",
    "n",
    "N",
    "t",
    "T",
    "f",
    "F",
    "o",
    "O"
  ],
  resolve: (source) => {
    if (TRUE_VALUES.indexOf(source) !== -1) return true;
    if (FALSE_VALUES.indexOf(source) !== -1) return false;
    return NOT_RESOLVED;
  },
  identify: (object) => Object.prototype.toString.call(object) === "[object Boolean]",
  represent: (object) => object ? "true" : "false"
});
var YAML_INTEGER_IMPLICIT_PATTERN$1 = /* @__PURE__ */ new RegExp("^(?:0o[0-7]+|0x[0-9a-fA-F]+|[-+]?[0-9]+)$");
var YAML_INTEGER_EXPLICIT_PATTERN$1 = /* @__PURE__ */ new RegExp("^(?:[-+]?0b[0-1]+|[-+]?0o[0-7]+|[-+]?0x[0-9a-fA-F]+|[-+]?[0-9]+)$");
function parseYamlInteger$2(source) {
  let value = source;
  let sign = 1;
  if (value[0] === "-" || value[0] === "+") {
    if (value[0] === "-") sign = -1;
    value = value.slice(1);
  }
  if (value.startsWith("0b")) return sign * parseInt(value.slice(2), 2);
  if (value.startsWith("0o")) return sign * parseInt(value.slice(2), 8);
  if (value.startsWith("0x")) return sign * parseInt(value.slice(2), 16);
  return sign * parseInt(value, 10);
}
function checkYamlInteger$2(source) {
  return YAML_INTEGER_IMPLICIT_PATTERN$1.test(source);
}
function resolveYamlInteger$2(source, isExplicit) {
  if (isExplicit) {
    if (!YAML_INTEGER_EXPLICIT_PATTERN$1.test(source)) return NOT_RESOLVED;
  } else if (!checkYamlInteger$2(source)) return NOT_RESOLVED;
  const result = parseYamlInteger$2(source);
  return Number.isFinite(result) ? result : NOT_RESOLVED;
}
var intCoreTag = defineScalarTag("tag:yaml.org,2002:int", {
  implicit: true,
  implicitFirstChars: [
    "-",
    "+",
    ..."0123456789"
  ],
  resolve: resolveYamlInteger$2,
  checkPattern: checkYamlInteger$2,
  identify: (object) => Number.isInteger(object) && !Object.is(object, -0) && object.toString(10).indexOf("e") < 0,
  represent: (object) => object.toString(10)
});
var YAML_INTEGER_IMPLICIT_PATTERN = /* @__PURE__ */ new RegExp("^-?(?:0|[1-9][0-9]*)$");
var YAML_INTEGER_EXPLICIT_PATTERN = /* @__PURE__ */ new RegExp("^(?:[-+]?0b[0-1]+|[-+]?0o[0-7]+|[-+]?0x[0-9a-fA-F]+|[-+]?[0-9]+)$");
function parseYamlInteger$1(source) {
  let value = source;
  let sign = 1;
  if (value[0] === "-" || value[0] === "+") {
    if (value[0] === "-") sign = -1;
    value = value.slice(1);
  }
  if (value.startsWith("0b")) return sign * parseInt(value.slice(2), 2);
  if (value.startsWith("0o")) return sign * parseInt(value.slice(2), 8);
  if (value.startsWith("0x")) return sign * parseInt(value.slice(2), 16);
  return sign * parseInt(value, 10);
}
function checkYamlInteger$1(source) {
  return YAML_INTEGER_IMPLICIT_PATTERN.test(source);
}
function resolveYamlInteger$1(source, isExplicit) {
  if (isExplicit) {
    if (!YAML_INTEGER_EXPLICIT_PATTERN.test(source)) return NOT_RESOLVED;
  } else if (!checkYamlInteger$1(source)) return NOT_RESOLVED;
  const result = parseYamlInteger$1(source);
  return Number.isFinite(result) ? result : NOT_RESOLVED;
}
var intJsonTag = defineScalarTag("tag:yaml.org,2002:int", {
  implicit: true,
  implicitFirstChars: ["-", ..."0123456789"],
  resolve: resolveYamlInteger$1,
  checkPattern: checkYamlInteger$1,
  identify: (object) => Number.isInteger(object) && !Object.is(object, -0) && object.toString(10).indexOf("e") < 0,
  represent: (object) => object.toString(10)
});
var YAML_INTEGER_PATTERN = /* @__PURE__ */ new RegExp("^(?:[-+]?0b[0-1_]+|[-+]?0[0-7_]+|[-+]?0x[0-9a-fA-F_]+|[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+|[-+]?(?:0|[1-9][0-9_]*))$");
function parseYamlInteger(source) {
  let value = source.replace(/_/g, "");
  let sign = 1;
  if (value[0] === "-" || value[0] === "+") {
    if (value[0] === "-") sign = -1;
    value = value.slice(1);
  }
  if (value.startsWith("0b")) return sign * parseInt(value.slice(2), 2);
  if (value.startsWith("0x")) return sign * parseInt(value.slice(2), 16);
  if (value.includes(":")) {
    let result = 0;
    for (const part of value.split(":")) result = result * 60 + Number(part);
    return sign * result;
  }
  if (value !== "0" && value[0] === "0") return sign * parseInt(value, 8);
  return sign * parseInt(value, 10);
}
function checkYamlInteger(source) {
  return YAML_INTEGER_PATTERN.test(source);
}
function resolveYamlInteger(source) {
  if (!checkYamlInteger(source)) return NOT_RESOLVED;
  const result = parseYamlInteger(source);
  return Number.isFinite(result) ? result : NOT_RESOLVED;
}
var intYaml11Tag = defineScalarTag("tag:yaml.org,2002:int", {
  implicit: true,
  implicitFirstChars: [
    "-",
    "+",
    ..."0123456789"
  ],
  resolve: resolveYamlInteger,
  checkPattern: checkYamlInteger,
  identify: (object) => Number.isInteger(object) && !Object.is(object, -0) && object.toString(10).indexOf("e") < 0,
  represent: (object) => object.toString(10)
});
var YAML_FLOAT_PATTERN$1 = /* @__PURE__ */ new RegExp("^(?:[-+]?[0-9]+(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?|[-+]?\\.[0-9]+(?:[eE][-+]?[0-9]+)?|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");
var YAML_FLOAT_SPECIAL_PATTERN$1 = /* @__PURE__ */ new RegExp("^(?:[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");
function checkYamlFloat$2(source) {
  return YAML_FLOAT_PATTERN$1.test(source);
}
function resolveYamlFloat$2(source) {
  if (!checkYamlFloat$2(source)) return NOT_RESOLVED;
  let value = source.toLowerCase();
  const sign = value[0] === "-" ? -1 : 1;
  if ("+-".includes(value[0])) value = value.slice(1);
  if (value === ".inf") return sign === 1 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
  if (value === ".nan") return NaN;
  const result = sign * parseFloat(value);
  if (Number.isFinite(result) || YAML_FLOAT_SPECIAL_PATTERN$1.test(source)) return result;
  return NOT_RESOLVED;
}
function representYamlFloat$2(object) {
  if (isNaN(object)) return ".nan";
  if (object === Number.POSITIVE_INFINITY) return ".inf";
  if (object === Number.NEGATIVE_INFINITY) return "-.inf";
  if (Object.is(object, -0)) return "-0.0";
  const result = object.toString(10);
  return /^[-+]?[0-9]+e/.test(result) ? result.replace("e", ".e") : result;
}
var floatCoreTag = defineScalarTag("tag:yaml.org,2002:float", {
  implicit: true,
  implicitFirstChars: [
    "-",
    "+",
    ".",
    ..."0123456789"
  ],
  resolve: resolveYamlFloat$2,
  checkPattern: checkYamlFloat$2,
  identify: (object) => typeof object === "number" && (!Number.isInteger(object) || Object.is(object, -0) || object.toString(10).indexOf("e") >= 0),
  represent: representYamlFloat$2
});
var YAML_FLOAT_IMPLICIT_PATTERN = /* @__PURE__ */ new RegExp("^-?(?:0|[1-9][0-9]*)(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?$");
var YAML_FLOAT_EXPLICIT_PATTERN = /* @__PURE__ */ new RegExp("^(?:[-+]?[0-9]+(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?|[-+]?\\.[0-9]+(?:[eE][-+]?[0-9]+)?|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");
function checkYamlFloat$1(source) {
  return YAML_FLOAT_IMPLICIT_PATTERN.test(source);
}
function resolveYamlFloat$1(source, isExplicit) {
  if (isExplicit) {
    if (!YAML_FLOAT_EXPLICIT_PATTERN.test(source)) return NOT_RESOLVED;
    let value = source.toLowerCase();
    const sign = value[0] === "-" ? -1 : 1;
    if ("+-".includes(value[0])) value = value.slice(1);
    if (value === ".inf") return sign === 1 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
    if (value === ".nan") return NaN;
    const result2 = sign * parseFloat(value);
    return Number.isFinite(result2) ? result2 : NOT_RESOLVED;
  }
  if (!checkYamlFloat$1(source)) return NOT_RESOLVED;
  const result = Number(source);
  if (Number.isFinite(result)) return result;
  return NOT_RESOLVED;
}
function representYamlFloat$1(object) {
  if (isNaN(object)) return ".nan";
  if (object === Number.POSITIVE_INFINITY) return ".inf";
  if (object === Number.NEGATIVE_INFINITY) return "-.inf";
  if (Object.is(object, -0)) return "-0.0";
  const result = object.toString(10);
  return /^[-+]?[0-9]+e/.test(result) ? result.replace("e", ".e") : result;
}
var floatJsonTag = defineScalarTag("tag:yaml.org,2002:float", {
  implicit: true,
  implicitFirstChars: ["-", ..."0123456789"],
  resolve: resolveYamlFloat$1,
  checkPattern: checkYamlFloat$1,
  identify: (object) => typeof object === "number" && (!Number.isInteger(object) || Object.is(object, -0) || object.toString(10).indexOf("e") >= 0),
  represent: representYamlFloat$1
});
var YAML_FLOAT_PATTERN = /* @__PURE__ */ new RegExp("^(?:[-+]?(?:(?:[0-9][0-9_]*)?\\.[0-9_]*)(?:[eE][-+][0-9]+)?|[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+\\.[0-9_]*|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");
var YAML_FLOAT_SPECIAL_PATTERN = /* @__PURE__ */ new RegExp("^(?:[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");
function checkYamlFloat(source) {
  return YAML_FLOAT_PATTERN.test(source);
}
function resolveYamlFloat(source) {
  if (!checkYamlFloat(source)) return NOT_RESOLVED;
  let value = source.toLowerCase().replace(/_/g, "");
  const sign = value[0] === "-" ? -1 : 1;
  if ("+-".includes(value[0])) value = value.slice(1);
  if (value === ".inf") return sign === 1 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
  if (value === ".nan") return NaN;
  let result = 0;
  if (value.includes(":")) {
    for (const part of value.split(":")) result = result * 60 + Number(part);
    result *= sign;
  } else result = sign * parseFloat(value);
  if (Number.isFinite(result) || YAML_FLOAT_SPECIAL_PATTERN.test(source)) return result;
  return NOT_RESOLVED;
}
function representYamlFloat(object) {
  if (isNaN(object)) return ".nan";
  if (object === Number.POSITIVE_INFINITY) return ".inf";
  if (object === Number.NEGATIVE_INFINITY) return "-.inf";
  if (Object.is(object, -0)) return "-0.0";
  const result = object.toString(10);
  return /^[-+]?[0-9]+e/.test(result) ? result.replace("e", ".e") : result;
}
var floatYaml11Tag = defineScalarTag("tag:yaml.org,2002:float", {
  implicit: true,
  implicitFirstChars: [
    "-",
    "+",
    ".",
    ..."0123456789"
  ],
  resolve: resolveYamlFloat,
  checkPattern: checkYamlFloat,
  identify: (object) => typeof object === "number" && (!Number.isInteger(object) || Object.is(object, -0) || object.toString(10).indexOf("e") >= 0),
  represent: representYamlFloat
});
var mergeTag = defineScalarTag("tag:yaml.org,2002:merge", {
  implicit: true,
  implicitFirstChars: ["<"],
  resolve: (source, isExplicit) => {
    if (source === "<<" || isExplicit && source === "") return "<<";
    return NOT_RESOLVED;
  },
  identify: () => false
});
var BASE64_PATTERN = /^[A-Za-z0-9+/]*={0,2}$/;
function resolveYamlBinary(source) {
  const input = source.replace(/\s/g, "");
  if (input.length % 4 !== 0 || !BASE64_PATTERN.test(input)) return NOT_RESOLVED;
  const binary = atob(input);
  const result = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) result[index] = binary.charCodeAt(index);
  return result;
}
function representYamlBinary(object) {
  let binary = "";
  for (let index = 0; index < object.length; index++) binary += String.fromCharCode(object[index]);
  return btoa(binary);
}
var binaryTag = defineScalarTag("tag:yaml.org,2002:binary", {
  resolve: resolveYamlBinary,
  identify: (object) => Object.prototype.toString.call(object) === "[object Uint8Array]",
  represent: representYamlBinary
});
var YAML_DATE_REGEXP = /* @__PURE__ */ new RegExp("^([0-9][0-9][0-9][0-9])-([0-9][0-9])-([0-9][0-9])$");
var YAML_TIMESTAMP_REGEXP = /* @__PURE__ */ new RegExp("^([0-9][0-9][0-9][0-9])-([0-9][0-9]?)-([0-9][0-9]?)(?:[Tt]|[ \\t]+)([0-9][0-9]?):([0-9][0-9]):([0-9][0-9])(?:\\.([0-9]*))?(?:[ \\t]*(Z|([-+])([0-9][0-9]?)(?::([0-9][0-9]))?))?$");
function makeUtcDate(year, month, day, hour = 0, minute = 0, second = 0, fraction = 0) {
  const date = new Date(Date.UTC(year, month, day, hour, minute, second, fraction));
  date.setUTCFullYear(year, month, day);
  return date;
}
function checkYamlTimestamp(source) {
  return YAML_DATE_REGEXP.test(source) || YAML_TIMESTAMP_REGEXP.test(source);
}
function resolveYamlTimestamp(source) {
  let match = YAML_DATE_REGEXP.exec(source);
  if (match === null) match = YAML_TIMESTAMP_REGEXP.exec(source);
  if (match === null) return NOT_RESOLVED;
  const year = +match[1];
  const month = +match[2] - 1;
  const day = +match[3];
  if (!match[4]) {
    const date2 = makeUtcDate(year, month, day);
    if (date2.getUTCFullYear() !== year || date2.getUTCMonth() !== month || date2.getUTCDate() !== day) return NOT_RESOLVED;
    return date2;
  }
  const hour = +match[4];
  const minute = +match[5];
  const second = +match[6];
  let fraction = 0;
  if (hour > 23 || minute > 59 || second > 59) return NOT_RESOLVED;
  if (match[7]) {
    let value = match[7].slice(0, 3);
    while (value.length < 3) value += "0";
    fraction = +value;
  }
  const date = makeUtcDate(year, month, day, hour, minute, second, fraction);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month || date.getUTCDate() !== day) return NOT_RESOLVED;
  if (match[9]) {
    const offsetHour = +match[10];
    const offsetMinute = +(match[11] || 0);
    if (offsetHour > 23 || offsetMinute > 59) return NOT_RESOLVED;
    const offset = (offsetHour * 60 + offsetMinute) * 6e4;
    date.setTime(date.getTime() - (match[9] === "-" ? -offset : offset));
  }
  return date;
}
var timestampTag = defineScalarTag("tag:yaml.org,2002:timestamp", {
  implicit: true,
  implicitFirstChars: [..."0123456789"],
  resolve: resolveYamlTimestamp,
  checkPattern: checkYamlTimestamp,
  identify: (object) => object instanceof Date,
  represent: (object) => object.toISOString()
});
var seqTag = defineSequenceTag("tag:yaml.org,2002:seq", {
  create: () => [],
  addItem: (container, item) => {
    container.push(item);
  },
  identify: Array.isArray
});
function isPlainObject(data) {
  if (data === null || typeof data !== "object" || Array.isArray(data)) return false;
  const prototype = Object.getPrototypeOf(data);
  return prototype === null || prototype === Object.prototype;
}
function pick(object, keys) {
  const result = {};
  for (const key of keys) if (object[key] !== void 0) result[key] = object[key];
  return result;
}
var omapTag = defineSequenceTag("tag:yaml.org,2002:omap", {
  create: () => ({
    list: [],
    seen: /* @__PURE__ */ new Set()
  }),
  addItem: (carrier, item) => {
    let key;
    if (item instanceof Map) {
      if (item.size !== 1) return "cannot resolve an ordered map item";
      key = item.keys().next().value;
    } else if (isPlainObject(item)) {
      const itemKeys = Object.keys(item);
      if (itemKeys.length !== 1) return "cannot resolve an ordered map item";
      key = itemKeys[0];
    } else return "cannot resolve an ordered map item";
    if (carrier.seen.has(key)) return "duplicate key in ordered map";
    carrier.seen.add(key);
    carrier.list.push(item);
    return "";
  },
  finalize: (carrier) => carrier.list,
  identify: () => false
});
var pairsTag = defineSequenceTag("tag:yaml.org,2002:pairs", {
  create: () => [],
  addItem: (container, item) => {
    if (item instanceof Map) {
      if (item.size !== 1) return "cannot resolve a pairs item";
      container.push(item.entries().next().value);
      return "";
    }
    if (Object.prototype.toString.call(item) !== "[object Object]") return "cannot resolve a pairs item";
    const object = item;
    const keys = Object.keys(object);
    if (keys.length !== 1) return "cannot resolve a pairs item";
    container.push([keys[0], object[keys[0]]]);
    return "";
  },
  identify: () => false
});
var mapTag = defineMappingTag("tag:yaml.org,2002:map", {
  create: () => ({}),
  identify: isPlainObject,
  represent: (o) => {
    const map = /* @__PURE__ */ new Map();
    for (const key of Object.keys(o)) map.set(key, o[key]);
    return map;
  },
  addPair: (container, key, value) => {
    if (key !== null && typeof key === "object") return "object-based map does not support complex keys";
    const normalizedKey = String(key);
    if (normalizedKey === "__proto__") Object.defineProperty(container, normalizedKey, {
      value,
      enumerable: true,
      configurable: true,
      writable: true
    });
    else container[normalizedKey] = value;
    return "";
  },
  has: (container, key) => {
    if (key !== null && typeof key === "object") return false;
    return Object.prototype.hasOwnProperty.call(container, String(key));
  },
  keys: (container) => Object.keys(container),
  get: (container, key) => {
    const normalizedKey = String(key);
    if (!Object.prototype.hasOwnProperty.call(container, normalizedKey)) return null;
    return container[normalizedKey];
  }
});
var setTag = defineMappingTag("tag:yaml.org,2002:set", {
  create: () => /* @__PURE__ */ new Set(),
  identify: (data) => data instanceof Set,
  represent: (data) => {
    const map = /* @__PURE__ */ new Map();
    for (const key of data) map.set(key, null);
    return map;
  },
  addPair: (container, key, value) => {
    if (value !== null) return "cannot resolve a set item";
    container.add(key);
    return "";
  },
  has: (container, key) => container.has(key),
  keys: (container) => container.keys(),
  get: () => null
});
function createTagDefinitionMap() {
  return {
    scalar: /* @__PURE__ */ Object.create(null),
    sequence: /* @__PURE__ */ Object.create(null),
    mapping: /* @__PURE__ */ Object.create(null)
  };
}
function createTagDefinitionListMap() {
  return {
    scalar: [],
    sequence: [],
    mapping: []
  };
}
function compileTags(tags) {
  const result = [];
  for (const tag of tags) {
    let index = result.length;
    for (let previousIndex = 0; previousIndex < result.length; previousIndex++) {
      const previous = result[previousIndex];
      if (previous.nodeKind === tag.nodeKind && previous.tagName === tag.tagName && previous.matchByTagPrefix === tag.matchByTagPrefix) {
        index = previousIndex;
        break;
      }
    }
    result[index] = tag;
  }
  return result;
}
var Schema = class Schema2 {
  tags;
  /** @internal */
  implicitScalarTags;
  /**
  * Dispatch implicit scalar resolvers by `source.charAt(0)`. Each bucket holds
  * the resolvers that may match that key, in schema order; a key absent from
  * the map uses
  * {@link Schema.implicitScalarAnyFirstChar}
  * (resolvers that declared no first-char constraint, so they apply to any
  * first character).
  */
  implicitScalarByFirstChar;
  implicitScalarAnyFirstChar;
  /**
  * The default scalar tag (`!!str`), resolved once so the composer's fallback
  * for unresolved plain scalars avoids a keyed lookup per scalar.
  *
  * @internal
  */
  defaultScalarTag;
  /**
  * The default container tags (`!!seq` / `!!map`), used by the dumper: when a
  * value is identified by its default tag, the tag is implicit and not
  * printed. Undefined if the schema does not define them (then such values
  * can't be dumped).
  *
  * @internal
  */
  defaultSequenceTag;
  /** @internal */
  defaultMappingTag;
  exact;
  prefix;
  constructor(tags) {
    const compiledTags = compileTags(tags);
    const implicitScalarTags = [];
    const exact = createTagDefinitionMap();
    const prefix = createTagDefinitionListMap();
    for (const tag of compiledTags) {
      if (tag.nodeKind === "scalar" && tag.implicit) {
        if (tag.matchByTagPrefix) throw new Error("Implicit scalar tags cannot match by tag prefix");
        implicitScalarTags.push(tag);
      }
      switch (tag.nodeKind) {
        case "scalar":
          if (tag.matchByTagPrefix) prefix.scalar.push(tag);
          else exact.scalar[tag.tagName] = tag;
          break;
        case "sequence":
          if (tag.matchByTagPrefix) prefix.sequence.push(tag);
          else exact.sequence[tag.tagName] = tag;
          break;
        case "mapping":
          if (tag.matchByTagPrefix) prefix.mapping.push(tag);
          else exact.mapping[tag.tagName] = tag;
      }
    }
    const implicitScalarAnyFirstChar = implicitScalarTags.filter((tag) => tag.implicitFirstChars === null);
    const keys = /* @__PURE__ */ new Set();
    for (const tag of implicitScalarTags) if (tag.implicitFirstChars !== null) for (const key of tag.implicitFirstChars) keys.add(key);
    const implicitScalarByFirstChar = /* @__PURE__ */ new Map();
    for (const key of keys) implicitScalarByFirstChar.set(key, implicitScalarTags.filter((tag) => tag.implicitFirstChars === null || tag.implicitFirstChars.indexOf(key) !== -1));
    const defaultScalarTag = exact.scalar["tag:yaml.org,2002:str"];
    if (!defaultScalarTag) throw new Error("schema does not define the default scalar tag (tag:yaml.org,2002:str)");
    this.tags = compiledTags;
    this.implicitScalarTags = implicitScalarTags;
    this.implicitScalarByFirstChar = implicitScalarByFirstChar;
    this.implicitScalarAnyFirstChar = implicitScalarAnyFirstChar;
    this.defaultScalarTag = defaultScalarTag;
    this.defaultSequenceTag = exact.sequence["tag:yaml.org,2002:seq"];
    this.defaultMappingTag = exact.mapping["tag:yaml.org,2002:map"];
    this.exact = exact;
    this.prefix = prefix;
  }
  /** @internal */
  lookupScalarTag(tagName) {
    const exactTag = this.exact.scalar[tagName];
    if (exactTag) return exactTag;
    for (const tag of this.prefix.scalar) if (tagName.startsWith(tag.tagName)) return tag;
  }
  /** @internal */
  lookupSequenceTag(tagName) {
    const exactTag = this.exact.sequence[tagName];
    if (exactTag) return exactTag;
    for (const tag of this.prefix.sequence) if (tagName.startsWith(tag.tagName)) return tag;
  }
  /** @internal */
  lookupMappingTag(tagName) {
    const exactTag = this.exact.mapping[tagName];
    if (exactTag) return exactTag;
    for (const tag of this.prefix.mapping) if (tagName.startsWith(tag.tagName)) return tag;
  }
  /** @internal */
  resolveImplicitScalarTag(source) {
    const candidates = this.implicitScalarByFirstChar.get(source.charAt(0)) ?? this.implicitScalarAnyFirstChar;
    for (const tag2 of candidates) {
      const value = tag2.resolve(source, false, tag2.tagName);
      if (value !== NOT_RESOLVED) return {
        value,
        tag: tag2
      };
    }
    const tag = this.defaultScalarTag;
    return {
      value: tag.resolve(source, false, tag.tagName),
      tag
    };
  }
  /** @internal */
  checkImplicitScalarTag(source) {
    const candidates = this.implicitScalarByFirstChar.get(source.charAt(0)) ?? this.implicitScalarAnyFirstChar;
    for (const tag of candidates) if (tag.checkPattern(source)) return tag;
    return this.defaultScalarTag;
  }
  /**
  * Creates a new schema with the specified tags added. If a tag already
  * exists, it is replaced by the specified tag.
  *
  * @example
  *
  * ```javascript
  * import { CORE_SCHEMA, mergeTag, realMapTag } from 'js-yaml'
  *
  * const schema = CORE_SCHEMA.withTags(mergeTag, realMapTag)
  * ```
  */
  withTags(...tags) {
    let flatTags = [];
    for (const tag of tags) flatTags = flatTags.concat(tag);
    return new Schema2([...this.tags, ...flatTags]);
  }
};
var FAILSAFE_SCHEMA = new Schema([
  strTag,
  seqTag,
  mapTag
]);
var JSON_SCHEMA = new Schema([
  ...FAILSAFE_SCHEMA.tags,
  nullJsonTag,
  boolJsonTag,
  intJsonTag,
  floatJsonTag
]);
var CORE_SCHEMA = new Schema([
  ...FAILSAFE_SCHEMA.tags,
  nullCoreTag,
  boolCoreTag,
  intCoreTag,
  floatCoreTag
]);
var YAML11_SCHEMA = new Schema([
  ...FAILSAFE_SCHEMA.tags,
  nullYaml11Tag,
  boolYaml11Tag,
  intYaml11Tag,
  floatYaml11Tag,
  timestampTag,
  mergeTag,
  binaryTag,
  omapTag,
  pairsTag,
  setTag
]);
var DUMP_SCHEMA = YAML11_SCHEMA.withTags({
  ...intYaml11Tag,
  checkPattern: (source) => intYaml11Tag.checkPattern(source) || intCoreTag.checkPattern(source)
}, {
  ...floatYaml11Tag,
  checkPattern: (source) => floatYaml11Tag.checkPattern(source) || floatCoreTag.checkPattern(source)
});
var realMapTag = defineMappingTag("tag:yaml.org,2002:map", {
  create: () => /* @__PURE__ */ new Map(),
  addPair: (container, key, value) => {
    container.set(key, value);
    return "";
  },
  has: (container, key) => container.has(key),
  keys: (container) => container.keys(),
  get: (container, key) => container.get(key),
  identify: (data) => data instanceof Map || isPlainObject(data),
  represent: (data) => {
    if (data instanceof Map) return data;
    const map = /* @__PURE__ */ new Map();
    const obj = data;
    for (const key of Object.keys(obj)) map.set(key, obj[key]);
    return map;
  }
});
var MAX_SEQ_KEY_ITEMS = 20;
var MAX_SEQ_KEY_LENGTH = 256;
function normalizeKey(key) {
  if (Array.isArray(key)) {
    let result = "";
    for (let index = 0; index < key.length; index++) {
      if (index === MAX_SEQ_KEY_ITEMS || result.length === MAX_SEQ_KEY_LENGTH) return result + "...";
      let item = key[index];
      if (Array.isArray(item)) return null;
      if (index > 0) result += ",";
      const remaining = MAX_SEQ_KEY_LENGTH - result.length;
      if (item === null || item === void 0) item = "";
      else if (typeof item === "object") {
        const cls = Object.prototype.toString.call(item);
        if (cls === "[object Object]") item = "[object Object]";
        else if (cls === "[object Uint8Array]") item = "[Binary]";
      }
      const part = String(item);
      if (part.length > remaining) return result + part.slice(0, remaining) + "...";
      result += part;
    }
    return result;
  }
  if (typeof key === "object" && key !== null) {
    const cls = Object.prototype.toString.call(key);
    if (cls === "[object Object]") return "[object Object]";
    if (cls === "[object Uint8Array]") return null;
  }
  return String(key);
}
var legacyMapTag = defineMappingTag("tag:yaml.org,2002:map", {
  create: () => ({}),
  identify: isPlainObject,
  represent: (o) => {
    const map = /* @__PURE__ */ new Map();
    for (const key of Object.keys(o)) map.set(key, o[key]);
    return map;
  },
  addPair: (container, key, value) => {
    const normalizedKey = normalizeKey(key);
    if (normalizedKey === null) return Array.isArray(key) ? "nested arrays are not supported inside keys" : "binary keys are not supported";
    if (normalizedKey === "__proto__") Object.defineProperty(container, normalizedKey, {
      value,
      enumerable: true,
      configurable: true,
      writable: true
    });
    else container[normalizedKey] = value;
    return "";
  },
  has: (container, key) => {
    const normalizedKey = normalizeKey(key);
    return normalizedKey !== null && Object.prototype.hasOwnProperty.call(container, normalizedKey);
  },
  keys: (container) => Object.keys(container),
  get: (container, key) => {
    const normalizedKey = String(key);
    if (!Object.prototype.hasOwnProperty.call(container, normalizedKey)) return null;
    return container[normalizedKey];
  }
});
var DEFAULT_SNIPPET_OPTIONS = {
  maxLength: 79,
  indent: 1,
  linesBefore: 3,
  linesAfter: 2
};
function getLine(buffer, lineStart, lineEnd, position, maxLineLength) {
  let head = "";
  let tail = "";
  const maxHalfLength = Math.floor(maxLineLength / 2) - 1;
  if (position - lineStart > maxHalfLength) {
    head = " ... ";
    lineStart = position - maxHalfLength + head.length;
  }
  if (lineEnd - position > maxHalfLength) {
    tail = " ...";
    lineEnd = position + maxHalfLength - tail.length;
  }
  return {
    str: head + buffer.slice(lineStart, lineEnd).replace(/\t/g, "\u2192") + tail,
    pos: position - lineStart + head.length
  };
}
function padStart(string, max) {
  return " ".repeat(Math.max(max - string.length, 0)) + string;
}
function makeSnippet(mark, options) {
  if (!mark.buffer) return null;
  const opts = {
    ...DEFAULT_SNIPPET_OPTIONS,
    ...options
  };
  const re = /\r?\n|\r|\0/g;
  const lineStarts = [0];
  const lineEnds = [];
  let match;
  let foundLineNo = -1;
  while (match = re.exec(mark.buffer)) {
    lineEnds.push(match.index);
    lineStarts.push(match.index + match[0].length);
    if (mark.position <= match.index && foundLineNo < 0) foundLineNo = lineStarts.length - 2;
  }
  if (foundLineNo < 0) foundLineNo = lineStarts.length - 1;
  let result = "";
  const lineNoLength = Math.min(mark.line + opts.linesAfter, lineEnds.length).toString().length;
  const maxLineLength = opts.maxLength - (opts.indent + lineNoLength + 3);
  for (let i = 1; i <= opts.linesBefore; i++) {
    if (foundLineNo - i < 0) break;
    const line2 = getLine(mark.buffer, lineStarts[foundLineNo - i], lineEnds[foundLineNo - i], mark.position - (lineStarts[foundLineNo] - lineStarts[foundLineNo - i]), maxLineLength);
    result = `${" ".repeat(opts.indent)}${padStart((mark.line - i + 1).toString(), lineNoLength)} | ${line2.str}
${result}`;
  }
  const line = getLine(mark.buffer, lineStarts[foundLineNo], lineEnds[foundLineNo], mark.position, maxLineLength);
  result += `${" ".repeat(opts.indent)}${padStart((mark.line + 1).toString(), lineNoLength)} | ${line.str}
`;
  result += `${"-".repeat(opts.indent + lineNoLength + 3 + line.pos)}^
`;
  for (let i = 1; i <= opts.linesAfter; i++) {
    if (foundLineNo + i >= lineEnds.length) break;
    const line2 = getLine(mark.buffer, lineStarts[foundLineNo + i], lineEnds[foundLineNo + i], mark.position - (lineStarts[foundLineNo] - lineStarts[foundLineNo + i]), maxLineLength);
    result += `${" ".repeat(opts.indent)}${padStart((mark.line + i + 1).toString(), lineNoLength)} | ${line2.str}
`;
  }
  return result.replace(/\n$/, "");
}
function formatError(exception, compact) {
  let where = "";
  if (!exception.mark) return exception.reason;
  if (exception.mark.name) where += `in "${exception.mark.name}" `;
  where += `(${exception.mark.line + 1}:${exception.mark.column + 1})`;
  if (!compact && exception.mark.snippet) where += `

${exception.mark.snippet}`;
  return `${exception.reason} ${where}`;
}
var YAMLException = class YAMLException2 extends Error {
  reason;
  mark;
  /**
  * Optional `mark` contains source snippet data. Usually, use
  * {@link YAMLException.throwAt} instead of passing it directly.
  */
  constructor(reason, mark) {
    super();
    this.name = "YAMLException";
    this.reason = reason;
    this.mark = mark;
    this.message = formatError(this, false);
    if (Error.captureStackTrace) Error.captureStackTrace(this, this.constructor);
  }
  /**
  * Returns the formatted error, omitting the source snippet in compact mode.
  */
  toString(compact) {
    return `${this.name}: ${formatError(this, compact)}`;
  }
  /**
  * Builds a YAMLException with a source snippet and throws it. `source` is
  * the raw input text; `position` is an offset into it.
  */
  static throwAt(source, position, message, filename = "") {
    let line = 0;
    let lineStart = 0;
    for (let index = 0; index < position; index++) {
      const ch = source.charCodeAt(index);
      if (ch === 10) {
        line++;
        lineStart = index + 1;
      } else if (ch === 13) {
        line++;
        if (source.charCodeAt(index + 1) === 10) index++;
        lineStart = index + 1;
      }
    }
    const mark = {
      name: filename,
      buffer: source,
      position,
      line,
      column: position - lineStart
    };
    mark.snippet = makeSnippet(mark);
    throw new YAMLException2(message, mark);
  }
};
var EVENT_ID = {
  DOCUMENT: 1,
  SEQUENCE: 2,
  MAPPING: 3,
  SCALAR: 4,
  ALIAS: 5,
  POP: 6
};
var SCALAR_STYLE = {
  PLAIN: 1,
  SINGLE_QUOTED: 2,
  DOUBLE_QUOTED: 3,
  LITERAL_BLOCK: 4,
  FOLDED_BLOCK: 5
};
var COLLECTION_STYLE = {
  BLOCK: 1,
  FLOW: 2
};
var CHOMPING_MODE = {
  CLIP: 1,
  STRIP: 2,
  KEEP: 3
};
var NO_RANGE$3 = -1;
function simpleEscapeSequence(c) {
  switch (c) {
    case 48:
      return "\0";
    case 97:
      return "\x07";
    case 98:
      return "\b";
    case 116:
      return "	";
    case 9:
      return "	";
    case 110:
      return "\n";
    case 118:
      return "\v";
    case 102:
      return "\f";
    case 114:
      return "\r";
    case 101:
      return "\x1B";
    case 32:
      return " ";
    case 34:
      return '"';
    case 47:
      return "/";
    case 92:
      return "\\";
    case 78:
      return "\x85";
    case 95:
      return "\xA0";
    case 76:
      return "\u2028";
    case 80:
      return "\u2029";
    default:
      return "";
  }
}
var simpleEscapeCheck = new Array(256);
var simpleEscapeMap = new Array(256);
for (let i = 0; i < 256; i++) {
  simpleEscapeCheck[i] = simpleEscapeSequence(i) ? 1 : 0;
  simpleEscapeMap[i] = simpleEscapeSequence(i);
}
function charFromCodepoint(c) {
  if (c <= 65535) return String.fromCharCode(c);
  return String.fromCharCode((c - 65536 >> 10) + 55296, (c - 65536 & 1023) + 56320);
}
function fromHexCode$1(c) {
  if (c >= 48 && c <= 57) return c - 48;
  return (c | 32) - 97 + 10;
}
function escapedHexLen$1(c) {
  if (c === 120) return 2;
  if (c === 117) return 4;
  return 8;
}
function skipFoldedBreaks(input, position, end) {
  let breaks = 0;
  while (position < end) {
    const ch = input.charCodeAt(position);
    if (ch === 10) {
      breaks++;
      position++;
    } else if (ch === 13) {
      breaks++;
      position++;
      if (input.charCodeAt(position) === 10) position++;
    } else if (ch === 32 || ch === 9) position++;
    else break;
  }
  return {
    position,
    breaks
  };
}
function foldedBreaks(count) {
  if (count === 1) return " ";
  return "\n".repeat(count - 1);
}
function getPlainValue(input, start, end) {
  let result = "";
  let position = start;
  let captureStart = start;
  let captureEnd = start;
  while (position < end) {
    const ch = input.charCodeAt(position);
    if (ch === 10 || ch === 13) {
      result += input.slice(captureStart, captureEnd);
      const fold = skipFoldedBreaks(input, position, end);
      result += foldedBreaks(fold.breaks);
      position = captureStart = captureEnd = fold.position;
    } else {
      position++;
      if (ch !== 32 && ch !== 9) captureEnd = position;
    }
  }
  return result + input.slice(captureStart, captureEnd);
}
function getSingleQuotedValue(input, start, end) {
  let result = "";
  let position = start;
  let captureStart = start;
  let captureEnd = start;
  while (position < end) {
    const ch = input.charCodeAt(position);
    if (ch === 39) {
      result += input.slice(captureStart, position) + "'";
      position += 2;
      captureStart = captureEnd = position;
    } else if (ch === 10 || ch === 13) {
      result += input.slice(captureStart, captureEnd);
      const fold = skipFoldedBreaks(input, position, end);
      result += foldedBreaks(fold.breaks);
      position = captureStart = captureEnd = fold.position;
    } else {
      position++;
      if (ch !== 32 && ch !== 9) captureEnd = position;
    }
  }
  return result + input.slice(captureStart, end);
}
function getDoubleQuotedValue(input, start, end) {
  let result = "";
  let position = start;
  let captureStart = start;
  let captureEnd = start;
  while (position < end) {
    const ch = input.charCodeAt(position);
    if (ch === 92) {
      result += input.slice(captureStart, position);
      position++;
      const escaped = input.charCodeAt(position);
      if (escaped === 10 || escaped === 13) position = skipFoldedBreaks(input, position, end).position;
      else if (escaped < 256 && simpleEscapeCheck[escaped]) {
        result += simpleEscapeMap[escaped];
        position++;
      } else {
        let hexLength = escapedHexLen$1(escaped);
        let hexResult = 0;
        for (; hexLength > 0; hexLength--) {
          position++;
          const digit = fromHexCode$1(input.charCodeAt(position));
          hexResult = (hexResult << 4) + digit;
        }
        result += charFromCodepoint(hexResult);
        position++;
      }
      captureStart = captureEnd = position;
    } else if (ch === 10 || ch === 13) {
      result += input.slice(captureStart, captureEnd);
      const fold = skipFoldedBreaks(input, position, end);
      result += foldedBreaks(fold.breaks);
      position = captureStart = captureEnd = fold.position;
    } else {
      position++;
      if (ch !== 32 && ch !== 9) captureEnd = position;
    }
  }
  return result + input.slice(captureStart, end);
}
function getBlockValue(input, start, end, indent, chomping, folded) {
  const textIndent = indent < 0 ? 0 : indent;
  const region = input.slice(start, end).replace(/\r\n?/g, "\n");
  const lines = region === "" ? [] : (region.endsWith("\n") ? region.slice(0, -1) : region).split("\n");
  let result = "";
  let didReadContent = false;
  let emptyLines = 0;
  let atMoreIndented = false;
  for (const line of lines) {
    let column = 0;
    while (column < textIndent && line.charCodeAt(column) === 32) column++;
    if (indent < 0 || column >= line.length) {
      emptyLines++;
      continue;
    }
    const content = line.slice(textIndent);
    const first = content.charCodeAt(0);
    if (folded) {
      if (first === 32 || first === 9) {
        atMoreIndented = true;
        result += "\n".repeat(didReadContent ? 1 + emptyLines : emptyLines);
      } else if (atMoreIndented) {
        atMoreIndented = false;
        result += "\n".repeat(emptyLines + 1);
      } else if (emptyLines === 0) {
        if (didReadContent) result += " ";
      } else result += "\n".repeat(emptyLines);
    } else result += "\n".repeat(didReadContent ? 1 + emptyLines : emptyLines);
    result += content;
    didReadContent = true;
    emptyLines = 0;
  }
  if (chomping === CHOMPING_MODE.KEEP) result += "\n".repeat(didReadContent ? 1 + emptyLines : emptyLines);
  else if (chomping !== CHOMPING_MODE.STRIP) {
    if (didReadContent) result += "\n";
  }
  return result;
}
function getScalarValue(input, scalar) {
  if (scalar.valueStart === NO_RANGE$3) return "";
  const { valueStart, valueEnd } = scalar;
  if (scalar.fast) return input.slice(valueStart, valueEnd);
  switch (scalar.style) {
    case SCALAR_STYLE.SINGLE_QUOTED:
      return getSingleQuotedValue(input, valueStart, valueEnd);
    case SCALAR_STYLE.DOUBLE_QUOTED:
      return getDoubleQuotedValue(input, valueStart, valueEnd);
    case SCALAR_STYLE.LITERAL_BLOCK:
      return getBlockValue(input, valueStart, valueEnd, scalar.indent, scalar.chomping, false);
    case SCALAR_STYLE.FOLDED_BLOCK:
      return getBlockValue(input, valueStart, valueEnd, scalar.indent, scalar.chomping, true);
    default:
      return getPlainValue(input, valueStart, valueEnd);
  }
}
var DEFAULT_TAG_HANDLERS = Object.assign(/* @__PURE__ */ Object.create(null), {
  "!": "!",
  "!!": "tag:yaml.org,2002:"
});
var TAG_SUFFIX_CHARS = "-#;/?:@&=+$_.~*'()";
var TAG_URI_CHARS = TAG_SUFFIX_CHARS + "!,[]";
var HEX = "0123456789ABCDEF";
function percentByte(byte) {
  return "%" + HEX[byte >> 4] + HEX[byte & 15];
}
function tagPercentEncode(source, isSuffix) {
  const allowed = isSuffix ? TAG_SUFFIX_CHARS : TAG_URI_CHARS;
  let result = "";
  for (let index = 0; index < source.length; index++) {
    let ch = source.charCodeAt(index);
    if (ch >= 48 && ch <= 57 || ch >= 65 && ch <= 90 || ch >= 97 && ch <= 122 || allowed.includes(source[index])) {
      result += source[index];
      continue;
    }
    if (ch >= 55296 && ch <= 56319) ch = 65536 + ((ch & 1023) << 10) + (source.charCodeAt(++index) & 1023);
    if (ch < 128) result += percentByte(ch);
    else if (ch < 2048) result += percentByte(192 | ch >> 6) + percentByte(128 | ch & 63);
    else if (ch < 65536) result += percentByte(224 | ch >> 12) + percentByte(128 | ch >> 6 & 63) + percentByte(128 | ch & 63);
    else result += percentByte(240 | ch >> 18) + percentByte(128 | ch >> 12 & 63) + percentByte(128 | ch >> 6 & 63) + percentByte(128 | ch & 63);
  }
  return result;
}
function tagPercentDecode(source) {
  let result = "";
  let index = 0;
  while (index < source.length) {
    if (source.charCodeAt(index) !== 37) {
      result += source[index++];
      continue;
    }
    let ch = parseInt(source.slice(index + 1, index + 3), 16);
    index += 3;
    if (ch >= 192) {
      let remaining = ch < 224 ? 1 : ch < 240 ? 2 : 3;
      ch &= (1 << 6 - remaining) - 1;
      while (remaining-- > 0) {
        ch = ch << 6 | parseInt(source.slice(index + 1, index + 3), 16) & 63;
        index += 3;
      }
    }
    if (ch < 65536) result += String.fromCharCode(ch);
    else {
      ch -= 65536;
      result += String.fromCharCode(55296 | ch >> 10, 56320 | ch & 1023);
    }
  }
  return result;
}
function tagNameFull(rawTag, tagHandlers) {
  if (rawTag.startsWith("!<") && rawTag.endsWith(">")) return tagPercentDecode(rawTag.slice(2, -1));
  const handleEnd = rawTag.indexOf("!", 1);
  const handle = handleEnd === -1 ? "!" : rawTag.slice(0, handleEnd + 1);
  return tagPercentDecode(tagHandlers?.[handle] ?? DEFAULT_TAG_HANDLERS[handle] ?? handle) + tagPercentDecode(rawTag.slice(handle.length));
}
function tagNameShort(fullTag) {
  let tag = fullTag;
  if (tag.charCodeAt(0) === 33) {
    tag = tag.slice(1);
    return `!${tagPercentEncode(tag, true)}`;
  }
  if (tag.slice(0, 18) === "tag:yaml.org,2002:") return `!!${tagPercentEncode(tag.slice(18), true)}`;
  return `!<${tagPercentEncode(tag, false)}>`;
}
var NO_RANGE$2 = -1;
var MERGE_TAG_NAME = "tag:yaml.org,2002:merge";
var DEFAULT_CONSTRUCTOR_OPTIONS = {
  filename: "",
  schema: CORE_SCHEMA,
  json: false,
  maxTotalMergeKeys: 1e4,
  maxAliases: -1
};
function eventPosition$1(event) {
  if ("tagStart" in event && event.tagStart !== NO_RANGE$2) return event.tagStart;
  if ("anchorStart" in event && event.anchorStart !== NO_RANGE$2) return event.anchorStart;
  if ("valueStart" in event && event.valueStart !== NO_RANGE$2) return event.valueStart;
  if ("start" in event) return event.start;
  return 0;
}
function throwError$1(state, message) {
  YAMLException.throwAt(state.source, state.position, message, state.filename);
}
function finalizeCollection(state, position, tag, carrier) {
  try {
    return tag.finalize(carrier);
  } catch (error) {
    if (error instanceof YAMLException) throw error;
    YAMLException.throwAt(state.source, position, error instanceof Error ? error.message : String(error), state.filename);
  }
}
function constructScalar(state, event) {
  const source = getScalarValue(state.source, event);
  const rawTag = event.tagStart === NO_RANGE$2 ? "" : state.source.slice(event.tagStart, event.tagEnd);
  const strTag2 = state.schema.defaultScalarTag;
  if (rawTag !== "") {
    if (rawTag === "!") return {
      value: source,
      tag: strTag2
    };
    const tagName = tagNameFull(rawTag, state.tagHandlers);
    const scalarTag = state.schema.lookupScalarTag(tagName);
    if (scalarTag) {
      const result = scalarTag.resolve(source, true, tagName);
      if (result === NOT_RESOLVED) throwError$1(state, `cannot resolve a node with !<${tagName}> explicit tag`);
      return {
        value: result,
        tag: scalarTag
      };
    }
    const collectionTagDef = state.schema.lookupMappingTag(tagName) ?? state.schema.lookupSequenceTag(tagName);
    if (collectionTagDef) {
      if (source !== "") throwError$1(state, `cannot resolve a node with !<${tagName}> explicit tag`);
      const carrier = collectionTagDef.create(tagName);
      return {
        value: collectionTagDef.carrierIsResult ? carrier : finalizeCollection(state, state.position, collectionTagDef, carrier),
        tag: collectionTagDef
      };
    }
    throwError$1(state, `unknown scalar tag !<${tagName}>`);
  }
  if (event.style === SCALAR_STYLE.PLAIN) return state.schema.resolveImplicitScalarTag(source);
  return {
    value: strTag2.resolve(source, false, strTag2.tagName),
    tag: strTag2
  };
}
function collectionTagName(state, event, defaultTagName) {
  const rawTag = event.tagStart === NO_RANGE$2 ? "" : state.source.slice(event.tagStart, event.tagEnd);
  return rawTag === "" || rawTag === "!" ? defaultTagName : tagNameFull(rawTag, state.tagHandlers);
}
function isMappingTag(tag) {
  return tag.nodeKind === "mapping";
}
function chargeMergeWork(state) {
  state.totalMergeKeys++;
  if (state.maxTotalMergeKeys !== -1 && state.totalMergeKeys > state.maxTotalMergeKeys) throwError$1(state, `merge keys exceeded maxTotalMergeKeys (${state.maxTotalMergeKeys})`);
}
function mergeKeys(state, frame, source, sourceTag) {
  chargeMergeWork(state);
  for (const sourceKey of sourceTag.keys(source)) {
    chargeMergeWork(state);
    if (frame.tag.has(frame.value, sourceKey)) continue;
    const err = frame.tag.addPair(frame.value, sourceKey, sourceTag.get(source, sourceKey));
    if (err) throwError$1(state, err);
    frame.overridable ??= /* @__PURE__ */ new Set();
    frame.overridable.add(sourceKey);
  }
}
function mergeSource(state, frame, source, sourceTag) {
  state.position = frame.keyPosition;
  if (isMappingTag(sourceTag)) mergeKeys(state, frame, source, sourceTag);
  else if (sourceTag.nodeKind === "sequence" && Array.isArray(source)) {
    if (source.length > 100) throwError$1(state, "abnormal merge sequence size");
    for (const element of source) {
      const elementTag = state.nodeTags.get(element);
      if (!elementTag) throwError$1(state, "cannot merge mappings; the provided source object is unacceptable");
      mergeKeys(state, frame, element, elementTag);
    }
  } else throwError$1(state, "cannot merge mappings; the provided source object is unacceptable");
}
function addMappingValue(state, frame, key, value, tag) {
  state.position = frame.keyPosition;
  if (frame.keyIsMerge) {
    mergeSource(state, frame, value, tag);
    return;
  }
  if (!state.json && frame.tag.has(frame.value, key) && !frame.overridable?.has(key)) throwError$1(state, "duplicated mapping key");
  const err = frame.tag.addPair(frame.value, key, value);
  if (err) throwError$1(state, err);
  frame.overridable?.delete(key);
}
function addValue(state, value, tag) {
  const frame = state.frames[state.frames.length - 1];
  if (frame.kind === "document") {
    frame.value = value;
    frame.hasValue = true;
  } else if (frame.kind === "sequence") {
    if (isMappingTag(tag)) state.nodeTags.set(value, tag);
    const err = frame.tag.addItem(frame.value, value, frame.index++);
    if (err) throwError$1(state, err);
  } else if (frame.hasKey) {
    const key = frame.key;
    frame.key = void 0;
    frame.hasKey = false;
    addMappingValue(state, frame, key, value, tag);
  } else {
    frame.key = value;
    frame.keyPosition = state.position;
    frame.hasKey = true;
    frame.keyIsMerge = tag.tagName === MERGE_TAG_NAME;
  }
}
function storeAnchor(state, event, value, tag, isValueFinal) {
  if (event.anchorStart !== NO_RANGE$2) {
    const anchor = {
      value,
      tag,
      isValueFinal
    };
    state.anchors.set(state.source.slice(event.anchorStart, event.anchorEnd), anchor);
    return anchor;
  }
  return null;
}
function constructFromEvents(events, options) {
  const state = {
    ...DEFAULT_CONSTRUCTOR_OPTIONS,
    ...options,
    events,
    documents: [],
    eventIndex: 0,
    position: 0,
    frames: [],
    anchors: /* @__PURE__ */ new Map(),
    nodeTags: /* @__PURE__ */ new Map(),
    tagHandlers: /* @__PURE__ */ Object.create(null),
    totalMergeKeys: 0,
    aliasCount: 0
  };
  while (state.eventIndex < state.events.length) {
    const event = state.events[state.eventIndex++];
    state.position = eventPosition$1(event);
    switch (event.type) {
      case EVENT_ID.DOCUMENT:
        state.anchors = /* @__PURE__ */ new Map();
        state.nodeTags = /* @__PURE__ */ new Map();
        state.aliasCount = 0;
        state.tagHandlers = /* @__PURE__ */ Object.create(null);
        for (const directive of event.directives) if (directive.kind === "tag") state.tagHandlers[directive.handle] = directive.prefix;
        state.frames.push({
          kind: "document",
          position: state.position,
          value: void 0,
          hasValue: false
        });
        break;
      case EVENT_ID.SCALAR: {
        const { value, tag } = constructScalar(state, event);
        storeAnchor(state, event, value, tag, true);
        addValue(state, value, tag);
        break;
      }
      case EVENT_ID.SEQUENCE: {
        const tagName = collectionTagName(state, event, "tag:yaml.org,2002:seq");
        const tag = state.schema.lookupSequenceTag(tagName);
        if (!tag) throwError$1(state, `unknown sequence tag !<${tagName}>`);
        const value = tag.create(tagName);
        const anchor = storeAnchor(state, event, value, tag, tag.carrierIsResult);
        state.frames.push({
          kind: "sequence",
          position: state.position,
          value,
          tag,
          anchor,
          index: 0
        });
        break;
      }
      case EVENT_ID.MAPPING: {
        const tagName = collectionTagName(state, event, "tag:yaml.org,2002:map");
        const tag = state.schema.lookupMappingTag(tagName);
        if (!tag) throwError$1(state, `unknown mapping tag !<${tagName}>`);
        const value = tag.create(tagName);
        const anchor = storeAnchor(state, event, value, tag, tag.carrierIsResult);
        state.frames.push({
          kind: "mapping",
          position: state.position,
          value,
          tag,
          anchor,
          key: void 0,
          keyPosition: state.position,
          hasKey: false,
          keyIsMerge: false,
          overridable: null
        });
        break;
      }
      case EVENT_ID.ALIAS: {
        if (state.maxAliases !== -1 && ++state.aliasCount > state.maxAliases) throwError$1(state, `aliases exceeded maxAliases (${state.maxAliases})`);
        const name = state.source.slice(event.anchorStart, event.anchorEnd);
        const anchor = state.anchors.get(name);
        if (!anchor) throwError$1(state, `unidentified alias "${name}"`);
        if (!anchor.isValueFinal) throwError$1(state, `recursive alias "${name}" is not supported for tag ${anchor.tag.tagName} because it uses finalize()`);
        addValue(state, anchor.value, anchor.tag);
        break;
      }
      case EVENT_ID.POP: {
        const frame = state.frames.pop();
        if (frame.kind === "mapping" && frame.hasKey) {
          state.position = frame.keyPosition;
          throwError$1(state, "incomplete mapping pair in event stream");
        }
        if (frame.kind === "document") state.documents.push(frame.value);
        else {
          const value = frame.tag.carrierIsResult ? frame.value : finalizeCollection(state, frame.position, frame.tag, frame.value);
          if (frame.anchor) {
            frame.anchor.value = value;
            frame.anchor.isValueFinal = true;
          }
          addValue(state, value, frame.tag);
        }
        break;
      }
    }
  }
  return state.documents;
}
var NO_RANGE$1 = -1;
var HAS_OWN = Object.prototype.hasOwnProperty;
var CONTEXT_FLOW_IN = 1;
var CONTEXT_FLOW_OUT = 2;
var CONTEXT_BLOCK_IN = 3;
var CONTEXT_BLOCK_OUT = 4;
var PATTERN_NON_PRINTABLE = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x84\x86-\x9F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF]/;
var PATTERN_FLOW_INDICATORS = /[,\[\]{}]/;
var PATTERN_TAG_HANDLE = /^(?:!|!!|![0-9A-Za-z-]+!)$/;
var NS_URI_CHAR = String.raw`(?:%[0-9A-Fa-f]{2}|[0-9A-Za-z\-#;/?:@&=+$,_.!~*'()\[\]])`;
var NS_TAG_CHAR = String.raw`(?:%[0-9A-Fa-f]{2}|[0-9A-Za-z\-#;/?:@&=+$.~*'()_])`;
var PATTERN_TAG_URI = new RegExp(`^(?:${NS_URI_CHAR})*$`);
var PATTERN_TAG_SUFFIX = new RegExp(`^(?:${NS_TAG_CHAR})+$`);
var PATTERN_TAG_PREFIX = new RegExp(`^(?:!(?:${NS_URI_CHAR})*|${NS_TAG_CHAR}(?:${NS_URI_CHAR})*)$`);
var DEFAULT_PARSER_OPTIONS = {
  filename: "",
  maxDepth: 100
};
function addDocumentEvent(state, explicitStart, explicitEnd) {
  state.events.push({
    type: EVENT_ID.DOCUMENT,
    explicitStart,
    explicitEnd,
    directives: state.directives
  });
}
function addSequenceEvent(state, start, anchorStart, anchorEnd, tagStart, tagEnd, style) {
  state.events.push({
    type: EVENT_ID.SEQUENCE,
    start,
    anchorStart,
    anchorEnd,
    tagStart,
    tagEnd,
    style
  });
}
function addMappingEvent(state, start, anchorStart, anchorEnd, tagStart, tagEnd, style) {
  state.events.push({
    type: EVENT_ID.MAPPING,
    start,
    anchorStart,
    anchorEnd,
    tagStart,
    tagEnd,
    style
  });
}
function insertFlowPairMappingEvent(state, snapshot) {
  state.events.splice(snapshot.eventsLength, 0, {
    type: EVENT_ID.MAPPING,
    start: snapshot.position,
    anchorStart: NO_RANGE$1,
    anchorEnd: NO_RANGE$1,
    tagStart: NO_RANGE$1,
    tagEnd: NO_RANGE$1,
    style: COLLECTION_STYLE.FLOW
  });
}
function addScalarEvent(state, valueStart, valueEnd, anchorStart, anchorEnd, tagStart, tagEnd, style, chomping = CHOMPING_MODE.CLIP, indent = -1, fast = false) {
  state.events.push({
    type: EVENT_ID.SCALAR,
    valueStart,
    valueEnd,
    anchorStart,
    anchorEnd,
    tagStart,
    tagEnd,
    style,
    chomping,
    indent,
    fast
  });
}
function addAliasEvent(state, anchorStart, anchorEnd) {
  state.events.push({
    type: EVENT_ID.ALIAS,
    anchorStart,
    anchorEnd
  });
}
function addPopEvent(state) {
  state.events.push({ type: EVENT_ID.POP });
}
function addEmptyScalarEvent(state) {
  addScalarEvent(state, NO_RANGE$1, NO_RANGE$1, NO_RANGE$1, NO_RANGE$1, NO_RANGE$1, NO_RANGE$1, SCALAR_STYLE.PLAIN);
}
function emptyProperties() {
  return {
    anchorStart: NO_RANGE$1,
    anchorEnd: NO_RANGE$1,
    tagStart: NO_RANGE$1,
    tagEnd: NO_RANGE$1
  };
}
function snapshotState(state) {
  return {
    position: state.position,
    line: state.line,
    lineStart: state.lineStart,
    lineIndent: state.lineIndent,
    firstTabInLine: state.firstTabInLine,
    eventsLength: state.events.length
  };
}
function restoreState(state, snapshot) {
  state.position = snapshot.position;
  state.line = snapshot.line;
  state.lineStart = snapshot.lineStart;
  state.lineIndent = snapshot.lineIndent;
  state.firstTabInLine = snapshot.firstTabInLine;
  state.events.length = snapshot.eventsLength;
}
function throwError(state, message) {
  YAMLException.throwAt(state.input.slice(0, state.length), state.position, message, state.filename);
}
function isEol(c) {
  return c === 10 || c === 13;
}
function isWhiteSpace(c) {
  return c === 9 || c === 32;
}
function isWsOrEol(c) {
  return isWhiteSpace(c) || isEol(c);
}
function isWsOrEolOrEnd(c) {
  return c === 0 || isWsOrEol(c);
}
function isFlowIndicator(c) {
  return c === 44 || c === 91 || c === 93 || c === 123 || c === 125;
}
function fromDecimalCode(c) {
  return c >= 48 && c <= 57 ? c - 48 : -1;
}
function fromHexCode(c) {
  if (c >= 48 && c <= 57) return c - 48;
  const lc = c | 32;
  if (lc >= 97 && lc <= 102) return lc - 97 + 10;
  return -1;
}
function escapedHexLen(c) {
  if (c === 120) return 2;
  if (c === 117) return 4;
  if (c === 85) return 8;
  return 0;
}
function isSimpleEscape(c) {
  return c === 48 || c === 97 || c === 98 || c === 116 || c === 9 || c === 110 || c === 118 || c === 102 || c === 114 || c === 101 || c === 32 || c === 34 || c === 47 || c === 92 || c === 78 || c === 95 || c === 76 || c === 80;
}
function consumeLineBreak(state) {
  if (state.input.charCodeAt(state.position) === 10) state.position++;
  else {
    state.position++;
    if (state.input.charCodeAt(state.position) === 10) state.position++;
  }
  state.line++;
  state.lineStart = state.position;
  state.lineIndent = 0;
  state.firstTabInLine = -1;
}
function skipSeparationSpace(state, allowComments) {
  let lineBreaks = 0;
  let ch = state.input.charCodeAt(state.position);
  let hasSeparation = state.position === state.lineStart || isWsOrEol(state.input.charCodeAt(state.position - 1));
  while (ch !== 0) {
    while (isWhiteSpace(ch)) {
      hasSeparation = true;
      if (ch === 9 && state.firstTabInLine === -1) state.firstTabInLine = state.position;
      ch = state.input.charCodeAt(++state.position);
    }
    if (allowComments && hasSeparation && ch === 35) do
      ch = state.input.charCodeAt(++state.position);
    while (!isEol(ch) && ch !== 0);
    if (!isEol(ch)) break;
    consumeLineBreak(state);
    lineBreaks++;
    hasSeparation = true;
    ch = state.input.charCodeAt(state.position);
    while (ch === 32) {
      state.lineIndent++;
      ch = state.input.charCodeAt(++state.position);
    }
  }
  return lineBreaks;
}
function testDocumentSeparator(state, position = state.position) {
  const ch = state.input.charCodeAt(position);
  if ((ch === 45 || ch === 46) && ch === state.input.charCodeAt(position + 1) && ch === state.input.charCodeAt(position + 2)) {
    const following = state.input.charCodeAt(position + 3);
    return following === 0 || isWsOrEol(following);
  }
  return false;
}
function skipByteOrderMark(state) {
  if (state.position === state.lineStart && state.input.charCodeAt(state.position) === 65279) {
    state.position++;
    state.lineStart = state.position;
  }
}
function testDocumentBoundary(state) {
  if (state.position !== state.lineStart) return false;
  if (testDocumentSeparator(state)) return true;
  if (state.input.charCodeAt(state.position) !== 65279) return false;
  const snapshot = snapshotState(state);
  skipByteOrderMark(state);
  skipSeparationSpace(state, true);
  const ch = state.input.charCodeAt(state.position);
  const result = state.position === state.lineStart && (ch === 37 || ch === 45 && testDocumentSeparator(state));
  restoreState(state, snapshot);
  return result;
}
function skipUntilLineEnd(state) {
  let ch = state.input.charCodeAt(state.position);
  while (ch !== 0 && !isEol(ch)) ch = state.input.charCodeAt(++state.position);
}
function checkPrintable(state, start, end) {
  const match = PATTERN_NON_PRINTABLE.exec(state.input.slice(start, end));
  if (match !== null) {
    state.position = start + match.index + match[0].length - 1;
    throwError(state, "the stream contains non-printable characters");
  }
}
function readTagProperty(state, props, inFlow) {
  if (state.input.charCodeAt(state.position) !== 33) return false;
  if (props.tagStart !== NO_RANGE$1) throwError(state, "duplication of a tag property");
  const start = state.position;
  let isVerbatim = false;
  let isNamed = false;
  let tagHandle = "!";
  let ch = state.input.charCodeAt(++state.position);
  if (ch === 60) {
    isVerbatim = true;
    ch = state.input.charCodeAt(++state.position);
  } else if (ch === 33) {
    isNamed = true;
    tagHandle = "!!";
    ch = state.input.charCodeAt(++state.position);
  }
  let suffixStart = state.position;
  let tagName;
  if (isVerbatim) {
    while (ch !== 0 && ch !== 62) ch = state.input.charCodeAt(++state.position);
    if (ch !== 62) throwError(state, "unexpected end of the stream within a verbatim tag");
    tagName = state.input.slice(suffixStart, state.position);
    state.position++;
  } else {
    while (ch !== 0 && !isWsOrEol(ch) && !(inFlow && isFlowIndicator(ch))) {
      if (ch === 33) {
        if (!isNamed) {
          tagHandle = state.input.slice(suffixStart - 1, state.position + 1);
          if (!PATTERN_TAG_HANDLE.test(tagHandle)) throwError(state, "named tag handle cannot contain such characters");
          isNamed = true;
          suffixStart = state.position + 1;
        } else throwError(state, "tag suffix cannot contain exclamation marks");
      }
      ch = state.input.charCodeAt(++state.position);
    }
    tagName = state.input.slice(suffixStart, state.position);
    if (PATTERN_FLOW_INDICATORS.test(tagName)) throwError(state, "tag suffix cannot contain flow indicator characters");
  }
  if (tagName && !(isVerbatim ? PATTERN_TAG_URI.test(tagName) : PATTERN_TAG_SUFFIX.test(tagName))) throwError(state, `tag name cannot contain such characters: ${tagName}`);
  if (!isVerbatim && tagHandle !== "!" && tagHandle !== "!!" && !HAS_OWN.call(state.tagHandlers, tagHandle)) throwError(state, `undeclared tag handle "${tagHandle}"`);
  props.tagStart = start;
  props.tagEnd = state.position;
  return true;
}
function readAnchorProperty(state, props) {
  if (state.input.charCodeAt(state.position) !== 38) return false;
  if (props.anchorStart !== NO_RANGE$1) throwError(state, "duplication of an anchor property");
  state.position++;
  const start = state.position;
  while (state.input.charCodeAt(state.position) !== 0 && !isWsOrEol(state.input.charCodeAt(state.position)) && !isFlowIndicator(state.input.charCodeAt(state.position))) state.position++;
  if (state.position === start) throwError(state, "name of an anchor node must contain at least one character");
  props.anchorStart = start;
  props.anchorEnd = state.position;
  return true;
}
function readAlias(state, props) {
  if (state.input.charCodeAt(state.position) !== 42) return false;
  if (props.anchorStart !== NO_RANGE$1 || props.tagStart !== NO_RANGE$1) throwError(state, "alias node should not have any properties");
  state.position++;
  const start = state.position;
  while (state.input.charCodeAt(state.position) !== 0 && !isWsOrEol(state.input.charCodeAt(state.position)) && !isFlowIndicator(state.input.charCodeAt(state.position))) state.position++;
  if (state.position === start) throwError(state, "name of an alias node must contain at least one character");
  addAliasEvent(state, start, state.position);
  return true;
}
function readFlowScalarBreak(state, nodeIndent) {
  skipSeparationSpace(state, false);
  if (state.lineIndent < nodeIndent) throwError(state, "deficient indentation");
}
function readSingleQuotedScalar(state, nodeIndent, props) {
  if (state.input.charCodeAt(state.position) !== 39) return false;
  state.position++;
  const start = state.position;
  let simple = true;
  while (state.input.charCodeAt(state.position) !== 0) {
    const ch = state.input.charCodeAt(state.position);
    if (ch === 39) {
      if (state.input.charCodeAt(state.position + 1) === 39) {
        simple = false;
        state.position += 2;
        continue;
      }
      const end = state.position;
      state.position++;
      addScalarEvent(state, start, end, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, SCALAR_STYLE.SINGLE_QUOTED, CHOMPING_MODE.CLIP, -1, simple);
      return true;
    }
    if (isEol(ch)) {
      simple = false;
      readFlowScalarBreak(state, nodeIndent);
    } else if (state.position === state.lineStart && testDocumentSeparator(state)) throwError(state, "unexpected end of the document within a single quoted scalar");
    else if (ch !== 9 && ch < 32) throwError(state, "expected valid JSON character");
    else state.position++;
  }
  throwError(state, "unexpected end of the stream within a single quoted scalar");
}
function readDoubleQuotedScalar(state, nodeIndent, props) {
  if (state.input.charCodeAt(state.position) !== 34) return false;
  state.position++;
  const start = state.position;
  let simple = true;
  while (state.input.charCodeAt(state.position) !== 0) {
    const ch = state.input.charCodeAt(state.position);
    if (ch === 34) {
      const end = state.position;
      state.position++;
      addScalarEvent(state, start, end, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, SCALAR_STYLE.DOUBLE_QUOTED, CHOMPING_MODE.CLIP, -1, simple);
      return true;
    }
    if (ch === 92) {
      simple = false;
      const escaped = state.input.charCodeAt(++state.position);
      if (isEol(escaped)) readFlowScalarBreak(state, nodeIndent);
      else if (isSimpleEscape(escaped)) state.position++;
      else {
        let hexLength = escapedHexLen(escaped);
        if (hexLength === 0) throwError(state, "unknown escape sequence");
        while (hexLength-- > 0) {
          state.position++;
          if (fromHexCode(state.input.charCodeAt(state.position)) < 0) throwError(state, "expected hexadecimal character");
        }
        state.position++;
      }
    } else if (isEol(ch)) {
      simple = false;
      readFlowScalarBreak(state, nodeIndent);
    } else if (state.position === state.lineStart && testDocumentSeparator(state)) throwError(state, "unexpected end of the document within a double quoted scalar");
    else if (ch !== 9 && ch < 32) throwError(state, "expected valid JSON character");
    else state.position++;
  }
  throwError(state, "unexpected end of the stream within a double quoted scalar");
}
function readBlockScalar(state, parentIndent, props) {
  const ch = state.input.charCodeAt(state.position);
  let chomping = CHOMPING_MODE.CLIP;
  let indent = -1;
  let detectedIndent = false;
  if (ch !== 124 && ch !== 62) return false;
  const style = ch === 124 ? SCALAR_STYLE.LITERAL_BLOCK : SCALAR_STYLE.FOLDED_BLOCK;
  state.position++;
  while (state.input.charCodeAt(state.position) !== 0) {
    const current = state.input.charCodeAt(state.position);
    const digit = fromDecimalCode(current);
    if (current === 43 || current === 45) {
      if (chomping !== CHOMPING_MODE.CLIP) throwError(state, "repeat of a chomping mode identifier");
      chomping = current === 43 ? CHOMPING_MODE.KEEP : CHOMPING_MODE.STRIP;
      state.position++;
    } else if (digit >= 0) {
      if (digit === 0) throwError(state, "bad explicit indentation width of a block scalar; it cannot be less than one");
      if (detectedIndent) throwError(state, "repeat of an indentation width identifier");
      indent = parentIndent + digit - 1;
      detectedIndent = true;
      state.position++;
    } else break;
  }
  let hadWhitespace = false;
  while (isWhiteSpace(state.input.charCodeAt(state.position))) {
    hadWhitespace = true;
    state.position++;
  }
  if (hadWhitespace && state.input.charCodeAt(state.position) === 35) skipUntilLineEnd(state);
  if (isEol(state.input.charCodeAt(state.position))) consumeLineBreak(state);
  else if (state.input.charCodeAt(state.position) !== 0) throwError(state, "a line break is expected");
  let contentIndent = detectedIndent ? indent : -1;
  let maxLeadingIndent = 0;
  const valueStart = state.position;
  let valueEnd = state.position;
  while (state.input.charCodeAt(state.position) !== 0) {
    const linePosition = state.position;
    let column = 0;
    while (state.input.charCodeAt(linePosition + column) === 32) column++;
    const first = state.input.charCodeAt(linePosition + column);
    if (first === 0) {
      if (contentIndent >= 0) {
        if (column > contentIndent) valueEnd = linePosition + column;
      } else if (column > 0) valueEnd = linePosition + column;
      break;
    }
    if (testDocumentBoundary(state)) break;
    if (!detectedIndent && contentIndent === -1 && isEol(first)) maxLeadingIndent = Math.max(maxLeadingIndent, column);
    if (!detectedIndent && contentIndent === -1 && !isEol(first)) {
      if (first === 9 && column < parentIndent) {
        state.position = linePosition + column;
        throwError(state, "tab characters must not be used in indentation");
      }
      if (column >= parentIndent && column < maxLeadingIndent) {
        state.position = linePosition + column;
        throwError(state, "bad indentation of a mapping entry");
      }
    }
    if (contentIndent === -1 && first !== 0 && !isEol(first) && column < parentIndent) {
      state.lineIndent = column;
      state.position = linePosition + column;
      break;
    }
    if (!detectedIndent && first !== 0 && !isEol(first) && contentIndent === -1) contentIndent = column;
    const requiredIndent = contentIndent === -1 ? parentIndent + 1 : contentIndent;
    if (first !== 0 && !isEol(first) && column < requiredIndent) {
      state.lineIndent = column;
      state.position = linePosition + column;
      break;
    }
    skipUntilLineEnd(state);
    valueEnd = state.position;
    if (isEol(state.input.charCodeAt(state.position))) {
      consumeLineBreak(state);
      valueEnd = state.position;
    }
  }
  checkPrintable(state, valueStart, valueEnd);
  addScalarEvent(state, valueStart, valueEnd, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, style, chomping, contentIndent);
  return true;
}
function canStartPlainScalar(state, nodeContext) {
  const ch = state.input.charCodeAt(state.position);
  const inFlow = nodeContext === CONTEXT_FLOW_IN;
  if (ch === 0 || isWsOrEol(ch) || ch === 35 || ch === 38 || ch === 42 || ch === 33 || ch === 124 || ch === 62 || ch === 39 || ch === 34 || ch === 37 || ch === 64 || ch === 96 || isFlowIndicator(ch)) return false;
  if (ch === 63 || ch === 45) {
    const following = state.input.charCodeAt(state.position + 1);
    if (isWsOrEolOrEnd(following) || inFlow && isFlowIndicator(following)) return false;
  }
  return true;
}
function readPlainScalar(state, nodeIndent, nodeContext, props) {
  if (!canStartPlainScalar(state, nodeContext)) return false;
  const start = state.position;
  let end = state.position;
  let ch = state.input.charCodeAt(state.position);
  const inFlow = nodeContext === CONTEXT_FLOW_IN;
  let multiline = false;
  while (ch !== 0) {
    if (testDocumentBoundary(state)) break;
    if (ch === 58) {
      const following = state.input.charCodeAt(state.position + 1);
      if (isWsOrEolOrEnd(following) || inFlow && isFlowIndicator(following)) break;
    } else if (ch === 35) {
      if (isWsOrEol(state.input.charCodeAt(state.position - 1))) break;
    } else if (inFlow && isFlowIndicator(ch)) break;
    else if (isEol(ch)) {
      const savedPosition = state.position;
      const savedLine = state.line;
      const savedLineStart = state.lineStart;
      const savedLineIndent = state.lineIndent;
      skipSeparationSpace(state, false);
      if (state.lineIndent >= nodeIndent) {
        multiline = true;
        ch = state.input.charCodeAt(state.position);
        continue;
      }
      state.position = savedPosition;
      state.line = savedLine;
      state.lineStart = savedLineStart;
      state.lineIndent = savedLineIndent;
      break;
    }
    if (!isWhiteSpace(ch)) end = state.position + 1;
    ch = state.input.charCodeAt(++state.position);
  }
  if (end === start) return false;
  checkPrintable(state, start, end);
  addScalarEvent(state, start, end, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, SCALAR_STYLE.PLAIN, CHOMPING_MODE.CLIP, -1, !multiline);
  return true;
}
function skipFlowSeparationSpace(state, nodeIndent) {
  const startLine = state.line;
  skipSeparationSpace(state, true);
  if (state.line > startLine && state.lineIndent < nodeIndent || state.firstTabInLine !== -1 && state.lineIndent < nodeIndent) throwError(state, "deficient indentation");
}
function readFlowCollection(state, nodeIndent, props) {
  const ch = state.input.charCodeAt(state.position);
  const isMapping = ch === 123;
  const start = state.position;
  let readNext = true;
  if (ch !== 91 && ch !== 123) return false;
  const terminator = isMapping ? 125 : 93;
  if (isMapping) addMappingEvent(state, start, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, COLLECTION_STYLE.FLOW);
  else addSequenceEvent(state, start, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, COLLECTION_STYLE.FLOW);
  state.position++;
  while (state.input.charCodeAt(state.position) !== 0) {
    skipFlowSeparationSpace(state, nodeIndent);
    let ch2 = state.input.charCodeAt(state.position);
    if (ch2 === terminator) {
      state.position++;
      addPopEvent(state);
      return true;
    } else if (!readNext) throwError(state, "missed comma between flow collection entries");
    else if (ch2 === 44) throwError(state, "expected the node content, but found ','");
    let isPair = false;
    let isExplicitPair = false;
    if (ch2 === 63 && isWsOrEol(state.input.charCodeAt(state.position + 1))) {
      isPair = isExplicitPair = true;
      state.position += 1;
      skipFlowSeparationSpace(state, nodeIndent);
    }
    const entryLine = state.line;
    const entryStart = snapshotState(state);
    const keyWasRead = parseNode(state, nodeIndent, CONTEXT_FLOW_IN, false, true);
    skipFlowSeparationSpace(state, nodeIndent);
    ch2 = state.input.charCodeAt(state.position);
    if ((isMapping || isExplicitPair || state.line === entryLine) && ch2 === 58) {
      isPair = true;
      state.position++;
      skipFlowSeparationSpace(state, nodeIndent);
      if (!isMapping) {
        insertFlowPairMappingEvent(state, entryStart);
        if (!keyWasRead) addEmptyScalarEvent(state);
      } else if (!keyWasRead) addEmptyScalarEvent(state);
      if (!parseNode(state, nodeIndent, CONTEXT_FLOW_IN, false, true)) addEmptyScalarEvent(state);
      skipFlowSeparationSpace(state, nodeIndent);
      if (!isMapping) addPopEvent(state);
    } else if (isMapping && isPair) {
      if (!keyWasRead) addEmptyScalarEvent(state);
      addEmptyScalarEvent(state);
    } else if (isMapping) addEmptyScalarEvent(state);
    else if (isPair) {
      insertFlowPairMappingEvent(state, entryStart);
      if (!keyWasRead) addEmptyScalarEvent(state);
      addEmptyScalarEvent(state);
      addPopEvent(state);
    }
    ch2 = state.input.charCodeAt(state.position);
    if (ch2 === 44) {
      readNext = true;
      state.position++;
    } else readNext = false;
  }
  throwError(state, "unexpected end of the stream within a flow collection");
}
function readBlockSequence(state, nodeIndent, props) {
  if (state.firstTabInLine !== -1 || state.input.charCodeAt(state.position) !== 45 || !isWsOrEolOrEnd(state.input.charCodeAt(state.position + 1))) return false;
  addSequenceEvent(state, state.position, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, COLLECTION_STYLE.BLOCK);
  while (state.input.charCodeAt(state.position) === 45 && isWsOrEolOrEnd(state.input.charCodeAt(state.position + 1))) {
    if (state.firstTabInLine !== -1) {
      state.position = state.firstTabInLine;
      throwError(state, "tab characters must not be used in indentation");
    }
    const entryLine = state.line;
    state.position++;
    const hadBreak = skipSeparationSpace(state, true) > 0;
    if (state.firstTabInLine !== -1 && state.input.charCodeAt(state.position) === 45 && isWsOrEolOrEnd(state.input.charCodeAt(state.position + 1))) throwError(state, "bad indentation of a sequence entry");
    if (hadBreak && state.lineIndent <= nodeIndent) addEmptyScalarEvent(state);
    else parseNode(state, nodeIndent, CONTEXT_BLOCK_IN, false, true);
    skipSeparationSpace(state, true);
    if (state.lineIndent < nodeIndent || state.position >= state.length) break;
    if (state.lineIndent > nodeIndent) throwError(state, "bad indentation of a sequence entry");
    if (state.line === entryLine && state.input.charCodeAt(state.position) === 45 && isWsOrEolOrEnd(state.input.charCodeAt(state.position + 1))) throwError(state, "bad indentation of a sequence entry");
  }
  addPopEvent(state);
  return true;
}
function readBlockMapping(state, nodeIndent, flowIndent, props) {
  let atExplicitKey = false;
  let detected = false;
  let mappingOpened = false;
  let pendingExplicitKey = false;
  if (state.firstTabInLine !== -1) return false;
  let ch = state.input.charCodeAt(state.position);
  while (ch !== 0) {
    if (!atExplicitKey && state.firstTabInLine !== -1) {
      state.position = state.firstTabInLine;
      throwError(state, "tab characters must not be used in indentation");
    }
    const following = state.input.charCodeAt(state.position + 1);
    const entryLine = state.line;
    if ((ch === 63 || ch === 58) && isWsOrEolOrEnd(following)) {
      if (!mappingOpened) {
        addMappingEvent(state, state.position, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, COLLECTION_STYLE.BLOCK);
        mappingOpened = true;
      }
      if (ch === 63) {
        if (atExplicitKey) addEmptyScalarEvent(state);
        detected = true;
        atExplicitKey = true;
      } else if (atExplicitKey) atExplicitKey = false;
      else {
        addEmptyScalarEvent(state);
        detected = true;
        atExplicitKey = false;
      }
      state.position += 1;
      pendingExplicitKey = true;
    } else {
      if (atExplicitKey) {
        addEmptyScalarEvent(state);
        atExplicitKey = false;
      }
      const beforeKey = snapshotState(state);
      if (!parseNode(state, flowIndent, CONTEXT_FLOW_OUT, false, true)) break;
      if (state.line === entryLine) {
        ch = state.input.charCodeAt(state.position);
        while (isWhiteSpace(ch)) ch = state.input.charCodeAt(++state.position);
        if (ch === 58) {
          ch = state.input.charCodeAt(++state.position);
          if (!isWsOrEolOrEnd(ch)) throwError(state, "a whitespace character is expected after the key-value separator within a block mapping");
          if (!mappingOpened) {
            state.events.splice(beforeKey.eventsLength, 0, {
              type: EVENT_ID.MAPPING,
              start: beforeKey.position,
              anchorStart: props.anchorStart,
              anchorEnd: props.anchorEnd,
              tagStart: props.tagStart,
              tagEnd: props.tagEnd,
              style: COLLECTION_STYLE.BLOCK
            });
            mappingOpened = true;
          }
          detected = true;
          atExplicitKey = false;
          pendingExplicitKey = false;
        } else if (detected) throwError(state, "expected ':' after a mapping key");
        else {
          if (props.anchorStart !== NO_RANGE$1 || props.tagStart !== NO_RANGE$1) {
            restoreState(state, beforeKey);
            return false;
          }
          return true;
        }
      } else if (detected) throwError(state, "can not read a block mapping entry; a multiline key may not be an implicit key");
      else {
        if (props.anchorStart !== NO_RANGE$1 || props.tagStart !== NO_RANGE$1) {
          restoreState(state, beforeKey);
          return false;
        }
        return true;
      }
    }
    if (parseNode(state, nodeIndent, CONTEXT_BLOCK_OUT, true, pendingExplicitKey)) pendingExplicitKey = false;
    if (!atExplicitKey) {
      if (pendingExplicitKey) {
        addEmptyScalarEvent(state);
        pendingExplicitKey = false;
      }
    }
    skipSeparationSpace(state, true);
    ch = state.input.charCodeAt(state.position);
    if ((state.line === entryLine || state.lineIndent > nodeIndent) && ch !== 0) throwError(state, "bad indentation of a mapping entry");
    else if (state.lineIndent < nodeIndent) break;
  }
  if (!detected) return false;
  if (atExplicitKey) addEmptyScalarEvent(state);
  if (mappingOpened) addPopEvent(state);
  return true;
}
function parseNode(state, parentIndent, nodeContext, allowToSeek, allowCompact, allowPropertyMapping = true) {
  if (state.depth >= state.maxDepth) throwError(state, `nesting exceeded maxDepth (${state.maxDepth})`);
  state.depth++;
  let indentStatus = 1;
  let atNewLine = false;
  let hasContent = false;
  let propertyStart = null;
  const props = emptyProperties();
  let allowBlockScalars = nodeContext === CONTEXT_BLOCK_OUT || nodeContext === CONTEXT_BLOCK_IN;
  let allowBlockCollections = allowBlockScalars;
  const allowBlockStyles = allowBlockScalars;
  if (allowToSeek && skipSeparationSpace(state, true)) {
    atNewLine = true;
    if (state.lineIndent > parentIndent) indentStatus = 1;
    else if (state.lineIndent === parentIndent) indentStatus = 0;
    else indentStatus = -1;
  }
  if (indentStatus === 1) while (true) {
    const ch = state.input.charCodeAt(state.position);
    if (ch !== 33 && ch !== 38) break;
    if (atNewLine && indentStatus !== 1) break;
    if (atNewLine && allowBlockStyles && (props.tagStart !== NO_RANGE$1 || props.anchorStart !== NO_RANGE$1)) {
      const fallbackState = snapshotState(state);
      const flowIndent = parentIndent + 1;
      if (readBlockMapping(state, state.position - state.lineStart, flowIndent, props) && state.events[fallbackState.eventsLength]?.type === EVENT_ID.MAPPING) {
        state.depth--;
        return true;
      }
      restoreState(state, fallbackState);
    }
    if (atNewLine && (ch === 33 && props.tagStart !== NO_RANGE$1 || ch === 38 && props.anchorStart !== NO_RANGE$1)) break;
    const propertyState = snapshotState(state);
    if (!readTagProperty(state, props, nodeContext === CONTEXT_FLOW_IN) && !readAnchorProperty(state, props)) break;
    if (propertyStart === null) propertyStart = propertyState;
    if (skipSeparationSpace(state, true)) {
      atNewLine = true;
      allowBlockCollections = allowBlockStyles;
      if (state.lineIndent > parentIndent) indentStatus = 1;
      else if (state.lineIndent === parentIndent) indentStatus = 0;
      else indentStatus = -1;
    } else allowBlockCollections = false;
  }
  if (allowBlockCollections) allowBlockCollections = atNewLine || allowCompact;
  if (indentStatus === 1 || nodeContext === CONTEXT_BLOCK_OUT) {
    const flowIndent = nodeContext === CONTEXT_FLOW_IN || nodeContext === CONTEXT_FLOW_OUT ? parentIndent : parentIndent + 1;
    const blockIndent = state.position - state.lineStart;
    if (indentStatus === 1) {
      if (allowBlockCollections && (readBlockSequence(state, blockIndent, props) || readBlockMapping(state, blockIndent, flowIndent, props)) || readFlowCollection(state, flowIndent, props)) hasContent = true;
      else {
        const ch = state.input.charCodeAt(state.position);
        if (propertyStart !== null && allowPropertyMapping && allowBlockStyles && !allowBlockCollections && ch !== 124 && ch !== 62) {
          const fallbackState = snapshotState(state);
          const propertyIndent = propertyStart.position - propertyStart.lineStart;
          restoreState(state, propertyStart);
          if (readBlockMapping(state, propertyIndent, flowIndent, emptyProperties()) && state.events[fallbackState.eventsLength]?.type === EVENT_ID.MAPPING) hasContent = true;
          else restoreState(state, fallbackState);
        }
        if (!hasContent && (allowBlockScalars && readBlockScalar(state, flowIndent, props) || readSingleQuotedScalar(state, flowIndent, props) || readDoubleQuotedScalar(state, flowIndent, props) || readAlias(state, props) || readPlainScalar(state, flowIndent, nodeContext, props))) hasContent = true;
      }
    } else if (indentStatus === 0) hasContent = allowBlockCollections && readBlockSequence(state, blockIndent, props);
  }
  allowBlockScalars = allowBlockScalars && !hasContent;
  if (!hasContent && (props.anchorStart !== NO_RANGE$1 || props.tagStart !== NO_RANGE$1 || allowBlockScalars)) {
    addScalarEvent(state, NO_RANGE$1, NO_RANGE$1, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, SCALAR_STYLE.PLAIN);
    hasContent = true;
  }
  state.depth--;
  return hasContent || props.anchorStart !== NO_RANGE$1 || props.tagStart !== NO_RANGE$1;
}
function readDirective(state) {
  if (state.lineIndent > 0 || state.input.charCodeAt(state.position) !== 37) return false;
  state.position++;
  const nameStart = state.position;
  while (state.input.charCodeAt(state.position) !== 0 && !isWsOrEol(state.input.charCodeAt(state.position))) state.position++;
  const name = state.input.slice(nameStart, state.position);
  const args = [];
  if (name.length === 0) throwError(state, "directive name must not be less than one character in length");
  while (state.input.charCodeAt(state.position) !== 0 && !isEol(state.input.charCodeAt(state.position))) {
    while (isWhiteSpace(state.input.charCodeAt(state.position))) state.position++;
    if (state.input.charCodeAt(state.position) === 35 || isEol(state.input.charCodeAt(state.position)) || state.input.charCodeAt(state.position) === 0) break;
    const start = state.position;
    while (state.input.charCodeAt(state.position) !== 0 && !isWsOrEol(state.input.charCodeAt(state.position))) state.position++;
    args.push(state.input.slice(start, state.position));
  }
  if (isEol(state.input.charCodeAt(state.position))) consumeLineBreak(state);
  if (name === "YAML") {
    if (state.directives.some((directive) => directive.kind === "yaml")) throwError(state, "duplication of %YAML directive");
    if (args.length !== 1) throwError(state, "YAML directive accepts exactly one argument");
    const match = /^([0-9]+)\.([0-9]+)$/.exec(args[0]);
    if (match === null) throwError(state, "ill-formed argument of the YAML directive");
    if (parseInt(match[1], 10) !== 1) throwError(state, "unacceptable YAML version of the document");
    state.directives.push({
      kind: "yaml",
      version: args[0]
    });
  } else if (name === "TAG") {
    if (args.length !== 2) throwError(state, "TAG directive accepts exactly two arguments");
    const [handle, prefix] = args;
    if (!PATTERN_TAG_HANDLE.test(handle)) throwError(state, "ill-formed tag handle (first argument) of the TAG directive");
    if (HAS_OWN.call(state.tagHandlers, handle)) throwError(state, `there is a previously declared suffix for "${handle}" tag handle`);
    if (!PATTERN_TAG_PREFIX.test(prefix)) throwError(state, "ill-formed tag prefix (second argument) of the TAG directive");
    state.tagHandlers[handle] = prefix;
    state.directives.push({
      kind: "tag",
      handle,
      prefix
    });
  }
  return true;
}
function readDocument(state) {
  state.directives = [];
  state.tagHandlers = /* @__PURE__ */ Object.create(null);
  let hasDirectives = false;
  skipSeparationSpace(state, true);
  while (readDirective(state)) {
    hasDirectives = true;
    skipSeparationSpace(state, true);
  }
  let explicitStart = false;
  let explicitEnd = false;
  let allowCompact = true;
  if (state.lineIndent === 0 && state.input.charCodeAt(state.position) === 45 && state.input.charCodeAt(state.position + 1) === 45 && state.input.charCodeAt(state.position + 2) === 45 && isWsOrEolOrEnd(state.input.charCodeAt(state.position + 3))) {
    explicitStart = true;
    const markerLine = state.line;
    state.position += 3;
    skipSeparationSpace(state, true);
    allowCompact = state.line > markerLine;
  } else if (hasDirectives) throwError(state, "directives end mark is expected");
  const documentEventIndex = state.events.length;
  if (!explicitStart && state.position === state.lineStart && state.input.charCodeAt(state.position) === 46 && testDocumentSeparator(state)) {
    const markerLine = state.line;
    state.position += 3;
    skipSeparationSpace(state, true);
    if (state.line === markerLine && state.position < state.length) throwError(state, "end of the stream or a document separator is expected");
    return;
  }
  addDocumentEvent(state, explicitStart, false);
  if (!parseNode(state, state.lineIndent - 1, CONTEXT_BLOCK_OUT, false, allowCompact, allowCompact)) addEmptyScalarEvent(state);
  skipSeparationSpace(state, true);
  if (state.position === state.lineStart && testDocumentSeparator(state)) {
    explicitEnd = state.input.charCodeAt(state.position) === 46;
    if (explicitEnd) {
      const markerLine = state.line;
      state.position += 3;
      skipSeparationSpace(state, true);
      if (state.line === markerLine && state.position < state.length) throwError(state, "end of the stream or a document separator is expected");
    }
  }
  const documentEvent = state.events[documentEventIndex];
  if (documentEvent?.type === EVENT_ID.DOCUMENT) documentEvent.explicitEnd = explicitEnd;
  addPopEvent(state);
  if (!explicitEnd && state.position < state.length && !testDocumentBoundary(state)) throwError(state, "end of the stream or a document separator is expected");
}
function parseEvents(input, options) {
  const length = input.length;
  const state = {
    ...DEFAULT_PARSER_OPTIONS,
    ...options,
    input: `${input}\0`,
    length,
    position: 0,
    line: 0,
    lineStart: 0,
    lineIndent: 0,
    firstTabInLine: -1,
    depth: 0,
    directives: [],
    tagHandlers: /* @__PURE__ */ Object.create(null),
    events: []
  };
  const nullpos = input.indexOf("\0");
  if (nullpos !== -1) YAMLException.throwAt(input, nullpos, "null byte is not allowed in input", state.filename);
  while (state.position < state.length) {
    skipByteOrderMark(state);
    skipSeparationSpace(state, true);
    if (state.position >= state.length) break;
    const documentStart = state.position;
    readDocument(state);
    if (state.position === documentStart)
      throwError(state, "can not read a document");
  }
  return state.events;
}
var DEFAULT_LOAD_OPTIONS = {
  ...DEFAULT_PARSER_OPTIONS,
  ...DEFAULT_CONSTRUCTOR_OPTIONS
};
function loadDocuments(input, options = {}) {
  const opts = {
    ...DEFAULT_LOAD_OPTIONS,
    ...options
  };
  const source = String(input);
  const PARSER_OPT_KEYS = Object.keys(DEFAULT_PARSER_OPTIONS);
  const CONSTRUCTOR_OPT_KEYS = Object.keys(DEFAULT_CONSTRUCTOR_OPTIONS);
  return constructFromEvents(parseEvents(source, pick(opts, PARSER_OPT_KEYS)), {
    ...pick(opts, CONSTRUCTOR_OPT_KEYS),
    source
  });
}
function load(input, options) {
  const documents = loadDocuments(input, options);
  if (documents.length === 0) throw new YAMLException("expected a document, but the input is empty");
  if (documents.length === 1) return documents[0];
  throw new YAMLException("expected a single document in the stream, but found more");
}
var INVALID = /* @__PURE__ */ Symbol("INVALID");
function buildRepresentTypes(schema) {
  const defaultTags = new Set([
    schema.defaultScalarTag,
    schema.defaultSequenceTag,
    schema.defaultMappingTag
  ].filter((t) => t !== void 0));
  const implicitScalars = schema.implicitScalarTags;
  const explicitTags = schema.tags.filter((t) => !(t.nodeKind === "scalar" && t.implicit) && !defaultTags.has(t));
  const defaultTagsLast = schema.tags.filter((t) => defaultTags.has(t));
  return [
    ...implicitScalars.map((tag) => ({
      tag,
      implicitTag: true
    })),
    ...explicitTags.map((tag) => ({
      tag,
      implicitTag: false
    })),
    ...defaultTagsLast.map((tag) => ({
      tag,
      implicitTag: true
    }))
  ];
}
function matchTag(state, object) {
  for (let index = 0, length = state.representTypes.length; index < length; index += 1) {
    const { tag, implicitTag } = state.representTypes[index];
    if (tag.identify(object)) {
      let tagName;
      if (tag.matchByTagPrefix) tagName = tag.representTagName(object);
      else tagName = tag.tagName;
      return {
        tag,
        tagName,
        implicitTag
      };
    }
  }
  return null;
}
function build(state, object) {
  if (!state.noRefs && object !== null && typeof object === "object") {
    const existing = state.refs.get(object);
    if (existing) {
      if (existing.anchor === void 0) existing.anchor = `ref_${state.refCounter++}`;
      return {
        kind: "alias",
        anchor: existing.anchor
      };
    }
  }
  const matched = matchTag(state, object);
  if (!matched) {
    if (object === void 0) return INVALID;
    if (state.skipInvalid) return INVALID;
    throw new YAMLException(`unacceptable kind of an object to dump ${Object.prototype.toString.call(object)}`);
  }
  const { tag, tagName, implicitTag } = matched;
  const nodeTagName = implicitTag ? tagName : tagNameShort(tagName);
  if (tag.nodeKind === "scalar") return {
    kind: "scalar",
    tag: nodeTagName,
    tagged: !implicitTag,
    style: SCALAR_STYLE.PLAIN,
    value: tag.represent(object)
  };
  if (tag.nodeKind === "sequence") {
    const container = tag.represent(object);
    const node2 = {
      kind: "sequence",
      tag: nodeTagName,
      tagged: !implicitTag,
      style: COLLECTION_STYLE.BLOCK,
      items: []
    };
    if (!state.noRefs) state.refs.set(object, node2);
    for (let index = 0, length = container.length; index < length; index += 1) {
      let item = build(state, container[index]);
      if (item === INVALID && container[index] === void 0) item = build(state, null);
      if (item === INVALID) continue;
      node2.items.push(item);
    }
    return node2;
  }
  const map = tag.represent(object);
  const node = {
    kind: "mapping",
    tag: nodeTagName,
    tagged: !implicitTag,
    style: COLLECTION_STYLE.BLOCK,
    items: []
  };
  if (!state.noRefs) state.refs.set(object, node);
  for (const [objectKey, objectValue] of map) {
    const key = build(state, objectKey);
    if (key === INVALID) continue;
    const value = build(state, objectValue);
    if (value === INVALID) continue;
    node.items.push({
      key,
      value
    });
  }
  return node;
}
function jsToAst(input, schema, options = {}) {
  const root = build({
    representTypes: buildRepresentTypes(schema),
    noRefs: options.noRefs ?? false,
    skipInvalid: options.skipInvalid ?? false,
    refs: /* @__PURE__ */ new Map(),
    refCounter: 0
  }, input);
  return [{
    contents: root === INVALID ? null : root,
    directives: []
  }];
}
var VISIT_BREAK = /* @__PURE__ */ Symbol("visit:break");
var VISIT_SKIP = /* @__PURE__ */ Symbol("visit:skip");
function visitNode(node, visitor, ctx) {
  const control = visitor(node, ctx);
  if (control === VISIT_BREAK) return true;
  if (control === VISIT_SKIP) return false;
  const depth = ctx.depth + 1;
  switch (node.kind) {
    case "sequence":
      for (const item of node.items) if (visitNode(item, visitor, {
        depth,
        parent: node,
        isKey: false
      })) return true;
      break;
    case "mapping":
      for (const { key, value } of node.items) {
        if (visitNode(key, visitor, {
          depth,
          parent: node,
          isKey: true
        })) return true;
        if (visitNode(value, visitor, {
          depth,
          parent: node,
          isKey: false
        })) return true;
      }
  }
  return false;
}
function visit(documents, visitor) {
  for (const doc of documents) if (doc.contents && visitNode(doc.contents, visitor, {
    depth: 0,
    parent: null,
    isKey: false
  })) return;
}
function hasBit(mask, bit) {
  return (mask & 1 << bit) !== 0;
}
var DEFAULT_SCALAR_STYLE_RULES = {
  applyQuoteFlowKeysOption,
  doubleQuoteForInvisibles,
  doubleQuoteWhitespaceOnly,
  applyForceQuotesOption,
  tryLongOrMultilineAsBlock,
  forbidRootBlockScalarWithIndentIndicator,
  quoteInvalidPlain,
  fallbackToDoubleQuoted
};
function _preferredQuotedStyle(layout) {
  if (layout.presenterOptions.quoteStyle === "single" && hasBit(layout.allowedStylesMask, SCALAR_STYLE.SINGLE_QUOTED)) return SCALAR_STYLE.SINGLE_QUOTED;
  return SCALAR_STYLE.DOUBLE_QUOTED;
}
function applyQuoteFlowKeysOption(layout) {
  if (!layout.presenterOptions.quoteFlowKeys) return;
  if (!layout.isKey || !layout.flowOnly || layout.style !== SCALAR_STYLE.PLAIN) return;
  layout.style = SCALAR_STYLE.DOUBLE_QUOTED;
}
function doubleQuoteForInvisibles(layout) {
  if (layout.style === SCALAR_STYLE.PLAIN && /[\t\x7F-\xA0\u2028\u2029\uFEFF\uFFFE\uFFFF]/.test(layout.node.value)) layout.style = SCALAR_STYLE.DOUBLE_QUOTED;
}
function doubleQuoteWhitespaceOnly(layout) {
  if (layout.style === SCALAR_STYLE.PLAIN && /^\s+$/.test(layout.node.value)) layout.style = SCALAR_STYLE.DOUBLE_QUOTED;
}
function applyForceQuotesOption(layout) {
  if (!layout.presenterOptions.forceQuotes) return;
  if (layout.isKey || layout.style !== SCALAR_STYLE.PLAIN) return;
  if (layout.node.tag !== layout.presenterOptions.schema.defaultScalarTag.tagName) return;
  layout.style = layout.node.value.includes("\n") ? SCALAR_STYLE.DOUBLE_QUOTED : _preferredQuotedStyle(layout);
}
function tryLongOrMultilineAsBlock(layout) {
  if (layout.style !== SCALAR_STYLE.PLAIN || layout.isKey) return;
  const value = layout.node.value;
  const multiline = value.indexOf("\n") !== -1;
  if (!hasBit(layout.allowedStylesMask, SCALAR_STYLE.LITERAL_BLOCK)) {
    if (multiline) layout.style = SCALAR_STYLE.DOUBLE_QUOTED;
    return;
  }
  const w = layout.presenterOptions.lineWidth;
  if (w === -1) {
    if (multiline) layout.style = SCALAR_STYLE.LITERAL_BLOCK;
    return;
  }
  const availableWidth = Math.max(Math.min(w, 40), w - layout.shiftOfContent);
  let position = 0;
  let shouldFold = false;
  while (position <= value.length) {
    let lineEnd = value.length;
    const nextLineBreak = value.indexOf("\n", position);
    if (nextLineBreak !== -1) lineEnd = nextLineBreak;
    const line = value.slice(position, lineEnd);
    if (line.length > availableWidth && line[0] !== " " && / [^ \t]/.test(line)) shouldFold = true;
    if (nextLineBreak === -1) break;
    position = nextLineBreak + 1;
  }
  if (shouldFold) layout.style = SCALAR_STYLE.FOLDED_BLOCK;
  else if (multiline) layout.style = SCALAR_STYLE.LITERAL_BLOCK;
}
function forbidRootBlockScalarWithIndentIndicator(layout) {
  if (layout.parent !== null) return;
  if (layout.style !== SCALAR_STYLE.LITERAL_BLOCK && layout.style !== SCALAR_STYLE.FOLDED_BLOCK) return;
  if (/^\n* /.test(layout.node.value)) layout.style = SCALAR_STYLE.DOUBLE_QUOTED;
}
function quoteInvalidPlain(layout) {
  if (layout.style === SCALAR_STYLE.PLAIN && !hasBit(layout.allowedStylesMask, SCALAR_STYLE.PLAIN)) layout.style = _preferredQuotedStyle(layout);
}
function fallbackToDoubleQuoted(layout) {
  if (!hasBit(layout.allowedStylesMask, layout.style)) layout.style = SCALAR_STYLE.DOUBLE_QUOTED;
}
function setBit(mask, bit) {
  return mask | 1 << bit;
}
var SRC_C_PRINTABLE = "[\\x09\\x0A\\x0D\\x20-\\x7E\\x85\\xA0-\\uD7FF\\uE000-\\uFFFD\\u{10000}-\\u{10FFFF}]";
var SRC_B_CHAR = "[\\n\\r]";
var SRC_C_BYTE_ORDER_MARK = "\\uFEFF";
var SRC_S_WHITE = "[ \\t]";
var SRC_NB_CHAR = `(?:(?!(?:${SRC_B_CHAR}|${SRC_C_BYTE_ORDER_MARK}))${SRC_C_PRINTABLE})`;
var SRC_NS_CHAR = `(?:(?!${SRC_S_WHITE})${SRC_NB_CHAR})`;
var SRC_NB_JSON = "[\\x09\\x20-\\uD7FF\\uE000-\\uFFFF\\u{10000}-\\u{10FFFF}]";
var SRC_C_INDICATOR = "[-?:,\\[\\]{}#&*!|>'\"%@`]";
var SRC_C_FLOW_INDICATOR = "[,\\[\\]{}]";
var SRC_NS_PLAIN_SAFE_FLOW_OUT = SRC_NS_CHAR;
var SRC_NS_PLAIN_SAFE_FLOW_IN = `(?:(?!${SRC_C_FLOW_INDICATOR})${SRC_NS_CHAR})`;
var SRC_NS_PLAIN_FIRST_FLOW_OUT = `(?:(?:(?!${SRC_C_INDICATOR})${SRC_NS_CHAR})|[?:-](?=${SRC_NS_PLAIN_SAFE_FLOW_OUT}))`;
var SRC_NS_PLAIN_FIRST_FLOW_IN = `(?:(?:(?!${SRC_C_INDICATOR})${SRC_NS_CHAR})|[?:-](?=${SRC_NS_PLAIN_SAFE_FLOW_IN}))`;
var SRC_NS_PLAIN_CHAR_FLOW_OUT = `(?:(?:(?![:#])${SRC_NS_PLAIN_SAFE_FLOW_OUT})|:(?=${SRC_NS_PLAIN_SAFE_FLOW_OUT}))#*`;
var SRC_NS_PLAIN_CHAR_FLOW_IN = `(?:(?:(?![:#])${SRC_NS_PLAIN_SAFE_FLOW_IN})|:(?=${SRC_NS_PLAIN_SAFE_FLOW_IN}))#*`;
var SRC_NB_NS_PLAIN_IN_LINE_FLOW_OUT = `(?:${SRC_S_WHITE}*${SRC_NS_PLAIN_CHAR_FLOW_OUT})*`;
var SRC_NB_NS_PLAIN_IN_LINE_FLOW_IN = `(?:${SRC_S_WHITE}*${SRC_NS_PLAIN_CHAR_FLOW_IN})*`;
var SRC_NS_PLAIN_ONE_LINE_FLOW_OUT = `${SRC_NS_PLAIN_FIRST_FLOW_OUT}#*${SRC_NB_NS_PLAIN_IN_LINE_FLOW_OUT}`;
var SRC_NS_PLAIN_ONE_LINE_FLOW_IN = `${SRC_NS_PLAIN_FIRST_FLOW_IN}#*${SRC_NB_NS_PLAIN_IN_LINE_FLOW_IN}`;
var SRC_NS_PLAIN_ONE_LINE_BLOCK_KEY = SRC_NS_PLAIN_ONE_LINE_FLOW_OUT;
var SRC_NS_PLAIN_ONE_LINE_FLOW_KEY = SRC_NS_PLAIN_ONE_LINE_FLOW_IN;
var SRC_S_NS_PLAIN_NEXT_LINE_FLOW_OUT = `\\n+${SRC_NS_PLAIN_CHAR_FLOW_OUT}${SRC_NB_NS_PLAIN_IN_LINE_FLOW_OUT}`;
var SRC_S_NS_PLAIN_NEXT_LINE_FLOW_IN = `\\n+${SRC_NS_PLAIN_CHAR_FLOW_IN}${SRC_NB_NS_PLAIN_IN_LINE_FLOW_IN}`;
var SRC_NS_PLAIN_MULTI_LINE_FLOW_OUT = `${SRC_NS_PLAIN_ONE_LINE_FLOW_OUT}(?:${SRC_S_NS_PLAIN_NEXT_LINE_FLOW_OUT})*`;
var SRC_NS_PLAIN_MULTI_LINE_FLOW_IN = `${SRC_NS_PLAIN_ONE_LINE_FLOW_IN}(?:${SRC_S_NS_PLAIN_NEXT_LINE_FLOW_IN})*`;
var NS_PLAIN_FLOW_OUT = new RegExp(`^(?:${SRC_NS_PLAIN_MULTI_LINE_FLOW_OUT})$`, "u");
var NS_PLAIN_FLOW_IN = new RegExp(`^(?:${SRC_NS_PLAIN_MULTI_LINE_FLOW_IN})$`, "u");
var NS_PLAIN_BLOCK_KEY = new RegExp(`^(?:${SRC_NS_PLAIN_ONE_LINE_BLOCK_KEY})$`, "u");
var NS_PLAIN_FLOW_KEY = new RegExp(`^(?:${SRC_NS_PLAIN_ONE_LINE_FLOW_KEY})$`, "u");
var NB_SINGLE_ONE_LINE = new RegExp(`^(?:${SRC_NB_JSON})*$`, "u");
var NB_SINGLE_MULTI_LINE = new RegExp(`^(?:${SRC_NB_JSON}|\\n)*$`, "u");
var BLOCK_SCALAR_CONTENT = new RegExp(`^(?:${SRC_NB_CHAR}|\\n)*$`, "u");
var C_FORBIDDEN_FIRST_LINE = /^(?:---|\.\.\.)(?=$|[ \t\n\r])/;
var C_FORBIDDEN_CONTENT = /^(?:---|\.\.\.)(?=$|[ \t\n\r])/m;
function canUsePlain(layout) {
  const str = layout.node.value;
  if (str !== "") {
    if (!(layout.isKey ? layout.flowOnly ? NS_PLAIN_FLOW_KEY : NS_PLAIN_BLOCK_KEY : layout.flowOnly ? NS_PLAIN_FLOW_IN : NS_PLAIN_FLOW_OUT).test(str)) return false;
    if (layout.shiftOfFirstLine === 0 && C_FORBIDDEN_FIRST_LINE.test(str)) return false;
    if (layout.shiftOfContent === 0) {
      const firstLineBreak = str.indexOf("\n");
      if (firstLineBreak !== -1) {
        const content = str.slice(firstLineBreak + 1);
        if (C_FORBIDDEN_CONTENT.test(content)) return false;
      }
    }
  }
  const resolvedTag = layout.presenterOptions.schema.checkImplicitScalarTag(str).tagName;
  if (!layout.node.tagged && resolvedTag !== layout.node.tag) return false;
  if (!layout.node.tagged && str === "=" && resolvedTag === layout.presenterOptions.schema.defaultScalarTag.tagName) return false;
  return true;
}
function canUseSingleQuoted(layout) {
  const str = layout.node.value;
  if (!(layout.isKey ? NB_SINGLE_ONE_LINE : NB_SINGLE_MULTI_LINE).test(str)) return false;
  if (/[ \t]\n|\n[ \t]/.test(str)) return false;
  if (!layout.isKey && layout.shiftOfContent === 0) {
    const firstLineBreak = str.indexOf("\n");
    if (firstLineBreak !== -1 && C_FORBIDDEN_CONTENT.test(str.slice(firstLineBreak + 1))) return false;
  }
  return true;
}
function canUseBlock(layout) {
  if (layout.flowOnly || !BLOCK_SCALAR_CONTENT.test(layout.node.value)) return false;
  const contentIndent = layout.shiftOfContent - layout.shiftOfParent;
  if (contentIndent < 1) return false;
  if (contentIndent > 9 && /^\n* /.test(layout.node.value)) return false;
  if (layout.shiftOfContent === 0 && C_FORBIDDEN_CONTENT.test(layout.node.value)) return false;
  return true;
}
function detectAllowedStyles(layout) {
  let mask = setBit(0, SCALAR_STYLE.DOUBLE_QUOTED);
  if (canUsePlain(layout)) mask = setBit(mask, SCALAR_STYLE.PLAIN);
  if (canUseSingleQuoted(layout)) mask = setBit(mask, SCALAR_STYLE.SINGLE_QUOTED);
  if (canUseBlock(layout)) mask = setBit(setBit(mask, SCALAR_STYLE.LITERAL_BLOCK), SCALAR_STYLE.FOLDED_BLOCK);
  layout.allowedStylesMask = mask;
}
function renderScalar(layout) {
  switch (layout.style) {
    case SCALAR_STYLE.PLAIN:
      return renderPlain(layout);
    case SCALAR_STYLE.SINGLE_QUOTED:
      return renderSingleQuoted(layout);
    case SCALAR_STYLE.LITERAL_BLOCK:
      return renderLiteralBlock(layout);
    case SCALAR_STYLE.FOLDED_BLOCK:
      return renderFoldedBlock(layout);
    case SCALAR_STYLE.DOUBLE_QUOTED:
      return renderDoubleQuoted(layout);
  }
}
function renderPlain(layout) {
  return encodeFlowBreaks(layout.node.value, layout.shiftOfContent);
}
function renderSingleQuoted(layout) {
  return `'${encodeFlowBreaks(layout.node.value, layout.shiftOfContent).replace(/'/g, "''")}'`;
}
function renderLiteralBlock(layout) {
  const value = layout.node.value;
  return "|" + blockHeader(value, layout.shiftOfParent, layout.shiftOfContent) + dropEndingNewline(indentString(value, layout.shiftOfContent));
}
function renderFoldedBlock(layout) {
  const value = layout.node.value;
  const w = layout.presenterOptions.lineWidth;
  let availableWidth = Infinity;
  if (w !== -1) availableWidth = Math.max(Math.min(w, 40), w - layout.shiftOfContent);
  return ">" + blockHeader(value, layout.shiftOfParent, layout.shiftOfContent) + dropEndingNewline(indentString(foldBlockScalar(value, availableWidth), layout.shiftOfContent));
}
function renderDoubleQuoted(layout) {
  return `"${escapeString(layout.node.value)}"`;
}
function encodeFlowBreaks(string, shiftOfContent) {
  let nextLF = string.indexOf("\n");
  if (nextLF === -1) return string;
  const pad = " ".repeat(shiftOfContent);
  let result = string.slice(0, nextLF);
  const lineRe = /(\n+)([^\n]*)/g;
  lineRe.lastIndex = nextLF;
  let match;
  while (match = lineRe.exec(string)) {
    const breaks = match[1].length;
    const line = match[2];
    result += "\n".repeat(breaks + 1) + pad + line;
  }
  return result;
}
function indentString(string, spaces) {
  const indent = " ".repeat(spaces);
  let position = 0;
  let result = "";
  const length = string.length;
  while (position < length) {
    let line;
    const next = string.indexOf("\n", position);
    if (next === -1) {
      line = string.slice(position);
      position = length;
    } else {
      line = string.slice(position, next + 1);
      position = next + 1;
    }
    if (line.length && line !== "\n") result += indent;
    result += line;
  }
  return result;
}
function needIndentIndicator(string) {
  return /^\n* /.test(string);
}
function blockHeader(string, shiftOfParent, shiftOfContent) {
  const indentIndicator = needIndentIndicator(string) ? String(shiftOfContent - shiftOfParent) : "";
  const clip = string[string.length - 1] === "\n";
  return `${indentIndicator}${clip && (string[string.length - 2] === "\n" || string === "\n") ? "+" : clip ? "" : "-"}
`;
}
function dropEndingNewline(string) {
  return string[string.length - 1] === "\n" ? string.slice(0, -1) : string;
}
function isMoreIndented(char) {
  return char === " " || char === "	";
}
function foldLine(line, width) {
  if (line === "" || isMoreIndented(line[0])) return line;
  const breakRe = / [^ \t]/g;
  let match;
  let start = 0;
  let end;
  let curr = 0;
  let next = 0;
  let result = "";
  while (match = breakRe.exec(line)) {
    next = match.index;
    if (next - start > width) {
      end = curr > start ? curr : next;
      result += `
${line.slice(start, end)}`;
      start = end + 1;
    }
    curr = next;
  }
  result += "\n";
  if (line.length - start > width && curr > start) result += `${line.slice(start, curr)}
${line.slice(curr + 1)}`;
  else result += line.slice(start);
  return result.slice(1);
}
function foldBlockScalar(string, width) {
  const lineRe = /(\n+)([^\n]*)/g;
  let nextLF = string.indexOf("\n");
  if (nextLF === -1) nextLF = string.length;
  lineRe.lastIndex = nextLF;
  let result = foldLine(string.slice(0, nextLF), width);
  let prevMoreIndented = string[0] === "\n" || isMoreIndented(string[0]);
  let moreIndented;
  let match;
  while (match = lineRe.exec(string)) {
    const prefix = match[1];
    const line = match[2];
    moreIndented = line !== "" && isMoreIndented(line[0]);
    result += prefix + (!prevMoreIndented && !moreIndented && line !== "" ? "\n" : "") + foldLine(line, width);
    prevMoreIndented = moreIndented;
  }
  return result;
}
var CHARACTERS_TO_ESCAPE = /["\\\x00-\x1F\x7F-\xA0\u2028\u2029\uD800-\uDFFF\uFEFF\uFFFE\uFFFF]/gu;
function escapeCharacter(character) {
  switch (character) {
    case "\0":
      return "\\0";
    case "\x07":
      return "\\a";
    case "\b":
      return "\\b";
    case "	":
      return "\\t";
    case "\n":
      return "\\n";
    case "\v":
      return "\\v";
    case "\f":
      return "\\f";
    case "\r":
      return "\\r";
    case "\x1B":
      return "\\e";
    case '"':
      return '\\"';
    case "\\":
      return "\\\\";
    case "\x85":
      return "\\N";
    case "\xA0":
      return "\\_";
    case "\u2028":
      return "\\L";
    case "\u2029":
      return "\\P";
  }
  const code = character.charCodeAt(0);
  const hex = code.toString(16).toUpperCase();
  if (code <= 255) return `\\x${"0".repeat(2 - hex.length)}${hex}`;
  return `\\u${"0".repeat(4 - hex.length)}${hex}`;
}
function escapeString(string) {
  return string.replace(CHARACTERS_TO_ESCAPE, escapeCharacter);
}
var CHAR_LINE_FEED = 10;
var DEFAULT_PRESENTER_OPTIONS = {
  indent: 2,
  seqNoIndent: false,
  seqInlineFirst: true,
  lineWidth: 80,
  flowBracketPadding: false,
  flowSkipCommaSpace: false,
  flowSkipColonSpace: false,
  quoteFlowKeys: false,
  quoteStyle: "single",
  forceQuotes: false,
  scalarStyleRules: Object.keys(DEFAULT_SCALAR_STYLE_RULES).map((name) => Reflect.get(DEFAULT_SCALAR_STYLE_RULES, name)),
  tagBeforeAnchor: false
};
function nodeTagShort(node) {
  return node.tagged ? node.tag : tagNameShort(node.tag);
}
function createPresenterState(options) {
  const opts = {
    ...DEFAULT_PRESENTER_OPTIONS,
    ...options
  };
  if (opts.flowSkipColonSpace) opts.quoteFlowKeys = true;
  return {
    ...opts,
    defaultScalarTagName: opts.schema.defaultScalarTag.tagName,
    openEnded: false
  };
}
function generateNextLine(state, level) {
  return `
${" ".repeat(state.indent * level)}`;
}
function scalarLayout(state, node, parent, level, isKey, flowOnly) {
  return {
    node,
    parent,
    level,
    isKey,
    flowOnly,
    shiftOfParent: level === 0 ? -1 : state.indent * (level - 1),
    shiftOfContent: state.indent * Math.max(1, level),
    shiftOfFirstLine: isKey && !flowOnly ? state.indent * (level - 1) : level === 0 ? 0 : state.indent * level,
    presenterOptions: state,
    allowedStylesMask: 0,
    style: node.style
  };
}
function writeFlowSequence(state, level, node) {
  let result = "";
  for (let index = 0, length = node.items.length; index < length; index += 1) {
    const item = writeNode(state, level, node.items[index], node, {}).text;
    if (index > 0) result += `,${!state.flowSkipCommaSpace ? " " : ""}`;
    result += item;
  }
  const pad = state.flowBracketPadding && node.items.length > 0 ? " " : "";
  return `[${pad}${result}${pad}]`;
}
function writeBlockSequence(state, level, node, compact) {
  let result = "";
  for (let index = 0, length = node.items.length; index < length; index += 1) {
    const item = writeNode(state, level + 1, node.items[index], node, {
      block: true,
      compact: state.seqInlineFirst,
      isblockseq: true
    }).text;
    if (!compact || result !== "") result += generateNextLine(state, level);
    if (item === "" || CHAR_LINE_FEED === item.charCodeAt(0)) result += "-";
    else result += "- ";
    result += item;
  }
  return result;
}
function writeFlowMapping(state, level, node) {
  let result = "";
  for (const { key, value } of node.items) {
    let pairBuffer = "";
    if (result !== "") pairBuffer += `,${!state.flowSkipCommaSpace ? " " : ""}`;
    const keyRender = writeNode(state, level, key, node, { iskey: true });
    const keyText = keyRender.text;
    const valueText = writeNode(state, level, value, node, {}).text;
    const sep = state.flowSkipColonSpace || valueText === "" ? "" : " ";
    const keyIsBareProps = key.kind === "scalar" && keyRender.noBody && (key.tagged || key.anchor !== void 0);
    const keyColonSep = key.kind === "alias" || keyIsBareProps ? " " : "";
    pairBuffer += `${keyText}${keyColonSep}:${sep}${valueText}`;
    result += pairBuffer;
  }
  const pad = state.flowBracketPadding && result !== "" ? " " : "";
  return `{${pad}${result}${pad}}`;
}
function writeBlockMapping(state, level, node, compact) {
  let result = "";
  for (let index = 0, length = node.items.length; index < length; index += 1) {
    let pairBuffer = "";
    if (!compact || result !== "") pairBuffer += generateNextLine(state, level);
    const { key, value } = node.items[index];
    const keyIsBlock = (key.kind === "mapping" || key.kind === "sequence") && key.style === COLLECTION_STYLE.BLOCK && key.items.length !== 0 || key.kind === "scalar" && (key.style === SCALAR_STYLE.LITERAL_BLOCK || key.style === SCALAR_STYLE.FOLDED_BLOCK);
    const keyRender = keyIsBlock ? writeNode(state, level + 1, key, node, {
      block: true,
      compact: true,
      isblockseq: !cannotBeCompact(state, key, level + 1)
    }) : writeNode(state, level + 1, key, node, {
      block: true,
      compact: true,
      iskey: true
    });
    const keyText = keyRender.text;
    const keyHasLineBreak = key.kind === "scalar" && key.value.indexOf("\n") !== -1;
    const keyIsTooLong = keyText.length > 1024 && /^[\s\S]{1025}/u.test(keyText);
    const explicitPair = keyIsBlock || keyHasLineBreak || keyIsTooLong;
    if (explicitPair) {
      if (keyText && CHAR_LINE_FEED === keyText.charCodeAt(0)) pairBuffer += "?";
      else pairBuffer += "? ";
    }
    pairBuffer += keyText;
    if (explicitPair) pairBuffer += generateNextLine(state, level);
    const valueText = writeNode(state, level + 1, value, node, {
      block: true,
      compact: explicitPair,
      isblockseq: explicitPair && !cannotBeCompact(state, value, level + 1)
    }).text;
    const keyIsBareProps = key.kind === "scalar" && keyRender.noBody && (key.tagged || key.anchor !== void 0);
    const keyColonSep = !explicitPair && (key.kind === "alias" || keyIsBareProps) ? " " : "";
    if (valueText === "" || CHAR_LINE_FEED === valueText.charCodeAt(0)) pairBuffer += `${keyColonSep}:`;
    else pairBuffer += `${keyColonSep}: `;
    pairBuffer += valueText;
    result += pairBuffer;
  }
  return result;
}
function cannotBeCompact(state, node, level) {
  if (node.kind === "alias") return true;
  return node.tagged || node.anchor !== void 0 || state.indent < 2 && level > 0;
}
function writeNode(state, level, node, parent, ctx) {
  if (node.kind === "alias") {
    state.openEnded = false;
    return {
      text: `*${node.anchor}`,
      noBody: false
    };
  }
  const { block = false, iskey = false, isblockseq = false } = ctx;
  let compact = ctx.compact ?? false;
  const hasAnchor = node.anchor !== void 0;
  if (cannotBeCompact(state, node, level)) compact = false;
  let body;
  let shouldPrintTag = node.tagged;
  const useBlockCollection = block && (node.kind === "mapping" || node.kind === "sequence") && node.style === COLLECTION_STYLE.BLOCK && node.items.length !== 0;
  if (node.kind === "mapping") {
    if (useBlockCollection) body = writeBlockMapping(state, level, node, compact);
    else body = writeFlowMapping(state, level, node);
  } else if (node.kind === "sequence") {
    if (useBlockCollection) {
      if (state.seqNoIndent && !isblockseq && level > 0) body = writeBlockSequence(state, level - 1, node, compact);
      else body = writeBlockSequence(state, level, node, compact);
    } else body = writeFlowSequence(state, level, node);
  } else {
    const layout = scalarLayout(state, node, parent, level, iskey, !block);
    detectAllowedStyles(layout);
    for (const rule of state.scalarStyleRules) rule(layout);
    body = renderScalar(layout);
    state.openEnded = (layout.style === SCALAR_STYLE.LITERAL_BLOCK || layout.style === SCALAR_STYLE.FOLDED_BLOCK) && (node.value === "\n" || node.value.endsWith("\n\n"));
    shouldPrintTag = node.tagged || body === "" && layout.flowOnly && parent?.kind === "sequence" && !hasAnchor || layout.style !== SCALAR_STYLE.PLAIN && node.tag !== state.defaultScalarTagName;
  }
  if ((node.kind === "mapping" || node.kind === "sequence") && !useBlockCollection) state.openEnded = false;
  if (useBlockCollection && compact && level > 0 && state.indent > 2) body = `${" ".repeat(state.indent - 2)}${body}`;
  const noBody = body === "";
  let text = body;
  if (shouldPrintTag || hasAnchor) {
    const props = [];
    const tag = shouldPrintTag ? nodeTagShort(node) : null;
    const anchor = hasAnchor ? `&${node.anchor}` : null;
    if (state.tagBeforeAnchor) {
      if (tag !== null) props.push(tag);
      if (anchor !== null) props.push(anchor);
    } else {
      if (anchor !== null) props.push(anchor);
      if (tag !== null) props.push(tag);
    }
    const sep = body === "" || body.charCodeAt(0) === CHAR_LINE_FEED ? "" : " ";
    text = `${props.join(" ")}${sep}${body}`;
  }
  return {
    text,
    noBody
  };
}
function rootStartsOwnLine(node) {
  return (node.kind === "sequence" || node.kind === "mapping") && node.style === COLLECTION_STYLE.BLOCK && node.items.length !== 0 && !node.tagged && node.anchor === void 0;
}
function writeDocumentDirectives(doc) {
  let result = "";
  for (const directive of doc.directives) {
    if (directive.kind === "yaml") {
      result += `%YAML ${directive.version}
`;
      continue;
    }
    const { handle, prefix } = directive;
    result += `%TAG ${handle} ${prefix}
`;
  }
  return result;
}
function present(documents, options) {
  const state = createPresenterState(options);
  let result = "";
  let previousEnded = false;
  for (let index = 0; index < documents.length; index += 1) {
    const doc = documents[index];
    state.openEnded = false;
    const directives = writeDocumentDirectives(doc);
    const hasDirectives = directives !== "";
    const marker = doc.explicitStart || hasDirectives || index > 0 && !previousEnded;
    result += directives;
    if (doc.contents === null) {
      if (marker) result += "---\n";
    } else if (marker) {
      const body = writeNode(state, 0, doc.contents, null, {
        block: true,
        compact: true
      }).text;
      const sep = body === "" ? "" : hasDirectives || rootStartsOwnLine(doc.contents) ? "\n" : " ";
      result += `---${sep}${body}
`;
    } else result += writeNode(state, 0, doc.contents, null, {
      block: true,
      compact: true
    }).text + "\n";
    previousEnded = doc.explicitEnd || state.openEnded;
    if (previousEnded) result += "...\n";
  }
  return result;
}
var DEFAULT_DUMP_OPTIONS = {
  ...DEFAULT_PRESENTER_OPTIONS,
  schema: DUMP_SCHEMA,
  skipInvalid: false,
  noRefs: false,
  flowLevel: -1,
  sortKeys: false,
  transform: () => {
  }
};
function defaultCompareFn(a, b) {
  const x = String(a);
  const y = String(b);
  if (x < y) return -1;
  if (x > y) return 1;
  return 0;
}
function sortMappingKeys(documents, compareFn) {
  for (const doc of documents) {
    let placeAnchors = function(node) {
      if (node.anchor !== void 0) {
        const target = anchors.get(node.anchor);
        if (!target) return {
          kind: "alias",
          anchor: node.anchor
        };
        anchors.delete(node.anchor);
        node = target;
      }
      if (node.kind === "sequence") for (let i = 0; i < node.items.length; i++) node.items[i] = placeAnchors(node.items[i]);
      else if (node.kind === "mapping") for (const item of node.items) {
        item.key = placeAnchors(item.key);
        item.value = placeAnchors(item.value);
      }
      return node;
    };
    const anchors = /* @__PURE__ */ new Map();
    visit([doc], (node) => {
      if (node.kind !== "alias" && node.anchor !== void 0) anchors.set(node.anchor, node);
      if (node.kind !== "mapping") return;
      node.items.sort((a, b) => compareFn(a.key.kind === "scalar" ? a.key.value : "", b.key.kind === "scalar" ? b.key.value : ""));
    });
    if (anchors.size === 0) continue;
    if (doc.contents) doc.contents = placeAnchors(doc.contents);
  }
}
function dump(input, options = {}) {
  const opts = {
    ...DEFAULT_DUMP_OPTIONS,
    ...options
  };
  const documents = jsToAst(input, opts.schema, {
    noRefs: opts.noRefs,
    skipInvalid: opts.skipInvalid
  });
  if (opts.sortKeys) sortMappingKeys(documents, opts.sortKeys === true ? defaultCompareFn : opts.sortKeys);
  if (opts.flowLevel >= 0) visit(documents, (node, ctx) => {
    if (ctx.depth < opts.flowLevel) return;
    if (node.kind === "sequence" || node.kind === "mapping") node.style = COLLECTION_STYLE.FLOW;
    return VISIT_SKIP;
  });
  opts.transform(documents);
  return present(documents, {
    ...pick(opts, Object.keys(DEFAULT_PRESENTER_OPTIONS)),
    schema: opts.schema
  });
}
var EVENT_DOCUMENT = EVENT_ID.DOCUMENT;
var EVENT_SEQUENCE = EVENT_ID.SEQUENCE;
var EVENT_MAPPING = EVENT_ID.MAPPING;
var EVENT_SCALAR = EVENT_ID.SCALAR;
var EVENT_ALIAS = EVENT_ID.ALIAS;
var EVENT_POP = EVENT_ID.POP;
var SCALAR_STYLE_PLAIN = SCALAR_STYLE.PLAIN;
var SCALAR_STYLE_SINGLE_QUOTED = SCALAR_STYLE.SINGLE_QUOTED;
var SCALAR_STYLE_DOUBLE_QUOTED = SCALAR_STYLE.DOUBLE_QUOTED;
var SCALAR_STYLE_LITERAL_BLOCK = SCALAR_STYLE.LITERAL_BLOCK;
var SCALAR_STYLE_FOLDED_BLOCK = SCALAR_STYLE.FOLDED_BLOCK;
var COLLECTION_STYLE_BLOCK = COLLECTION_STYLE.BLOCK;
var COLLECTION_STYLE_FLOW = COLLECTION_STYLE.FLOW;
var CHOMPING_CLIP = CHOMPING_MODE.CLIP;
var CHOMPING_STRIP = CHOMPING_MODE.STRIP;
var CHOMPING_KEEP = CHOMPING_MODE.KEEP;

// src/skeleton_clash.json
var skeleton_clash_default = {
  dns: {
    enable: true,
    ipv6: true,
    "use-hosts": true,
    "cache-algorithm": "arc",
    "prefer-h3": false,
    "use-system-hosts": true,
    "enhanced-mode": "fake-ip",
    "fake-ip-range": "198.18.0.1/15",
    "fake-ip-range6": "2001:2::1/48",
    "fake-ip-disable-mapping": false,
    "fake-ip-filter": [
      "rule-set:private",
      "rule-set:fakeip_filter",
      "rule-set:geolocation-cn",
      "rule-set:googlefcm"
    ],
    "default-nameserver": [
      "https://223.5.5.5/dns-query#DIRECT",
      "https://1.12.12.12/dns-query#DIRECT",
      "https://[2400:3200::1]/dns-query#DIRECT",
      "https://[2402:4e00::]/dns-query#DIRECT"
    ],
    "proxy-server-nameserver": [
      "https://223.5.5.5/dns-query#DIRECT",
      "https://doh.pub/dns-query#DIRECT",
      "https://[2400:3200::1]/dns-query#DIRECT",
      "https://[2402:4e00::]/dns-query#DIRECT"
    ],
    nameserver: [
      "https://cloudflare-dns.com/dns-query#\u9ED8\u8BA4\u4EE3\u7406",
      "https://dns.google/dns-query#\u9ED8\u8BA4\u4EE3\u7406",
      "https://[2606:4700:4700::1111]/dns-query#\u9ED8\u8BA4\u4EE3\u7406",
      "https://[2001:4860:4860::8888]/dns-query#\u9ED8\u8BA4\u4EE3\u7406"
    ],
    "nameserver-policy": {
      "rule-set:cn": [
        "https://223.5.5.5/dns-query#DIRECT",
        "https://1.12.12.12/dns-query#DIRECT",
        "https://[2400:3200::1]/dns-query#DIRECT",
        "https://[2402:4e00::]/dns-query#DIRECT"
      ]
    },
    "direct-nameserver": [
      "https://223.5.5.5/dns-query#DIRECT",
      "https://1.12.12.12/dns-query#DIRECT",
      "https://[2400:3200::1]/dns-query#DIRECT",
      "https://[2402:4e00::]/dns-query#DIRECT"
    ],
    "fake-ip-filter-mode": "blacklist",
    "respect-rules": false
  },
  hosts: {
    "dns.alidns.com": [
      "223.5.5.5",
      "223.6.6.6",
      "2400:3200::1",
      "2400:3200:baba::1"
    ],
    "doh.pub": [
      "1.12.12.12",
      "120.53.53.53",
      "2402:4e00::",
      "2402:4e00:1::"
    ],
    "dns.google": [
      "8.8.8.8",
      "8.8.4.4",
      "2001:4860:4860::8888",
      "2001:4860:4860::8844"
    ],
    "cloudflare-dns.com": [
      "1.1.1.1",
      "1.0.0.1",
      "2606:4700:4700::1111",
      "2606:4700:4700::1001"
    ],
    "services.googleapis.cn": "services.googleapis.com",
    "+.mcdn.bilivideo.com": [
      "0.0.0.0"
    ],
    "+.mcdn.bilivideo.cn": [
      "0.0.0.0"
    ],
    "+.edge.mountaintoys.cn": [
      "0.0.0.0"
    ],
    "+.h2.smtcdns.net": [
      "0.0.0.0"
    ]
  },
  "mixed-port": 7890,
  "allow-lan": false,
  "bind-address": "127.0.0.1",
  ipv6: true,
  mode: "rule",
  "log-level": "info",
  "unified-delay": true,
  "tcp-concurrent": true,
  "keep-alive-interval": 15,
  "keep-alive-idle": 15,
  "disable-keep-alive": false,
  "find-process-mode": "strict",
  "etag-support": true,
  "external-controller": "127.0.0.1:9090",
  "geodata-mode": false,
  "geodata-loader": "memconservative",
  "geosite-matcher": "succinct",
  "geo-auto-update": true,
  "geo-update-interval": 168,
  "geox-url": {
    geoip: "__PUBLIC_ORIGIN__/rules/clash/geoip.dat",
    geosite: "__PUBLIC_ORIGIN__/rules/clash/geosite.dat",
    mmdb: "__PUBLIC_ORIGIN__/rules/clash/geoip.metadb",
    asn: "__PUBLIC_ORIGIN__/rules/clash/GeoLite2-ASN.mmdb"
  },
  profile: {
    "store-selected": true,
    "store-fake-ip": true
  },
  ntp: {
    enable: false,
    "write-to-system": false,
    server: "ntp.aliyun.com",
    port: 123,
    interval: 30
  },
  experimental: {
    "quic-go-disable-gso": false,
    "quic-go-disable-ecn": false
  },
  "external-controller-cors": {
    "allow-origins": [
      "http://127.0.0.1:9090",
      "https://127.0.0.1:9090",
      "http://localhost:9090",
      "https://localhost:9090"
    ],
    "allow-private-network": false
  },
  sniffer: {
    enable: true,
    "force-dns-mapping": true,
    "parse-pure-ip": true,
    "override-destination": false,
    sniff: {
      HTTP: {
        ports: [
          "80",
          "8080-8880"
        ],
        "override-destination": true
      },
      TLS: {
        ports: [
          "443",
          "8443"
        ]
      },
      QUIC: {
        ports: [
          "443",
          "8443"
        ]
      }
    },
    "force-domain": [
      "+.google.com",
      "+.youtube.com",
      "+.telegram.org",
      "+.openai.com",
      "+.anthropic.com",
      "+.claude.ai",
      "+.claude.com",
      "+.claude.dev",
      "+.claudeusercontent.com",
      "+.twitter.com",
      "+.x.com",
      "+.googlevideo.com",
      "+.ytimg.com",
      "+.chatgpt.com"
    ],
    "skip-dst-address": [
      "91.105.192.0/23",
      "91.108.4.0/22",
      "91.108.8.0/21",
      "91.108.16.0/21",
      "91.108.56.0/22",
      "95.161.64.0/20",
      "149.154.160.0/20",
      "185.76.151.0/24",
      "2001:b28:f23d::/48",
      "2001:b28:f23f::/48",
      "2001:67c:4e8::/48"
    ],
    "skip-domain": [
      "geosite:cn",
      "geosite:geolocation-cn",
      "geosite:category-ads-all",
      "geosite:category-games-cn",
      "+.gstatic.com",
      "+.msftconnecttest.com",
      "+.msftncsi.com",
      "+.captive.apple.com",
      "+.router.asus.com",
      "+.tplogin.cn",
      "+.hiwifi.com",
      "+.phicomm.me",
      "+.local",
      "+.lan",
      "+.home.arpa",
      "+.unionpay.com",
      "+.95516.com",
      "+.alipay.com",
      "+.alipayobjects.com",
      "+.tenpay.com",
      "+.wechatpay.cn",
      "+.abchina.com",
      "+.abchina.com.cn",
      "+.icbc.com.cn",
      "+.ccb.com",
      "+.boc.cn",
      "+.bankofchina.com",
      "+.cmbchina.com",
      "+.bankcomm.com",
      "+.psbc.com",
      "+.spdb.com.cn",
      "+.cib.com.cn",
      "+.cmbc.com.cn",
      "+.pingan.com",
      "+.cgbchina.com.cn",
      "+.hxb.com.cn",
      "+.cebbank.com",
      "+.citicbank.com",
      "+.ecitic.com",
      "+.gfbazc.com",
      "+.fzuol.com",
      "+.netsunion.org.cn",
      "+.tongdun.net",
      "+.ishumei.com",
      "+.geetest.com",
      "+.trustdevice.net",
      "+.rongcloud.cn",
      "+.rongcloud.com",
      "+.umeng.com",
      "+.umengcloud.com",
      "+.tongduncdn.com",
      "+.dingxiangyun.com",
      "+.dingxiangyun.cn",
      "+.rong360.com",
      "+.99bill.com",
      "+.chinapay.com",
      "+.yeepay.com",
      "+.jdpay.com",
      "+.unionpaysecure.com",
      "+.pingan.com.cn",
      "+.aegis.qq.com",
      "+.riskradar.net",
      "+.cpic.com.cn",
      "+.zhongan.com",
      "+.eastmoney.com",
      "+.htsc.com.cn",
      "+.gtja.com",
      "+.jpush.cn",
      "+.jpush.io",
      "+.jiguang.cn",
      "+.weixin.qq.com",
      "+.wx.qq.com",
      "+.servicewechat.com",
      "+.12306.cn",
      "+.railway12306.cn",
      "+.chinatax.gov.cn",
      "+.fuwu.nhsa.gov.cn",
      "+.gjzwfw.gov.cn",
      "+.xiaojukeji.com",
      "+.didichuxing.com",
      "+.work.weixin.qq.com",
      "+.meeting.tencent.com",
      "+.taobao.com",
      "+.jd.com",
      "+.pinduoduo.com",
      "+.meituan.com",
      "+.dianping.com",
      "+.ele.me",
      "+.amap.com",
      "+.baidu.com",
      "+.xiaohongshu.com",
      "+.kuaishou.com",
      "+.163.com",
      "+.weibo.com",
      "+.zhihu.com",
      "+.ctrip.com",
      "+.qunar.com",
      "+.sf-express.com",
      "+.dingtalk.com",
      "+.feishu.cn",
      "+.xuexi.cn",
      "+.chsi.com.cn"
    ]
  },
  tun: {
    enable: true,
    stack: "mips",
    "congestion-controller": "bbr",
    "auto-route": true,
    "strict-route": true,
    "auto-redirect": true,
    "auto-detect-interface": true,
    "dns-hijack": [
      "0.0.0.0:53",
      "[::]:53"
    ],
    "udp-timeout": 300,
    "route-exclude-address": [
      "127.0.0.0/8",
      "::1/128"
    ]
  },
  proxies: [
    "@NODES@",
    {
      name: "\u{1F1E8}\u{1F1F3} \u76F4\u8FDE | \u53CC\u6808",
      type: "direct"
    },
    {
      name: "\u{1F1E8}\u{1F1F3} \u76F4\u8FDE | IPv4\u4F18\u5148",
      type: "direct",
      "ip-version": "ipv4-prefer"
    },
    {
      name: "\u{1F1E8}\u{1F1F3} \u76F4\u8FDE | IPv6\u4F18\u5148",
      type: "direct",
      "ip-version": "ipv6-prefer"
    },
    {
      name: "\u{1F1E8}\u{1F1F3} \u76F4\u8FDE | \u4EC5IPv4",
      type: "direct",
      "ip-version": "ipv4"
    },
    {
      name: "\u{1F1E8}\u{1F1F3} \u76F4\u8FDE | \u4EC5IPv6",
      type: "direct",
      "ip-version": "ipv6"
    }
  ],
  "proxy-groups": [
    {
      name: "\u94FE\u5F0F\u843D\u5730",
      type: "select",
      "empty-fallback": "REJECT",
      proxies: [
        "\u94FE\u5F0F\u843D\u5730-\u81EA\u52A8\u9009\u62E9",
        "@EXITS@"
      ],
      icon: "__PUBLIC_ORIGIN__/rules/icons/Server.svg"
    },
    {
      name: "\u94FE\u5F0F\u843D\u5730-\u81EA\u52A8\u9009\u62E9",
      type: "url-test",
      url: "https://www.gstatic.com/generate_204",
      interval: 180,
      tolerance: 200,
      lazy: false,
      timeout: 5e3,
      "max-failed-times": 3,
      "empty-fallback": "REJECT",
      hidden: true,
      proxies: [
        "@EXITS@"
      ],
      icon: "__PUBLIC_ORIGIN__/rules/icons/Auto.svg"
    },
    {
      name: "\u94FE\u5F0F\u5165\u53E3",
      type: "select",
      "empty-fallback": "REJECT",
      proxies: [
        "\u94FE\u5F0F\u5165\u53E3-\u81EA\u52A8\u9009\u62E9",
        "@ENTRIES@"
      ],
      icon: "__PUBLIC_ORIGIN__/rules/icons/Airport.svg"
    },
    {
      name: "\u94FE\u5F0F\u5165\u53E3-\u81EA\u52A8\u9009\u62E9",
      type: "url-test",
      url: "https://www.gstatic.com/generate_204",
      interval: 180,
      tolerance: 200,
      lazy: false,
      timeout: 5e3,
      "max-failed-times": 3,
      "empty-fallback": "REJECT",
      hidden: true,
      proxies: [
        "@ENTRIES@"
      ],
      icon: "__PUBLIC_ORIGIN__/rules/icons/Auto.svg"
    },
    {
      interval: 600,
      timeout: 3e3,
      url: "https://www.apple.com/library/test/success.html",
      lazy: true,
      "max-failed-times": 3,
      "empty-fallback": "REJECT",
      type: "select",
      name: "GLOBAL",
      proxies: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "FCM",
        "YouTube",
        "Google",
        "Claude",
        "AI",
        "GitHub",
        "Microsoft",
        "Apple",
        "Telegram",
        "Steam",
        "TikTok",
        "Twitter",
        "Meta",
        "Line",
        "Netflix",
        "Emby",
        "PikPak",
        "Spotify",
        "Crypto",
        "EHentai",
        "\u8FDC\u63A7\u5DE5\u5177",
        "AdBlock",
        "\u6F0F\u7F51\u4E4B\u9C7C",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      icon: "__PUBLIC_ORIGIN__/rules/icons/Global.svg"
    },
    {
      interval: 600,
      timeout: 3e3,
      url: "https://www.apple.com/library/test/success.html",
      lazy: true,
      "max-failed-times": 3,
      "empty-fallback": "REJECT",
      type: "select",
      name: "\u9ED8\u8BA4\u4EE3\u7406",
      proxies: [
        "\u94FE\u5F0F\u843D\u5730",
        "\u81EA\u52A8\u9009\u62E9"
      ],
      icon: "__PUBLIC_ORIGIN__/rules/icons/Proxy.svg"
    },
    {
      interval: 600,
      timeout: 3e3,
      url: "https://www.apple.com/library/test/success.html",
      lazy: true,
      "max-failed-times": 3,
      "empty-fallback": "REJECT",
      type: "url-test",
      tolerance: 200,
      "exclude-type": "DIRECT",
      hidden: true,
      name: "\u81EA\u52A8\u9009\u62E9",
      proxies: [
        "@POOL@"
      ],
      icon: "__PUBLIC_ORIGIN__/rules/icons/Auto.svg"
    },
    {
      interval: 600,
      timeout: 3e3,
      url: "https://www.apple.com/library/test/success.html",
      lazy: true,
      "max-failed-times": 3,
      "empty-fallback": "REJECT",
      type: "select",
      name: "FCM",
      proxies: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      icon: "__PUBLIC_ORIGIN__/rules/icons/Fcm.svg"
    },
    {
      interval: 600,
      timeout: 3e3,
      url: "https://www.apple.com/library/test/success.html",
      lazy: true,
      "max-failed-times": 3,
      "empty-fallback": "REJECT",
      type: "select",
      name: "YouTube",
      proxies: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      icon: "__PUBLIC_ORIGIN__/rules/icons/YouTube.svg"
    },
    {
      interval: 600,
      timeout: 3e3,
      url: "https://www.apple.com/library/test/success.html",
      lazy: true,
      "max-failed-times": 3,
      "empty-fallback": "REJECT",
      type: "select",
      name: "Google",
      proxies: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      icon: "__PUBLIC_ORIGIN__/rules/icons/Google.svg"
    },
    {
      interval: 600,
      timeout: 3e3,
      url: "https://www.apple.com/library/test/success.html",
      lazy: true,
      "max-failed-times": 3,
      "empty-fallback": "REJECT",
      type: "select",
      name: "Claude",
      proxies: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      "default-selected": "\u7F8E\u56FD",
      icon: "__PUBLIC_ORIGIN__/rules/icons/Claude.svg"
    },
    {
      interval: 600,
      timeout: 3e3,
      url: "https://www.apple.com/library/test/success.html",
      lazy: true,
      "max-failed-times": 3,
      "empty-fallback": "REJECT",
      type: "select",
      name: "AI",
      proxies: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      "default-selected": "\u7F8E\u56FD",
      icon: "__PUBLIC_ORIGIN__/rules/icons/ChatGPT.svg"
    },
    {
      interval: 600,
      timeout: 3e3,
      url: "https://www.apple.com/library/test/success.html",
      lazy: true,
      "max-failed-times": 3,
      "empty-fallback": "REJECT",
      type: "select",
      name: "GitHub",
      proxies: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      icon: "__PUBLIC_ORIGIN__/rules/icons/GitHub.svg"
    },
    {
      interval: 600,
      timeout: 3e3,
      url: "https://www.apple.com/library/test/success.html",
      lazy: true,
      "max-failed-times": 3,
      "empty-fallback": "REJECT",
      type: "select",
      name: "Microsoft",
      proxies: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      icon: "__PUBLIC_ORIGIN__/rules/icons/Microsoft.svg"
    },
    {
      interval: 600,
      timeout: 3e3,
      url: "https://www.apple.com/library/test/success.html",
      lazy: true,
      "max-failed-times": 3,
      "empty-fallback": "REJECT",
      type: "select",
      name: "Apple",
      proxies: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      icon: "__PUBLIC_ORIGIN__/rules/icons/Apple.svg"
    },
    {
      interval: 600,
      timeout: 3e3,
      url: "https://www.apple.com/library/test/success.html",
      lazy: true,
      "max-failed-times": 3,
      "empty-fallback": "REJECT",
      type: "select",
      name: "Telegram",
      proxies: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      icon: "__PUBLIC_ORIGIN__/rules/icons/Telegram.svg"
    },
    {
      interval: 600,
      timeout: 3e3,
      url: "https://www.apple.com/library/test/success.html",
      lazy: true,
      "max-failed-times": 3,
      "empty-fallback": "REJECT",
      type: "select",
      name: "Steam",
      proxies: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      icon: "__PUBLIC_ORIGIN__/rules/icons/Steam.svg"
    },
    {
      interval: 600,
      timeout: 3e3,
      url: "https://www.apple.com/library/test/success.html",
      lazy: true,
      "max-failed-times": 3,
      "empty-fallback": "REJECT",
      type: "select",
      name: "TikTok",
      proxies: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      "default-selected": "\u65E5\u672C",
      icon: "__PUBLIC_ORIGIN__/rules/icons/TikTok.svg"
    },
    {
      interval: 600,
      timeout: 3e3,
      url: "https://www.apple.com/library/test/success.html",
      lazy: true,
      "max-failed-times": 3,
      "empty-fallback": "REJECT",
      type: "select",
      name: "Twitter",
      proxies: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      icon: "__PUBLIC_ORIGIN__/rules/icons/Twitter.svg"
    },
    {
      interval: 600,
      timeout: 3e3,
      url: "https://www.apple.com/library/test/success.html",
      lazy: true,
      "max-failed-times": 3,
      "empty-fallback": "REJECT",
      type: "select",
      name: "Meta",
      proxies: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      icon: "__PUBLIC_ORIGIN__/rules/icons/Meta.svg"
    },
    {
      interval: 600,
      timeout: 3e3,
      url: "https://www.apple.com/library/test/success.html",
      lazy: true,
      "max-failed-times": 3,
      "empty-fallback": "REJECT",
      type: "select",
      name: "Line",
      proxies: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      icon: "__PUBLIC_ORIGIN__/rules/icons/Line.svg"
    },
    {
      interval: 600,
      timeout: 3e3,
      url: "https://www.apple.com/library/test/success.html",
      lazy: true,
      "max-failed-times": 3,
      "empty-fallback": "REJECT",
      type: "select",
      name: "Netflix",
      proxies: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      icon: "__PUBLIC_ORIGIN__/rules/icons/Netflix.svg"
    },
    {
      interval: 600,
      timeout: 3e3,
      url: "https://www.apple.com/library/test/success.html",
      lazy: true,
      "max-failed-times": 3,
      "empty-fallback": "REJECT",
      type: "select",
      name: "Emby",
      proxies: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      icon: "__PUBLIC_ORIGIN__/rules/icons/Emby.svg"
    },
    {
      interval: 600,
      timeout: 3e3,
      url: "https://www.apple.com/library/test/success.html",
      lazy: true,
      "max-failed-times": 3,
      "empty-fallback": "REJECT",
      type: "select",
      name: "PikPak",
      proxies: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      icon: "__PUBLIC_ORIGIN__/rules/icons/Pikpak.svg"
    },
    {
      interval: 600,
      timeout: 3e3,
      url: "https://www.apple.com/library/test/success.html",
      lazy: true,
      "max-failed-times": 3,
      "empty-fallback": "REJECT",
      type: "select",
      name: "Spotify",
      proxies: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      icon: "__PUBLIC_ORIGIN__/rules/icons/Spotify.svg"
    },
    {
      interval: 600,
      timeout: 3e3,
      url: "https://www.apple.com/library/test/success.html",
      lazy: true,
      "max-failed-times": 3,
      "empty-fallback": "REJECT",
      type: "select",
      name: "Crypto",
      proxies: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      "default-selected": "\u65E5\u672C",
      icon: "__PUBLIC_ORIGIN__/rules/icons/Bitcoin.svg"
    },
    {
      interval: 600,
      timeout: 3e3,
      url: "https://www.apple.com/library/test/success.html",
      lazy: true,
      "max-failed-times": 3,
      "empty-fallback": "REJECT",
      type: "select",
      name: "EHentai",
      proxies: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      "default-selected": "\u7F8E\u56FD",
      icon: "__PUBLIC_ORIGIN__/rules/icons/Ehentai.svg"
    },
    {
      interval: 600,
      timeout: 3e3,
      url: "https://www.apple.com/library/test/success.html",
      lazy: true,
      "max-failed-times": 3,
      "empty-fallback": "REJECT",
      type: "select",
      name: "\u8FDC\u63A7\u5DE5\u5177",
      proxies: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "DIRECT",
        "REJECT-DROP"
      ],
      "default-selected": "DIRECT",
      icon: "__PUBLIC_ORIGIN__/rules/icons/Remote.svg"
    },
    {
      interval: 600,
      timeout: 3e3,
      url: "https://www.apple.com/library/test/success.html",
      lazy: true,
      "max-failed-times": 3,
      "empty-fallback": "REJECT",
      type: "select",
      name: "AdBlock",
      proxies: [
        "REJECT",
        "REJECT-DROP",
        "PASS"
      ],
      icon: "__PUBLIC_ORIGIN__/rules/icons/AdBlock.svg"
    },
    {
      interval: 600,
      timeout: 3e3,
      url: "https://www.apple.com/library/test/success.html",
      lazy: true,
      "max-failed-times": 3,
      "empty-fallback": "REJECT",
      type: "select",
      name: "\u6F0F\u7F51\u4E4B\u9C7C",
      proxies: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      "default-selected": "\u9ED8\u8BA4\u4EE3\u7406",
      icon: "__PUBLIC_ORIGIN__/rules/icons/Stack.svg"
    },
    {
      interval: 600,
      timeout: 3e3,
      url: "https://www.apple.com/library/test/success.html",
      lazy: true,
      "max-failed-times": 3,
      "empty-fallback": "REJECT",
      type: "select",
      name: "\u76F4\u8FDE",
      proxies: [
        "\u{1F1E8}\u{1F1F3} \u76F4\u8FDE | \u53CC\u6808",
        "\u{1F1E8}\u{1F1F3} \u76F4\u8FDE | IPv4\u4F18\u5148",
        "\u{1F1E8}\u{1F1F3} \u76F4\u8FDE | IPv6\u4F18\u5148",
        "\u{1F1E8}\u{1F1F3} \u76F4\u8FDE | \u4EC5IPv4",
        "\u{1F1E8}\u{1F1F3} \u76F4\u8FDE | \u4EC5IPv6"
      ],
      hidden: false,
      icon: "__PUBLIC_ORIGIN__/rules/icons/China.svg"
    }
  ],
  "rule-providers": {
    private: {
      type: "http",
      behavior: "domain",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/private.mrs",
      path: "./ruleset/private.mrs",
      "path-in-bundle": "geo/geosite/private.mrs"
    },
    private_ip: {
      type: "http",
      behavior: "ipcidr",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/private_ip.mrs",
      path: "./ruleset/private_ip.mrs",
      "path-in-bundle": "geo/geoip/private.mrs"
    },
    games_cn: {
      type: "http",
      behavior: "domain",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/category-games@cn.mrs",
      path: "./ruleset/category-games@cn.mrs",
      "path-in-bundle": "geo/geosite/category-games@cn.mrs"
    },
    nvidia_cn: {
      type: "http",
      behavior: "domain",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/nvidia@cn.mrs",
      path: "./ruleset/nvidia@cn.mrs",
      "path-in-bundle": "geo/geosite/nvidia@cn.mrs"
    },
    apple_cn: {
      type: "http",
      behavior: "domain",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/apple@cn.mrs",
      path: "./ruleset/apple@cn.mrs",
      "path-in-bundle": "geo/geosite/apple@cn.mrs"
    },
    microsoft_cn: {
      type: "http",
      behavior: "domain",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/microsoft@cn.mrs",
      path: "./ruleset/microsoft@cn.mrs",
      "path-in-bundle": "geo/geosite/microsoft@cn.mrs"
    },
    "geolocation-cn": {
      type: "http",
      behavior: "domain",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/geolocation-cn.mrs",
      path: "./ruleset/geolocation-cn.mrs",
      "path-in-bundle": "geo/geosite/geolocation-cn.mrs"
    },
    cn_ip: {
      type: "http",
      behavior: "ipcidr",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/cn.mrs",
      path: "./ruleset/cn_ip.mrs",
      "path-in-bundle": "geo/geoip/cn.mrs"
    },
    "geolocation-!cn": {
      type: "http",
      behavior: "domain",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/geolocation-!cn.mrs",
      path: "./ruleset/geolocation-!cn.mrs",
      "path-in-bundle": "geo/geosite/geolocation-!cn.mrs"
    },
    fakeip_filter: {
      type: "http",
      behavior: "domain",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/category-stun.mrs",
      path: "./ruleset/category-stun.mrs",
      "path-in-bundle": "geo/geosite/category-stun.mrs"
    },
    cn: {
      type: "http",
      behavior: "domain",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/cn-domain.mrs",
      path: "./ruleset/cn.mrs",
      "path-in-bundle": "geo/geosite/cn.mrs"
    },
    bilibili: {
      type: "http",
      behavior: "domain",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/bilibili.mrs",
      path: "./ruleset/bilibili.mrs",
      "path-in-bundle": "geo/geosite/bilibili.mrs"
    },
    biliintl: {
      type: "http",
      behavior: "domain",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/biliintl.mrs",
      path: "./ruleset/biliintl.mrs",
      "path-in-bundle": "geo/geosite/biliintl.mrs"
    },
    disney: {
      type: "http",
      behavior: "domain",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/disney.mrs",
      path: "./ruleset/disney.mrs",
      "path-in-bundle": "geo/geosite/disney.mrs"
    },
    adblockmihomolite: {
      type: "http",
      behavior: "domain",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/category-ads-all.mrs",
      path: "./ruleset/category-ads-all.mrs",
      "path-in-bundle": "geo/geosite/category-ads-all.mrs"
    },
    googlefcm: {
      type: "http",
      behavior: "domain",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/googlefcm.mrs",
      path: "./ruleset/googlefcm.mrs",
      "path-in-bundle": "geo/geosite/googlefcm.mrs"
    },
    youtube: {
      type: "http",
      behavior: "domain",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/youtube.mrs",
      path: "./ruleset/youtube.mrs",
      "path-in-bundle": "geo/geosite/youtube.mrs"
    },
    google: {
      type: "http",
      behavior: "domain",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/google.mrs",
      path: "./ruleset/google.mrs",
      "path-in-bundle": "geo/geosite/google.mrs"
    },
    google_ip: {
      type: "http",
      behavior: "ipcidr",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/google_ip.mrs",
      path: "./ruleset/google_ip.mrs",
      "path-in-bundle": "geo/geoip/google.mrs"
    },
    anthropic: {
      type: "http",
      behavior: "domain",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/anthropic.mrs",
      path: "./ruleset/anthropic.mrs",
      "path-in-bundle": "geo/geosite/anthropic.mrs"
    },
    ai: {
      type: "http",
      behavior: "domain",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/category-ai-!cn.mrs",
      path: "./ruleset/ai.mrs",
      "path-in-bundle": "geo/geosite/category-ai-!cn.mrs"
    },
    github: {
      type: "http",
      behavior: "domain",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/github.mrs",
      path: "./ruleset/github.mrs",
      "path-in-bundle": "geo/geosite/github.mrs"
    },
    microsoft: {
      type: "http",
      behavior: "domain",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/microsoft.mrs",
      path: "./ruleset/microsoft.mrs",
      "path-in-bundle": "geo/geosite/microsoft.mrs"
    },
    apple: {
      type: "http",
      behavior: "domain",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/apple.mrs",
      path: "./ruleset/apple.mrs",
      "path-in-bundle": "geo/geosite/apple.mrs"
    },
    telegram: {
      type: "http",
      behavior: "domain",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/telegram.mrs",
      path: "./ruleset/telegram.mrs",
      "path-in-bundle": "geo/geosite/telegram.mrs"
    },
    telegram_ip: {
      type: "http",
      behavior: "ipcidr",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/telegram_ip.mrs",
      path: "./ruleset/telegram_ip.mrs",
      "path-in-bundle": "geo/geoip/telegram.mrs"
    },
    steam: {
      type: "http",
      behavior: "domain",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/steam.mrs",
      path: "./ruleset/steam.mrs",
      "path-in-bundle": "geo/geosite/steam.mrs"
    },
    tiktok: {
      type: "http",
      behavior: "domain",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/tiktok.mrs",
      path: "./ruleset/tiktok.mrs",
      "path-in-bundle": "geo/geosite/tiktok.mrs"
    },
    twitter: {
      type: "http",
      behavior: "domain",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/twitter.mrs",
      path: "./ruleset/twitter.mrs",
      "path-in-bundle": "geo/geosite/twitter.mrs"
    },
    twitter_ip: {
      type: "http",
      behavior: "ipcidr",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/twitter_ip.mrs",
      path: "./ruleset/twitter_ip.mrs",
      "path-in-bundle": "geo/geoip/twitter.mrs"
    },
    meta: {
      type: "http",
      behavior: "domain",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/meta.mrs",
      path: "./ruleset/meta.mrs",
      "path-in-bundle": "geo/geosite/meta.mrs"
    },
    facebook_ip: {
      type: "http",
      behavior: "ipcidr",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/facebook.mrs",
      path: "./ruleset/facebook_ip.mrs",
      "path-in-bundle": "geo/geoip/facebook.mrs"
    },
    line: {
      type: "http",
      behavior: "domain",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/line.mrs",
      path: "./ruleset/line.mrs",
      "path-in-bundle": "geo/geosite/line.mrs"
    },
    netflix: {
      type: "http",
      behavior: "domain",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/netflix.mrs",
      path: "./ruleset/netflix.mrs",
      "path-in-bundle": "geo/geosite/netflix.mrs"
    },
    netflix_ip: {
      type: "http",
      behavior: "ipcidr",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/netflix_ip.mrs",
      path: "./ruleset/netflix_ip.mrs",
      "path-in-bundle": "geo/geoip/netflix.mrs"
    },
    emby: {
      type: "http",
      behavior: "domain",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/category-emby.mrs",
      path: "./ruleset/category-emby.mrs",
      "path-in-bundle": "geo/geosite/category-emby.mrs"
    },
    pikpak: {
      type: "http",
      behavior: "domain",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/pikpak.mrs",
      path: "./ruleset/pikpak.mrs",
      "path-in-bundle": "geo/geosite/pikpak.mrs"
    },
    spotify: {
      type: "http",
      behavior: "domain",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/spotify.mrs",
      path: "./ruleset/spotify.mrs",
      "path-in-bundle": "geo/geosite/spotify.mrs"
    },
    cryptocurrency: {
      type: "http",
      behavior: "domain",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/category-cryptocurrency.mrs",
      path: "./ruleset/cryptocurrency.mrs",
      "path-in-bundle": "geo/geosite/category-cryptocurrency.mrs"
    },
    ehentai: {
      type: "http",
      behavior: "domain",
      format: "mrs",
      interval: 86400,
      proxy: "\u9ED8\u8BA4\u4EE3\u7406",
      header: {
        "User-Agent": [
          "mihomo"
        ]
      },
      url: "__PUBLIC_ORIGIN__/rules/clash/ehentai.mrs",
      path: "./ruleset/ehentai.mrs",
      "path-in-bundle": "geo/geosite/ehentai.mrs"
    }
  },
  rules: [
    "IP-CIDR,127.0.0.0/8,DIRECT,no-resolve",
    "IP-CIDR6,::1/128,DIRECT,no-resolve",
    "RULE-SET,private,\u76F4\u8FDE",
    "RULE-SET,geolocation-cn,\u76F4\u8FDE",
    "RULE-SET,games_cn,\u76F4\u8FDE",
    "RULE-SET,nvidia_cn,\u76F4\u8FDE",
    "RULE-SET,apple_cn,\u76F4\u8FDE",
    "RULE-SET,microsoft_cn,\u76F4\u8FDE",
    "RULE-SET,bilibili,\u76F4\u8FDE",
    "DOMAIN,fsend.cn,\u76F4\u8FDE",
    "RULE-SET,biliintl,\u9ED8\u8BA4\u4EE3\u7406",
    "RULE-SET,disney,\u9ED8\u8BA4\u4EE3\u7406",
    "AND,((NETWORK,UDP),(DST-PORT,3478-3497)),REJECT",
    "AND,((NETWORK,UDP),(DST-PORT,5349)),REJECT",
    "AND,((NETWORK,UDP),(DST-PORT,19302-19309)),REJECT",
    "AND,((NETWORK,TCP),(DST-PORT,3478-3497)),REJECT",
    "AND,((NETWORK,TCP),(DST-PORT,5349)),REJECT",
    "AND,((NETWORK,UDP),(DST-PORT,443),(NOT,((OR,((RULE-SET,cn),(RULE-SET,cn_ip,no-resolve)))))),REJECT",
    "RULE-SET,adblockmihomolite,AdBlock",
    "RULE-SET,googlefcm,FCM",
    "RULE-SET,youtube,YouTube",
    "RULE-SET,google,Google",
    "RULE-SET,google_ip,Google,no-resolve",
    "RULE-SET,anthropic,Claude",
    "DOMAIN,anthropic.auth0.com,Claude",
    "DOMAIN,anthropic.com.cdn.cloudflare.net,Claude",
    "DOMAIN,browser-intake-us5-datadoghq.com,Claude",
    "IP-CIDR,160.79.104.0/21,Claude,no-resolve",
    "IP-CIDR6,2607:6bc0::/48,Claude,no-resolve",
    "IP-CIDR6,2607:6bc0:11::/48,Claude,no-resolve",
    "IP-ASN,399358,Claude,no-resolve",
    "RULE-SET,ai,AI",
    "RULE-SET,github,GitHub",
    "RULE-SET,microsoft,Microsoft",
    "RULE-SET,apple,Apple",
    "RULE-SET,telegram,Telegram",
    "RULE-SET,telegram_ip,Telegram,no-resolve",
    "RULE-SET,steam,Steam",
    "RULE-SET,tiktok,TikTok",
    "RULE-SET,twitter,Twitter",
    "RULE-SET,twitter_ip,Twitter,no-resolve",
    "RULE-SET,meta,Meta",
    "RULE-SET,facebook_ip,Meta,no-resolve",
    "RULE-SET,line,Line",
    "RULE-SET,netflix,Netflix",
    "RULE-SET,netflix_ip,Netflix,no-resolve",
    "RULE-SET,emby,Emby",
    "DOMAIN-SUFFIX,mb3admin.com,Emby",
    "DOMAIN-SUFFIX,nubebelle.com,Emby",
    "DOMAIN-KEYWORD,emby,Emby",
    "PROCESS-NAME,com.mb.android,Emby",
    "PROCESS-NAME,tv.emby.embyatv,Emby",
    "PROCESS-NAME,com.hush.yamby,Emby",
    "PROCESS-NAME,com.jellycine.app,Emby",
    "PROCESS-NAME,com.mountains.hills,Emby",
    "PROCESS-NAME,RodelPlayer.App.exe,Emby",
    "PROCESS-NAME,com.feifeiduck.capyplayer,Emby",
    "RULE-SET,pikpak,PikPak",
    "RULE-SET,spotify,Spotify",
    "RULE-SET,cryptocurrency,Crypto",
    "RULE-SET,ehentai,EHentai",
    "PROCESS-NAME-WILDCARD,*AnyDesk*,\u8FDC\u63A7\u5DE5\u5177",
    "PROCESS-NAME-WILDCARD,*ToDesk*,\u8FDC\u63A7\u5DE5\u5177",
    "PROCESS-NAME-WILDCARD,*TeamViewer*,\u8FDC\u63A7\u5DE5\u5177",
    "PROCESS-NAME-WILDCARD,*RustDesk*,\u8FDC\u63A7\u5DE5\u5177",
    "PROCESS-NAME-WILDCARD,*rustdesk*,\u8FDC\u63A7\u5DE5\u5177",
    "PROCESS-NAME-WILDCARD,*tailscale*,\u8FDC\u63A7\u5DE5\u5177",
    "PROCESS-NAME-WILDCARD,*zerotier*,\u8FDC\u63A7\u5DE5\u5177",
    "PROCESS-NAME-WILDCARD,*ngrok*,\u8FDC\u63A7\u5DE5\u5177",
    "PROCESS-NAME-WILDCARD,*frpc*,\u8FDC\u63A7\u5DE5\u5177",
    "PROCESS-NAME-WILDCARD,*frps*,\u8FDC\u63A7\u5DE5\u5177",
    "PROCESS-NAME-WILDCARD,*cloudflared*,\u8FDC\u63A7\u5DE5\u5177",
    "PROCESS-NAME-WILDCARD,*natapp*,\u8FDC\u63A7\u5DE5\u5177",
    "PROCESS-NAME-WILDCARD,*nblink*,\u8FDC\u63A7\u5DE5\u5177",
    "RULE-SET,geolocation-!cn,\u9ED8\u8BA4\u4EE3\u7406",
    "RULE-SET,cn_ip,\u76F4\u8FDE",
    "RULE-SET,private_ip,\u76F4\u8FDE",
    "MATCH,\u6F0F\u7F51\u4E4B\u9C7C"
  ]
};

// src/skeleton_singbox.json
var skeleton_singbox_default = {
  outbounds: [
    {
      type: "selector",
      tag: "\u94FE\u5F0F\u843D\u5730",
      outbounds: [
        "\u94FE\u5F0F\u843D\u5730-\u81EA\u52A8\u9009\u62E9",
        "@EXITS@"
      ],
      interrupt_exist_connections: false,
      default: "\u94FE\u5F0F\u843D\u5730-\u81EA\u52A8\u9009\u62E9"
    },
    {
      type: "urltest",
      tag: "\u94FE\u5F0F\u843D\u5730-\u81EA\u52A8\u9009\u62E9",
      outbounds: [
        "@EXITS@"
      ],
      url: "https://www.gstatic.com/generate_204",
      interval: "180s",
      tolerance: 200,
      interrupt_exist_connections: false
    },
    {
      type: "selector",
      tag: "\u94FE\u5F0F\u5165\u53E3",
      outbounds: [
        "\u94FE\u5F0F\u5165\u53E3-\u81EA\u52A8\u9009\u62E9",
        "@ENTRIES@"
      ],
      interrupt_exist_connections: false,
      default: "\u94FE\u5F0F\u5165\u53E3-\u81EA\u52A8\u9009\u62E9"
    },
    {
      type: "urltest",
      tag: "\u94FE\u5F0F\u5165\u53E3-\u81EA\u52A8\u9009\u62E9",
      outbounds: [
        "@ENTRIES@"
      ],
      url: "https://www.gstatic.com/generate_204",
      interval: "180s",
      tolerance: 200,
      interrupt_exist_connections: false
    },
    {
      type: "@nodes@"
    },
    {
      type: "direct",
      tag: "direct",
      connect_timeout: "8s"
    },
    {
      type: "direct",
      tag: "\u{1F1E8}\u{1F1F3} \u76F4\u8FDE | \u53CC\u6808",
      connect_timeout: "8s"
    },
    {
      type: "direct",
      tag: "\u{1F1E8}\u{1F1F3} \u76F4\u8FDE | IPv4\u4F18\u5148",
      connect_timeout: "8s",
      domain_resolver: {
        server: "dns-cn",
        strategy: "prefer_ipv4"
      }
    },
    {
      type: "direct",
      tag: "\u{1F1E8}\u{1F1F3} \u76F4\u8FDE | IPv6\u4F18\u5148",
      connect_timeout: "8s",
      domain_resolver: {
        server: "dns-cn",
        strategy: "prefer_ipv6"
      }
    },
    {
      type: "direct",
      tag: "\u{1F1E8}\u{1F1F3} \u76F4\u8FDE | \u4EC5IPv4",
      connect_timeout: "8s",
      domain_resolver: {
        server: "dns-cn",
        strategy: "ipv4_only"
      }
    },
    {
      type: "direct",
      tag: "\u{1F1E8}\u{1F1F3} \u76F4\u8FDE | \u4EC5IPv6",
      connect_timeout: "8s",
      domain_resolver: {
        server: "dns-cn",
        strategy: "ipv6_only"
      }
    },
    {
      type: "socks",
      tag: "REJECT",
      server: "127.0.0.1",
      server_port: 9
    },
    {
      type: "selector",
      tag: "\u9ED8\u8BA4\u4EE3\u7406",
      outbounds: [
        "\u94FE\u5F0F\u843D\u5730",
        "\u81EA\u52A8\u9009\u62E9"
      ],
      interrupt_exist_connections: false,
      default: "\u94FE\u5F0F\u843D\u5730"
    },
    {
      type: "urltest",
      tag: "\u81EA\u52A8\u9009\u62E9",
      outbounds: [
        "@POOL@"
      ],
      url: "https://www.gstatic.com/generate_204",
      interval: "10m",
      tolerance: 200,
      idle_timeout: "30m",
      interrupt_exist_connections: false
    },
    {
      type: "selector",
      tag: "AdBlock",
      outbounds: [
        "REJECT"
      ],
      interrupt_exist_connections: false,
      default: "REJECT"
    },
    {
      type: "selector",
      tag: "FCM",
      outbounds: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      interrupt_exist_connections: false,
      default: "\u9ED8\u8BA4\u4EE3\u7406"
    },
    {
      type: "selector",
      tag: "YouTube",
      outbounds: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      interrupt_exist_connections: false,
      default: "\u9ED8\u8BA4\u4EE3\u7406"
    },
    {
      type: "selector",
      tag: "Google",
      outbounds: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      interrupt_exist_connections: false,
      default: "\u9ED8\u8BA4\u4EE3\u7406"
    },
    {
      type: "selector",
      tag: "ClaudeAI",
      outbounds: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      interrupt_exist_connections: false,
      default: "\u9ED8\u8BA4\u4EE3\u7406"
    },
    {
      type: "selector",
      tag: "AI",
      outbounds: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      interrupt_exist_connections: false,
      default: "\u9ED8\u8BA4\u4EE3\u7406"
    },
    {
      type: "selector",
      tag: "Microsoft",
      outbounds: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      interrupt_exist_connections: false,
      default: "\u9ED8\u8BA4\u4EE3\u7406"
    },
    {
      type: "selector",
      tag: "Apple",
      outbounds: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      interrupt_exist_connections: false,
      default: "\u9ED8\u8BA4\u4EE3\u7406"
    },
    {
      type: "selector",
      tag: "Telegram",
      outbounds: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      interrupt_exist_connections: false,
      default: "\u9ED8\u8BA4\u4EE3\u7406"
    },
    {
      type: "selector",
      tag: "Steam",
      outbounds: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      interrupt_exist_connections: false,
      default: "\u9ED8\u8BA4\u4EE3\u7406"
    },
    {
      type: "selector",
      tag: "TikTok",
      outbounds: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      interrupt_exist_connections: false,
      default: "\u9ED8\u8BA4\u4EE3\u7406"
    },
    {
      type: "selector",
      tag: "Twitter",
      outbounds: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      interrupt_exist_connections: false,
      default: "\u9ED8\u8BA4\u4EE3\u7406"
    },
    {
      type: "selector",
      tag: "Meta",
      outbounds: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      interrupt_exist_connections: false,
      default: "\u9ED8\u8BA4\u4EE3\u7406"
    },
    {
      type: "selector",
      tag: "Line",
      outbounds: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      interrupt_exist_connections: false,
      default: "\u9ED8\u8BA4\u4EE3\u7406"
    },
    {
      type: "selector",
      tag: "Netflix",
      outbounds: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      interrupt_exist_connections: false,
      default: "\u9ED8\u8BA4\u4EE3\u7406"
    },
    {
      type: "selector",
      tag: "Emby",
      outbounds: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      interrupt_exist_connections: false,
      default: "\u9ED8\u8BA4\u4EE3\u7406"
    },
    {
      type: "selector",
      tag: "PikPak",
      outbounds: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      interrupt_exist_connections: false,
      default: "\u9ED8\u8BA4\u4EE3\u7406"
    },
    {
      type: "selector",
      tag: "Spotify",
      outbounds: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      interrupt_exist_connections: false,
      default: "\u9ED8\u8BA4\u4EE3\u7406"
    },
    {
      type: "selector",
      tag: "Crypto",
      outbounds: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      interrupt_exist_connections: false,
      default: "\u9ED8\u8BA4\u4EE3\u7406"
    },
    {
      type: "selector",
      tag: "EHentai",
      outbounds: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      interrupt_exist_connections: false,
      default: "\u9ED8\u8BA4\u4EE3\u7406"
    },
    {
      type: "selector",
      tag: "\u8FDC\u63A7\u5DE5\u5177",
      outbounds: [
        "\u76F4\u8FDE",
        "direct",
        "\u9ED8\u8BA4\u4EE3\u7406",
        "REJECT"
      ],
      interrupt_exist_connections: false,
      default: "\u76F4\u8FDE"
    },
    {
      type: "selector",
      tag: "\u76F4\u8FDE",
      outbounds: [
        "direct",
        "\u{1F1E8}\u{1F1F3} \u76F4\u8FDE | \u53CC\u6808",
        "\u{1F1E8}\u{1F1F3} \u76F4\u8FDE | IPv4\u4F18\u5148",
        "\u{1F1E8}\u{1F1F3} \u76F4\u8FDE | IPv6\u4F18\u5148",
        "\u{1F1E8}\u{1F1F3} \u76F4\u8FDE | \u4EC5IPv4",
        "\u{1F1E8}\u{1F1F3} \u76F4\u8FDE | \u4EC5IPv6",
        "REJECT"
      ],
      interrupt_exist_connections: false,
      default: "direct"
    },
    {
      type: "selector",
      tag: "\u6F0F\u7F51\u4E4B\u9C7C",
      outbounds: [
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u76F4\u8FDE",
        "\u94FE\u5F0F\u843D\u5730"
      ],
      interrupt_exist_connections: false,
      default: "\u9ED8\u8BA4\u4EE3\u7406"
    }
  ],
  route: {
    rules: [
      {
        action: "sniff"
      },
      {
        protocol: "dns",
        action: "hijack-dns"
      },
      {
        port: 53,
        network: [
          "udp",
          "tcp"
        ],
        action: "hijack-dns"
      },
      {
        clash_mode: "Global",
        outbound: "\u9ED8\u8BA4\u4EE3\u7406"
      },
      {
        clash_mode: "Direct",
        outbound: "direct"
      },
      {
        ip_is_private: true,
        outbound: "\u76F4\u8FDE"
      },
      {
        rule_set: "geosite-private",
        outbound: "\u76F4\u8FDE"
      },
      {
        rule_set: "geoip-cn",
        outbound: "\u76F4\u8FDE"
      },
      {
        rule_set: "geosite-geolocation-cn",
        outbound: "\u76F4\u8FDE"
      },
      {
        rule_set: "geosite-cn",
        outbound: "\u76F4\u8FDE"
      },
      {
        rule_set: "geosite-category-games@cn",
        outbound: "\u76F4\u8FDE"
      },
      {
        rule_set: "geosite-epicgames@cn",
        outbound: "\u76F4\u8FDE"
      },
      {
        rule_set: "geosite-nvidia@cn",
        outbound: "\u76F4\u8FDE"
      },
      {
        rule_set: "geosite-apple@cn",
        outbound: "\u76F4\u8FDE"
      },
      {
        rule_set: "geosite-microsoft@cn",
        outbound: "\u76F4\u8FDE"
      },
      {
        rule_set: "geosite-steam@cn",
        outbound: "\u76F4\u8FDE"
      },
      {
        domain: [
          "fsend.cn"
        ],
        outbound: "\u76F4\u8FDE"
      },
      {
        network: "udp",
        port_range: "3478:3481",
        action: "reject"
      },
      {
        network: "tcp",
        port_range: "3478:3481",
        action: "reject"
      },
      {
        network: "udp",
        port_range: "3478:3497",
        action: "reject"
      },
      {
        network: "tcp",
        port_range: "3478:3497",
        action: "reject"
      },
      {
        network: "udp",
        port_range: "5349:5355",
        action: "reject"
      },
      {
        network: "tcp",
        port_range: "5349:5355",
        action: "reject"
      },
      {
        network: "udp",
        port_range: "19302:19310",
        action: "reject"
      },
      {
        network: "tcp",
        port_range: "19302:19310",
        action: "reject"
      },
      {
        type: "logical",
        mode: "and",
        rules: [
          {
            port: 53,
            network: [
              "udp",
              "tcp"
            ]
          },
          {
            rule_set: "geoip-cn",
            invert: true
          }
        ],
        action: "reject"
      },
      {
        type: "logical",
        mode: "and",
        rules: [
          {
            port: 853,
            network: [
              "udp",
              "tcp"
            ]
          },
          {
            rule_set: "geoip-cn",
            invert: true
          }
        ],
        action: "reject"
      },
      {
        network: "udp",
        port: 443,
        rule_set: [
          "geosite-cn",
          "geosite-geolocation-cn"
        ],
        outbound: "\u76F4\u8FDE"
      },
      {
        network: "udp",
        port: 443,
        action: "reject"
      },
      {
        rule_set: "geosite-category-ads-all",
        outbound: "AdBlock"
      },
      {
        domain_suffix: [
          "mtalk.google.com",
          "android.googleapis.com"
        ],
        outbound: "FCM"
      },
      {
        domain_suffix: [
          "youtube.com",
          "youtu.be",
          "googlevideo.com",
          "ytimg.com",
          "ggpht.com",
          "youtubekids.com",
          "youtubei.googleapis.com",
          "youtube.googleapis.com",
          "wide-youtube.l.google.com"
        ],
        outbound: "YouTube"
      },
      {
        rule_set: "geosite-youtube",
        outbound: "YouTube"
      },
      {
        package_name: [
          "com.google.android.youtube",
          "com.google.android.apps.youtube.music",
          "app.revanced.android.youtube",
          "com.vanced.android.youtube"
        ],
        outbound: "YouTube"
      },
      {
        rule_set: "geosite-google",
        outbound: "Google"
      },
      {
        domain_suffix: [
          "claude.ai",
          "anthropic.com",
          "claudeusercontent.com"
        ],
        outbound: "ClaudeAI"
      },
      {
        rule_set: "geosite-anthropic",
        outbound: "ClaudeAI"
      },
      {
        package_name: [
          "com.anthropic.claude"
        ],
        outbound: "ClaudeAI"
      },
      {
        domain_suffix: [
          "openai.com",
          "chatgpt.com",
          "gemini.google.com",
          "generativelanguage.googleapis.com",
          "aistudio.google.com"
        ],
        outbound: "AI"
      },
      {
        rule_set: "geosite-category-ai-!cn",
        outbound: "AI"
      },
      {
        package_name: [
          "com.google.android.apps.bard"
        ],
        outbound: "AI"
      },
      {
        rule_set: "geosite-github",
        outbound: "\u9ED8\u8BA4\u4EE3\u7406"
      },
      {
        rule_set: "geosite-microsoft",
        outbound: "Microsoft"
      },
      {
        rule_set: "geosite-apple",
        outbound: "Apple"
      },
      {
        rule_set: "geosite-telegram",
        outbound: "Telegram"
      },
      {
        rule_set: "geosite-steam",
        outbound: "Steam"
      },
      {
        rule_set: "geosite-tiktok",
        outbound: "TikTok"
      },
      {
        rule_set: "geosite-twitter",
        outbound: "Twitter"
      },
      {
        domain_suffix: [
          "facebook.com",
          "fb.com",
          "instagram.com",
          "whatsapp.com",
          "threads.net",
          "messenger.com",
          "meta.com",
          "oculus.com"
        ],
        outbound: "Meta"
      },
      {
        rule_set: "geosite-facebook",
        outbound: "Meta"
      },
      {
        rule_set: "geosite-instagram",
        outbound: "Meta"
      },
      {
        rule_set: "geosite-whatsapp",
        outbound: "Meta"
      },
      {
        rule_set: "geosite-threads",
        outbound: "Meta"
      },
      {
        rule_set: "geosite-messenger",
        outbound: "Meta"
      },
      {
        rule_set: "geosite-meta",
        outbound: "Meta"
      },
      {
        rule_set: "geosite-oculus",
        outbound: "Meta"
      },
      {
        domain_suffix: [
          "line.me",
          "line-apps.com",
          "line.naver.jp"
        ],
        outbound: "Line"
      },
      {
        rule_set: "geosite-netflix",
        outbound: "Netflix"
      },
      {
        domain_suffix: [
          "mb3admin.com",
          "nubebelle.com",
          "emby.media"
        ],
        outbound: "Emby"
      },
      {
        domain_keyword: [
          "emby"
        ],
        outbound: "Emby"
      },
      {
        domain_suffix: [
          "mypikpak.com",
          "pikpak.com"
        ],
        outbound: "PikPak"
      },
      {
        rule_set: "geosite-spotify",
        outbound: "Spotify"
      },
      {
        domain_suffix: [
          "htx.com"
        ],
        outbound: "Crypto"
      },
      {
        rule_set: "geosite-paypal",
        outbound: "Crypto"
      },
      {
        rule_set: "geosite-binance",
        outbound: "Crypto"
      },
      {
        rule_set: "geosite-okx",
        outbound: "Crypto"
      },
      {
        rule_set: "geosite-bybit",
        outbound: "Crypto"
      },
      {
        rule_set: "geosite-huobi",
        outbound: "Crypto"
      },
      {
        rule_set: "geosite-category-cryptocurrency",
        outbound: "Crypto"
      },
      {
        domain_suffix: [
          "e-hentai.org",
          "exhentai.org",
          "ehgt.org"
        ],
        outbound: "EHentai"
      },
      {
        process_name: [
          "anydesk",
          "ToDesk",
          "TeamViewer",
          "rustdesk",
          "tailscaled",
          "zerotier-one",
          "ngrok",
          "frpc",
          "frps",
          "cloudflared"
        ],
        outbound: "\u8FDC\u63A7\u5DE5\u5177"
      },
      {
        package_name: [
          "com.anydesk.anydeskandroid",
          "com.oray.todesk",
          "com.teamviewer.teamviewer.market.mobile",
          "com.carriez.flutter_hbb",
          "com.tailscale.ipn",
          "com.zerotier.one"
        ],
        outbound: "\u8FDC\u63A7\u5DE5\u5177"
      },
      {
        rule_set: "geosite-geolocation-!cn",
        outbound: "\u9ED8\u8BA4\u4EE3\u7406"
      }
    ],
    rule_set: [
      {
        type: "remote",
        tag: "geosite-private",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-private.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geoip-cn",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geoip-cn.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-geolocation-cn",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-geolocation-cn.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-cn",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-cn.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-category-games@cn",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-category-games@cn.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-epicgames@cn",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-epicgames@cn.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-nvidia@cn",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-nvidia@cn.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-apple@cn",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-apple@cn.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-microsoft@cn",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-microsoft@cn.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-steam@cn",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-steam@cn.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-category-ads-all",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-category-ads-all.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-youtube",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-youtube.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-google",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-google.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-anthropic",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-anthropic.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-category-ai-!cn",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-category-ai-!cn.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-github",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-github.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-microsoft",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-microsoft.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-apple",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-apple.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-telegram",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-telegram.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-steam",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-steam.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-tiktok",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-tiktok.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-twitter",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-twitter.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-facebook",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-facebook.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-instagram",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-instagram.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-whatsapp",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-whatsapp.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-threads",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-threads.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-messenger",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-messenger.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-meta",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-meta.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-oculus",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-oculus.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-netflix",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-netflix.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-spotify",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-spotify.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-paypal",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-paypal.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-binance",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-binance.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-okx",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-okx.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-bybit",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-bybit.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-huobi",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-huobi.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-category-cryptocurrency",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-category-cryptocurrency.srs",
        update_interval: "24h",
        http_client: "http-direct"
      },
      {
        type: "remote",
        tag: "geosite-geolocation-!cn",
        format: "binary",
        url: "__PUBLIC_ORIGIN__/rules/singbox/geosite-geolocation-!cn.srs",
        update_interval: "24h",
        http_client: "http-direct"
      }
    ],
    final: "\u6F0F\u7F51\u4E4B\u9C7C",
    auto_detect_interface: true,
    find_process: false,
    default_domain_resolver: "dns-cn",
    default_http_client: "http-direct"
  },
  http_clients: [
    {
      tag: "http-direct"
    }
  ],
  dns: {
    servers: [
      {
        type: "fakeip",
        tag: "dns-fakeip",
        inet4_range: "198.18.0.0/15",
        inet6_range: "fc00::/18"
      },
      {
        type: "udp",
        tag: "dns-cn",
        server: "223.5.5.5",
        server_port: 53,
        detour: "direct"
      },
      {
        type: "tcp",
        tag: "dns-remote",
        server: "1.1.1.1",
        server_port: 53,
        detour: "\u9ED8\u8BA4\u4EE3\u7406"
      },
      {
        type: "udp",
        tag: "dns-cn6",
        server: "2400:3200::1",
        server_port: 53,
        detour: "direct"
      }
    ],
    rules: [
      {
        domain: [
          "cloudflare-ech.com"
        ],
        server: "dns-cn"
      },
      {
        rule_set: [
          "geosite-cn",
          "geosite-geolocation-cn"
        ],
        query_type: [
          "AAAA"
        ],
        server: "dns-cn6"
      },
      {
        rule_set: [
          "geosite-cn",
          "geosite-geolocation-cn"
        ],
        server: "dns-cn"
      },
      {
        query_type: [
          "HTTPS",
          "SVCB"
        ],
        action: "reject"
      },
      {
        query_type: [
          "A",
          "AAAA"
        ],
        server: "dns-fakeip"
      }
    ],
    final: "dns-remote",
    strategy: "prefer_ipv4"
  },
  inbounds: [
    {
      type: "tun",
      tag: "tun-in",
      address: [
        "172.19.0.1/30",
        "fdfe:dcba:9876::1/126"
      ],
      auto_route: true,
      strict_route: true,
      mtu: 1500
    }
  ],
  log: {
    level: "info"
  }
};

// src/rules_manifest.json
var rules_manifest_default = [
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/private.mrs",
    dst: "clash/private.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/category-games@cn.mrs",
    dst: "clash/category-games@cn.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/nvidia@cn.mrs",
    dst: "clash/nvidia@cn.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/apple@cn.mrs",
    dst: "clash/apple@cn.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/microsoft@cn.mrs",
    dst: "clash/microsoft@cn.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/geolocation-cn.mrs",
    dst: "clash/geolocation-cn.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geoip/cn.mrs",
    dst: "clash/cn.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/geolocation-!cn.mrs",
    dst: "clash/geolocation-!cn.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/category-stun.mrs",
    dst: "clash/category-stun.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/bilibili.mrs",
    dst: "clash/bilibili.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/biliintl.mrs",
    dst: "clash/biliintl.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/disney.mrs",
    dst: "clash/disney.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/category-ads-all.mrs",
    dst: "clash/category-ads-all.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/googlefcm.mrs",
    dst: "clash/googlefcm.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/youtube.mrs",
    dst: "clash/youtube.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/google.mrs",
    dst: "clash/google.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/anthropic.mrs",
    dst: "clash/anthropic.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/category-ai-!cn.mrs",
    dst: "clash/category-ai-!cn.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/github.mrs",
    dst: "clash/github.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/microsoft.mrs",
    dst: "clash/microsoft.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/apple.mrs",
    dst: "clash/apple.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/telegram.mrs",
    dst: "clash/telegram.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/steam.mrs",
    dst: "clash/steam.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/tiktok.mrs",
    dst: "clash/tiktok.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/twitter.mrs",
    dst: "clash/twitter.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/meta.mrs",
    dst: "clash/meta.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geoip/facebook.mrs",
    dst: "clash/facebook.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/line.mrs",
    dst: "clash/line.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/netflix.mrs",
    dst: "clash/netflix.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/category-emby.mrs",
    dst: "clash/category-emby.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/pikpak.mrs",
    dst: "clash/pikpak.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/spotify.mrs",
    dst: "clash/spotify.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/category-cryptocurrency.mrs",
    dst: "clash/category-cryptocurrency.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/ehentai.mrs",
    dst: "clash/ehentai.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/release/geoip.dat",
    dst: "clash/geoip.dat"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/release/geosite.dat",
    dst: "clash/geosite.dat"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/release/geoip.metadb",
    dst: "clash/geoip.metadb"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/release/GeoLite2-ASN.mmdb",
    dst: "clash/GeoLite2-ASN.mmdb"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-private.srs",
    dst: "singbox/geosite-private.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geoip/rule-set/geoip-cn.srs",
    dst: "singbox/geoip-cn.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-geolocation-cn.srs",
    dst: "singbox/geosite-geolocation-cn.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-cn.srs",
    dst: "singbox/geosite-cn.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-category-games@cn.srs",
    dst: "singbox/geosite-category-games@cn.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-epicgames@cn.srs",
    dst: "singbox/geosite-epicgames@cn.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-nvidia@cn.srs",
    dst: "singbox/geosite-nvidia@cn.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-apple@cn.srs",
    dst: "singbox/geosite-apple@cn.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-microsoft@cn.srs",
    dst: "singbox/geosite-microsoft@cn.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-steam@cn.srs",
    dst: "singbox/geosite-steam@cn.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-category-ads-all.srs",
    dst: "singbox/geosite-category-ads-all.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-youtube.srs",
    dst: "singbox/geosite-youtube.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-google.srs",
    dst: "singbox/geosite-google.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-anthropic.srs",
    dst: "singbox/geosite-anthropic.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-category-ai-!cn.srs",
    dst: "singbox/geosite-category-ai-!cn.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-github.srs",
    dst: "singbox/geosite-github.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-microsoft.srs",
    dst: "singbox/geosite-microsoft.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-apple.srs",
    dst: "singbox/geosite-apple.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-telegram.srs",
    dst: "singbox/geosite-telegram.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-steam.srs",
    dst: "singbox/geosite-steam.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-tiktok.srs",
    dst: "singbox/geosite-tiktok.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-twitter.srs",
    dst: "singbox/geosite-twitter.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-facebook.srs",
    dst: "singbox/geosite-facebook.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-instagram.srs",
    dst: "singbox/geosite-instagram.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-whatsapp.srs",
    dst: "singbox/geosite-whatsapp.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-threads.srs",
    dst: "singbox/geosite-threads.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-messenger.srs",
    dst: "singbox/geosite-messenger.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-meta.srs",
    dst: "singbox/geosite-meta.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-oculus.srs",
    dst: "singbox/geosite-oculus.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-netflix.srs",
    dst: "singbox/geosite-netflix.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-spotify.srs",
    dst: "singbox/geosite-spotify.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-paypal.srs",
    dst: "singbox/geosite-paypal.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-binance.srs",
    dst: "singbox/geosite-binance.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-okx.srs",
    dst: "singbox/geosite-okx.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-bybit.srs",
    dst: "singbox/geosite-bybit.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-huobi.srs",
    dst: "singbox/geosite-huobi.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-category-cryptocurrency.srs",
    dst: "singbox/geosite-category-cryptocurrency.srs"
  },
  {
    src: "https://raw.githubusercontent.com/SagerNet/sing-geosite/rule-set/geosite-geolocation-!cn.srs",
    dst: "singbox/geosite-geolocation-!cn.srs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geoip/telegram.mrs",
    dst: "clash/telegram_ip.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geoip/twitter.mrs",
    dst: "clash/twitter_ip.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geoip/netflix.mrs",
    dst: "clash/netflix_ip.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geoip/google.mrs",
    dst: "clash/google_ip.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geoip/private.mrs",
    dst: "clash/private_ip.mrs"
  },
  {
    src: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/cn.mrs",
    dst: "clash/cn-domain.mrs"
  },
  {
    src: "https://fastly.jsdelivr.net/gh/dukangalex/HiClash@assets-v1/Icons/svg/AdBlock.svg",
    dst: "icons/AdBlock.svg"
  },
  {
    src: "https://fastly.jsdelivr.net/gh/dukangalex/HiClash@assets-v1/Icons/svg/Airport.svg",
    dst: "icons/Airport.svg"
  },
  {
    src: "https://fastly.jsdelivr.net/gh/dukangalex/HiClash@assets-v1/Icons/svg/Apple.svg",
    dst: "icons/Apple.svg"
  },
  {
    src: "https://fastly.jsdelivr.net/gh/dukangalex/HiClash@assets-v1/Icons/svg/Auto.svg",
    dst: "icons/Auto.svg"
  },
  {
    src: "https://fastly.jsdelivr.net/gh/dukangalex/HiClash@assets-v1/Icons/svg/Available.svg",
    dst: "icons/Available.svg"
  },
  {
    src: "https://fastly.jsdelivr.net/gh/dukangalex/HiClash@assets-v1/Icons/svg/Bitcoin.svg",
    dst: "icons/Bitcoin.svg"
  },
  {
    src: "https://fastly.jsdelivr.net/gh/dukangalex/HiClash@assets-v1/Icons/svg/ChatGPT.svg",
    dst: "icons/ChatGPT.svg"
  },
  {
    src: "https://fastly.jsdelivr.net/gh/dukangalex/HiClash@assets-v1/Icons/svg/China.svg",
    dst: "icons/China.svg"
  },
  {
    src: "https://fastly.jsdelivr.net/gh/dukangalex/HiClash@assets-v1/Icons/svg/Ehentai.svg",
    dst: "icons/Ehentai.svg"
  },
  {
    src: "https://fastly.jsdelivr.net/gh/dukangalex/HiClash@assets-v1/Icons/svg/Emby.svg",
    dst: "icons/Emby.svg"
  },
  {
    src: "https://fastly.jsdelivr.net/gh/dukangalex/HiClash@assets-v1/Icons/svg/Fcm.svg",
    dst: "icons/Fcm.svg"
  },
  {
    src: "https://fastly.jsdelivr.net/gh/dukangalex/HiClash@assets-v1/Icons/svg/Global.svg",
    dst: "icons/Global.svg"
  },
  {
    src: "https://fastly.jsdelivr.net/gh/dukangalex/HiClash@assets-v1/Icons/svg/Google.svg",
    dst: "icons/Google.svg"
  },
  {
    src: "https://fastly.jsdelivr.net/gh/dukangalex/HiClash@assets-v1/Icons/svg/Line.svg",
    dst: "icons/Line.svg"
  },
  {
    src: "https://fastly.jsdelivr.net/gh/dukangalex/HiClash@assets-v1/Icons/svg/Meta.svg",
    dst: "icons/Meta.svg"
  },
  {
    src: "https://fastly.jsdelivr.net/gh/dukangalex/HiClash@assets-v1/Icons/svg/Microsoft.svg",
    dst: "icons/Microsoft.svg"
  },
  {
    src: "https://fastly.jsdelivr.net/gh/dukangalex/HiClash@assets-v1/Icons/svg/Netflix.svg",
    dst: "icons/Netflix.svg"
  },
  {
    src: "https://fastly.jsdelivr.net/gh/dukangalex/HiClash@assets-v1/Icons/svg/Pikpak.svg",
    dst: "icons/Pikpak.svg"
  },
  {
    src: "https://fastly.jsdelivr.net/gh/dukangalex/HiClash@assets-v1/Icons/svg/Proxy.svg",
    dst: "icons/Proxy.svg"
  },
  {
    src: "https://fastly.jsdelivr.net/gh/dukangalex/HiClash@assets-v1/Icons/svg/Remote.svg",
    dst: "icons/Remote.svg"
  },
  {
    src: "https://fastly.jsdelivr.net/gh/dukangalex/HiClash@assets-v1/Icons/svg/Server.svg",
    dst: "icons/Server.svg"
  },
  {
    src: "https://fastly.jsdelivr.net/gh/dukangalex/HiClash@assets-v1/Icons/svg/Spotify.svg",
    dst: "icons/Spotify.svg"
  },
  {
    src: "https://fastly.jsdelivr.net/gh/dukangalex/HiClash@assets-v1/Icons/svg/Stack.svg",
    dst: "icons/Stack.svg"
  },
  {
    src: "https://fastly.jsdelivr.net/gh/dukangalex/HiClash@assets-v1/Icons/svg/Steam.svg",
    dst: "icons/Steam.svg"
  },
  {
    src: "https://fastly.jsdelivr.net/gh/dukangalex/HiClash@assets-v1/Icons/svg/Telegram.svg",
    dst: "icons/Telegram.svg"
  },
  {
    src: "https://fastly.jsdelivr.net/gh/dukangalex/HiClash@assets-v1/Icons/svg/TikTok.svg",
    dst: "icons/TikTok.svg"
  },
  {
    src: "https://fastly.jsdelivr.net/gh/dukangalex/HiClash@assets-v1/Icons/svg/Twitter.svg",
    dst: "icons/Twitter.svg"
  },
  {
    src: "https://fastly.jsdelivr.net/gh/dukangalex/HiClash@assets-v1/Icons/svg/WorldMap.svg",
    dst: "icons/WorldMap.svg"
  },
  {
    src: "https://fastly.jsdelivr.net/gh/dukangalex/HiClash@assets-v1/Icons/svg/YouTube.svg",
    dst: "icons/YouTube.svg"
  },
  {
    src: "https://raw.githubusercontent.com/dukangalex/subscription-chain-converter-cf/main/assets/icons/Claude.svg",
    dst: "icons/Claude.svg"
  },
  {
    src: "https://raw.githubusercontent.com/dukangalex/subscription-chain-converter-cf/main/assets/icons/GitHub.svg",
    dst: "icons/GitHub.svg"
  }
];

// src/worker.js
var BROWSER_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";
var REFRESH_UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";
var GROUP_TYPES = /* @__PURE__ */ new Set(["selector", "urltest"]);
var BUILTIN_TYPES = /* @__PURE__ */ new Set(["direct", "block", "dns"]);
var ENTRY_AUTO = "\u94FE\u5F0F\u5165\u53E3";
var EXIT_AUTO = "\u94FE\u5F0F\u843D\u5730";
var ENTRY_AUTO_SUB = "\u94FE\u5F0F\u5165\u53E3-\u81EA\u52A8\u9009\u62E9";
var EXIT_AUTO_SUB = "\u94FE\u5F0F\u843D\u5730-\u81EA\u52A8\u9009\u62E9";
var CHAIN_GROUPS = [ENTRY_AUTO, EXIT_AUTO, ENTRY_AUTO_SUB, EXIT_AUTO_SUB];
var REGION_DEFS = [
  ["\u9999\u6E2F", "\u{1F1ED}\u{1F1F0}", "\u{1F1ED}\u{1F1F0}|\u9999\u6E2F|\\bHKG?\\b|hong[\\s_-]*kong"],
  ["\u53F0\u6E7E", "\u{1F1F9}\u{1F1FC}", "\u{1F1F9}\u{1F1FC}|\u53F0\u6E7E|\u53F0\u5317|\u9AD8\u96C4|\u65B0\u5317|\u6843\u56ED|\u65B0\u7AF9|\\bTWN?\\b|taiwan|taipei|hinet"],
  ["\u65E5\u672C", "\u{1F1EF}\u{1F1F5}", "\u{1F1EF}\u{1F1F5}|\u65E5\u672C|\\bJPN?\\b|japan|tokyo|osaka|\u4E1C\u4EAC|\u5927\u962A"],
  ["\u97E9\u56FD", "\u{1F1F0}\u{1F1F7}", "\u{1F1F0}\u{1F1F7}|\u97E9\u56FD|(?:^|[^A-Za-z])KR(?:$|[^A-Za-z])|korea|seoul|\u9996\u5C14"],
  ["\u65B0\u52A0\u5761", "\u{1F1F8}\u{1F1EC}", "\u{1F1F8}\u{1F1EC}|\u65B0\u52A0\u5761|\u72EE\u57CE|\\bSGP?\\b|singapore"],
  ["\u7F8E\u56FD", "\u{1F1FA}\u{1F1F8}", "\u{1F1FA}\u{1F1F8}|\u7F8E\u56FD|(?:^|[^A-Za-z])US(?:$|[^A-Za-z])|(?:^|[^A-Za-z])USA(?:$|[^A-Za-z])|america|united[\\s_-]*states|los[\\s_-]*angeles|\u6D1B\u6749\u77F6|san[\\s_-]*jose|\u5723\u4F55\u585E|\u7EBD\u7EA6|new[\\s_-]*york|\u829D\u52A0\u54E5|chicago|\u8FBE\u62C9\u65AF|dallas|\u897F\u96C5\u56FE|seattle|\u7845\u8C37|\u77FD\u8C37|silicon|\u8FC8\u963F\u5BC6|miami|\u51E4\u51F0\u57CE|phoenix"],
  ["\u82F1\u56FD", "\u{1F1EC}\u{1F1E7}", "\u{1F1EC}\u{1F1E7}|\u82F1\u56FD|(?:^|[^A-Za-z0-9])GB(?:$|[^A-Za-z])|united[\\s_-]*kingdom|london|\u4F26\u6566"],
  ["\u5FB7\u56FD", "\u{1F1E9}\u{1F1EA}", "\u{1F1E9}\u{1F1EA}|\u5FB7\u56FD|(?:^|[^A-Za-z])DE(?:$|[^A-Za-z])|germany|frankfurt|\u6CD5\u5170\u514B\u798F"],
  ["\u8377\u5170", "\u{1F1F3}\u{1F1F1}", "\u{1F1F3}\u{1F1F1}|\u8377\u5170|(?:^|[^A-Za-z])NL(?:$|[^A-Za-z])|nether?lands|amsterdam|\u963F\u59C6\u65AF\u7279\u4E39"],
  ["\u9A6C\u6765\u897F\u4E9A", "\u{1F1F2}\u{1F1FE}", "\u{1F1F2}\u{1F1FE}|\u9A6C\u6765\u897F\u4E9A|(?:^|[^A-Za-z])MY(?:$|[^A-Za-z])|malaysia|kuala[\\s_-]*lumpur|\u5409\u9686\u5761"],
  ["\u6CF0\u56FD", "\u{1F1F9}\u{1F1ED}", "\u{1F1F9}\u{1F1ED}|\u6CF0\u56FD|(?:^|[^A-Za-z])TH(?:$|[^A-Za-z])|thailand|bangkok|\u66FC\u8C37"],
  ["\u8D8A\u5357", "\u{1F1FB}\u{1F1F3}", "\u{1F1FB}\u{1F1F3}|\u8D8A\u5357|(?:^|[^A-Za-z])VN(?:$|[^A-Za-z])|vietnam|hanoi|\u6CB3\u5185|ho[\\s_-]*chi[\\s_-]*minh|\u80E1\u5FD7\u660E"],
  ["\u83F2\u5F8B\u5BBE", "\u{1F1F5}\u{1F1ED}", "\u{1F1F5}\u{1F1ED}|\u83F2\u5F8B\u5BBE|(?:^|[^A-Za-z])PH(?:$|[^A-Za-z])|philippines|manila|\u9A6C\u5C3C\u62C9"],
  ["\u5370\u5C3C", "\u{1F1EE}\u{1F1E9}", "\u{1F1EE}\u{1F1E9}|\u5370\u5C3C|\u5370\u5EA6\u5C3C\u897F\u4E9A|(?:^|[^A-Za-z])ID(?:$|[^A-Za-z])|indonesia|jakarta|\u96C5\u52A0\u8FBE"],
  ["\u5370\u5EA6", "\u{1F1EE}\u{1F1F3}", "\u{1F1EE}\u{1F1F3}|\u5370\u5EA6|(?:^|[^A-Za-z])IN(?:$|[^A-Za-z])|india|mumbai|\u5B5F\u4E70|delhi|\u5FB7\u91CC"],
  ["\u6FB3\u5927\u5229\u4E9A", "\u{1F1E6}\u{1F1FA}", "\u{1F1E6}\u{1F1FA}|\u6FB3\u5927\u5229\u4E9A|\u6FB3\u6D32|(?:^|[^A-Za-z])AU(?:$|[^A-Za-z])|australia|sydney|\u6089\u5C3C|melbourne|\u58A8\u5C14\u672C"],
  ["\u6CD5\u56FD", "\u{1F1EB}\u{1F1F7}", "\u{1F1EB}\u{1F1F7}|\u6CD5\u56FD|(?:^|[^A-Za-z])FR(?:$|[^A-Za-z])|france|paris|\u5DF4\u9ECE"],
  ["\u4FC4\u7F57\u65AF", "\u{1F1F7}\u{1F1FA}", "\u{1F1F7}\u{1F1FA}|\u4FC4\u7F57\u65AF|(?:^|[^A-Za-z])RU(?:$|[^A-Za-z])|russia|moscow|\u83AB\u65AF\u79D1"],
  ["\u610F\u5927\u5229", "\u{1F1EE}\u{1F1F9}", "\u{1F1EE}\u{1F1F9}|\u610F\u5927\u5229|(?:^|[^A-Za-z])IT(?:$|[^A-Za-z])|\\bitaly\\b|rome|\u7F57\u9A6C"],
  ["\u52A0\u62FF\u5927", "\u{1F1E8}\u{1F1E6}", "\u{1F1E8}\u{1F1E6}|\u52A0\u62FF\u5927|(?:^|[^A-Za-z])CA(?:$|[^A-Za-z])|canada|toronto|\u591A\u4F26\u591A"],
  ["\u963F\u6839\u5EF7", "\u{1F1E6}\u{1F1F7}", "\u{1F1E6}\u{1F1F7}|\u963F\u6839\u5EF7|(?:^|[^A-Za-z])AR(?:$|[^A-Za-z])|argentina|buenos[\\s_-]*aires|\u5E03\u5B9C\u8BFA\u65AF\u827E\u5229\u65AF"],
  ["\u5DF4\u897F", "\u{1F1E7}\u{1F1F7}", "\u{1F1E7}\u{1F1F7}|\u5DF4\u897F|(?:^|[^A-Za-z])BR(?:$|[^A-Za-z])|brazil|sao[\\s_-]*paulo|\u5723\u4FDD\u7F57"],
  ["\u58A8\u897F\u54E5", "\u{1F1F2}\u{1F1FD}", "\u{1F1F2}\u{1F1FD}|\u58A8\u897F\u54E5|(?:^|[^A-Za-z])MX(?:$|[^A-Za-z])|mexico"],
  ["\u6C99\u7279\u963F\u62C9\u4F2F", "\u{1F1F8}\u{1F1E6}", "\u{1F1F8}\u{1F1E6}|\u6C99\u7279\u963F\u62C9\u4F2F|\u6C99\u7279|(?:^|[^A-Za-z])SA(?:$|[^A-Za-z])|saudi[\\s_-]*arabia"],
  ["\u5357\u975E", "\u{1F1FF}\u{1F1E6}", "\u{1F1FF}\u{1F1E6}|\u5357\u975E|(?:^|[^A-Za-z])ZA(?:$|[^A-Za-z])|south[\\s_-]*africa|johannesburg|\u7EA6\u7FF0\u5185\u65AF\u5821"],
  ["\u571F\u8033\u5176", "\u{1F1F9}\u{1F1F7}", "\u{1F1F9}\u{1F1F7}|\u571F\u8033\u5176|(?:^|[^A-Za-z])TR(?:$|[^A-Za-z])|turkey|istanbul|\u4F0A\u65AF\u5766\u5E03\u5C14"],
  ["\u6587\u83B1", "\u{1F1E7}\u{1F1F3}", "\u{1F1E7}\u{1F1F3}|\u6587\u83B1|(?:^|[^A-Za-z])BN(?:$|[^A-Za-z])|brunei"],
  ["\u67EC\u57D4\u5BE8", "\u{1F1F0}\u{1F1ED}", "\u{1F1F0}\u{1F1ED}|\u67EC\u57D4\u5BE8|(?:^|[^A-Za-z])KH(?:$|[^A-Za-z])|cambodia|phnom[\\s_-]*penh|\u91D1\u8FB9"],
  ["\u8001\u631D", "\u{1F1F1}\u{1F1E6}", "\u{1F1F1}\u{1F1E6}|\u8001\u631D|(?:^|[^A-Za-z])LA(?:$|[^A-Za-z])|\\blaos\\b|vientiane|\u4E07\u8C61"],
  ["\u7F05\u7538", "\u{1F1F2}\u{1F1F2}", "\u{1F1F2}\u{1F1F2}|\u7F05\u7538|(?:^|[^A-Za-z])MM(?:$|[^A-Za-z])|myanmar|yangon|\u4EF0\u5149"],
  ["\u5965\u5730\u5229", "\u{1F1E6}\u{1F1F9}", "\u{1F1E6}\u{1F1F9}|\u5965\u5730\u5229|(?:^|[^A-Za-z])AT(?:$|[^A-Za-z])|austria|vienna|\u7EF4\u4E5F\u7EB3"],
  ["\u6BD4\u5229\u65F6", "\u{1F1E7}\u{1F1EA}", "\u{1F1E7}\u{1F1EA}|\u6BD4\u5229\u65F6|(?:^|[^A-Za-z])BE(?:$|[^A-Za-z])|belgium|brussels|\u5E03\u9C81\u585E\u5C14"],
  ["\u4FDD\u52A0\u5229\u4E9A", "\u{1F1E7}\u{1F1EC}", "\u{1F1E7}\u{1F1EC}|\u4FDD\u52A0\u5229\u4E9A|(?:^|[^A-Za-z])BG(?:$|[^A-Za-z])|bulgaria|sofia|\u7D22\u975E\u4E9A"],
  ["\u514B\u7F57\u5730\u4E9A", "\u{1F1ED}\u{1F1F7}", "\u{1F1ED}\u{1F1F7}|\u514B\u7F57\u5730\u4E9A|(?:^|[^A-Za-z])HR(?:$|[^A-Za-z])|croatia"],
  ["\u585E\u6D66\u8DEF\u65AF", "\u{1F1E8}\u{1F1FE}", "\u{1F1E8}\u{1F1FE}|\u585E\u6D66\u8DEF\u65AF|(?:^|[^A-Za-z])CY(?:$|[^A-Za-z])|cyprus"],
  ["\u6377\u514B", "\u{1F1E8}\u{1F1FF}", "\u{1F1E8}\u{1F1FF}|\u6377\u514B|\u6377\u514B\u5171\u548C\u56FD|(?:^|[^A-Za-z])CZ(?:$|[^A-Za-z])|czech|prague|\u5E03\u62C9\u683C"],
  ["\u4E39\u9EA6", "\u{1F1E9}\u{1F1F0}", "\u{1F1E9}\u{1F1F0}|\u4E39\u9EA6|(?:^|[^A-Za-z])DK(?:$|[^A-Za-z])|denmark|copenhagen|\u54E5\u672C\u54C8\u6839"],
  ["\u7231\u6C99\u5C3C\u4E9A", "\u{1F1EA}\u{1F1EA}", "\u{1F1EA}\u{1F1EA}|\u7231\u6C99\u5C3C\u4E9A|(?:^|[^A-Za-z])EE(?:$|[^A-Za-z])|estonia"],
  ["\u82AC\u5170", "\u{1F1EB}\u{1F1EE}", "\u{1F1EB}\u{1F1EE}|\u82AC\u5170|(?:^|[^A-Za-z])FI(?:$|[^A-Za-z])|finland|helsinki|\u8D6B\u5C14\u8F9B\u57FA"],
  ["\u5E0C\u814A", "\u{1F1EC}\u{1F1F7}", "\u{1F1EC}\u{1F1F7}|\u5E0C\u814A|(?:^|[^A-Za-z])GR(?:$|[^A-Za-z])|greece|athens|\u96C5\u5178"],
  ["\u5308\u7259\u5229", "\u{1F1ED}\u{1F1FA}", "\u{1F1ED}\u{1F1FA}|\u5308\u7259\u5229|(?:^|[^A-Za-z])HU(?:$|[^A-Za-z])|hungary|budapest|\u5E03\u8FBE\u4F69\u65AF"],
  ["\u7231\u5C14\u5170", "\u{1F1EE}\u{1F1EA}", "\u{1F1EE}\u{1F1EA}|\u7231\u5C14\u5170|(?:^|[^A-Za-z])IE(?:$|[^A-Za-z])|ireland|dublin|\u90FD\u67CF\u6797"],
  ["\u62C9\u8131\u7EF4\u4E9A", "\u{1F1F1}\u{1F1FB}", "\u{1F1F1}\u{1F1FB}|\u62C9\u8131\u7EF4\u4E9A|(?:^|[^A-Za-z])LV(?:$|[^A-Za-z])|latvia"],
  ["\u7ACB\u9676\u5B9B", "\u{1F1F1}\u{1F1F9}", "\u{1F1F1}\u{1F1F9}|\u7ACB\u9676\u5B9B|(?:^|[^A-Za-z])LT(?:$|[^A-Za-z])|lithuania"],
  ["\u5362\u68EE\u5821", "\u{1F1F1}\u{1F1FA}", "\u{1F1F1}\u{1F1FA}|\u5362\u68EE\u5821|(?:^|[^A-Za-z])LU(?:$|[^A-Za-z])|luxembourg"],
  ["\u9A6C\u8033\u4ED6", "\u{1F1F2}\u{1F1F9}", "\u{1F1F2}\u{1F1F9}|\u9A6C\u8033\u4ED6|(?:^|[^A-Za-z])MT(?:$|[^A-Za-z])|malta"],
  ["\u6CE2\u5170", "\u{1F1F5}\u{1F1F1}", "\u{1F1F5}\u{1F1F1}|\u6CE2\u5170|(?:^|[^A-Za-z])PL(?:$|[^A-Za-z])|poland|warsaw|\u534E\u6C99"],
  ["\u8461\u8404\u7259", "\u{1F1F5}\u{1F1F9}", "\u{1F1F5}\u{1F1F9}|\u8461\u8404\u7259|(?:^|[^A-Za-z])PT(?:$|[^A-Za-z])|portugal|lisbon|\u91CC\u65AF\u672C"],
  ["\u7F57\u9A6C\u5C3C\u4E9A", "\u{1F1F7}\u{1F1F4}", "\u{1F1F7}\u{1F1F4}|\u7F57\u9A6C\u5C3C\u4E9A|(?:^|[^A-Za-z])RO(?:$|[^A-Za-z])|romania|bucharest|\u5E03\u52A0\u52D2\u65AF\u7279"],
  ["\u65AF\u6D1B\u4F10\u514B", "\u{1F1F8}\u{1F1F0}", "\u{1F1F8}\u{1F1F0}|\u65AF\u6D1B\u4F10\u514B|(?:^|[^A-Za-z])SK(?:$|[^A-Za-z])|slovakia"],
  ["\u65AF\u6D1B\u6587\u5C3C\u4E9A", "\u{1F1F8}\u{1F1EE}", "\u{1F1F8}\u{1F1EE}|\u65AF\u6D1B\u6587\u5C3C\u4E9A|(?:^|[^A-Za-z])SI(?:$|[^A-Za-z])|slovenia"],
  ["\u897F\u73ED\u7259", "\u{1F1EA}\u{1F1F8}", "\u{1F1EA}\u{1F1F8}|\u897F\u73ED\u7259|(?:^|[^A-Za-z])ES(?:$|[^A-Za-z])|\\bspain\\b|madrid|\u9A6C\u5FB7\u91CC"],
  ["\u745E\u5178", "\u{1F1F8}\u{1F1EA}", "\u{1F1F8}\u{1F1EA}|\u745E\u5178|(?:^|[^A-Za-z])SE(?:$|[^A-Za-z])|sweden|stockholm|\u65AF\u5FB7\u54E5\u5C14\u6469"],
  ["\u963F\u5C14\u53CA\u5229\u4E9A", "\u{1F1E9}\u{1F1FF}", "\u{1F1E9}\u{1F1FF}|\u963F\u5C14\u53CA\u5229\u4E9A|(?:^|[^A-Za-z])DZ(?:$|[^A-Za-z])|algeria"],
  ["\u5B89\u54E5\u62C9", "\u{1F1E6}\u{1F1F4}", "\u{1F1E6}\u{1F1F4}|\u5B89\u54E5\u62C9|(?:^|[^A-Za-z])AO(?:$|[^A-Za-z])|angola"],
  ["\u8D1D\u5B81", "\u{1F1E7}\u{1F1EF}", "\u{1F1E7}\u{1F1EF}|\u8D1D\u5B81|(?:^|[^A-Za-z])BJ(?:$|[^A-Za-z])|benin"],
  ["\u535A\u8328\u74E6\u7EB3", "\u{1F1E7}\u{1F1FC}", "\u{1F1E7}\u{1F1FC}|\u535A\u8328\u74E6\u7EB3|(?:^|[^A-Za-z])BW(?:$|[^A-Za-z])|botswana"],
  ["\u5E03\u57FA\u7EB3\u6CD5\u7D22", "\u{1F1E7}\u{1F1EB}", "\u{1F1E7}\u{1F1EB}|\u5E03\u57FA\u7EB3\u6CD5\u7D22|(?:^|[^A-Za-z])BF(?:$|[^A-Za-z])|burkina[\\s_-]*faso"],
  ["\u5E03\u9686\u8FEA", "\u{1F1E7}\u{1F1EE}", "\u{1F1E7}\u{1F1EE}|\u5E03\u9686\u8FEA|(?:^|[^A-Za-z])BI(?:$|[^A-Za-z])|burundi"],
  ["\u4F5B\u5F97\u89D2", "\u{1F1E8}\u{1F1FB}", "\u{1F1E8}\u{1F1FB}|\u4F5B\u5F97\u89D2|(?:^|[^A-Za-z])CV(?:$|[^A-Za-z])|cabo[\\s_-]*verde|cape[\\s_-]*verde"],
  ["\u5580\u9EA6\u9686", "\u{1F1E8}\u{1F1F2}", "\u{1F1E8}\u{1F1F2}|\u5580\u9EA6\u9686|(?:^|[^A-Za-z])CM(?:$|[^A-Za-z])|cameroon"],
  ["\u4E2D\u975E\u5171\u548C\u56FD", "\u{1F1E8}\u{1F1EB}", "\u{1F1E8}\u{1F1EB}|\u4E2D\u975E\u5171\u548C\u56FD|\u4E2D\u975E|central[\\s_-]*african"],
  ["\u4E4D\u5F97", "\u{1F1F9}\u{1F1E9}", "\u{1F1F9}\u{1F1E9}|\u4E4D\u5F97|(?:^|[^A-Za-z])TD(?:$|[^A-Za-z])|\\bchad\\b"],
  ["\u79D1\u6469\u7F57", "\u{1F1F0}\u{1F1F2}", "\u{1F1F0}\u{1F1F2}|\u79D1\u6469\u7F57|(?:^|[^A-Za-z])KM(?:$|[^A-Za-z])|comoros"],
  ["\u521A\u679C\u5171\u548C\u56FD", "\u{1F1E8}\u{1F1EC}", "\u{1F1E8}\u{1F1EC}|\u521A\u679C\u5171\u548C\u56FD|\u521A\u679C\uFF08\u5E03\uFF09|(?:^|[^A-Za-z])CG(?:$|[^A-Za-z])|\\bcongo\\b"],
  ["\u521A\u679C\u6C11\u4E3B\u5171\u548C\u56FD", "\u{1F1E8}\u{1F1E9}", "\u{1F1E8}\u{1F1E9}|\u521A\u679C\u6C11\u4E3B\u5171\u548C\u56FD|\u521A\u679C\uFF08\u91D1\uFF09|\u6C11\u4E3B\u521A\u679C|(?:^|[^A-Za-z])CD(?:$|[^A-Za-z])|dr[\\s_-]*congo|democratic[\\s_-]*republic[\\s_-]*of[\\s_-]*the[\\s_-]*congo"],
  ["\u79D1\u7279\u8FEA\u74E6", "\u{1F1E8}\u{1F1EE}", "\u{1F1E8}\u{1F1EE}|\u79D1\u7279\u8FEA\u74E6|\u8C61\u7259\u6D77\u5CB8|(?:^|[^A-Za-z])CI(?:$|[^A-Za-z])|cote[\\s_-]*d.ivoire|ivory[\\s_-]*coast"],
  ["\u5409\u5E03\u63D0", "\u{1F1E9}\u{1F1EF}", "\u{1F1E9}\u{1F1EF}|\u5409\u5E03\u63D0|(?:^|[^A-Za-z])DJ(?:$|[^A-Za-z])|djibouti"],
  ["\u57C3\u53CA", "\u{1F1EA}\u{1F1EC}", "\u{1F1EA}\u{1F1EC}|\u57C3\u53CA|(?:^|[^A-Za-z])EG(?:$|[^A-Za-z])|egypt|cairo|\u5F00\u7F57"],
  ["\u8D64\u9053\u51E0\u5185\u4E9A", "\u{1F1EC}\u{1F1F6}", "\u{1F1EC}\u{1F1F6}|\u8D64\u9053\u51E0\u5185\u4E9A|(?:^|[^A-Za-z])GQ(?:$|[^A-Za-z])|equatorial[\\s_-]*guinea"],
  ["\u5384\u7ACB\u7279\u91CC\u4E9A", "\u{1F1EA}\u{1F1F7}", "\u{1F1EA}\u{1F1F7}|\u5384\u7ACB\u7279\u91CC\u4E9A|(?:^|[^A-Za-z])ER(?:$|[^A-Za-z])|eritrea"],
  ["\u65AF\u5A01\u58EB\u5170", "\u{1F1F8}\u{1F1FF}", "\u{1F1F8}\u{1F1FF}|\u65AF\u5A01\u58EB\u5170|\u57C3\u65AF\u74E6\u8482\u5C3C|(?:^|[^A-Za-z])SZ(?:$|[^A-Za-z])|eswatini|swaziland"],
  ["\u57C3\u585E\u4FC4\u6BD4\u4E9A", "\u{1F1EA}\u{1F1F9}", "\u{1F1EA}\u{1F1F9}|\u57C3\u585E\u4FC4\u6BD4\u4E9A|(?:^|[^A-Za-z])ET(?:$|[^A-Za-z])|ethiopia"],
  ["\u52A0\u84EC", "\u{1F1EC}\u{1F1E6}", "\u{1F1EC}\u{1F1E6}|\u52A0\u84EC|(?:^|[^A-Za-z])GA(?:$|[^A-Za-z])|\\bgabon\\b"],
  ["\u5188\u6BD4\u4E9A", "\u{1F1EC}\u{1F1F2}", "\u{1F1EC}\u{1F1F2}|\u5188\u6BD4\u4E9A|(?:^|[^A-Za-z])GM(?:$|[^A-Za-z])|gambia"],
  ["\u52A0\u7EB3", "\u{1F1EC}\u{1F1ED}", "\u{1F1EC}\u{1F1ED}|\u52A0\u7EB3|(?:^|[^A-Za-z])GH(?:$|[^A-Za-z])|\\bghana\\b"],
  ["\u51E0\u5185\u4E9A", "\u{1F1EC}\u{1F1F3}", "\u{1F1EC}\u{1F1F3}|\u51E0\u5185\u4E9A|(?:^|[^A-Za-z])GN(?:$|[^A-Za-z])|\\bguinea\\b"],
  ["\u51E0\u5185\u4E9A\u6BD4\u7ECD", "\u{1F1EC}\u{1F1FC}", "\u{1F1EC}\u{1F1FC}|\u51E0\u5185\u4E9A\u6BD4\u7ECD|(?:^|[^A-Za-z])GW(?:$|[^A-Za-z])|guinea-bissau|guinea[\\s_-]*bissau"],
  ["\u80AF\u5C3C\u4E9A", "\u{1F1F0}\u{1F1EA}", "\u{1F1F0}\u{1F1EA}|\u80AF\u5C3C\u4E9A|(?:^|[^A-Za-z])KE(?:$|[^A-Za-z])|kenya|nairobi|\u5185\u7F57\u6BD5"],
  ["\u83B1\u7D22\u6258", "\u{1F1F1}\u{1F1F8}", "\u{1F1F1}\u{1F1F8}|\u83B1\u7D22\u6258|(?:^|[^A-Za-z])LS(?:$|[^A-Za-z])|lesotho"],
  ["\u5229\u6BD4\u91CC\u4E9A", "\u{1F1F1}\u{1F1F7}", "\u{1F1F1}\u{1F1F7}|\u5229\u6BD4\u91CC\u4E9A|(?:^|[^A-Za-z])LR(?:$|[^A-Za-z])|liberia"],
  ["\u5229\u6BD4\u4E9A", "\u{1F1F1}\u{1F1FE}", "\u{1F1F1}\u{1F1FE}|\u5229\u6BD4\u4E9A|(?:^|[^A-Za-z])LY(?:$|[^A-Za-z])|\\blibya\\b"],
  ["\u9A6C\u8FBE\u52A0\u65AF\u52A0", "\u{1F1F2}\u{1F1EC}", "\u{1F1F2}\u{1F1EC}|\u9A6C\u8FBE\u52A0\u65AF\u52A0|(?:^|[^A-Za-z])MG(?:$|[^A-Za-z])|madagascar"],
  ["\u9A6C\u62C9\u7EF4", "\u{1F1F2}\u{1F1FC}", "\u{1F1F2}\u{1F1FC}|\u9A6C\u62C9\u7EF4|(?:^|[^A-Za-z])MW(?:$|[^A-Za-z])|malawi"],
  ["\u9A6C\u91CC", "\u{1F1F2}\u{1F1F1}", "\u{1F1F2}\u{1F1F1}|\u9A6C\u91CC|(?:^|[^A-Za-z])ML(?:$|[^A-Za-z])|\\bmali\\b"],
  ["\u6BDB\u91CC\u5854\u5C3C\u4E9A", "\u{1F1F2}\u{1F1F7}", "\u{1F1F2}\u{1F1F7}|\u6BDB\u91CC\u5854\u5C3C\u4E9A|(?:^|[^A-Za-z])MR(?:$|[^A-Za-z])|mauritania"],
  ["\u6BDB\u91CC\u6C42\u65AF", "\u{1F1F2}\u{1F1FA}", "\u{1F1F2}\u{1F1FA}|\u6BDB\u91CC\u6C42\u65AF|(?:^|[^A-Za-z])MU(?:$|[^A-Za-z])|mauritius"],
  ["\u6469\u6D1B\u54E5", "\u{1F1F2}\u{1F1E6}", "\u{1F1F2}\u{1F1E6}|\u6469\u6D1B\u54E5|(?:^|[^A-Za-z])MA(?:$|[^A-Za-z])|morocco|casablanca|\u5361\u8428\u5E03\u5170\u5361"],
  ["\u83AB\u6851\u6BD4\u514B", "\u{1F1F2}\u{1F1FF}", "\u{1F1F2}\u{1F1FF}|\u83AB\u6851\u6BD4\u514B|(?:^|[^A-Za-z])MZ(?:$|[^A-Za-z])|mozambique"],
  ["\u7EB3\u7C73\u6BD4\u4E9A", "\u{1F1F3}\u{1F1E6}", "\u{1F1F3}\u{1F1E6}|\u7EB3\u7C73\u6BD4\u4E9A|(?:^|[^A-Za-z])NA(?:$|[^A-Za-z])|\\bnamibia\\b"],
  ["\u5C3C\u65E5\u5C14", "\u{1F1F3}\u{1F1EA}", "\u{1F1F3}\u{1F1EA}|\u5C3C\u65E5\u5C14|(?:^|[^A-Za-z])NE(?:$|[^A-Za-z])|\\bniger\\b"],
  ["\u5C3C\u65E5\u5229\u4E9A", "\u{1F1F3}\u{1F1EC}", "\u{1F1F3}\u{1F1EC}|\u5C3C\u65E5\u5229\u4E9A|(?:^|[^A-Za-z])NG(?:$|[^A-Za-z])|nigeria|lagos|\u62C9\u5404\u65AF"],
  ["\u5362\u65FA\u8FBE", "\u{1F1F7}\u{1F1FC}", "\u{1F1F7}\u{1F1FC}|\u5362\u65FA\u8FBE|(?:^|[^A-Za-z])RW(?:$|[^A-Za-z])|rwanda"],
  ["\u5723\u591A\u7F8E\u548C\u666E\u6797\u897F\u6BD4", "\u{1F1F8}\u{1F1F9}", "\u{1F1F8}\u{1F1F9}|\u5723\u591A\u7F8E\u548C\u666E\u6797\u897F\u6BD4|(?:^|[^A-Za-z])ST(?:$|[^A-Za-z])|sao[\\s_-]*tome"],
  ["\u585E\u5185\u52A0\u5C14", "\u{1F1F8}\u{1F1F3}", "\u{1F1F8}\u{1F1F3}|\u585E\u5185\u52A0\u5C14|(?:^|[^A-Za-z])SN(?:$|[^A-Za-z])|senegal"],
  ["\u585E\u820C\u5C14", "\u{1F1F8}\u{1F1E8}", "\u{1F1F8}\u{1F1E8}|\u585E\u820C\u5C14|(?:^|[^A-Za-z])SC(?:$|[^A-Za-z])|seychelles"],
  ["\u585E\u62C9\u5229\u6602", "\u{1F1F8}\u{1F1F1}", "\u{1F1F8}\u{1F1F1}|\u585E\u62C9\u5229\u6602|(?:^|[^A-Za-z])SL(?:$|[^A-Za-z])|sierra[\\s_-]*leone"],
  ["\u7D22\u9A6C\u91CC", "\u{1F1F8}\u{1F1F4}", "\u{1F1F8}\u{1F1F4}|\u7D22\u9A6C\u91CC|(?:^|[^A-Za-z])SO(?:$|[^A-Za-z])|somalia"],
  ["\u5357\u82CF\u4E39", "\u{1F1F8}\u{1F1F8}", "\u{1F1F8}\u{1F1F8}|\u5357\u82CF\u4E39|south[\\s_-]*sudan"],
  ["\u82CF\u4E39", "\u{1F1F8}\u{1F1E9}", "\u{1F1F8}\u{1F1E9}|\u82CF\u4E39|(?:^|[^A-Za-z])SD(?:$|[^A-Za-z])|\\bsudan\\b"],
  ["\u5766\u6851\u5C3C\u4E9A", "\u{1F1F9}\u{1F1FF}", "\u{1F1F9}\u{1F1FF}|\u5766\u6851\u5C3C\u4E9A|(?:^|[^A-Za-z])TZ(?:$|[^A-Za-z])|tanzania"],
  ["\u591A\u54E5", "\u{1F1F9}\u{1F1EC}", "\u{1F1F9}\u{1F1EC}|\u591A\u54E5|(?:^|[^A-Za-z])TG(?:$|[^A-Za-z])|\\btogo\\b"],
  ["\u7A81\u5C3C\u65AF", "\u{1F1F9}\u{1F1F3}", "\u{1F1F9}\u{1F1F3}|\u7A81\u5C3C\u65AF|(?:^|[^A-Za-z])TN(?:$|[^A-Za-z])|tunisia"],
  ["\u4E4C\u5E72\u8FBE", "\u{1F1FA}\u{1F1EC}", "\u{1F1FA}\u{1F1EC}|\u4E4C\u5E72\u8FBE|(?:^|[^A-Za-z])UG(?:$|[^A-Za-z])|uganda"],
  ["\u8D5E\u6BD4\u4E9A", "\u{1F1FF}\u{1F1F2}", "\u{1F1FF}\u{1F1F2}|\u8D5E\u6BD4\u4E9A|(?:^|[^A-Za-z])ZM(?:$|[^A-Za-z])|zambia"],
  ["\u6D25\u5DF4\u5E03\u97E6", "\u{1F1FF}\u{1F1FC}", "\u{1F1FF}\u{1F1FC}|\u6D25\u5DF4\u5E03\u97E6|(?:^|[^A-Za-z])ZW(?:$|[^A-Za-z])|zimbabwe"],
  ["\u963F\u5BCC\u6C57", "\u{1F1E6}\u{1F1EB}", "\u{1F1E6}\u{1F1EB}|\u963F\u5BCC\u6C57|afghanistan"],
  ["\u4E9A\u7F8E\u5C3C\u4E9A", "\u{1F1E6}\u{1F1F2}", "\u{1F1E6}\u{1F1F2}|\u4E9A\u7F8E\u5C3C\u4E9A|armenia"],
  ["\u963F\u585E\u62DC\u7586", "\u{1F1E6}\u{1F1FF}", "\u{1F1E6}\u{1F1FF}|\u963F\u585E\u62DC\u7586|azerbaijan"],
  ["\u5DF4\u6797", "\u{1F1E7}\u{1F1ED}", "\u{1F1E7}\u{1F1ED}|\u5DF4\u6797|bahrain"],
  ["\u5B5F\u52A0\u62C9\u56FD", "\u{1F1E7}\u{1F1E9}", "\u{1F1E7}\u{1F1E9}|\u5B5F\u52A0\u62C9\u56FD|bangladesh"],
  ["\u4E0D\u4E39", "\u{1F1E7}\u{1F1F9}", "\u{1F1E7}\u{1F1F9}|\u4E0D\u4E39|bhutan"],
  ["\u683C\u9C81\u5409\u4E9A", "\u{1F1EC}\u{1F1EA}", "\u{1F1EC}\u{1F1EA}|\u683C\u9C81\u5409\u4E9A|georgia"],
  ["\u4F0A\u6717", "\u{1F1EE}\u{1F1F7}", "\u{1F1EE}\u{1F1F7}|\u4F0A\u6717|iran"],
  ["\u4F0A\u62C9\u514B", "\u{1F1EE}\u{1F1F6}", "\u{1F1EE}\u{1F1F6}|\u4F0A\u62C9\u514B|iraq"],
  ["\u4EE5\u8272\u5217", "\u{1F1EE}\u{1F1F1}", "\u{1F1EE}\u{1F1F1}|\u4EE5\u8272\u5217|israel"],
  ["\u7EA6\u65E6", "\u{1F1EF}\u{1F1F4}", "\u{1F1EF}\u{1F1F4}|\u7EA6\u65E6|jordan"],
  ["\u54C8\u8428\u514B\u65AF\u5766", "\u{1F1F0}\u{1F1FF}", "\u{1F1F0}\u{1F1FF}|\u54C8\u8428\u514B\u65AF\u5766|kazakhstan"],
  ["\u79D1\u5A01\u7279", "\u{1F1F0}\u{1F1FC}", "\u{1F1F0}\u{1F1FC}|\u79D1\u5A01\u7279|kuwait"],
  ["\u5409\u5C14\u5409\u65AF\u65AF\u5766", "\u{1F1F0}\u{1F1EC}", "\u{1F1F0}\u{1F1EC}|\u5409\u5C14\u5409\u65AF\u65AF\u5766|kyrgyzstan"],
  ["\u9ECE\u5DF4\u5AE9", "\u{1F1F1}\u{1F1E7}", "\u{1F1F1}\u{1F1E7}|\u9ECE\u5DF4\u5AE9|lebanon"],
  ["\u9A6C\u5C14\u4EE3\u592B", "\u{1F1F2}\u{1F1FB}", "\u{1F1F2}\u{1F1FB}|\u9A6C\u5C14\u4EE3\u592B|maldives"],
  ["\u8499\u53E4", "\u{1F1F2}\u{1F1F3}", "\u{1F1F2}\u{1F1F3}|\u8499\u53E4|mongolia"],
  ["\u5C3C\u6CCA\u5C14", "\u{1F1F3}\u{1F1F5}", "\u{1F1F3}\u{1F1F5}|\u5C3C\u6CCA\u5C14|nepal"],
  ["\u671D\u9C9C", "\u{1F1F0}\u{1F1F5}", "\u{1F1F0}\u{1F1F5}|\u671D\u9C9C|north[\\s_-]*korea|dprk"],
  ["\u963F\u66FC", "\u{1F1F4}\u{1F1F2}", "\u{1F1F4}\u{1F1F2}|\u963F\u66FC|oman"],
  ["\u5DF4\u57FA\u65AF\u5766", "\u{1F1F5}\u{1F1F0}", "\u{1F1F5}\u{1F1F0}|\u5DF4\u57FA\u65AF\u5766|pakistan"],
  ["\u5DF4\u52D2\u65AF\u5766", "\u{1F1F5}\u{1F1F8}", "\u{1F1F5}\u{1F1F8}|\u5DF4\u52D2\u65AF\u5766|palestine|west[\\s_-]*bank|gaza"],
  ["\u5361\u5854\u5C14", "\u{1F1F6}\u{1F1E6}", "\u{1F1F6}\u{1F1E6}|\u5361\u5854\u5C14|qatar"],
  ["\u65AF\u91CC\u5170\u5361", "\u{1F1F1}\u{1F1F0}", "\u{1F1F1}\u{1F1F0}|\u65AF\u91CC\u5170\u5361|sri[\\s_-]*lanka"],
  ["\u53D9\u5229\u4E9A", "\u{1F1F8}\u{1F1FE}", "\u{1F1F8}\u{1F1FE}|\u53D9\u5229\u4E9A|syria"],
  ["\u5854\u5409\u514B\u65AF\u5766", "\u{1F1F9}\u{1F1EF}", "\u{1F1F9}\u{1F1EF}|\u5854\u5409\u514B\u65AF\u5766|tajikistan"],
  ["\u4E1C\u5E1D\u6C76", "\u{1F1F9}\u{1F1F1}", "\u{1F1F9}\u{1F1F1}|\u4E1C\u5E1D\u6C76|timor[\\s_-]*leste|east[\\s_-]*timor"],
  ["\u571F\u5E93\u66FC\u65AF\u5766", "\u{1F1F9}\u{1F1F2}", "\u{1F1F9}\u{1F1F2}|\u571F\u5E93\u66FC\u65AF\u5766|turkmenistan"],
  ["\u963F\u8054\u914B", "\u{1F1E6}\u{1F1EA}", "\u{1F1E6}\u{1F1EA}|\u963F\u8054\u914B|\u8FEA\u62DC|\u963F\u5E03\u624E\u6BD4|dubai|abu[s_-]*dhabi|uae|united[\\s_-]*arab[\\s_-]*emirates"],
  ["\u4E4C\u5179\u522B\u514B\u65AF\u5766", "\u{1F1FA}\u{1F1FF}", "\u{1F1FA}\u{1F1FF}|\u4E4C\u5179\u522B\u514B\u65AF\u5766|uzbekistan"],
  ["\u4E5F\u95E8", "\u{1F1FE}\u{1F1EA}", "\u{1F1FE}\u{1F1EA}|\u4E5F\u95E8|yemen"],
  ["\u6FB3\u95E8", "\u{1F1F2}\u{1F1F4}", "\u{1F1F2}\u{1F1F4}|\u6FB3\u95E8|macau|macao"],
  ["\u963F\u5C14\u5DF4\u5C3C\u4E9A", "\u{1F1E6}\u{1F1F1}", "\u{1F1E6}\u{1F1F1}|\u963F\u5C14\u5DF4\u5C3C\u4E9A|albania"],
  ["\u5B89\u9053\u5C14", "\u{1F1E6}\u{1F1E9}", "\u{1F1E6}\u{1F1E9}|\u5B89\u9053\u5C14|andorra"],
  ["\u767D\u4FC4\u7F57\u65AF", "\u{1F1E7}\u{1F1FE}", "\u{1F1E7}\u{1F1FE}|\u767D\u4FC4\u7F57\u65AF|belarus"],
  ["\u6CE2\u65AF\u5C3C\u4E9A\u548C\u9ED1\u585E\u54E5\u7EF4\u90A3", "\u{1F1E7}\u{1F1E6}", "\u{1F1E7}\u{1F1E6}|\u6CE2\u65AF\u5C3C\u4E9A\u548C\u9ED1\u585E\u54E5\u7EF4\u90A3|bosnia|bosnia[\\s_-]*and[\\s_-]*herzegovina"],
  ["\u51B0\u5C9B", "\u{1F1EE}\u{1F1F8}", "\u{1F1EE}\u{1F1F8}|\u51B0\u5C9B|iceland"],
  ["\u5217\u652F\u6566\u58EB\u767B", "\u{1F1F1}\u{1F1EE}", "\u{1F1F1}\u{1F1EE}|\u5217\u652F\u6566\u58EB\u767B|liechtenstein"],
  ["\u6469\u5C14\u591A\u74E6", "\u{1F1F2}\u{1F1E9}", "\u{1F1F2}\u{1F1E9}|\u6469\u5C14\u591A\u74E6|moldova"],
  ["\u6469\u7EB3\u54E5", "\u{1F1F2}\u{1F1E8}", "\u{1F1F2}\u{1F1E8}|\u6469\u7EB3\u54E5|monaco"],
  ["\u9ED1\u5C71", "\u{1F1F2}\u{1F1EA}", "\u{1F1F2}\u{1F1EA}|\u9ED1\u5C71|montenegro"],
  ["\u5317\u9A6C\u5176\u987F", "\u{1F1F2}\u{1F1F0}", "\u{1F1F2}\u{1F1F0}|\u5317\u9A6C\u5176\u987F|north[\\s_-]*macedonia|macedonia"],
  ["\u632A\u5A01", "\u{1F1F3}\u{1F1F4}", "\u{1F1F3}\u{1F1F4}|\u632A\u5A01|norway"],
  ["\u5723\u9A6C\u529B\u8BFA", "\u{1F1F8}\u{1F1F2}", "\u{1F1F8}\u{1F1F2}|\u5723\u9A6C\u529B\u8BFA|san[\\s_-]*marino"],
  ["\u585E\u5C14\u7EF4\u4E9A", "\u{1F1F7}\u{1F1F8}", "\u{1F1F7}\u{1F1F8}|\u585E\u5C14\u7EF4\u4E9A|serbia"],
  ["\u745E\u58EB", "\u{1F1E8}\u{1F1ED}", "\u{1F1E8}\u{1F1ED}|\u745E\u58EB|switzerland"],
  ["\u4E4C\u514B\u5170", "\u{1F1FA}\u{1F1E6}", "\u{1F1FA}\u{1F1E6}|\u4E4C\u514B\u5170|ukraine"],
  ["\u68B5\u8482\u5188", "\u{1F1FB}\u{1F1E6}", "\u{1F1FB}\u{1F1E6}|\u68B5\u8482\u5188|vatican"],
  ["\u79D1\u7D22\u6C83", "\u{1F1FD}\u{1F1F0}", "\u{1F1FD}\u{1F1F0}|\u79D1\u7D22\u6C83|kosovo"],
  ["\u5DF4\u54C8\u9A6C", "\u{1F1E7}\u{1F1F8}", "\u{1F1E7}\u{1F1F8}|\u5DF4\u54C8\u9A6C|bahamas"],
  ["\u5DF4\u5DF4\u591A\u65AF", "\u{1F1E7}\u{1F1E7}", "\u{1F1E7}\u{1F1E7}|\u5DF4\u5DF4\u591A\u65AF|barbados"],
  ["\u4F2F\u5229\u5179", "\u{1F1E7}\u{1F1FF}", "\u{1F1E7}\u{1F1FF}|\u4F2F\u5229\u5179|belize"],
  ["\u54E5\u65AF\u8FBE\u9ECE\u52A0", "\u{1F1E8}\u{1F1F7}", "\u{1F1E8}\u{1F1F7}|\u54E5\u65AF\u8FBE\u9ECE\u52A0|costa[\\s_-]*rica"],
  ["\u53E4\u5DF4", "\u{1F1E8}\u{1F1FA}", "\u{1F1E8}\u{1F1FA}|\u53E4\u5DF4|cuba"],
  ["\u591A\u7C73\u5C3C\u514B", "\u{1F1E9}\u{1F1F2}", "\u{1F1E9}\u{1F1F2}|\u591A\u7C73\u5C3C\u514B|dominica"],
  ["\u591A\u7C73\u5C3C\u52A0", "\u{1F1E9}\u{1F1F4}", "\u{1F1E9}\u{1F1F4}|\u591A\u7C73\u5C3C\u52A0|dominican[\\s_-]*republic|dominican"],
  ["\u8428\u5C14\u74E6\u591A", "\u{1F1F8}\u{1F1FB}", "\u{1F1F8}\u{1F1FB}|\u8428\u5C14\u74E6\u591A|el[\\s_-]*salvador"],
  ["\u683C\u6797\u7EB3\u8FBE", "\u{1F1EC}\u{1F1E9}", "\u{1F1EC}\u{1F1E9}|\u683C\u6797\u7EB3\u8FBE|grenada"],
  ["\u5371\u5730\u9A6C\u62C9", "\u{1F1EC}\u{1F1F9}", "\u{1F1EC}\u{1F1F9}|\u5371\u5730\u9A6C\u62C9|guatemala"],
  ["\u6D77\u5730", "\u{1F1ED}\u{1F1F9}", "\u{1F1ED}\u{1F1F9}|\u6D77\u5730|haiti"],
  ["\u6D2A\u90FD\u62C9\u65AF", "\u{1F1ED}\u{1F1F3}", "\u{1F1ED}\u{1F1F3}|\u6D2A\u90FD\u62C9\u65AF|honduras"],
  ["\u7259\u4E70\u52A0", "\u{1F1EF}\u{1F1F2}", "\u{1F1EF}\u{1F1F2}|\u7259\u4E70\u52A0|jamaica"],
  ["\u5C3C\u52A0\u62C9\u74DC", "\u{1F1F3}\u{1F1EE}", "\u{1F1F3}\u{1F1EE}|\u5C3C\u52A0\u62C9\u74DC|nicaragua"],
  ["\u5DF4\u62FF\u9A6C", "\u{1F1F5}\u{1F1E6}", "\u{1F1F5}\u{1F1E6}|\u5DF4\u62FF\u9A6C|panama"],
  ["\u5723\u57FA\u8328\u548C\u5C3C\u7EF4\u65AF", "\u{1F1F0}\u{1F1F3}", "\u{1F1F0}\u{1F1F3}|\u5723\u57FA\u8328\u548C\u5C3C\u7EF4\u65AF|saint[\\s_-]*kitts|st[\\s_-]*kitts"],
  ["\u5723\u5362\u897F\u4E9A", "\u{1F1F1}\u{1F1E8}", "\u{1F1F1}\u{1F1E8}|\u5723\u5362\u897F\u4E9A|saint[\\s_-]*lucia|st[\\s_-]*lucia"],
  ["\u5723\u6587\u68EE\u7279\u548C\u683C\u6797\u7EB3\u4E01\u65AF", "\u{1F1FB}\u{1F1E8}", "\u{1F1FB}\u{1F1E8}|\u5723\u6587\u68EE\u7279\u548C\u683C\u6797\u7EB3\u4E01\u65AF|saint[\\s_-]*vincent|st[\\s_-]*vincent"],
  ["\u7279\u7ACB\u5C3C\u8FBE\u548C\u591A\u5DF4\u54E5", "\u{1F1F9}\u{1F1F9}", "\u{1F1F9}\u{1F1F9}|\u7279\u7ACB\u5C3C\u8FBE\u548C\u591A\u5DF4\u54E5|trinidad[\\s_-]*and[\\s_-]*tobago"],
  ["\u5B89\u63D0\u74DC\u548C\u5DF4\u5E03\u8FBE", "\u{1F1E6}\u{1F1EC}", "\u{1F1E6}\u{1F1EC}|\u5B89\u63D0\u74DC\u548C\u5DF4\u5E03\u8FBE|antigua[\\s_-]*and[\\s_-]*barbuda"],
  ["\u54E5\u4F26\u6BD4\u4E9A", "\u{1F1E8}\u{1F1F4}", "\u{1F1E8}\u{1F1F4}|\u54E5\u4F26\u6BD4\u4E9A|\u6CE2\u54E5\u5927|\u9EA6\u5FB7\u6797|(?:^|[^A-Za-z])CO(?:$|[^A-Za-z])|bogot[a\xE1]|medellin|colombia"],
  ["\u667A\u5229", "\u{1F1E8}\u{1F1F1}", "\u{1F1E8}\u{1F1F1}|\u667A\u5229|chile"],
  ["\u79D8\u9C81", "\u{1F1F5}\u{1F1EA}", "\u{1F1F5}\u{1F1EA}|\u79D8\u9C81|peru"],
  ["\u4E4C\u62C9\u572D", "\u{1F1FA}\u{1F1FE}", "\u{1F1FA}\u{1F1FE}|\u4E4C\u62C9\u572D|uruguay"],
  ["\u5DF4\u62C9\u572D", "\u{1F1F5}\u{1F1FE}", "\u{1F1F5}\u{1F1FE}|\u5DF4\u62C9\u572D|paraguay"],
  ["\u73BB\u5229\u7EF4\u4E9A", "\u{1F1E7}\u{1F1F4}", "\u{1F1E7}\u{1F1F4}|\u73BB\u5229\u7EF4\u4E9A|bolivia"],
  ["\u5384\u74DC\u591A\u5C14", "\u{1F1EA}\u{1F1E8}", "\u{1F1EA}\u{1F1E8}|\u5384\u74DC\u591A\u5C14|ecuador"],
  ["\u59D4\u5185\u745E\u62C9", "\u{1F1FB}\u{1F1EA}", "\u{1F1FB}\u{1F1EA}|\u59D4\u5185\u745E\u62C9|venezuela"],
  ["\u572D\u4E9A\u90A3", "\u{1F1EC}\u{1F1FE}", "\u{1F1EC}\u{1F1FE}|\u572D\u4E9A\u90A3|guyana"],
  ["\u82CF\u91CC\u5357", "\u{1F1F8}\u{1F1F7}", "\u{1F1F8}\u{1F1F7}|\u82CF\u91CC\u5357|suriname"],
  ["\u65B0\u897F\u5170", "\u{1F1F3}\u{1F1FF}", "\u{1F1F3}\u{1F1FF}|\u65B0\u897F\u5170|new[\\s_-]*zealand|auckland|\u5965\u514B\u5170|wellington|\u60E0\u7075\u987F"],
  ["\u6590\u6D4E", "\u{1F1EB}\u{1F1EF}", "\u{1F1EB}\u{1F1EF}|\u6590\u6D4E|fiji"],
  ["\u5DF4\u5E03\u4E9A\u65B0\u51E0\u5185\u4E9A", "\u{1F1F5}\u{1F1EC}", "\u{1F1F5}\u{1F1EC}|\u5DF4\u5E03\u4E9A\u65B0\u51E0\u5185\u4E9A|papua[\\s_-]*new[\\s_-]*guinea"],
  ["\u6240\u7F57\u95E8\u7FA4\u5C9B", "\u{1F1F8}\u{1F1E7}", "\u{1F1F8}\u{1F1E7}|\u6240\u7F57\u95E8\u7FA4\u5C9B|solomon[\\s_-]*islands"],
  ["\u74E6\u52AA\u963F\u56FE", "\u{1F1FB}\u{1F1FA}", "\u{1F1FB}\u{1F1FA}|\u74E6\u52AA\u963F\u56FE|vanuatu"],
  ["\u8428\u6469\u4E9A", "\u{1F1FC}\u{1F1F8}", "\u{1F1FC}\u{1F1F8}|\u8428\u6469\u4E9A|samoa"],
  ["\u6C64\u52A0", "\u{1F1F9}\u{1F1F4}", "\u{1F1F9}\u{1F1F4}|\u6C64\u52A0|tonga"],
  ["\u57FA\u91CC\u5DF4\u65AF", "\u{1F1F0}\u{1F1EE}", "\u{1F1F0}\u{1F1EE}|\u57FA\u91CC\u5DF4\u65AF|kiribati"],
  ["\u56FE\u74E6\u5362", "\u{1F1F9}\u{1F1FB}", "\u{1F1F9}\u{1F1FB}|\u56FE\u74E6\u5362|tuvalu"],
  ["\u7459\u9C81", "\u{1F1F3}\u{1F1F7}", "\u{1F1F3}\u{1F1F7}|\u7459\u9C81|nauru"],
  ["\u5E15\u52B3", "\u{1F1F5}\u{1F1FC}", "\u{1F1F5}\u{1F1FC}|\u5E15\u52B3|palau"],
  ["\u9A6C\u7ECD\u5C14\u7FA4\u5C9B", "\u{1F1F2}\u{1F1ED}", "\u{1F1F2}\u{1F1ED}|\u9A6C\u7ECD\u5C14\u7FA4\u5C9B|marshall[\\s_-]*islands"],
  ["\u5BC6\u514B\u7F57\u5C3C\u897F\u4E9A", "\u{1F1EB}\u{1F1F2}", "\u{1F1EB}\u{1F1F2}|\u5BC6\u514B\u7F57\u5C3C\u897F\u4E9A|micronesia|federated[\\s_-]*states[\\s_-]*of[\\s_-]*micronesia"],
  ["\u5173\u5C9B", "\u{1F1EC}\u{1F1FA}", "\u{1F1EC}\u{1F1FA}|\u5173\u5C9B|guam"],
  ["\u6CE2\u591A\u9ECE\u5404", "\u{1F1F5}\u{1F1F7}", "\u{1F1F5}\u{1F1F7}|\u6CE2\u591A\u9ECE\u5404|puerto[\\s_-]*rico"],
  ["\u767E\u6155\u5927", "\u{1F1E7}\u{1F1F2}", "\u{1F1E7}\u{1F1F2}|\u767E\u6155\u5927|bermuda"],
  ["\u683C\u9675\u5170", "\u{1F1EC}\u{1F1F1}", "\u{1F1EC}\u{1F1F1}|\u683C\u9675\u5170|greenland"],
  ["\u5E93\u62C9\u7D22", "\u{1F1E8}\u{1F1FC}", "\u{1F1E8}\u{1F1FC}|\u5E93\u62C9\u7D22|curacao|cura\xE7ao"],
  ["\u963F\u9C81\u5DF4", "\u{1F1E6}\u{1F1FC}", "\u{1F1E6}\u{1F1FC}|\u963F\u9C81\u5DF4|aruba"],
  ["\u5F00\u66FC\u7FA4\u5C9B", "\u{1F1F0}\u{1F1FE}", "\u{1F1F0}\u{1F1FE}|\u5F00\u66FC\u7FA4\u5C9B|cayman[\\s_-]*islands"],
  ["\u82F1\u5C5E\u7EF4\u5C14\u4EAC\u7FA4\u5C9B", "\u{1F1FB}\u{1F1EC}", "\u{1F1FB}\u{1F1EC}|\u82F1\u5C5E\u7EF4\u5C14\u4EAC\u7FA4\u5C9B|british[\\s_-]*virgin[\\s_-]*islands"],
  ["\u7F8E\u5C5E\u7EF4\u5C14\u4EAC\u7FA4\u5C9B", "\u{1F1FB}\u{1F1EE}", "\u{1F1FB}\u{1F1EE}|\u7F8E\u5C5E\u7EF4\u5C14\u4EAC\u7FA4\u5C9B|us[\\s_-]*virgin[\\s_-]*islands|u\\.s\\.[\\s_-]*virgin[\\s_-]*islands"],
  ["\u65B0\u5580\u91CC\u591A\u5C3C\u4E9A", "\u{1F1F3}\u{1F1E8}", "\u{1F1F3}\u{1F1E8}|\u65B0\u5580\u91CC\u591A\u5C3C\u4E9A|new[\\s_-]*caledonia"],
  ["\u6CD5\u5C5E\u6CE2\u5229\u5C3C\u897F\u4E9A", "\u{1F1F5}\u{1F1EB}", "\u{1F1F5}\u{1F1EB}|\u6CD5\u5C5E\u6CE2\u5229\u5C3C\u897F\u4E9A|french[\\s_-]*polynesia"],
  ["\u5E93\u514B\u7FA4\u5C9B", "\u{1F1E8}\u{1F1F0}", "\u{1F1E8}\u{1F1F0}|\u5E93\u514B\u7FA4\u5C9B|cook[\\s_-]*islands"],
  ["\u7EBD\u57C3", "\u{1F1F3}\u{1F1FA}", "\u{1F1F3}\u{1F1FA}|\u7EBD\u57C3|niue"]
];
var REGION_RES = REGION_DEFS.map(([name, , src]) => [name, new RegExp(src, "i")]);
var STRONG_INFO = /剩余|已用|距离下次|下次重置|套餐|到期|过期|官网|官址|客服|订阅|工单|邮箱|网址|流量\s*[:：]|traffic\s*[:：]|\bexpire\b|\bhttps?:\/\/|t\.me\//iu;
var EXCLUDE_FILTER = new RegExp("\u7FA4|\u8FD4\u5229|\u5FAA\u73AF|\u5B98\u7F51|\u5BA2\u670D|\u7F51\u7AD9|\u7F51\u5740|\u83B7\u53D6|\u8BA2\u9605|\u6D41\u91CF|\u5230\u671F|\u673A\u573A|\u4E0B\u6B21|\u7248\u672C|\u5B98\u5740|\u5907\u7528|\u8FC7\u671F|\u5DF2\u7528|\u8054\u7CFB|\u90AE\u7BB1|\u5DE5\u5355|\u8D29\u5356|\u901A\u77E5|\u5012\u5356|\u9632\u6B62|\u56FD\u5185|\u5730\u5740|\u9891\u9053|\u7535\u62A5|\u65E0\u6CD5|\u8BF4\u660E|\u4F7F\u7528|\u63D0\u793A|\u8BBF\u95EE|\u652F\u6301|\u6559\u7A0B|\u5173\u6CE8|\u66F4\u65B0|\u4F5C\u8005|\u52A0\u5165|\u8D85\u65F6|\u6536\u85CF|\u4F18\u60E0|\u798F\u5229|\u9080\u8BF7|\u597D\u53CB|\u5931\u8054|\u9009\u62E9|\u5269\u4F59|\u516C\u76CA|\u53D1\u5E03|DIZTNA|\u901A\u8DEF|\u767B\u5F55|\u7981\u6B62|\u5B9A\u65F6|\u6E20\u9053|\u7262\u8BB0|\u6C38\u4E45|\u4F59\u989D|\u9601\u4E0B|\u672C\u7AD9|\u5237\u65B0|\u5BFC\u822A|\u5EFA\u8BAE|\u91CD\u7F6E|\u4EE5\u4E0B|\u8FC7\u6EE4|\u26A0\uFE0F|@|t\\.me\\/\\+|\\bexpire\\b|\\bhttps?:\\/\\/|\\btraffic\\b", "iu");
var TRAD2SIMP = {
  "\u7063": "\u6E7E",
  "\u570B": "\u56FD",
  "\u81FA": "\u53F0",
  "\u6771": "\u4E1C",
  "\u5CF6": "\u5C9B",
  "\u4E9E": "\u4E9A",
  "\u502B": "\u4F26",
  "\u862D": "\u5170",
  "\u99AC": "\u9A6C",
  "\u8CD3": "\u5BBE",
  "\u7D10": "\u7EBD",
  "\u7D04": "\u7EA6",
  "\u9054": "\u8FBE",
  "\u78EF": "\u77F6",
  "\u8056": "\u5723",
  "\u9580": "\u95E8",
  "\u97D3": "\u97E9",
  "\u7F85": "\u7F57",
  "\u8607": "\u82CF",
  "\u806F": "\u8054",
  "\u611B": "\u7231",
  "\u723E": "\u5C14",
  "\u70CF": "\u4E4C",
  "\u85A9": "\u8428",
  "\u83EF": "\u534E",
  "\u9813": "\u987F",
  "\u7DAD": "\u7EF4",
  "\u7DEC": "\u7F05",
  "\u5EE3": "\u5E7F"
};
var TRAD_RE = new RegExp(`[${Object.keys(TRAD2SIMP).join("")}]`, "g");
function foldTrad(text) {
  return String(text).replace(TRAD_RE, (ch) => TRAD2SIMP[ch]);
}
var ICON_BASE = "__PUBLIC_ORIGIN__/rules/icons/";
function iconUrl(file, origin) {
  return ICON_BASE.replace(
    "__PUBLIC_ORIGIN__",
    origin || "__PUBLIC_ORIGIN__"
  ) + file;
}
var EXTRA_DEFS = [
  {
    name: "\u4F4E\u500D\u7387\u8282\u70B9",
    icon: "Available.svg",
    re: new RegExp("^(?!.*(?:\u5269|\u671F)).*(?:(?<!\\d)0\\.[0-5]|(?<=[ \\[\\(|\uFF5C\u4E28\u2223\u2503\\-\u2010\u2013\u2014\u2212\uFF0D\uFE63])0[*\xD7\u2715\u2716\u2A2F\u2A09x\u500D])|(?:(?<=[ \\[\\(|\uFF5C\u4E28\u2223\u2503\\-\u2010\u2013\u2014\u2212\uFF0D\uFE63])[*\xD7\u2715\u2716\u2A2F\u2A09x]0(?=[ \\)\\]]|\u500D|$))|^(?!.*(?:\u5BA2\u6237\u7AEF|\u8F6F\u4EF6)).*\u4E0B\u8F7D|\u4F4E\u500D|\u514D\u8D39|(?<![A-Za-z])free(?![A-Za-z])", "i")
  },
  {
    name: "\u9AD8\u500D\u7387\u8282\u70B9",
    icon: "Airport.svg",
    re: new RegExp("(?<=[ \\[\\(|\uFF5C\u4E28\u2223\u2503\\-\u2010\u2013\u2014\u2212\uFF0D\uFE63])((?:[*\xD7\u2715\u2716\u2A2F\u2A09x]\\s*(?:[2-9]\\d*|[1-9]\\d+)(?:\\.\\d+)?)|(?:(?<![\\d.])(?:[2-9]\\d*|[1-9]\\d+)(?:\\.\\d+)?\\s*(?:\u500D|[*\xD7\u2715\u2716\u2A2F\u2A09x])))", "i")
  },
  {
    name: "\u5BB6\u5BBD\u8282\u70B9",
    icon: "Server.svg",
    re: new RegExp("\u5BB6\u5BBD|\u4F4F\u5B85|\u539F\u751F\\s*IP|\u5BB6\u5EAD\u5BBD\u5E26|\\bISP\\b|\\bRES\\b|residential", "i")
  }
];
var AUTO_ICON = "Auto.svg";
var OTHER_ICON = "WorldMap.svg";
function matchedRegions(name) {
  const text = foldTrad(name);
  let best = -1;
  const hits = [];
  for (let i = 0; i < REGION_RES.length; i++) {
    const m = text.match(REGION_RES[i][1]);
    if (m) {
      const len = m[0].replace(/^[\s\-_|\[\]()]+|[\s\-_|\[\]()]+$/g, "").length;
      hits.push([i, len]);
      if (len > best) best = len;
    }
  }
  const geo = hits.filter(([, len]) => len === best).map(([i]) => i);
  const extras = [];
  for (let i = 0; i < EXTRA_DEFS.length; i++) {
    if (EXTRA_DEFS[i].re.test(text)) extras.push(i);
  }
  return { geo, extras };
}
function regionPlan(names, origin) {
  const buckets = /* @__PURE__ */ new Map();
  const add = (key, pname, icon, n) => {
    if (!buckets.has(key)) {
      buckets.set(key, { name: pname, icon, members: [] });
    }
    buckets.get(key).members.push(n);
  };
  const matched = /* @__PURE__ */ new Set();
  for (const n of names) {
    if (STRONG_INFO.test(n)) continue;
    const { geo, extras } = matchedRegions(n);
    for (const i of geo) add("g" + i, REGION_DEFS[i][0], "", n);
    for (const i of extras) {
      add(
        "x" + i,
        EXTRA_DEFS[i].name,
        iconUrl(EXTRA_DEFS[i].icon, origin),
        n
      );
    }
    if (geo.length) matched.add(n);
  }
  const pairs = [];
  for (let i = 0; i < REGION_DEFS.length; i++) {
    const b = buckets.get("g" + i);
    if (b) pairs.push(b);
  }
  for (let i = 0; i < EXTRA_DEFS.length; i++) {
    const b = buckets.get("x" + i);
    if (b) pairs.push(b);
  }
  const other = names.filter(
    (n) => !matched.has(n) && !STRONG_INFO.test(n)
  );
  if (other.length) {
    pairs.push({
      name: "\u5176\u4ED6\u8282\u70B9",
      icon: iconUrl(OTHER_ICON, origin),
      members: other
    });
  }
  const selectNames = pairs.map((q) => q.name);
  const pairNames = [];
  for (const q of pairs) pairNames.push(q.name + "-\u81EA\u52A8\u9009\u62E9", q.name);
  return { pairs, selectNames, pairNames };
}
function keepPlainNode(name) {
  if (STRONG_INFO.test(name)) return false;
  if (RESERVED_NAMES.has(name)) return true;
  if (matchedRegions(name).geo.length) return true;
  return !EXCLUDE_FILTER.test(name);
}
var INVISIBLE_CHARS = /[\u00AD\u180E\u200B\u200E\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u115F\u1160\u3164\uFFA0]/g;
var FLAG_RE = /[\u{1F1E6}-\u{1F1FF}]{2}/u;
function normalizePlainName(name) {
  const clean = String(name).replace(INVISIBLE_CHARS, "");
  const flag = clean.match(FLAG_RE)?.[0];
  const rest = (flag ? clean.replace(flag, "") : clean).replace(/\s+/g, " ").trim();
  const { geo } = matchedRegions(clean);
  const regionFlag = flag || (geo.length ? REGION_DEFS[geo[0]][1] : void 0);
  return regionFlag ? `${regionFlag} ${rest}` : rest;
}
var RESERVED_NAMES = /* @__PURE__ */ new Set([
  "\u9ED8\u8BA4\u4EE3\u7406",
  "GLOBAL",
  "\u624B\u52A8\u9009\u62E9",
  "\u81EA\u52A8\u9009\u62E9",
  "\u8D1F\u8F7D\u5747\u8861",
  "\u6545\u969C\u8F6C\u79FB",
  "\u76F4\u8FDE",
  "\u6F0F\u7F51\u4E4B\u9C7C",
  "\u8FDC\u63A7\u5DE5\u5177",
  "AdBlock",
  "FCM",
  "YouTube",
  "Google",
  "Claude",
  "ClaudeAI",
  "GitHub",
  "AI",
  "Microsoft",
  "Apple",
  "Telegram",
  "Steam",
  "TikTok",
  "Twitter",
  "Meta",
  "Line",
  "Netflix",
  "Emby",
  "PikPak",
  "Spotify",
  "Crypto",
  "EHentai",
  "\u94FE\u5F0F\u4E2D\u8F6C",
  "\u5176\u4ED6\u8282\u70B9",
  "REJECT",
  "REJECT-DROP",
  "PASS",
  "DIRECT",
  "\u{1F1E8}\u{1F1F3} \u76F4\u8FDE | \u53CC\u6808",
  "\u{1F1E8}\u{1F1F3} \u76F4\u8FDE | IPv4\u4F18\u5148",
  "\u{1F1E8}\u{1F1F3} \u76F4\u8FDE | IPv6\u4F18\u5148",
  "\u{1F1E8}\u{1F1F3} \u76F4\u8FDE | \u4EC5IPv4",
  "\u{1F1E8}\u{1F1F3} \u76F4\u8FDE | \u4EC5IPv6",
  ...REGION_DEFS.map(([n]) => n),
  ...REGION_DEFS.map(([n]) => n + "-\u81EA\u52A8\u9009\u62E9"),
  ...EXTRA_DEFS.map((d) => d.name),
  ...EXTRA_DEFS.map((d) => d.name + "-\u81EA\u52A8\u9009\u62E9"),
  "\u5176\u4ED6\u8282\u70B9-\u81EA\u52A8\u9009\u62E9"
]);
function preparePlainNodes(nodes) {
  const kept = [];
  const renameMap = /* @__PURE__ */ new Map();
  const used = /* @__PURE__ */ new Set();
  for (const node of nodes) {
    const raw = String(node.name ?? "");
    const t = String(node.type ?? "").toLowerCase();
    if (t === "direct" || t === "reject") continue;
    if (!keepPlainNode(raw)) continue;
    let nn = normalizePlainName(raw);
    if (RESERVED_NAMES.has(nn)) {
      let cand = "\u8282\u70B9-" + nn;
      let i = 2;
      while (used.has(cand) || RESERVED_NAMES.has(cand)) {
        cand = "\u8282\u70B9-" + nn + "-" + i++;
      }
      nn = cand;
    }
    if (!renameMap.has(raw)) renameMap.set(raw, nn);
    if (used.has(nn)) continue;
    used.add(nn);
    kept.push(nn === raw ? node : { ...node, name: nn });
  }
  return { nodes: kept, renameMap };
}
var EXIT_MARK = "\u26D3/ ";
function dedupeChainNames(entryNames, exitNames, extraReserved = [], markExits = true) {
  const used = /* @__PURE__ */ new Set(
    [...RESERVED_NAMES, ...CHAIN_GROUPS, ...extraReserved]
  );
  const claim = (raw) => {
    let base = String(raw ?? "");
    if (!base) base = "\u8282\u70B9";
    if (!used.has(base)) {
      used.add(base);
      return base;
    }
    let i = 2;
    let cand = `${base} (${i})`;
    while (used.has(cand)) cand = `${base} (${++i})`;
    used.add(cand);
    return cand;
  };
  const mark = (raw) => {
    const base = String(raw ?? "") || "\u8282\u70B9";
    return base.startsWith(EXIT_MARK) ? base : EXIT_MARK + base;
  };
  return [
    entryNames.map(claim),
    exitNames.map((n) => claim(markExits ? mark(n) : n))
  ];
}
var MEMBER_TOKENS = /* @__PURE__ */ new Set(["@ENTRIES@", "@EXITS@", "@ALL@", "@POOL@"]);
var LINK_ALPHABET = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
var CODE_CHARS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_";
var MANIFEST = rules_manifest_default;
var DST_SET = new Set(MANIFEST.map((e) => e.dst));
var STAGE = { cur: "-" };
var ECH_CFG_CACHE = /* @__PURE__ */ new Map();
var LOGO_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" role="img" aria-label="Subscription Converter">\n  <defs>\n    <linearGradient id="g" x1="0" y1="1" x2="1" y2="0">\n      <stop offset="0" stop-color="#2dd4bf"/>\n      <stop offset="1" stop-color="#3b82f6"/>\n    </linearGradient>\n  </defs>\n  <rect x="4" y="4" width="88" height="88" rx="22" fill="url(#g)"/>\n  <path d="M31 63 C31 33 65 63 65 33" fill="none" stroke="#ffffff" stroke-width="6.5" stroke-linecap="round"/>\n  <circle cx="31" cy="63" r="7.5" fill="#ffffff"/>\n  <circle cx="65" cy="33" r="7.5" fill="none" stroke="#ffffff" stroke-width="5"/>\n  <circle cx="65" cy="33" r="2.2" fill="#ffffff"/>\n</svg>';
var PAGE = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>\u8BA2\u9605\u8F6C\u6362</title>
<link rel="icon" type="image/svg+xml" href="/logo.svg">
<style>
:root{color-scheme:dark}
*{box-sizing:border-box}
body{font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,"PingFang SC","Microsoft YaHei",sans-serif;background:#060809;color:#eef6f5;margin:0;padding:24px 16px 40px}
.wrap{max-width:600px;margin:0 auto}
h1{font-size:31px;font-weight:800;letter-spacing:.05em;text-align:center;margin:0 0 8px;background:linear-gradient(90deg,#2dd4bf,#3b82f6);-webkit-background-clip:text;background-clip:text;color:transparent}
.sub{color:#a3bab5;font-size:14px;margin:0;text-align:center}
.hero{text-align:center;margin:10px 0 22px}
.hero .logo{width:64px;height:64px}
.hero-badge{display:inline-block;font-size:11px;letter-spacing:.28em;color:#5eead4;border:1px solid rgba(45,212,191,.45);background:rgba(20,184,166,.10);padding:5px 12px 5px 15px;border-radius:999px;margin-bottom:14px}
.hero::after{content:"";display:block;width:64px;height:3px;border-radius:2px;margin:16px auto 0;background:linear-gradient(90deg,#2dd4bf,#3b82f6)}
.card{background:#0c1113;border:1px solid #1f2a2f;border-radius:12px;padding:16px;margin-bottom:16px}
.card h2{font-size:15px;margin:0 0 10px;color:#eef6f5}
.restore{display:flex;gap:8px}
.restore input{flex:1}
.tabs{display:flex;gap:8px;margin-bottom:16px}
.tabs button{flex:1;padding:11px;border:1px solid #31424a;border-radius:10px;background:#11181b;color:#c3d2d0;font-size:15px;cursor:pointer}
.tabs button.on{background:linear-gradient(135deg,#14b8a6,#2563eb);color:#fff;border-color:#14b8a6}
label{display:block;margin:16px 0 6px;color:#c3d2d0;font-size:14px}
label:first-of-type{margin-top:4px}
select,textarea,input{width:100%;padding:10px;border-radius:8px;border:1px solid #31424a;background:#11181b;color:#eef6f5;font-size:15px}
select,textarea,input{transition:box-shadow .3s ease,border-color .3s ease}
select:focus,textarea:focus,input:focus{outline:none;border-color:#14b8a6;box-shadow:0 0 0 1.5px #14b8a6,0 0 0 6px rgba(20,184,166,.15)}
textarea{resize:vertical;font-family:inherit;line-height:1.5}
.ta-wrap{position:relative}
.clear{position:absolute;top:6px;right:6px;padding:3px 10px;border:1px solid #31424a;border-radius:6px;background:#162024;color:#a3bab5;font-size:12px;cursor:pointer}
.go{margin-top:18px;width:100%;padding:13px;border:0;border-radius:10px;background:linear-gradient(135deg,#14b8a6,#2563eb);color:#fff;font-size:16px;cursor:pointer}
.go:disabled{opacity:.55;cursor:wait}
.err{display:none;color:#ef4444;font-size:14px;margin-top:10px}
.ok{display:none;color:#22c55e;font-size:14px;margin-top:10px}
.out{margin-top:18px;display:none}
.link-row{background:#11181b;border:1px solid #1f2a2f;border-radius:10px;padding:12px;margin-top:10px}
.link-row .tag{font-size:12px;color:#2dd4bf;margin-bottom:6px}
.link-row .u{word-break:break-all;font-size:13px;color:#eef6f5;font-family:"JetBrains Mono",ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
.link-row .ops{display:flex;gap:8px;margin-top:10px}
.link-row .ops button,.link-row .ops a{flex:1;padding:9px;border:0;border-radius:8px;background:#1b272c;color:#eef6f5;font-size:14px;text-align:center;text-decoration:none;cursor:pointer}
.link-row .ops a.imp{background:linear-gradient(135deg,#14b8a6,#2563eb);color:#fff}
.note{color:#a3bab5;font-size:13px;margin-top:10px;line-height:1.6}
/* Lucian UX/UI Prompt #008, #244, #434, #438 \xB7 MIT License */
@keyframes ux-shake{15%,85%{transform:translateX(-2px)}30%,70%{transform:translateX(5px)}45%,55%{transform:translateX(-7px)}}
.is-bad{box-shadow:0 0 0 1.5px #ef4444,0 0 0 6px rgba(239,68,68,.14)!important;border-color:#ef4444!important;animation:ux-shake .45s cubic-bezier(.36,.07,.19,.97)}
#secN.is-busy textarea,#secN.is-busy select,#secN.is-busy input,#secC.is-busy textarea,#secC.is-busy select,#secC.is-busy input{opacity:.55;pointer-events:none}
.go{position:relative}
.go .go-l{display:block;transition:opacity .22s ease,filter .22s ease,transform .3s ease}
.go[data-s="busy"] .go-l,.go[data-s="ok"] .go-l{opacity:0;filter:blur(4px);transform:scale(.92)}
.go-sp{position:absolute;left:50%;top:50%;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;border:2.5px solid rgba(255,255,255,.28);border-top-color:#fff;opacity:0;pointer-events:none;animation:ux-spin .75s linear infinite;transition:opacity .2s ease}
@keyframes ux-spin{to{transform:rotate(360deg)}}
.go[data-s="busy"] .go-sp{opacity:1;transition-delay:.15s}
.go-ck{position:absolute;left:50%;top:50%;width:22px;height:22px;margin:-11px 0 0 -11px;fill:none;stroke:#fff;stroke-width:2.8;stroke-linecap:round;stroke-linejoin:round;opacity:0;transform:scale(.4);pointer-events:none;transition:opacity .2s ease,transform .4s cubic-bezier(.34,1.6,.5,1)}
.go-ck path{stroke-dasharray:20;stroke-dashoffset:20;transition:stroke-dashoffset .38s ease .12s}
.go[data-s="ok"]{background:#10b981;animation:ux-pop .5s cubic-bezier(.34,1.7,.5,1)}
@keyframes ux-pop{40%{transform:scale(1.03)}}
.go[data-s="ok"] .go-ck{opacity:1;transform:none}
.go[data-s="ok"] .go-ck path{stroke-dashoffset:0}
.go-ring{position:absolute;inset:0;border-radius:inherit;box-shadow:0 0 0 2px #10b981;opacity:0;pointer-events:none}
.go[data-s="ok"] .go-ring{animation:ux-ring .7s ease .1s}
@keyframes ux-ring{0%{opacity:.7;transform:scale(1)}100%{opacity:0;transform:scale(1.12)}}
.link-row .ops button.cp{display:flex;align-items:center;justify-content:center;gap:6px}
.cp-ic{position:relative;width:16px;height:16px;flex:none}
.cp-ic svg{position:absolute;inset:0;width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;transition:opacity .25s ease,transform .5s cubic-bezier(.34,1.45,.64,1)}
.cp-ic .cp-ok{opacity:0;transform:scale(.4) rotate(-30deg)}
.cp-ic .cp-ok path{stroke-width:2.6;stroke-dasharray:22;stroke-dashoffset:22;transition:stroke-dashoffset .4s ease .1s}
button.cp.is-copied{background:rgba(16,185,129,.22)!important;color:#4ade80!important}
button.cp.is-copied .cp-i{opacity:0;transform:scale(.4) rotate(30deg)}
button.cp.is-copied .cp-ok{opacity:1;transform:none}
button.cp.is-copied .cp-ok path{stroke-dashoffset:0}
@media (prefers-reduced-motion: reduce){.is-bad,.go[data-s="ok"],.go[data-s="ok"] .go-ring{animation:none}.go-sp{animation-duration:1.4s}}
.hide{display:none}
footer{color:#5d726d;font-size:13px;margin-top:24px;line-height:1.6}
footer a{color:#5eead4}
.updatenote{display:flex;gap:10px;align-items:center;background:rgba(20,184,166,.12);border:1px solid rgba(45,212,191,.45);color:#eef6f5;border-radius:10px;padding:10px 12px;margin-bottom:14px;font-size:14px}
.updatenote a{color:#5eead4}
.updatenote button{margin-left:auto;background:#1b272c;color:#eef6f5;border:0;border-radius:8px;padding:6px 12px;cursor:pointer}
/* \u7ED3\u6784\u5C42 (2.2): \u53CC\u5217 \u2014 \u4E3B\u8868\u5355\u5DE6, \u6062\u590D\u5361\u53F3\u8F68 */
.wrap{max-width:860px}
.wrap>.card{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:12px 16px;margin-bottom:16px}
.wrap>.card h2{margin:0;font-size:14px;white-space:nowrap}
.wrap>.card .restore{flex:1;min-width:220px}
.wrap>.card .err,.wrap>.card .ok{flex-basis:100%;margin-top:2px}
</style>
</head>
<body>
<div class="wrap">
<div id="updatenote" class="hide"></div>
<div id="fillnote" class="hide"></div>
<header class="hero">
<img class="logo" src="/logo.svg" alt="Subscription Converter">
<div class="hero-badge">SUBSCRIPTION CONVERTER</div>
<h1>\u8BA2\u9605\u8F6C\u6362</h1>
<p class="sub">\u628A\u8282\u70B9\u3001\u8BA2\u9605\u8F6C\u6210\u5BA2\u6237\u7AEF\u80FD\u76F4\u63A5\u7528\u7684\u8BA2\u9605\u94FE\u63A5\uFF0C\u652F\u6301\u666E\u901A\u8F6C\u6362\u4E0E\u94FE\u5F0F\u4EE3\u7406\u3002</p>
<p class="note" style="text-align:center">\u652F\u6301\u8F93\u5165\uFF1AShadowsocks\u3001SSR\u3001VMess\u3001VLESS\u3001Trojan\u3001Hysteria\u3001Hysteria2\u3001TUIC\u3001AnyTLS\u3001Snell\u3001NaiveProxy\u3001SOCKS5\u3001GOST Relay\u3001HTTP(S) \u7AEF\u70B9\u3001WireGuard / WARP\uFF08.conf \u6216 wireguard:// \u94FE\u63A5\uFF09\u3001MASQUE\uFF08Mihomo YAML \u8282\u70B9\u6216 WARP MASQUE \u8D26\u53F7 JSON\uFF0C\u4EC5\u8F93\u51FA Mihomo\uFF09\uFF1B\u4E5F\u53EF\u6574\u5757\u7C98\u8D34 Clash YAML\u3001sing-box JSON\u3001base64 \u8BA2\u9605\u3002Quantumult X \u4E0D\u652F\u6301 WireGuard / MASQUE\u3002</p>
</header>

<div class="card">
<h2>\u5DF2\u6709\u77ED\u94FE\uFF1F\u6062\u590D\u4E0A\u6B21\u7684\u586B\u5199</h2>
<div class="restore">
<input id="rcode" placeholder="\u7C98\u8D34\u77ED\u7801\u6216\u5B8C\u6574\u94FE\u63A5">
<button class="go" style="margin-top:0;width:auto;padding:10px 18px" onclick="restore()">\u6062\u590D</button>
</div>
<div class="err" id="rerr">\u6CA1\u627E\u5230\u8FD9\u4E2A\u77ED\u7801</div>
<div class="ok" id="rok">\u5DF2\u6062\u590D\u5230\u4E0B\u65B9\u8868\u5355\uFF0C\u53EF\u4FEE\u6539\u540E\u91CD\u65B0\u751F\u6210</div>
</div>

<div class="tabs">
<button id="tabN" class="on" onclick="mode('n')">\u666E\u901A\u8F6C\u6362</button>
<button id="tabC" onclick="mode('c')">\u94FE\u5F0F\u4EE3\u7406</button>
</div>

<div id="secN">
<label>\u8282\u70B9 / \u8BA2\u9605\uFF08\u6BCF\u884C\u4E00\u4E2A\uFF0C\u53EF\u4EFB\u610F\u6DF7\u586B\uFF09</label>
<div class="ta-wrap"><textarea id="u" rows="6" placeholder="ss://...&#10;trojan://...&#10;wireguard://... \u6216\u6574\u5757\u7C98\u8D34 WireGuard .conf&#10;https://\u8BA2\u9605\u5730\u5740"></textarea><button class="clear" onclick="clr('u')">\u6E05\u7A7A</button></div>
<label>\u76EE\u6807\u683C\u5F0F</label>
<select id="t">
<option value="clash">Clash / Mihomo</option>
<option value="singbox">sing-box</option>
<option value="v2ray">V2Ray</option>
<option value="surge">Surge</option>
<option value="loon">Loon</option>
<option value="quanx">Quantumult X</option>
</select>
<label>\u81EA\u5B9A\u4E49\u540E\u7F00\uFF08\u53EF\u9009\uFF0C\u4E0D\u586B\u5219\u968F\u673A\uFF09</label>
<input id="codeN" placeholder="\u5982 home\uFF0C\u53EA\u7528\u5B57\u6BCD\u3001\u6570\u5B57\u3001-\u3001_">
<label>\u8BA2\u9605\u540D\uFF08\u53EF\u9009\uFF0C\u5BFC\u5165\u5BA2\u6237\u7AEF\u65F6\u663E\u793A\u7684\u540D\u5B57\uFF09</label>
<input id="nameN" placeholder="\u5982 UR\u4E39\u4F5B">
<label>\u6D41\u91CF\uFF08\u53EF\u9009\uFF0C\u586B\u603B\u91CF\uFF0C\u5BA2\u6237\u7AEF\u91CC\u4F1A\u663E\u793A\u989D\u5EA6\uFF09</label>
<input id="trafficN" placeholder="\u5982 100G\u30011TB\u3001500M\uFF0C\u4E0D\u586B\u5355\u4F4D\u6309 GB">
<label>\u5DF2\u7528\uFF08\u53EF\u9009\uFF0C\u6E90\u8BA2\u9605\u62A5\u4E0D\u51FA\u7528\u91CF\u65F6\u624B\u586B\uFF0C\u5BA2\u6237\u7AEF\u91CC\u663E\u793A\u5DF2\u7528\u591A\u5C11\uFF09</label>
<input id="usedN" placeholder="\u5982 20G\uFF0C\u4E0D\u586B\u5355\u4F4D\u6309 GB">
<label>\u5230\u671F\uFF08\u53EF\u9009\uFF0C\u81EA\u5EFA\u8BA2\u9605\u81EA\u5DF1\u586B\uFF0C\u5BA2\u6237\u7AEF\u91CC\u663E\u793A\u5230\u671F\u65E5\uFF09</label>
<input type="date" id="expireN">
<label><input type="checkbox" id="xpacketN" style="width:auto"> xhttp stream \u6A21\u5F0F\u81EA\u52A8\u6539 packet-up\uFF08\u670D\u52A1\u7AEF\u5728 Cloudflare \u8FB9\u7F18\u4E4B\u540E\u65F6 stream \u6A21\u5F0F\u4F1A\u5361\u6B7B\uFF0C\u52FE\u9009\u5373\u540C\u610F\u81EA\u52A8\u6539\uFF09</label>
<button class="go" id="goN" data-s="idle" onclick="genN()"><span class="go-l">\u751F\u6210\u8F6C\u6362\u94FE\u63A5</span><i class="go-sp" aria-hidden="true"></i><svg class="go-ck" viewBox="0 0 24 24" aria-hidden="true"><path d="m5.5 12.5 4.5 4.5 8.5-9.5"/></svg><i class="go-ring" aria-hidden="true"></i></button>
<div class="err" id="errN"></div>
<div class="out" id="outN"></div>
</div>

<div id="secC" class="hide">
<label>\u5165\u53E3\uFF08\u6BCF\u884C\u4E00\u4E2A\uFF0C\u53EF\u6DF7\u586B\u8282\u70B9\u4E0E\u8BA2\u9605\uFF09</label>
<div class="ta-wrap"><textarea id="ein" rows="4" placeholder="\u94FE\u7684\u7B2C\u4E00\u7AD9\uFF0C\u5982\u65E5\u672C\u5165\u53E3\u8282\u70B9\u6216\u5165\u53E3\u8BA2\u9605"></textarea><button class="clear" onclick="clr('ein')">\u6E05\u7A7A</button></div>
<label>\u51FA\u53E3\uFF08\u6BCF\u884C\u4E00\u4E2A\uFF0C\u53EF\u6DF7\u586B\u8282\u70B9\u4E0E\u8BA2\u9605\uFF09</label>
<div class="ta-wrap"><textarea id="eout" rows="4" placeholder="\u94FE\u7684\u7B2C\u4E8C\u7AD9\uFF0C\u5982\u7F8E\u56FD\u51FA\u53E3\u8282\u70B9\u6216\u51FA\u53E3\u8BA2\u9605"></textarea><button class="clear" onclick="clr('eout')">\u6E05\u7A7A</button></div>
<label>\u76EE\u6807\u683C\u5F0F</label>
<select id="tc">
<option value="singbox">sing-box</option>
<option value="clash">Mihomo / Clash</option>
<option value="surge">Surge</option>
<option value="loon">Loon</option>
<option value="quanx">Quantumult X</option>
</select>
<label>\u81EA\u5B9A\u4E49\u540E\u7F00\uFF08\u53EF\u9009\uFF0C\u4E0D\u586B\u5219\u968F\u673A\uFF09</label>
<input id="codeC" placeholder="\u5982 chain\uFF0C\u53EA\u7528\u5B57\u6BCD\u3001\u6570\u5B57\u3001-\u3001_">
<label>\u8BA2\u9605\u540D\uFF08\u53EF\u9009\uFF0C\u5BFC\u5165\u5BA2\u6237\u7AEF\u65F6\u663E\u793A\u7684\u540D\u5B57\uFF09</label>
<input id="nameC" placeholder="\u5982 UR\u4E39\u4F5B">
<label>\u6D41\u91CF\uFF08\u53EF\u9009\uFF0C\u586B\u603B\u91CF\uFF0C\u5BA2\u6237\u7AEF\u91CC\u4F1A\u663E\u793A\u989D\u5EA6\uFF09</label>
<input id="trafficC" placeholder="\u5982 100G\u30011TB\u3001500M\uFF0C\u4E0D\u586B\u5355\u4F4D\u6309 GB">
<label>\u5DF2\u7528\uFF08\u53EF\u9009\uFF0C\u6E90\u8BA2\u9605\u62A5\u4E0D\u51FA\u7528\u91CF\u65F6\u624B\u586B\uFF0C\u5BA2\u6237\u7AEF\u91CC\u663E\u793A\u5DF2\u7528\u591A\u5C11\uFF09</label>
<input id="usedC" placeholder="\u5982 20G\uFF0C\u4E0D\u586B\u5355\u4F4D\u6309 GB">
<label>\u5230\u671F\uFF08\u53EF\u9009\uFF0C\u81EA\u5EFA\u8BA2\u9605\u81EA\u5DF1\u586B\uFF0C\u5BA2\u6237\u7AEF\u91CC\u663E\u793A\u5230\u671F\u65E5\uFF09</label>
<input type="date" id="expireC">
<label><input type="checkbox" id="xpacketC" style="width:auto"> xhttp stream \u6A21\u5F0F\u81EA\u52A8\u6539 packet-up\uFF08\u670D\u52A1\u7AEF\u5728 Cloudflare \u8FB9\u7F18\u4E4B\u540E\u65F6 stream \u6A21\u5F0F\u4F1A\u5361\u6B7B\uFF0C\u52FE\u9009\u5373\u540C\u610F\u81EA\u52A8\u6539\uFF09</label>
<button class="go" id="goC" data-s="idle" onclick="genC()"><span class="go-l">\u751F\u6210\u94FE\u5F0F\u8BA2\u9605\u94FE\u63A5</span><i class="go-sp" aria-hidden="true"></i><svg class="go-ck" viewBox="0 0 24 24" aria-hidden="true"><path d="m5.5 12.5 4.5 4.5 8.5-9.5"/></svg><i class="go-ring" aria-hidden="true"></i></button>
<div class="err" id="errC"></div>
<div class="out" id="outC"></div>
<p class="note">\u94FE\u5F0F\u8FB9\u754C\uFF1A\u6D41\u91CF\u5168\u7A0B\u5165\u53E3\u5230\u51FA\u53E3\uFF0CIPv4 \u4E0D\u7ED5\u5165\u53E3\u3002\u51FA\u53E3\u662F\u7EAF IPv6 \u65F6\uFF0CIPv4 \u76EE\u6807\u53EA\u9760\u51FA\u53E3\u81EA\u5E26\u7684 NAT64\uFF08\u8282\u70B9\u81EA\u8EAB\u7684 dns / remote-dns-resolve / allowed-ips \u7B49\u5B57\u6BB5\u539F\u6837\u4FDD\u7559\uFF09\uFF1B\u4EA7\u7269\u4E0D\u6CE8\u5165\u516C\u5171 DNS64/NAT64\uFF0C\u6CA1\u6709\u81EA\u6709 NAT64 \u5C31\u4E0D\u901A\uFF0C\u4E14\u4E0D\u56DE\u843D\u5165\u53E3\uFF1BIP \u5B57\u9762\u91CF IPv4 \u540C\u6837\u4E0D\u901A\u3002Loon \u53EA\u6709\u9009\u4E2D \u26D3 \u94FE\u5F0F\u4EE3\u7406\u65F6\u624D\u662F\u771F\u94FE\u5F0F\uFF0C\u5355\u72EC\u9009\u94FE\u5F0F\u843D\u5730\u6216\u51FA\u53E3\u8282\u70B9\u4F1A\u7ED5\u8FC7\u5165\u53E3\u76F4\u8FDE\u51FA\u53E3\uFF1BV2Ray \u5206\u4EAB\u94FE\u63A5\u6CA1\u6709\u94FE\u5F0F\u6982\u5FF5\uFF0C\u94FE\u5F0F\u8BF7\u6C42\u964D\u7EA7\u4E3A\u53EA\u53D1\u51FA\u53E3\u8282\u70B9\u94FE\u63A5\uFF0C\u5165\u53E3\u88AB\u4E22\u5F03\u3002</p>
<p class="note">\u751F\u6210\u7684\u94FE\u63A5\u53EF\u76F4\u63A5\u5F53\u8BA2\u9605\u5730\u5740\u586B\u8FDB\u5BA2\u6237\u7AEF\uFF0C\u6BCF\u6B21\u66F4\u65B0\u90FD\u4F1A\u91CD\u65B0\u6309\u5165\u53E3\u5230\u51FA\u53E3\u4E32\u597D\u3002\u77ED\u94FE\u91CC\u7684\u5B57\u6BCD\u4EE3\u8868\u683C\u5F0F\uFF1A/m/ Mihomo\u3001/s/ sing-box\u3001/v/ V2Ray\u3001/g/ Surge\u3001/l/ Loon\u3001/q/ Quantumult X\uFF0C\u540C\u4E00\u4E2A\u7801\u6539\u5B57\u6BCD\u5C31\u80FD\u5207\u6362\u683C\u5F0F\uFF0C\u4E0D\u7528\u91CD\u65B0\u751F\u6210\uFF1B/c/ \u662F\u81EA\u9002\u5E94\u94FE\u63A5\uFF1A\u6309\u6765\u53D6\u8BA2\u9605\u7684\u5BA2\u6237\u7AEF\u81EA\u52A8\u51FA\u5BF9\u5E94\u683C\u5F0F\uFF0C\u8BA4\u4E0D\u51FA\u65F6\u6309\u751F\u6210\u65F6\u9009\u7684\u683C\u5F0F\u51FA\u3002</p>
</div>

<footer>\u8FD0\u884C\u5728\u4F60\u81EA\u5DF1\u7684 Cloudflare \u8D26\u53F7\u4E0A\uFF08Workers + KV\uFF09\uFF0C\u8BA2\u9605\u5185\u5BB9\u53EA\u4FDD\u5B58\u5728\u4F60\u7684 KV \u4E2D\uFF0C\u4E0D\u7ECF\u8FC7\u4EFB\u4F55\u7B2C\u4E09\u65B9\u3002<br>v1.1.50 \xB7 \u4ED3\u5E93 <a href="https://github.com/dukangalex/subscription-chain-converter-cf" target="_blank" rel="noopener">GitHub</a> \xB7 \u9891\u9053 <a href="https://t.me/AngelaNexus" target="_blank" rel="noopener">Telegram @AngelaNexus</a></footer>
</div>
<script>
function $(id){return document.getElementById(id)}
function mode(m){
  $("secN").className = m==="n" ? "" : "hide";
  $("secC").className = m==="c" ? "" : "hide";
  $("tabN").className = m==="n" ? "on" : "";
  $("tabC").className = m==="c" ? "on" : "";
}
function clr(id){$(id).value="";$(id).focus()}
function lines(id){
  return $(id).value.split(/\\n+/).map(function(s){return s.trim()}).filter(function(s){return s.length>0});
}
function itemsOf(id){
  var t=$(id).value.trim();
  if(t && (t.charAt(0)==="{" || /(^|\\n)\\s*proxies\\s*:/.test(t) || /[interface]/i.test(t) || (/\\btype\\s*:/.test(t) && /\\bserver\\s*:/.test(t)))) return [t];
  return lines(id);
}
function showErr(id,msg){var e=$(id);e.textContent=msg;e.style.display="block"}
function hideErr(id){$(id).style.display="none"}
function extractCode(s){
  s=(s||"").trim();
  if(!s) return "";
  s=s.split(/[?#]/)[0];
  var parts=s.split("/").filter(function(p){return p.length>0});
  return parts.length?parts[parts.length-1]:"";
}
function fmtExpire(ts){var d=new Date((+ts+8*3600)*1000);function p(n){return (n<10?"0":"")+n}return d.getUTCFullYear()+"-"+p(d.getUTCMonth()+1)+"-"+p(d.getUTCDate())}
function fmtTraffic(b){var u=["B","KB","MB","GB","TB"],i=0;b=+b||0;while(b>=1000&&i<4){b/=1000;i++}return (Math.round(b*10)/10)+u[i]}
function restore(){
  var code=extractCode($("rcode").value);
  $("rerr").style.display="none";$("rok").style.display="none";
  if(!code){$("rerr").style.display="block";flagField($("rcode"),true);return}
  fetch("/api/link/"+encodeURIComponent(code)).then(function(r){
    if(!r.ok) throw new Error("nf");
    return r.json();
  }).then(function(rec){
    if(rec.kind==="chain"){
      mode("c");
      $("ein").value=(rec.entry||"").split("|").join("\\n");
      $("eout").value=(rec.exit||"").split("|").join("\\n");
      if(rec.target) $("tc").value=rec.target;
      $("codeC").value=code;
      if(rec.name) $("nameC").value=rec.name;
      if(rec.traffic) $("trafficC").value=fmtTraffic(rec.traffic);
      if(rec.used) $("usedC").value=fmtTraffic(rec.used);
      if(rec.expire) $("expireC").value=fmtExpire(rec.expire);
      if(rec.xpacket) $("xpacketC").checked=true;
    }else{
      mode("n");
      $("u").value=(rec.url||"").split("|").join("\\n");
      if(rec.target) $("t").value=rec.target;
      $("codeN").value=code;
      if(rec.name) $("nameN").value=rec.name;
      if(rec.traffic) $("trafficN").value=fmtTraffic(rec.traffic);
      if(rec.used) $("usedN").value=fmtTraffic(rec.used);
      if(rec.expire) $("expireN").value=fmtExpire(rec.expire);
      if(rec.xpacket) $("xpacketN").checked=true;
    }
    $("rok").style.display="block";
  }).catch(function(){
    $("rerr").style.display="block";flagField($("rcode"),true);
  });
}
function copyText(btn,txt){
  function done(){btn.classList.add("is-copied");var tx=btn.querySelector(".cp-tx");if(tx)tx.textContent="\u5DF2\u590D\u5236";setTimeout(function(){btn.classList.remove("is-copied");if(tx)tx.textContent="\u590D\u5236\u94FE\u63A5"},1800)}
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(txt).then(done).catch(function(){fallback()});
  }else{fallback()}
  function fallback(){
    var ta=document.createElement("textarea");
    ta.value=txt;document.body.appendChild(ta);ta.select();
    try{document.execCommand("copy");done()}catch(e){}
    document.body.removeChild(ta);
  }
}
function linkRow(tag,url,imp){
  var row=document.createElement("div");row.className="link-row";
  var t=document.createElement("div");t.className="tag";t.textContent=tag;row.appendChild(t);
  var u=document.createElement("div");u.className="u";u.textContent=url;row.appendChild(u);
  var ops=document.createElement("div");ops.className="ops";
  var cp=document.createElement("button");cp.className="cp";cp.innerHTML="<span class=\\"cp-ic\\"><svg class=\\"cp-i\\" viewBox=\\"0 0 24 24\\" aria-hidden=\\"true\\"><rect x=\\"8.5\\" y=\\"8.5\\" width=\\"11\\" height=\\"11\\" rx=\\"2.5\\"/><path d=\\"M15.5 8.5V6.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2\\"/></svg><svg class=\\"cp-ok\\" viewBox=\\"0 0 24 24\\" aria-hidden=\\"true\\"><path d=\\"M5.5 12.5l4.2 4.2L18.5 8\\"/></svg></span><span class=\\"cp-tx\\">\u590D\u5236\u94FE\u63A5</span>";
  cp.onclick=function(){copyText(cp,url)};
  ops.appendChild(cp);
  var op=document.createElement("button");op.textContent="\u6253\u5F00\u94FE\u63A5";
  op.onclick=function(){location.href=url};
  ops.appendChild(op);
  if(imp){
    var a=document.createElement("a");a.className="imp";a.textContent=imp.label;a.href=imp.href;
    ops.appendChild(a);
  }
  row.appendChild(ops);
  return row;
}
function render(outId,rows,note){
  var out=$(outId);out.innerHTML="";
  rows.forEach(function(r){out.appendChild(linkRow(r.tag,r.url,r.imp))});
  if(note){
    var n=document.createElement("div");n.className="note";n.textContent=note;out.appendChild(n);
  }
  out.style.display="block";
}
function shorten(body){
  return fetch("/shorten",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)})
    .then(function(r){return r.text().then(function(t){return {ok:r.ok,status:r.status,text:t}})});
}
function countItems(s){return (s||"").split("|").filter(function(x){return x.trim().length>0}).length}
function firstHostOf(s){
  var f=((s||"").split("|")[0]||"").split("#")[0];
  var m=f.match(/^[a-zA-Z][a-zA-Z0-9+.-]*:\\/\\/(?:[^@/?#]*@)?([^/:?#]+)/);
  return m?m[1]:f.slice(0,40);
}
function describeOld(code,rec){
  var head="\u540E\u7F00\u300C"+code+"\u300D\u662F\u4F60\u4E4B\u524D\u751F\u6210\u8FC7\u7684\u4E00\u6761";
  var tail="\u8981\u7EE7\u7EED\u7528\u8FD9\u4E2A\u540E\u7F00\uFF0C\u5C31\u70B9\u300C\u7EE7\u7EED\u7528\u8FD9\u4E2A\u540E\u7F00\u300D\uFF1A\u4F1A\u7528\u8FD9\u6B21\u586B\u5199\u7684\u5185\u5BB9\u66F4\u65B0\u5B83\uFF0C\u8BA2\u9605\u5730\u5740\u4FDD\u6301\u4E0D\u53D8\uFF0C\u5DF2\u7ECF\u5BFC\u5165\u7684\u5BA2\u6237\u7AEF\u4E0D\u7528\u6539\uFF0C\u4E0B\u6B21\u66F4\u65B0\u5C31\u4F1A\u62FF\u5230\u65B0\u5185\u5BB9\u3002\u4E0D\u60F3\u7528\u5C31\u6362\u4E2A\u540E\u7F00\uFF0C\u4F60\u4E4B\u524D\u7684\u94FE\u63A5\u4E0D\u53D7\u5F71\u54CD\u3002";
  if(!rec) return head+"\u94FE\u63A5\u3002"+tail;
  var kind=rec.kind==="chain"?"\u94FE\u5F0F\u4EE3\u7406":"\u666E\u901A\u8F6C\u6362";
  var bits=[];
  if(rec.kind==="chain"){
    bits.push("\u5165\u53E3 "+countItems(rec.entry)+" \u6761\u3001\u51FA\u53E3 "+countItems(rec.exit)+" \u6761");
  }else{
    bits.push("\u5171 "+countItems(rec.url)+" \u6761\u8F93\u5165");
    var h=firstHostOf(rec.url); if(h) bits.push("\u7B2C\u4E00\u6761\u6765\u81EA "+h);
  }
  if(rec.created) bits.push("\u751F\u6210\u4E8E "+String(rec.created).slice(0,10));
  return head+kind+"\u94FE\u63A5\uFF08"+bits.join("\uFF0C")+"\uFF09\u3002"+tail;
}
function askOverwrite(sec,code,retry,codeInputId){
  var out=$(sec==="N"?"outN":"outC");out.innerHTML="";
  var box=document.createElement("div");box.className="link-row";
  var t=document.createElement("div");t.className="tag";t.textContent="\u8FD9\u4E2A\u540E\u7F00\u5DF2\u7ECF\u6709\u4F60\u7684\u4E00\u6761\u94FE\u63A5\u4E86";box.appendChild(t);
  var u=document.createElement("div");u.className="u";u.style.fontFamily="inherit";u.textContent="\u6B63\u5728\u8BFB\u53D6\u8FD9\u6761\u65E7\u94FE\u63A5\u7684\u5185\u5BB9\u2026";box.appendChild(u);
  var ops=document.createElement("div");ops.className="ops";
  var b1=document.createElement("button");b1.textContent="\u7EE7\u7EED\u7528\u8FD9\u4E2A\u540E\u7F00";b1.onclick=function(){retry()};
  var b2=document.createElement("button");b2.textContent="\u6362\u4E2A\u540E\u7F00";b2.onclick=function(){out.style.display="none";var i=$(codeInputId);i.focus();i.select();showErr(sec==="N"?"errN":"errC","\u5DF2\u53D6\u6D88\u3002\u6362\u4E2A\u540E\u7F00\u4F1A\u751F\u6210\u65B0\u5730\u5740\uFF0C\u4F60\u4E4B\u524D\u7684\u94FE\u63A5\u4E0D\u53D7\u5F71\u54CD")};
  ops.appendChild(b1);ops.appendChild(b2);box.appendChild(ops);out.appendChild(box);out.style.display="block";
  fetch("/api/link/"+encodeURIComponent(code)).then(function(r){return r.ok?r.json():null}).then(function(rec){u.textContent=describeOld(code,rec)}).catch(function(){u.textContent=describeOld(code,null)});
}
var RM=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function goState(btn,s){btn.dataset.s=s;if(s==="busy"){btn.setAttribute("aria-busy","true")}else{btn.removeAttribute("aria-busy")}}
function flagField(el,jump){
  if(!el)return;
  el.classList.remove("is-bad");void el.offsetWidth;el.classList.add("is-bad");
  if(jump){el.scrollIntoView({behavior:RM?"auto":"smooth",block:"center"});
  setTimeout(function(){try{el.focus({preventScroll:true})}catch(e){el.focus()}},RM?0:280)}
  el.addEventListener("input",function h(){el.classList.remove("is-bad");el.removeEventListener("input",h)});
}
function clearFlags(sec){Array.prototype.forEach.call(sec.querySelectorAll(".is-bad"),function(x){x.classList.remove("is-bad")})}
function genN(){attemptN(false)}
function attemptN(force){
  var it=itemsOf("u");hideErr("errN");clearFlags($("secN"));
  if(!it.length){showErr("errN","\u5148\u7C98\u8D34\u8282\u70B9\u6216\u8BA2\u9605\u94FE\u63A5");flagField($("u"),true);return}
  var tg=$("t").value, cd=$("codeN").value.trim(), nm=$("nameN").value.trim(), tf=$("trafficN").value.trim(), ud=$("usedN").value.trim(), ex=$("expireN").value, xp=$("xpacketN").checked;
  var body={target:tg,url:it.join("|")}; if(cd)body.code=cd; if(force)body.force=true; if(nm)body.name=nm; if(tf)body.traffic=tf; if(ud)body.used=ud; if(ex)body.expire=ex; if(xp)body.xhttp_packet=1;
  var btn=$("goN");btn.disabled=true;goState(btn,"busy");$("secN").classList.add("is-busy");
  shorten(body).then(function(res){
    if(res.ok){goState(btn,"ok");
      var url=res.text.trim(), code=extractCode(url);
      if(code){
        var rows=[
          {tag:"\u81EA\u9002\u5E94\uFF08\u63A8\u8350\uFF09",url:location.origin+"/c/"+code},
          {tag:"Mihomo",url:location.origin+"/m/"+code,imp:{label:"\u4E00\u952E\u5BFC\u5165 Clash",href:"clash://install-config?url="+encodeURIComponent(location.origin+"/m/"+code)}},
          {tag:"sing-box",url:location.origin+"/s/"+code,imp:{label:"\u4E00\u952E\u5BFC\u5165 sing-box",href:"sing-box://import-remote-profile?url="+encodeURIComponent(location.origin+"/s/"+code)}},
          {tag:"V2Ray",url:location.origin+"/v/"+code},
          {tag:"Surge",url:location.origin+"/g/"+code},
          {tag:"Loon",url:location.origin+"/l/"+code},
          {tag:"Quantumult X",url:location.origin+"/q/"+code}
        ];
        render("outN",rows,force?"\u5DF2\u7528\u539F\u540E\u7F00\u66F4\u65B0\uFF1A\u8BA2\u9605\u5730\u5740\u6CA1\u6709\u53D8\uFF0C\u5BA2\u6237\u7AEF\u4E0B\u6B21\u66F4\u65B0\u5C31\u4F1A\u62FF\u5230\u65B0\u5185\u5BB9":"\u77ED\u94FE\u91CC\u7684\u5B57\u6BCD\u4EE3\u8868\u683C\u5F0F\uFF1A/m/ Mihomo\u3001/s/ sing-box\u3001/v/ V2Ray\u3001/g/ Surge\u3001/l/ Loon\u3001/q/ Quantumult X\uFF0C\u540C\u4E00\u4E2A\u7801\u6539\u5B57\u6BCD\u5C31\u80FD\u5207\u6362\u683C\u5F0F\uFF0C\u4E0D\u7528\u91CD\u65B0\u751F\u6210\uFF1B/c/ \u662F\u81EA\u9002\u5E94\u94FE\u63A5\uFF1A\u6309\u6765\u53D6\u8BA2\u9605\u7684\u5BA2\u6237\u7AEF\u81EA\u52A8\u51FA\u5BF9\u5E94\u683C\u5F0F\uFF0C\u8BA4\u4E0D\u51FA\u65F6\u6309\u751F\u6210\u65F6\u9009\u7684\u683C\u5F0F\u51FA\u3002");
      }else{
        render("outN",[{tag:"\u8BA2\u9605\u94FE\u63A5",url:url}],force?"\u5DF2\u7528\u539F\u540E\u7F00\u66F4\u65B0\uFF1A\u8BA2\u9605\u5730\u5740\u6CA1\u6709\u53D8\uFF0C\u5BA2\u6237\u7AEF\u4E0B\u6B21\u66F4\u65B0\u5C31\u4F1A\u62FF\u5230\u65B0\u5185\u5BB9":"");
      }
    }else if(cd){
      if(res.status===409&&!force){askOverwrite("N",cd,function(){attemptN(true)},"codeN")}else{showErr("errN",res.text||"\u751F\u6210\u5931\u8D25");if(cd&&res.status===400)flagField($("codeN"),true)}
    }else{
      var base=(tg==="clash"||tg==="singbox")?"/conv":"/sub";
      var u2=location.origin+base+"?target="+tg+"&url="+encodeURIComponent(it.join("|"))+(nm?"&name="+encodeURIComponent(nm):"")+(tf?"&traffic="+encodeURIComponent(tf):"")+(ud?"&used="+encodeURIComponent(ud):"")+(ex?"&expire="+encodeURIComponent(ex):"")+(xp?"&xhttp_packet=1":"");
      render("outN",[{tag:"\u8BA2\u9605\u94FE\u63A5\uFF08\u957F\u94FE\u63A5\uFF09",url:u2}],"\u77ED\u94FE\u670D\u52A1\u6682\u4E0D\u53EF\u7528\uFF0C\u5DF2\u751F\u6210\u957F\u94FE\u63A5");
    }
  }).catch(function(){
    if(cd){showErr("errN","\u751F\u6210\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5")}
    else{
      var base=(tg==="clash"||tg==="singbox")?"/conv":"/sub";
      var u2=location.origin+base+"?target="+tg+"&url="+encodeURIComponent(it.join("|"))+(nm?"&name="+encodeURIComponent(nm):"")+(tf?"&traffic="+encodeURIComponent(tf):"")+(ud?"&used="+encodeURIComponent(ud):"")+(ex?"&expire="+encodeURIComponent(ex):"")+(xp?"&xhttp_packet=1":"");
      render("outN",[{tag:"\u8BA2\u9605\u94FE\u63A5\uFF08\u957F\u94FE\u63A5\uFF09",url:u2}],"\u77ED\u94FE\u670D\u52A1\u6682\u4E0D\u53EF\u7528\uFF0C\u5DF2\u751F\u6210\u957F\u94FE\u63A5");
    }
  }).finally(function(){
    if(btn.dataset.s==="ok"){setTimeout(function(){goState(btn,"idle");btn.disabled=false;$("secN").classList.remove("is-busy")},RM?350:1000)}
    else{goState(btn,"idle");btn.disabled=false;$("secN").classList.remove("is-busy")}
  });
}
function genC(){attemptC(false)}
function attemptC(force){
  var a=itemsOf("ein"), b=itemsOf("eout");hideErr("errC");clearFlags($("secC"));
  if(!a.length||!b.length){showErr("errC","\u5165\u53E3\u548C\u51FA\u53E3\u90FD\u8981\u586B");if(!a.length)flagField($("ein"),true);else if(!b.length)flagField($("eout"),true);if(!a.length&&!b.length)flagField($("eout"),false);return}
  var tg=$("tc").value, cd=$("codeC").value.trim(), nm=$("nameC").value.trim(), tf=$("trafficC").value.trim(), ud=$("usedC").value.trim(), ex=$("expireC").value, xp=$("xpacketC").checked;
  var body={target:tg,entry:a.join("|"),exit:b.join("|")}; if(cd)body.code=cd; if(force)body.force=true; if(nm)body.name=nm; if(tf)body.traffic=tf; if(ud)body.used=ud; if(ex)body.expire=ex; if(xp)body.xhttp_packet=1;
  var btn=$("goC");btn.disabled=true;goState(btn,"busy");$("secC").classList.add("is-busy");
  shorten(body).then(function(res){
    if(res.ok){goState(btn,"ok");
      var url=res.text.trim(), code=extractCode(url);
      if(code){
        var rows=[
          {tag:"\u81EA\u9002\u5E94\uFF08\u63A8\u8350\uFF09",url:location.origin+"/c/"+code},
          {tag:"Mihomo",url:location.origin+"/m/"+code,imp:{label:"\u4E00\u952E\u5BFC\u5165 Clash",href:"clash://install-config?url="+encodeURIComponent(location.origin+"/m/"+code)}},
          {tag:"sing-box",url:location.origin+"/s/"+code,imp:{label:"\u4E00\u952E\u5BFC\u5165 sing-box",href:"sing-box://import-remote-profile?url="+encodeURIComponent(location.origin+"/s/"+code)}},
          {tag:"Surge",url:location.origin+"/g/"+code},
          {tag:"Loon",url:location.origin+"/l/"+code},
          {tag:"Quantumult X",url:location.origin+"/q/"+code}
        ];
        render("outC",rows,force?"\u5DF2\u7528\u539F\u540E\u7F00\u66F4\u65B0\uFF1A\u8BA2\u9605\u5730\u5740\u6CA1\u6709\u53D8\uFF0C\u5BA2\u6237\u7AEF\u4E0B\u6B21\u66F4\u65B0\u5C31\u4F1A\u62FF\u5230\u65B0\u5185\u5BB9":"");
      }else{
        render("outC",[{tag:"\u8BA2\u9605\u94FE\u63A5",url:url}],force?"\u5DF2\u7528\u539F\u540E\u7F00\u66F4\u65B0\uFF1A\u8BA2\u9605\u5730\u5740\u6CA1\u6709\u53D8\uFF0C\u5BA2\u6237\u7AEF\u4E0B\u6B21\u66F4\u65B0\u5C31\u4F1A\u62FF\u5230\u65B0\u5185\u5BB9":"");
      }
    }else if(cd){
      if(res.status===409&&!force){askOverwrite("C",cd,function(){attemptC(true)},"codeC")}else{showErr("errC",res.text||"\u751F\u6210\u5931\u8D25");if(cd&&res.status===400)flagField($("codeC"),true)}
    }else{
      var u2=location.origin+"/chain?target="+tg+"&entry="+encodeURIComponent(a.join("|"))+"&exit="+encodeURIComponent(b.join("|"))+(nm?"&name="+encodeURIComponent(nm):"")+(tf?"&traffic="+encodeURIComponent(tf):"")+(ud?"&used="+encodeURIComponent(ud):"")+(ex?"&expire="+encodeURIComponent(ex):"")+(xp?"&xhttp_packet=1":"");
      render("outC",[{tag:"\u8BA2\u9605\u94FE\u63A5\uFF08\u957F\u94FE\u63A5\uFF09",url:u2}],"\u77ED\u94FE\u670D\u52A1\u6682\u4E0D\u53EF\u7528\uFF0C\u5DF2\u751F\u6210\u957F\u94FE\u63A5");
    }
  }).catch(function(){
    if(cd){showErr("errC","\u751F\u6210\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5")}
    else{
      var u2=location.origin+"/chain?target="+tg+"&entry="+encodeURIComponent(a.join("|"))+"&exit="+encodeURIComponent(b.join("|"))+(nm?"&name="+encodeURIComponent(nm):"")+(tf?"&traffic="+encodeURIComponent(tf):"")+(ud?"&used="+encodeURIComponent(ud):"")+(ex?"&expire="+encodeURIComponent(ex):"")+(xp?"&xhttp_packet=1":"");
      render("outC",[{tag:"\u8BA2\u9605\u94FE\u63A5\uFF08\u957F\u94FE\u63A5\uFF09",url:u2}],"\u77ED\u94FE\u670D\u52A1\u6682\u4E0D\u53EF\u7528\uFF0C\u5DF2\u751F\u6210\u957F\u94FE\u63A5");
    }
  }).finally(function(){
    if(btn.dataset.s==="ok"){setTimeout(function(){goState(btn,"idle");btn.disabled=false;$("secC").classList.remove("is-busy")},RM?350:1000)}
    else{goState(btn,"idle");btn.disabled=false;$("secC").classList.remove("is-busy")}
  });
}

// Update check: compare the version published in the repo's VERSION
// file with the one built into this page; prompt only when newer.
// The result is cached for a day; dismissing hides that version.
(function(){
  var CURVER="1.1.50";
  var REPO="https://github.com/dukangalex/subscription-chain-converter-cf";
  var KEY="conv_update_check";
  function ver(s){return String(s||"").trim().replace(/^v/,"").split(".").map(function(x){return parseInt(x,10)||0})}
  function newer(a,b){var x=ver(a),y=ver(b);for(var k=0;k<3;k++){if((x[k]||0)!==(y[k]||0))return (x[k]||0)>(y[k]||0)}return false}
  var store=null; try{store=JSON.parse(localStorage.getItem(KEY)||"null")}catch(e){}
  function save(o){try{localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}}
  function show(v){
    if(store&&store.dismissed===v)return;
    var bar=$("updatenote"); if(!bar)return;
    bar.innerHTML="";
    var s=document.createElement("span");s.textContent="\u6709\u65B0\u7248\u672C v"+v+" \u53EF\u7528\uFF08\u5F53\u524D v"+CURVER+"\uFF09\u3002";bar.appendChild(s);
    var a=document.createElement("a");a.href=REPO;a.target="_blank";a.rel="noopener";a.textContent="\u53BB\u4ED3\u5E93\u67E5\u770B\u66F4\u65B0";bar.appendChild(a);
    var x=document.createElement("button");x.textContent="\u77E5\u9053\u4E86";
    x.onclick=function(){bar.className="hide";save({v:v,at:Date.now(),dismissed:v})};
    bar.appendChild(x);bar.className="updatenote";
  }
  if(store&&store.at&&(Date.now()-store.at<86400000)){if(store.v&&newer(store.v,CURVER))show(store.v);return;}
  fetch("https://raw.githubusercontent.com/dukangalex/subscription-chain-converter-cf/main/VERSION")
    .then(function(r){return r.ok?r.text():null})
    .then(function(t){
      if(!t)return;
      var v=t.trim().split(/\\s+/)[0];
      if(!/^v?\\d+\\.\\d+\\.\\d+$/.test(v))return;
      save({v:v,at:Date.now(),dismissed:store?store.dismissed:null});
      if(newer(v,CURVER))show(v);
    }).catch(function(){});
})();

// First-run helper: while the rule mirror has never been filled,
// show a one-tap fill bar. The endpoint is tokenless only in this
// bootstrap state; the worker also auto-fills in the background.
(function(){
  var bar=$("fillnote"); if(!bar)return;
  function hide(){bar.className="hide"}
  function check(){
    fetch("/api/rules-status").then(function(r){return r.json()}).then(function(d){
      if(!d||d.filled){hide();return}
      bar.innerHTML="";
      var s=document.createElement("span");
      s.textContent="\u89C4\u5219\u955C\u50CF\u8FD8\u6CA1\u6709\u586B\u5145\uFF08\u9996\u6B21\u4F7F\u7528\u9700\u8981\uFF09\uFF0C\u4E0D\u586B\u5145\u751F\u6210\u7684\u914D\u7F6E\u4F1A\u7F3A\u89C4\u5219\u3002";
      bar.appendChild(s);
      var b=document.createElement("button");b.textContent="\u7ACB\u5373\u586B\u5145";
      function finish(ok){
        s.textContent="\u89C4\u5219\u955C\u50CF\u5DF2\u586B\u5145\u5B8C\u6210\uFF08"+ok+" \u4E2A\u6587\u4EF6\uFF09\uFF0C\u53EF\u4EE5\u6B63\u5E38\u751F\u6210\u4E86\u3002";
        b.textContent="\u5B8C\u6210";setTimeout(hide,2500);
      }
      function poll(n){
        fetch("/api/rules-status").then(function(r){return r.json()}).then(function(d){
          if(d&&d.filled&&!d.refreshing){finish(d.status?d.status.ok:0);return}
          if(n>0){s.textContent="\u6B63\u5728\u586B\u5145\u89C4\u5219\u955C\u50CF\uFF0C\u8BF7\u7A0D\u5019\u2026";setTimeout(function(){poll(n-1)},3000)}
          else check();
        }).catch(function(){if(n>0)setTimeout(function(){poll(n-1)},3000);else check()});
      }
      b.onclick=function(){
        b.disabled=true;b.textContent="\u586B\u5145\u4E2D\u2026";
        fetch("/admin/refresh",{method:"POST"}).then(function(r){return r.ok?r.json():null}).then(function(st){
          if(st&&!st.partial&&typeof st.ok==="number")finish(st.ok);
          else if(st&&st.partial)poll(40);
          else check();
        }).catch(function(){b.disabled=false;b.textContent="\u91CD\u8BD5\u586B\u5145"});
      };
      bar.appendChild(b);bar.className="updatenote";
    }).catch(function(){});
  }
  check();
})();
</script>
</body>
</html>
`;
var VERSION = "1.1.50";
var lastAutoFill = 0;
var _enc = new TextEncoder();
var _dec = new TextDecoder();
function isObj(v) {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}
function nonEmptyObj(v) {
  return isObj(v) && Object.keys(v).length > 0;
}
function safeDecode(s) {
  s = s ?? "";
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}
function b64ToBytes(s) {
  let t = String(s).replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
  t += "=".repeat((4 - t.length % 4) % 4);
  const bin = atob(t);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function b64ToText(s) {
  return _dec.decode(b64ToBytes(s));
}
function intOr(v, dflt) {
  if (!v) return dflt;
  const n = Number(v);
  if (Number.isNaN(n)) throw new Error("bad int");
  return Math.trunc(n);
}
function toPort(v, dflt) {
  if (v === null || v === void 0 || v === "" || v === 0) return dflt;
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : dflt;
}
function partition(s, sep) {
  const i = s.indexOf(sep);
  if (i < 0) return [s, ""];
  return [s.slice(0, i), s.slice(i + sep.length)];
}
function rpartition(s, sep) {
  const i = s.lastIndexOf(sep);
  if (i < 0) return ["", s];
  return [s.slice(0, i), s.slice(i + sep.length)];
}
function qmap(searchParams) {
  const m = /* @__PURE__ */ new Map();
  for (const k of new Set(searchParams.keys())) m.set(k, searchParams.getAll(k));
  return m;
}
function q1(q, key) {
  const v = q.get(key);
  return v && v.length ? v[0] : void 0;
}
function detectClientFormat(request) {
  let ua = "";
  try {
    ua = request.headers.get("User-Agent") || "";
  } catch (e) {
  }
  if (/sing-box|\bSFI\b|\bSFA\b|\bSFM\b/i.test(ua)) return "singbox";
  if (/surge/i.test(ua)) return "surge";
  if (/loon/i.test(ua)) return "loon";
  if (/quantumult/i.test(ua)) return "quanx";
  if (/v2ray/i.test(ua)) return "v2ray";
  if (/clash|mihomo|stash/i.test(ua)) return "clash";
  return "";
}
function errMsg(e) {
  return e instanceof Error ? e.message : String(e);
}
function xhttpWindow(v) {
  if (v === void 0 || v === null || v === "") return void 0;
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 && n <= 2147483647 ? n : void 0;
}
function applyTransport(node, q) {
  const rawNet = (q1(q, "type") || "tcp").toLowerCase();
  const net = rawNet === "splithttp" ? "xhttp" : rawNet;
  node.network = net;
  if (net === "ws") {
    const ws = {};
    const path = q1(q, "path");
    if (path) ws.path = path;
    const host = q1(q, "host");
    if (host) ws.headers = { Host: host };
    if (Object.keys(ws).length) node["ws-opts"] = ws;
  } else if (net === "grpc") {
    const sn = q1(q, "serviceName");
    if (sn) node["grpc-opts"] = { "grpc-service-name": sn };
  } else if (net === "xhttp") {
    const xh = {};
    const path = q1(q, "path");
    if (path) xh.path = path;
    const host = q1(q, "host");
    if (host) xh.host = host;
    xh.mode = q1(q, "mode") || "auto";
    xh["no-grpc-header"] = true;
    const extra = q1(q, "extra");
    if (extra) {
      try {
        const ex = JSON.parse(extra) || {};
        if (ex.xPaddingObfsMode) xh["x-padding-obfs-mode"] = true;
        if (ex.xPaddingKey) xh["x-padding-key"] = String(ex.xPaddingKey);
        if (ex.xPaddingHeader) xh["x-padding-header"] = String(ex.xPaddingHeader);
        if (ex.xPaddingPlacement) xh["x-padding-placement"] = String(ex.xPaddingPlacement);
        if (ex.xPaddingMethod) xh["x-padding-method"] = String(ex.xPaddingMethod);
        const win = xhttpWindow(
          ex.maxReceiveBufferPerStream ?? ex["max-receive-buffer-per-stream"]
        );
        if (win !== void 0) xh["max-receive-buffer-per-stream"] = win;
        const dl = ex.downloadSettings || ex["download-settings"];
        if (dl && typeof dl === "object") {
          const ds = {};
          const dwin = xhttpWindow(
            dl.maxReceiveBufferPerStream ?? dl["max-receive-buffer-per-stream"]
          );
          if (dwin !== void 0) ds["max-receive-buffer-per-stream"] = dwin;
          if (dl.path) ds.path = String(dl.path);
          if (dl.host) ds.host = String(dl.host);
          if (dl.headers && typeof dl.headers === "object") {
            ds.headers = dl.headers;
          }
          if (Object.keys(ds).length) xh["download-settings"] = ds;
        }
        const xm = ex.xmux;
        if (xm && typeof xm === "object") {
          const rs = {};
          const XMUX_MAP = [
            ["maxConnections", "max-connections"],
            ["maxConcurrency", "max-concurrency"],
            ["cMaxReuseTimes", "c-max-reuse-times"],
            ["hMaxRequestTimes", "h-max-request-times"],
            ["hMaxReusableSecs", "h-max-reusable-secs"],
            ["hKeepAlivePeriod", "h-keep-alive-period"]
          ];
          for (const [src, dst] of XMUX_MAP) {
            const v = xm[src];
            if (v !== void 0 && v !== null && v !== "") rs[dst] = v;
          }
          if (Object.keys(rs).length) xh["reuse-settings"] = rs;
        }
      } catch (e) {
      }
    }
    const qwin = xhttpWindow(
      q1(q, "max-receive-buffer-per-stream") ?? q1(q, "maxReceiveBufferPerStream")
    );
    if (qwin !== void 0) xh["max-receive-buffer-per-stream"] = qwin;
    node["xhttp-opts"] = xh;
    const alpn = q1(q, "alpn");
    if (alpn) {
      node.alpn = alpn.split(",").map((s) => s.trim()).filter(Boolean);
    }
  }
}
var XHTTP_DOWNGRADE_MARK = "\uFF08xhttp\u964D\u7EA7WS\uFF09";
var XHTTP_STREAM_MARK = "\uFF08stream\u6A21\u5F0F\uFF0CCF\u540E\u9700packet-up\uFF09";
var XHTTP_PACKET_MARK = "\uFF08\u5DF2\u81EA\u52A8\u6539packet-up\uFF09";
function applyXhttpPolicy(nodes, target, opts) {
  const native = target === "clash" && !(opts && opts.xhttpNative === false);
  if (native || target === "v2ray") {
    for (const n of nodes) {
      if (String(n.network || "").toLowerCase() !== "xhttp") continue;
      const xh = n["xhttp-opts"] || (n["xhttp-opts"] = {});
      const mode = String(xh.mode || "").toLowerCase();
      if (mode !== "stream-up" && mode !== "stream-one") continue;
      if (opts && opts.xhttpPacket) {
        xh.mode = "packet-up";
        if (xh.path) {
          let p = String(xh.path).split("?")[0];
          p = p.replace(/\/proxyip=[^/]*/g, "");
          xh.path = p || "/";
        }
        if (xh.path) {
          xh.path = String(xh.path).split("?")[0].replace(/\/proxyip=[^/]*/, "") || "/";
        }
        if (n.name && !String(n.name).endsWith(XHTTP_PACKET_MARK)) {
          n.name = String(n.name) + XHTTP_PACKET_MARK;
        }
      } else if (n.name && !String(n.name).endsWith(XHTTP_STREAM_MARK)) {
        n.name = String(n.name) + XHTTP_STREAM_MARK;
      }
    }
    return nodes;
  }
  for (const n of nodes) {
    if (String(n.network || "").toLowerCase() !== "xhttp") continue;
    const xh = n["xhttp-opts"] || {};
    const ws = {};
    if (xh.path) ws.path = xh.path;
    if (xh.host) ws.headers = { Host: xh.host };
    n.network = "ws";
    if (Object.keys(ws).length) n["ws-opts"] = ws;
    else delete n["ws-opts"];
    delete n["xhttp-opts"];
    delete n.alpn;
    if (n.name && !String(n.name).endsWith(XHTTP_DOWNGRADE_MARK)) {
      n.name = String(n.name) + XHTTP_DOWNGRADE_MARK;
    }
  }
  return nodes;
}
function xmuxExtraOf(node) {
  const xh = node["xhttp-opts"] || {};
  const out = {};
  const rs = xh["reuse-settings"];
  if (rs) {
    const XMUX_MAP = [
      ["max-connections", "maxConnections"],
      ["max-concurrency", "maxConcurrency"],
      ["c-max-reuse-times", "cMaxReuseTimes"],
      ["h-max-request-times", "hMaxRequestTimes"],
      ["h-max-reusable-secs", "hMaxReusableSecs"],
      ["h-keep-alive-period", "hKeepAlivePeriod"]
    ];
    const xm = {};
    for (const [src, dst] of XMUX_MAP) {
      if (rs[src] !== void 0) xm[dst] = rs[src];
    }
    if (Object.keys(xm).length) out.xmux = xm;
  }
  if (xh["max-receive-buffer-per-stream"] !== void 0) {
    out.maxReceiveBufferPerStream = xh["max-receive-buffer-per-stream"];
  }
  const dl = xh["download-settings"];
  if (dl && typeof dl === "object") {
    const ds = {};
    if (dl["max-receive-buffer-per-stream"] !== void 0) {
      ds.maxReceiveBufferPerStream = dl["max-receive-buffer-per-stream"];
    }
    if (dl.path) ds.path = dl.path;
    if (dl.host) ds.host = dl.host;
    if (dl.headers) ds.headers = dl.headers;
    if (Object.keys(ds).length) out.downloadSettings = ds;
  }
  if (xh["x-padding-obfs-mode"]) out.xPaddingObfsMode = true;
  if (xh["x-padding-key"]) out.xPaddingKey = xh["x-padding-key"];
  if (xh["x-padding-header"]) out.xPaddingHeader = xh["x-padding-header"];
  if (xh["x-padding-placement"]) out.xPaddingPlacement = xh["x-padding-placement"];
  if (xh["x-padding-method"]) out.xPaddingMethod = xh["x-padding-method"];
  return Object.keys(out).length ? JSON.stringify(out) : "";
}
function applyTlsUri(node, q) {
  const sec = (q1(q, "security") || "none").toLowerCase();
  if (sec === "reality") {
    node.tls = true;
    const ro = {};
    const pbk = q1(q, "pbk");
    if (pbk) ro["public-key"] = pbk;
    const sid = q1(q, "sid");
    if (sid) ro["short-id"] = sid;
    node["reality-opts"] = ro;
  } else if (sec === "tls") {
    node.tls = true;
  }
  const sni = q1(q, "sni") ?? q1(q, "peer");
  if (sni) node.servername = sni;
  const fp = q1(q, "fp");
  if (fp) node["client-fingerprint"] = fp;
  const flow = q1(q, "flow");
  if (flow) node.flow = flow;
  const ai = q1(q, "allowInsecure");
  if (ai === "1" || ai === "true") node["skip-cert-verify"] = true;
}
function wgReserved(v) {
  if (Array.isArray(v)) {
    const a = v.map((x) => intOr(x, -1));
    return a.length === 3 && a.every((x) => x >= 0 && x <= 255) ? a : void 0;
  }
  if (typeof v === "number") return void 0;
  const t = String(v ?? "").trim();
  if (!t) return void 0;
  if (/^\d+\s*[,/]\s*\d+\s*[,/]\s*\d+$/.test(t)) {
    return wgReserved(t.split(/[,/]/));
  }
  try {
    const b = b64ToBytes(t);
    if (b.length === 3) return [b[0], b[1], b[2]];
  } catch {
  }
  return void 0;
}
function wgPeersOf(node) {
  const raw = Array.isArray(node.peers) && node.peers.length ? node.peers : [node];
  return raw.map((pr) => {
    const peer = {
      server: pr.server,
      port: toPort(pr.port, 51820),
      "public-key": pr["public-key"] || ""
    };
    const psk = pr["pre-shared-key"] || pr.presharedkey;
    if (psk) peer["pre-shared-key"] = psk;
    const allowed = pr["allowed-ips"] || node["allowed-ips"];
    peer["allowed-ips"] = Array.isArray(allowed) && allowed.length ? allowed.map(String) : [
      ...node.ip || !node.ipv6 ? ["0.0.0.0/0"] : [],
      ...node.ipv6 ? ["::/0"] : []
    ];
    const res = wgReserved(pr.reserved ?? node.reserved);
    if (res) peer.reserved = res;
    const ka = intOr(pr["persistent-keepalive"] ?? node["persistent-keepalive"], 0);
    if (ka > 0) peer["persistent-keepalive"] = ka;
    return peer;
  });
}
function wgAddrPrivate(a) {
  const bare = String(a).split("/")[0].trim().toLowerCase();
  if (bare.includes(":")) {
    const h = parseInt(bare.split(":")[0] || "0", 16) || 0;
    return (h & 65024) === 64512 || // fc00::/7 ULA
    (h & 65472) === 65152 || bare === "::1";
  }
  const p = bare.split(".").map((x) => parseInt(x, 10));
  if (p.length !== 4 || p.some((x) => Number.isNaN(x))) return false;
  return p[0] === 10 || p[0] === 127 || p[0] === 172 && p[1] >= 16 && p[1] <= 31 || p[0] === 192 && p[1] === 168 || p[0] === 100 && p[1] >= 64 && p[1] <= 127 || p[0] === 169 && p[1] === 254;
}
function wgNormalize(node) {
  const t = String(node.type || "").toLowerCase();
  if (t === "masque") {
    if (node.udp === void 0) node.udp = true;
    if (node.mtu !== void 0) node.mtu = intOr(node.mtu, 1280);
    return node;
  }
  if (t !== "wireguard") return node;
  if (node.udp === void 0) node.udp = true;
  const bare = (v) => String(v).split("/")[0];
  if (!Array.isArray(node._addresses) || !node._addresses.length) {
    const addrs = [];
    if (node.ip) addrs.push(String(node.ip).includes("/") ? String(node.ip) : `${node.ip}/32`);
    if (node.ipv6) addrs.push(String(node.ipv6).includes("/") ? String(node.ipv6) : `${node.ipv6}/128`);
    if (addrs.length) node._addresses = addrs;
  }
  if (node.ip) node.ip = bare(node.ip);
  if (node.ipv6) node.ipv6 = bare(node.ipv6);
  if (Array.isArray(node._addresses) && node._addresses.length > 1) {
    const famRank = /* @__PURE__ */ new Map();
    for (const a of node._addresses) {
      const f = String(a).includes(":") ? 6 : 4;
      if (!famRank.has(f)) famRank.set(f, famRank.size);
    }
    node._addresses = node._addresses.map(String).map((a, i) => [a, i]).sort((x, y) => famRank.get(x[0].includes(":") ? 6 : 4) - famRank.get(y[0].includes(":") ? 6 : 4) || (wgAddrPrivate(x[0]) ? 1 : 0) - (wgAddrPrivate(y[0]) ? 1 : 0) || x[1] - y[1]).map(([a]) => a);
  }
  for (const a of node._addresses || []) {
    if (a.includes(":") && !node.ipv6) node.ipv6 = bare(a);
    if (!a.includes(":") && !node.ip) node.ip = bare(a);
  }
  const dns = node._dns || node.dns;
  if (Array.isArray(dns) && dns.length) {
    node._dns = dns.map(String);
    node.dns = node._dns;
    if (node["remote-dns-resolve"] === void 0) {
      node["remote-dns-resolve"] = true;
    }
  }
  const peers = wgPeersOf(node);
  node.peers = peers;
  const first = peers[0];
  node.server = first.server;
  node.port = first.port;
  node["public-key"] = first["public-key"];
  if (first["pre-shared-key"]) {
    node["pre-shared-key"] = first["pre-shared-key"];
  }
  node["allowed-ips"] = first["allowed-ips"];
  if (first.reserved) node.reserved = first.reserved;
  else delete node.reserved;
  if (first["persistent-keepalive"]) {
    node["persistent-keepalive"] = first["persistent-keepalive"];
  }
  if (node.mtu !== void 0) node.mtu = intOr(node.mtu, 1280);
  return node;
}
function obfsNormalize(node) {
  const t = String(node.type || "").toLowerCase();
  const off = (v) => {
    const x = String(v ?? "").trim().toLowerCase();
    return x === "" || x === "none" || x === "null";
  };
  if (t === "hysteria2" || t === "hy2") {
    let obfs = node.obfs;
    let pw = node["obfs-password"];
    if (isObj(obfs)) {
      if (pw === void 0 || pw === null) pw = obfs.password;
      obfs = obfs.type;
    }
    if (off(obfs)) {
      delete node.obfs;
      delete node["obfs-password"];
      delete node["obfs-opts"];
      return node;
    }
    if (pw === void 0 || pw === null || String(pw) === "") {
      return null;
    }
    node.obfs = String(obfs).trim().toLowerCase();
    node["obfs-password"] = pw;
    delete node["obfs-opts"];
    return node;
  }
  if (t === "snell") {
    const opts = isObj(node["obfs-opts"]) ? node["obfs-opts"] : null;
    const mode = opts ? opts.mode : node.obfs;
    if (off(mode)) {
      delete node.obfs;
      delete node["obfs-opts"];
      return node;
    }
    node["obfs-opts"] = {
      ...opts || {},
      mode: String(mode).trim().toLowerCase()
    };
    delete node.obfs;
    return node;
  }
  return node;
}
function parseWgConf(text, nameHint) {
  const iface = { Address: [], DNS: [] };
  const peers = [];
  let cur = null;
  for (const rawLine of String(text).split(/\r\n|\r|\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#") || line.startsWith(";")) continue;
    const sec = line.match(/^\[([^\]]+)\]$/);
    if (sec) {
      const name = sec[1].trim().toLowerCase();
      cur = name === "peer" ? {} : name === "interface" ? iface : null;
      if (cur && cur !== iface) peers.push(cur);
      continue;
    }
    const eq = line.indexOf("=");
    if (!cur || eq < 0) continue;
    const key = line.slice(0, eq).trim();
    const val = line.slice(eq + 1).trim();
    if (cur === iface && (key === "Address" || key === "DNS")) {
      iface[key].push(...val.split(",").map((x) => x.trim()).filter(Boolean));
    } else if (cur === iface) {
      iface[key] = val;
    } else if (key === "AllowedIPs") {
      cur.AllowedIPs = [
        ...cur.AllowedIPs || [],
        ...val.split(",").map((x) => x.trim()).filter(Boolean)
      ];
    } else {
      cur[key] = val;
    }
  }
  if (!iface.PrivateKey || !peers.length) return [];
  const out = [];
  for (const pr of peers) {
    if (!pr.PublicKey || !pr.Endpoint) continue;
    let host = pr.Endpoint, port = 51820;
    const m6 = pr.Endpoint.match(/^\[(.+)\]:(\d+)$/);
    const m4 = pr.Endpoint.match(/^(.+):(\d+)$/);
    if (m6) {
      host = m6[1];
      port = Number(m6[2]);
    } else if (m4) {
      host = m4[1];
      port = Number(m4[2]);
    }
    const warp = /cloudflareclient\.com$/i.test(host);
    const node = {
      name: nameHint || (warp ? "WARP" : "WireGuard"),
      type: "wireguard",
      server: host,
      port,
      "private-key": iface.PrivateKey,
      "public-key": pr.PublicKey,
      _addresses: iface.Address
    };
    if (pr.PresharedKey) node["pre-shared-key"] = pr.PresharedKey;
    if (pr.AllowedIPs && pr.AllowedIPs.length) {
      node["allowed-ips"] = pr.AllowedIPs;
    }
    const res = wgReserved(pr.Reserved ?? iface.Reserved);
    if (res) node.reserved = res;
    if (iface.MTU) node.mtu = intOr(iface.MTU, 1280);
    if (iface.DNS.length) node._dns = iface.DNS;
    const ka = intOr(pr.PersistentKeepalive, 0);
    if (ka > 0) node["persistent-keepalive"] = ka;
    out.push(wgNormalize(node));
  }
  return out;
}
function pemB64(v) {
  return String(v ?? "").replace(/-----BEGIN [^-]+-----/g, "").replace(/-----END [^-]+-----/g, "").replace(/\s+/g, "");
}
function bytesToB64(bytes) {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}
function derChildren(bytes) {
  const readTlv = (buf, off2) => {
    const tag = buf[off2];
    let len = buf[off2 + 1];
    let head = 2;
    if (len & 128) {
      const n = len & 127;
      len = 0;
      for (let i = 0; i < n; i++) len = len * 256 + buf[off2 + 2 + i];
      head = 2 + n;
    }
    return [
      tag,
      buf.slice(off2 + head, off2 + head + len),
      off2 + head + len
    ];
  };
  if (!bytes.length || bytes[0] !== 48) return null;
  const content = readTlv(bytes, 0)[1];
  const out = [];
  let off = 0;
  while (off < content.length) {
    const [tag, body, next] = readTlv(content, off);
    out.push([tag, body]);
    off = next;
  }
  return out;
}
function derTlv(tag, content) {
  const len = content.length;
  const head = len < 128 ? [tag, len] : [tag, 129, len];
  const out = new Uint8Array(head.length + len);
  out.set(head);
  out.set(content, head.length);
  return out;
}
function ecPrivateKeyB64(v) {
  const t = pemB64(v);
  try {
    let der = b64ToBytes(t);
    let kids = derChildren(der);
    if (kids && kids.length >= 3 && kids[1][0] === 48 && kids[2][0] === 4) {
      der = kids[2][1];
      kids = derChildren(der);
    }
    if (kids && kids.length >= 2 && kids[1][0] === 4 && !kids.some(([tag]) => tag === 160)) {
      const oid = new Uint8Array(
        [6, 8, 42, 134, 72, 206, 61, 3, 1, 7]
      );
      const parts = [];
      kids.forEach(([tag, body2], i) => {
        parts.push(derTlv(tag, body2));
        if (i === 1) parts.push(derTlv(160, oid));
      });
      const bodyLen = parts.reduce((a, x) => a + x.length, 0);
      const body = new Uint8Array(bodyLen);
      let off = 0;
      for (const part of parts) {
        body.set(part, off);
        off += part.length;
      }
      return bytesToB64(derTlv(48, body));
    }
    return bytesToB64(der);
  } catch {
  }
  return t;
}
function parseWarpMasqueAccount(doc) {
  if (!isObj(doc) || !doc.private_key || !(doc.endpoint_pub_key || doc.endpoint_v4)) return null;
  let server = String(doc.endpoint_v4 || doc.endpoint_v6 || "").trim();
  let network;
  if (!server) {
    server = String(doc.endpoint_h2_v4 || doc.endpoint_h2_v6 || "").trim();
    if (server) network = "h2";
  }
  if (!server || !doc.endpoint_pub_key) return null;
  let port = toPort(doc.port ?? doc.endpoint_port, 443);
  const m6 = server.match(/^\[(.+)\]:(\d+)$/);
  const m4 = server.match(/^([^:]+):(\d+)$/);
  if (m6) {
    server = m6[1];
    port = Number(m6[2]);
  } else if (m4) {
    server = m4[1];
    port = Number(m4[2]);
  }
  const node = {
    name: "WARP MASQUE",
    type: "masque",
    server,
    port,
    "private-key": ecPrivateKeyB64(doc.private_key),
    "public-key": pemB64(doc.endpoint_pub_key),
    mtu: intOr(doc.mtu, 1280),
    udp: true
  };
  if (network) node.network = network;
  if (doc.ipv4) {
    const v = String(doc.ipv4).trim();
    node.ip = v.includes("/") ? v : `${v}/32`;
  }
  if (doc.ipv6) {
    const v = String(doc.ipv6).trim();
    node.ipv6 = v.includes("/") ? v : `${v}/128`;
  }
  return wgNormalize(node);
}
function surgeWgSection(node, secName) {
  const lines = [
    `[WireGuard ${secName}]`,
    `private-key = ${node["private-key"] || ""}`
  ];
  if (node.ip) lines.push(`self-ip = ${node.ip}`);
  if (node.ipv6) lines.push(`self-ip-v6 = ${node.ipv6}`);
  const dns = node._dns || node.dns;
  if (Array.isArray(dns) && dns.length) {
    lines.push(`dns-server = ${dns.join(", ")}`);
  }
  if (node.mtu) lines.push(`mtu = ${node.mtu}`);
  for (const pr of wgPeersOf(node)) {
    const bits = [
      `public-key = ${pr["public-key"]}`,
      `allowed-ips = "${pr["allowed-ips"].join(", ")}"`,
      `endpoint = ${urlHost(String(pr.server))}:${pr.port}`
    ];
    if (pr["pre-shared-key"]) {
      bits.push(`preshared-key = ${pr["pre-shared-key"]}`);
    }
    if (pr.reserved) bits.push(`client-id = ${pr.reserved.join("/")}`);
    if (pr["persistent-keepalive"]) {
      bits.push(`keepalive = ${pr["persistent-keepalive"]}`);
    }
    lines.push(`peer = (${bits.join(", ")})`);
  }
  return lines.join("\n");
}
function parseUri(line) {
  line = String(line).trim();
  if (!line.includes("://")) return null;
  const idx = line.indexOf("://");
  const scheme = line.slice(0, idx).toLowerCase();
  const rest = line.slice(idx + 3);
  try {
    if (scheme === "vmess") {
      const doc = JSON.parse(b64ToText(rest.split("#")[0]));
      const node = {
        name: doc.ps || "vmess",
        type: "vmess",
        server: doc.add,
        port: intOr(doc.port, 443),
        uuid: doc.id,
        alterId: intOr(doc.aid, 0),
        cipher: doc.scy || "auto",
        network: String(doc.net || "tcp").toLowerCase()
      };
      if (doc.tls === "tls") node.tls = true;
      if (doc.sni) node.servername = doc.sni;
      if (node.network === "ws") {
        const ws = {};
        if (doc.path) ws.path = doc.path;
        if (doc.host) ws.headers = { Host: doc.host };
        if (Object.keys(ws).length) node["ws-opts"] = ws;
      } else if (node.network === "grpc" && doc.path) {
        node["grpc-opts"] = { "grpc-service-name": doc.path };
      }
      return node;
    }
    if (scheme === "ssr") {
      const payload = b64ToText(rest.split("#")[0]);
      const qIdx = payload.indexOf("/?");
      const main = qIdx >= 0 ? payload.slice(0, qIdx) : payload;
      const parts = main.split(":");
      if (parts.length < 6) return null;
      const params = {};
      if (qIdx >= 0) {
        for (const kv of payload.slice(qIdx + 2).split("&")) {
          const eq = kv.indexOf("=");
          if (eq > 0) {
            try {
              params[kv.slice(0, eq)] = b64ToText(kv.slice(eq + 1));
            } catch {
            }
          }
        }
      }
      const dec = (v) => {
        try {
          return b64ToText(v);
        } catch {
          return v;
        }
      };
      const node = {
        name: params.remarks || "ssr",
        type: "ssr",
        server: parts[0],
        port: intOr(parts[1], 8388),
        protocol: parts[2],
        cipher: parts[3],
        obfs: parts[4],
        password: dec(parts.slice(5).join(":"))
      };
      if (params.obfsparam) node["obfs-param"] = params.obfsparam;
      if (params.protoparam) node["protocol-param"] = params.protoparam;
      return node;
    }
    const u = new URL(line);
    const host = (u.hostname || "").replace(/^\[(.*)\]$/, "$1") || null;
    const port = u.port ? Number(u.port) : null;
    const name = safeDecode(u.hash ? u.hash.slice(1) : "") || scheme;
    const q = qmap(u.searchParams);
    const user = safeDecode(u.username || "");
    if (scheme === "vless") {
      const node = {
        name,
        type: "vless",
        server: host,
        port: port || 443,
        uuid: user
      };
      applyTlsUri(node, q);
      applyTransport(node, q);
      return node;
    }
    if (scheme === "trojan") {
      const node = {
        name,
        type: "trojan",
        server: host,
        port: port || 443,
        password: user,
        tls: true
      };
      applyTlsUri(node, q);
      applyTransport(node, q);
      return node;
    }
    if (scheme === "ss") {
      if (u.username && u.hostname) {
        let method2, pwd2;
        if (u.password) {
          method2 = safeDecode(u.username);
          pwd2 = safeDecode(u.password);
        } else if (safeDecode(u.username).includes(":")) {
          [method2, pwd2] = partition(safeDecode(u.username), ":");
        } else {
          let dec;
          try {
            dec = b64ToText(safeDecode(u.username));
          } catch {
            dec = safeDecode(u.username);
          }
          [method2, pwd2] = partition(dec, ":");
        }
        return {
          name,
          type: "ss",
          server: host,
          port: port || 8388,
          cipher: method2,
          password: pwd2
        };
      }
      const doc = b64ToText(rest.split("#")[0]);
      const [cred, addr] = rpartition(doc, "@");
      const [method, pwd] = partition(cred, ":");
      const [h, p] = rpartition(addr, ":");
      return {
        name,
        type: "ss",
        server: h,
        port: intOr(p, 8388),
        cipher: method,
        password: pwd
      };
    }
    if (scheme === "hysteria2" || scheme === "hy2") {
      const node = {
        name,
        type: "hysteria2",
        server: host,
        port: port || 443,
        password: user
      };
      const sni = q1(q, "sni");
      if (sni) node.sni = sni;
      const obfs = q1(q, "obfs");
      if (obfs) node.obfs = obfs;
      const op = q1(q, "obfs-password");
      if (op) node["obfs-password"] = op;
      const ins = q1(q, "insecure");
      if (ins === "1" || ins === "true") node["skip-cert-verify"] = true;
      return node;
    }
    if (scheme === "tuic") {
      const [uuid, userPwd] = partition(user, ":");
      const pwd = u.password ? safeDecode(u.password) : userPwd;
      const node = {
        name,
        type: "tuic",
        server: host,
        port: port || 443,
        uuid,
        password: pwd
      };
      const sni = q1(q, "sni");
      if (sni) node.sni = sni;
      const alpn = q1(q, "alpn");
      if (alpn) node.alpn = [alpn];
      const cc = q1(q, "congestion_control");
      if (cc) node["congestion-controller"] = cc;
      const urm = q1(q, "udp_relay_mode");
      if (urm) node["udp-relay-mode"] = urm;
      return node;
    }
    if (scheme === "anytls") {
      const node = {
        name,
        type: "anytls",
        server: host,
        port: port || 443,
        password: user,
        tls: true
      };
      const sni = q1(q, "sni");
      if (sni) node.servername = sni;
      return node;
    }
    if (scheme === "snell") {
      const node = {
        name,
        type: "snell",
        server: host,
        port: port || 443,
        psk: q1(q, "psk") || user
      };
      const ver = q1(q, "version");
      if (ver) node.version = intOr(ver, 0) || void 0;
      if (node.version === void 0) delete node.version;
      const uk = q1(q, "userkey") ?? q1(q, "userKey") ?? q1(q, "user-key");
      if (uk) node.userkey = uk;
      if (["1", "true"].includes(q1(q, "udp") || "")) node.udp = true;
      if (["1", "true"].includes(q1(q, "reuse") || "")) node.reuse = true;
      const smode = q1(q, "mode");
      if (smode) node.mode = smode;
      const obfs = q1(q, "obfs");
      if (obfs) {
        node["obfs-opts"] = { mode: obfs };
        const oh = q1(q, "obfs-host");
        if (oh) node["obfs-opts"].host = oh;
      }
      return node;
    }
    const gostFlags = {
      "gost-relay": {},
      "relay": {},
      "relay+tls": { tls: true },
      "relay+ws": { ws: true },
      "relay+wss": { ws: true, tls: true },
      "relay+mws": { ws: true, mux: true },
      "relay+mwss": { ws: true, mux: true, tls: true },
      "relay+mtls": { mux: true, tls: true }
    }[scheme];
    if (gostFlags) {
      const node = {
        name,
        type: "gost-relay",
        server: host,
        port: port || 443
      };
      if (user) node.username = user;
      if (u.password) node.password = safeDecode(u.password);
      const flag = (key, dflt) => {
        const v = q1(q, key);
        if (v === void 0) return dflt;
        return ["1", "true"].includes(v.toLowerCase());
      };
      if (flag("forward", false)) node.forward = true;
      if (flag("udp", false)) node.udp = true;
      if (flag("tls", !!gostFlags.tls)) node.tls = true;
      if (flag("mux", !!gostFlags.mux)) node.mux = true;
      const wspath = q1(q, "path");
      const wshost = q1(q, "host");
      if (flag("ws", !!gostFlags.ws || !!(wspath || wshost))) {
        node.ws = true;
        const ws = {};
        if (wspath) ws.path = wspath;
        if (wshost) ws.headers = { Host: wshost };
        if (Object.keys(ws).length) node["ws-opts"] = ws;
      }
      const sni = q1(q, "sni");
      if (sni) node.sni = sni;
      const fp = q1(q, "fp") ?? q1(q, "client-fingerprint");
      if (fp) node["client-fingerprint"] = fp;
      const ins = q1(q, "insecure") ?? q1(q, "allowInsecure");
      if (ins === "1" || ins === "true") node["skip-cert-verify"] = true;
      return node;
    }
    if (scheme === "wireguard" || scheme === "wg") {
      const bareRest = rest.split("#")[0];
      if (!bareRest.includes("@") && !bareRest.includes("?")) {
        const confNodes = parseWgConf(
          b64ToText(bareRest),
          name !== scheme ? name : null
        );
        if (!confNodes.length) return null;
        const node2 = confNodes[0];
        if (confNodes.length > 1) {
          node2.peers = confNodes.flatMap((n) => wgPeersOf(n));
          wgNormalize(node2);
        }
        return node2;
      }
      const qn = {};
      for (const [k, v] of q.entries()) {
        qn[k.toLowerCase().replace(/[-_]/g, "")] = Array.isArray(v) ? v[0] : v;
      }
      const qv = (...keys) => {
        for (const k of keys) if (qn[k]) return qn[k];
        return "";
      };
      const priv = user || qv("privatekey", "secretkey");
      const pub = qv("publickey", "peerpublickey");
      if (!priv || !pub || !host) return null;
      const addrs = qv("address", "addresses", "localaddress").split(",").map((x) => x.trim()).filter(Boolean);
      const ipQ = qv("ip"), ip6Q = qv("ipv6");
      if (ipQ) addrs.push(ipQ.includes("/") ? ipQ : `${ipQ}/32`);
      if (ip6Q) addrs.push(ip6Q.includes("/") ? ip6Q : `${ip6Q}/128`);
      const warp = /cloudflareclient\.com$/i.test(host);
      const node = {
        name: name !== scheme ? name : warp ? "WARP" : "WireGuard",
        type: "wireguard",
        server: host,
        port: port || 51820,
        "private-key": priv,
        "public-key": pub,
        _addresses: addrs
      };
      const psk = qv("presharedkey");
      if (psk) node["pre-shared-key"] = psk;
      const allowed = qv("allowedips").split(",").map((x) => x.trim()).filter(Boolean);
      if (allowed.length) node["allowed-ips"] = allowed;
      const res = wgReserved(qv("reserved"));
      if (res) node.reserved = res;
      const mtu = intOr(qv("mtu"), 0);
      if (mtu > 0) node.mtu = mtu;
      const dns = qv("dns").split(",").map((x) => x.trim()).filter(Boolean);
      if (dns.length) node._dns = dns;
      const ka = intOr(qv("keepalive", "persistentkeepalive"), 0);
      if (ka > 0) node["persistent-keepalive"] = ka;
      return wgNormalize(node);
    }
    if (scheme === "socks5" || scheme === "socks" || scheme === "socks5h") {
      const node = { name, type: "socks5", server: host, port: port || 1080 };
      if (user) node.username = user;
      if (u.password) node.password = safeDecode(u.password);
      if (q1(q, "udp") === "1" || q1(q, "udp") === "true") node.udp = true;
      return node;
    }
    if (scheme === "hysteria") {
      const node = { name, type: "hysteria", server: host, port: port || 443 };
      const proto = q1(q, "protocol");
      if (proto) node.protocol = proto;
      const auth = q1(q, "auth") || user;
      if (auth) node["auth-str"] = auth;
      const peer = q1(q, "peer") || q1(q, "sni");
      if (peer) node.sni = peer;
      const ins = q1(q, "insecure");
      if (ins === "1" || ins === "true") node["skip-cert-verify"] = true;
      const up = intOr(q1(q, "upmbps") || q1(q, "up"), 0);
      if (up > 0) node.up = up + " Mbps";
      const down = intOr(q1(q, "downmbps") || q1(q, "down"), 0);
      if (down > 0) node.down = down + " Mbps";
      const obfs = q1(q, "obfsParam") || q1(q, "obfs");
      if (obfs) node.obfs = obfs;
      const alpn = q1(q, "alpn");
      if (alpn) node.alpn = [alpn];
      return node;
    }
    if (scheme === "naive") {
      const node = { name, type: "naive", server: host, port: port || 443 };
      if (user) node.username = user;
      if (u.password) node.password = safeDecode(u.password);
      const sni = q1(q, "sni");
      if (sni) node.sni = sni;
      const proto = q1(q, "protocol");
      if (proto) node.protocol = proto;
      if (q1(q, "udp") === "1" || q1(q, "udp") === "true") node.udp = true;
      return node;
    }
    if (scheme === "http" || scheme === "https") {
      if (!host || !port || u.pathname !== "" && u.pathname !== "/" || u.search) {
        return null;
      }
      const node = {
        name: name !== scheme ? name : `${scheme}-${port}`,
        type: "http",
        server: host,
        port
      };
      if (u.username) node.username = safeDecode(u.username);
      if (u.password) node.password = safeDecode(u.password);
      if (scheme === "https") node.tls = true;
      return node;
    }
  } catch {
    return null;
  }
  return null;
}
function sbToNode(o) {
  const t = o.type;
  if (t === "wireguard") {
    const node2 = {
      name: o.tag || "WireGuard",
      type: "wireguard",
      "private-key": o.private_key || "",
      _addresses: o.address || o.local_address || []
    };
    if (o.mtu) node2.mtu = o.mtu;
    if (Array.isArray(o.peers) && o.peers.length) {
      node2.peers = o.peers.map((pr) => {
        const peer = {
          server: pr.address,
          port: pr.port || 51820,
          "public-key": pr.public_key || "",
          "allowed-ips": pr.allowed_ips || []
        };
        if (pr.pre_shared_key) peer["pre-shared-key"] = pr.pre_shared_key;
        if (pr.reserved) peer.reserved = pr.reserved;
        if (pr.persistent_keepalive_interval) {
          peer["persistent-keepalive"] = pr.persistent_keepalive_interval;
        }
        return peer;
      });
    } else {
      node2.server = o.server;
      node2.port = o.server_port || 51820;
      node2["public-key"] = o.peer_public_key || "";
      if (o.pre_shared_key) node2["pre-shared-key"] = o.pre_shared_key;
      if (o.reserved) node2.reserved = o.reserved;
    }
    return wgNormalize(node2);
  }
  const node = { name: o.tag || t, type: t, server: o.server, port: o.server_port };
  const tls = o.tls || {};
  if (tls.enabled) {
    node.tls = true;
    if (tls.server_name) node.servername = tls.server_name;
    if (tls.insecure) node["skip-cert-verify"] = true;
    if (tls.utls && tls.utls.fingerprint) {
      node["client-fingerprint"] = tls.utls.fingerprint;
    }
    if (tls.reality && tls.reality.enabled) {
      node["reality-opts"] = {
        "public-key": tls.reality.public_key ?? "",
        "short-id": tls.reality.short_id ?? ""
      };
    }
  }
  const tr = o.transport || {};
  if (tr.type === "ws") {
    node.network = "ws";
    const ws = {};
    if (tr.path) ws.path = tr.path;
    const hdrs = tr.headers || {};
    const host = hdrs.Host ?? hdrs[Object.keys(hdrs).find((k) => k.toLowerCase() === "host")];
    if (host) ws.headers = { Host: host };
    if (Object.keys(ws).length) node["ws-opts"] = ws;
  } else if (tr.type === "grpc") {
    node.network = "grpc";
    if (tr.service_name) {
      node["grpc-opts"] = { "grpc-service-name": tr.service_name };
    }
  }
  if (t === "vless" || t === "vmess" || t === "tuic") node.uuid = o.uuid;
  if (t === "vless" && o.flow) node.flow = o.flow;
  if (t === "vmess") {
    node.alterId = o.alter_id || 0;
    node.cipher = o.security || "auto";
  }
  if (t === "trojan" || t === "anytls") node.password = o.password;
  if (t === "shadowsocks") {
    node.type = "ss";
    node.cipher = o.method;
    node.password = o.password;
  }
  if (t === "socks") {
    node.type = "socks5";
    if (o.username) node.username = o.username;
    if (o.password) node.password = o.password;
  }
  if (t === "http" || t === "naive") {
    if (o.username) node.username = o.username;
    if (o.password) node.password = o.password;
  }
  if (t === "shadowtls") {
    if (o.version) node.version = o.version;
    if (o.password) node.password = o.password;
  }
  if (t === "hysteria") {
    if (o.auth_str) node["auth-str"] = o.auth_str;
    if (o.up_mbps) node.up = o.up_mbps + " Mbps";
    if (o.down_mbps) node.down = o.down_mbps + " Mbps";
    if (o.obfs) node.obfs = o.obfs;
  }
  if (t === "ssh") {
    if (o.user) node.username = o.user;
    if (o.password) node.password = o.password;
    if (o.private_key) node["private-key"] = o.private_key;
  }
  if (t === "tuic") {
    node.password = o.password;
    if (o.congestion_control) node["congestion-controller"] = o.congestion_control;
    if (o.udp_relay_mode) node["udp-relay-mode"] = o.udp_relay_mode;
  }
  if (t === "socks") {
    node.type = "socks5";
    if (o.username) node.username = o.username;
    if (o.password) node.password = o.password;
  }
  if (t === "http") {
    if (o.username) node.username = o.username;
    if (o.password) node.password = o.password;
  }
  if (t === "hysteria2") {
    node.password = o.password || o.auth;
    if (isObj(o.obfs) && Object.keys(o.obfs).length) {
      node.obfs = o.obfs.type || "salamander";
      if (o.obfs.password) node["obfs-password"] = o.obfs.password;
    } else if (typeof o.obfs === "string" && o.obfs) {
      node.obfs = o.obfs;
    }
  }
  return node;
}
function isSbOutbound(o) {
  if (!isObj(o) || !o.type) return false;
  if (!o.server && !(o.type === "wireguard" && Array.isArray(o.peers))) {
    return false;
  }
  return "server_port" in o || "tag" in o || isObj(o.tls) || "transport" in o;
}
function nodeOrSb(o) {
  return isSbOutbound(o) ? sbToNode(o) : o;
}
function dedentCandidates(text) {
  const lines = String(text).split(/\r\n|\r|\n/);
  const nonEmpty = lines.filter((l) => l.trim());
  if (nonEmpty.length < 2) return [];
  const indentOf = (l) => l.match(/^[ \t]*/)[0];
  const commonPrefix = (arr) => {
    let pre2 = indentOf(arr[0]);
    for (const l of arr.slice(1)) {
      const ind = indentOf(l);
      let i = 0;
      while (i < pre2.length && i < ind.length && pre2[i] === ind[i]) i++;
      pre2 = pre2.slice(0, i);
      if (!pre2) break;
    }
    return pre2;
  };
  const out = [];
  const push = (cand) => {
    if (cand && cand !== text && !out.includes(cand)) out.push(cand);
  };
  const pre = commonPrefix(nonEmpty);
  if (pre) {
    push(lines.map((l) => l.startsWith(pre) ? l.slice(pre.length) : l).join("\n"));
  }
  const firstIdx = lines.findIndex((l) => l.trim());
  const rest = lines.slice(firstIdx + 1).filter((l) => l.trim());
  if (rest.length) {
    const restPre = commonPrefix(rest);
    const first = lines[firstIdx].trimStart();
    let shift = 0;
    if (/^-(\s|$)/.test(first)) {
      const dashAtCommon = rest.some((l) => indentOf(l) === restPre && /^-(\s|$)/.test(l.trimStart()));
      shift = dashAtCommon ? restPre.length : restPre.length - 2;
    } else if (/^[^:\s][^:]*:(\s|$)/.test(first)) {
      shift = restPre.length;
    }
    if (shift > 0 && rest.every((l) => indentOf(l).length >= shift)) {
      push(lines.map((l, i) => {
        if (i <= firstIdx || !l.trim()) return l;
        return l.slice(shift);
      }).join("\n"));
    }
  }
  return out;
}
async function classifyYaml(text, depth) {
  const doc = load(text);
  if (Array.isArray(doc)) {
    const items = doc.filter((o) => isObj(o) && o.type && (o.server || isSbOutbound(o)));
    if (items.length) return items.map(nodeOrSb);
  }
  if (isObj(doc)) {
    if (doc.type && (doc.server || isSbOutbound(doc))) {
      return [nodeOrSb(doc)];
    }
    if (Array.isArray(doc.proxies) && doc.proxies.length) {
      return doc.proxies.filter(isObj).map(nodeOrSb);
    }
    if (nonEmptyObj(doc["proxy-providers"]) && depth < 2) {
      const nodes = [];
      for (const pv of Object.values(doc["proxy-providers"])) {
        const url = isObj(pv) ? pv.url : void 0;
        if (url) nodes.push(...await nodesFromUrl(url, depth + 1));
      }
      if (nodes.length) return nodes;
    }
  }
  return [];
}
async function classifyText(text, depth) {
  const original = String(text);
  text = original.trim();
  if (!text) return [];
  if (/\[interface\]/i.test(text) && /privatekey\s*=/i.test(text)) {
    const confNodes = parseWgConf(text);
    if (confNodes.length) return confNodes;
  }
  if (text.startsWith("{")) {
    try {
      const doc = JSON.parse(text);
      const masqueNode = parseWarpMasqueAccount(doc);
      if (masqueNode) return [masqueNode];
      if (isObj(doc) && doc.type && (doc.server || isSbOutbound(doc))) {
        return [nodeOrSb(doc)];
      }
      if (isObj(doc) && (Array.isArray(doc.outbounds) || Array.isArray(doc.endpoints))) {
        const leaves = (doc.outbounds || []).filter((o) => isObj(o) && !GROUP_TYPES.has(o.type) && !BUILTIN_TYPES.has(o.type) && o.server);
        const eps = (doc.endpoints || []).filter((o) => isObj(o) && o.type === "wireguard");
        const nodes = [...leaves, ...eps].map(sbToNode);
        if (nodes.length) return nodes;
      }
    } catch {
    }
  }
  for (const cand of /* @__PURE__ */ new Set([
    text,
    ...dedentCandidates(original),
    ...dedentCandidates(text)
  ])) {
    try {
      const nodes = await classifyYaml(cand, depth);
      if (nodes.length) return nodes;
    } catch {
    }
  }
  try {
    const decoded = b64ToText(text);
    if (decoded.includes("://") || decoded.includes("proxies:") || /\[interface\]/i.test(decoded)) {
      const inner = await classifyText(decoded, depth);
      if (inner.length) return inner;
    }
  } catch {
  }
  const out = [];
  for (const l of text.split(/\r\n|\r|\n/)) {
    const n = parseUri(l);
    if (n) out.push(n);
  }
  return out;
}
var FETCH_MAX_BYTES = 8 * 1024 * 1024;
var FETCH_CACHE = /* @__PURE__ */ new Map();
var FETCH_CACHE_MS = 6e4;
async function fetchTextWithUa(url, ua) {
  const key = ua + "\n" + url;
  const hit = FETCH_CACHE.get(key);
  if (hit && Date.now() - hit.at < FETCH_CACHE_MS) return hit.value;
  const resp = await fetch(url, {
    headers: { "User-Agent": ua },
    signal: AbortSignal.timeout(2e4)
  });
  if (!resp.ok) throw new Error("HTTP " + resp.status);
  const reader = resp.body.getReader();
  const chunks = [];
  let total = 0;
  for (; ; ) {
    const { done, value: value2 } = await reader.read();
    if (done) break;
    total += value2.length;
    if (total > FETCH_MAX_BYTES) {
      await reader.cancel();
      throw new Error("response too large");
    }
    chunks.push(value2);
  }
  const buf = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) {
    buf.set(c, off);
    off += c.length;
  }
  const value = [
    new TextDecoder().decode(buf),
    resp.headers.get("subscription-userinfo")
  ];
  if (FETCH_CACHE.size > 200) FETCH_CACHE.clear();
  FETCH_CACHE.set(key, { at: Date.now(), value });
  return value;
}
async function nodesFromUrl(url, depth, sink) {
  for (const ua of [
    "clash-verge/2.2.3",
    "sing-box/1.15.0",
    BROWSER_UA
  ]) {
    try {
      const [text, ui] = await fetchTextWithUa(url, ua);
      const found = await classifyText(text, depth);
      if (found.length) {
        uiAccumulate(sink, ui);
        return found;
      }
    } catch {
      continue;
    }
  }
  return [];
}
function wsHostNormalize(node) {
  const ws = node["ws-opts"];
  if (!isObj(ws) || !isObj(ws.headers)) return node;
  const keys = Object.keys(ws.headers).filter((k) => k !== "Host" && k.toLowerCase() === "host");
  if (!keys.length) return node;
  const headers = { ...ws.headers };
  if (headers.Host === void 0) headers.Host = headers[keys[0]];
  for (const k of keys) delete headers[k];
  return { ...node, "ws-opts": { ...ws, headers } };
}
async function gather(items, sink) {
  const nodes = [];
  const seen = /* @__PURE__ */ new Map();
  for (let item of String(items).split("|").slice(0, 50)) {
    item = item.trim();
    if (!item) continue;
    let found;
    if (item.includes("\n")) {
      found = await classifyText(item, 0);
    } else if (item.startsWith("http://") || item.startsWith("https://")) {
      const pn = parseUri(item);
      found = pn ? [pn] : await nodesFromUrl(item, 0, sink);
    } else {
      const n = parseUri(item);
      if (n) {
        found = [n];
      } else if (!item.includes("://")) {
        found = await classifyText(item, 0);
      } else {
        found = [];
      }
    }
    for (let n of found) {
      if (!n.server || !n.type) continue;
      n = obfsNormalize(wgNormalize(n));
      if (!n) continue;
      n = wsHostNormalize(n);
      if (["username", "password"].some((k) => typeof n[k] === "string" && ["none", "null"].includes(n[k].trim().toLowerCase()))) {
        n = { ...n };
        for (const k of ["username", "password"]) {
          if (typeof n[k] === "string" && ["none", "null"].includes(n[k].trim().toLowerCase())) {
            delete n[k];
          }
        }
      }
      let name = String(n.name || n.type);
      if (seen.has(name)) {
        const c = seen.get(name) + 1;
        seen.set(name, c);
        name = `${name}-${c}`;
        n = { ...n, name };
      } else {
        seen.set(name, 1);
      }
      nodes.push(n);
    }
  }
  return nodes;
}
function tlsSb(node) {
  const tls = { enabled: true };
  const sni = node.servername || node.sni;
  if (sni) tls.server_name = sni;
  if (node["skip-cert-verify"]) tls.insecure = true;
  if (node["client-fingerprint"]) {
    tls.utls = { enabled: true, fingerprint: node["client-fingerprint"] };
  }
  const ro = node["reality-opts"];
  if (nonEmptyObj(ro)) {
    tls.reality = {
      enabled: true,
      public_key: ro["public-key"] ?? "",
      short_id: ro["short-id"] ?? ""
    };
  }
  const eo = node["ech-opts"];
  if (isObj(eo) && eo.enable && eo["query-server-name"]) {
    tls.ech = { enabled: true, query_server_name: eo["query-server-name"] };
  }
  return tls;
}
function transportSb(node) {
  const net = String(node.network || "tcp").toLowerCase();
  if (net === "ws") {
    const ws = node["ws-opts"] || {};
    const tr = { type: "ws", path: ws.path || "/" };
    const hdrs = ws.headers || {};
    const host = hdrs.Host ?? hdrs.host;
    if (host) tr.headers = { Host: host };
    return tr;
  }
  if (net === "grpc") {
    return {
      type: "grpc",
      service_name: (node["grpc-opts"] || {})["grpc-service-name"] || ""
    };
  }
  return null;
}
function sbEmit(node) {
  const t = String(node.type || "").toLowerCase();
  if (t === "wireguard") {
    const ep = {
      type: "wireguard",
      tag: String(node.name || t),
      // An IPv6-only node keeps an IPv6-only address list: the
      // 172.16.0.2/32 fallback is only for nodes with no address
      // at all, never invented next to a real IPv6 address.
      address: node._addresses && node._addresses.length ? node._addresses : [
        ...node.ip ? [`${node.ip}/32`] : [],
        ...node.ipv6 ? [`${node.ipv6}/128`] : [],
        ...!node.ip && !node.ipv6 ? ["172.16.0.2/32"] : []
      ],
      private_key: node["private-key"] || "",
      peers: wgPeersOf(node).map((pr) => {
        const peer = {
          address: pr.server,
          port: pr.port,
          public_key: pr["public-key"],
          allowed_ips: pr["allowed-ips"]
        };
        if (pr["pre-shared-key"]) {
          peer.pre_shared_key = pr["pre-shared-key"];
        }
        if (pr.reserved) peer.reserved = pr.reserved;
        if (pr["persistent-keepalive"]) {
          peer.persistent_keepalive_interval = pr["persistent-keepalive"];
        }
        return peer;
      })
    };
    if (node.mtu) ep.mtu = node.mtu;
    return ep;
  }
  const ob = {
    type: t,
    tag: String(node.name || t),
    server: node.server,
    server_port: toPort(node.port, 443),
    // sing-box 1.12 migration: replaces the legacy outbound DNS rule.
    // The chain builders repoint it at dns-cn via sbLeafFix.
    domain_resolver: "dns_resolver"
  };
  if (t === "shadowsocks" || t === "ss") {
    ob.type = "shadowsocks";
    ob.method = node.cipher || "aes-256-gcm";
    ob.password = node.password || "";
  } else if (t === "vless") {
    ob.uuid = node.uuid || "";
    if (node.flow) ob.flow = node.flow;
    if (node.tls || nonEmptyObj(node["reality-opts"])) ob.tls = tlsSb(node);
    const tr = transportSb(node);
    if (tr) ob.transport = tr;
  } else if (t === "vmess") {
    ob.uuid = node.uuid || "";
    ob.alter_id = intOr(node.alterId, 0);
    ob.security = node.cipher || "auto";
    if (node.tls || nonEmptyObj(node["reality-opts"])) ob.tls = tlsSb(node);
    const tr = transportSb(node);
    if (tr) ob.transport = tr;
  } else if (t === "trojan") {
    ob.password = node.password || "";
    ob.tls = tlsSb(node);
    const tr = transportSb(node);
    if (tr) ob.transport = tr;
  } else if (t === "tuic") {
    ob.uuid = node.uuid || "";
    ob.password = node.password || "";
    if (node["congestion-controller"]) {
      ob.congestion_control = node["congestion-controller"];
    }
    if (node["udp-relay-mode"]) ob.udp_relay_mode = node["udp-relay-mode"];
    const tls = { enabled: true };
    if (node.sni) tls.server_name = node.sni;
    if (node.alpn) tls.alpn = node.alpn;
    if (node["skip-cert-verify"]) tls.insecure = true;
    ob.tls = tls;
  } else if (t === "hysteria2" || t === "hy2") {
    ob.type = "hysteria2";
    ob.password = node.password || "";
    if (node.obfs && node["obfs-password"] && String(node.obfs).trim().toLowerCase() !== "none") {
      ob.obfs = { type: node.obfs, password: node["obfs-password"] };
    }
    const tls = { enabled: true };
    if (node.sni) tls.server_name = node.sni;
    if (node["skip-cert-verify"]) tls.insecure = true;
    ob.tls = tls;
  } else if (t === "anytls") {
    ob.password = node.password || "";
    ob.tls = tlsSb(node);
  } else if (t === "http") {
    if (node.username) ob.username = node.username;
    if (node.password) ob.password = node.password;
    if (node.tls) ob.tls = tlsSb(node);
  } else if (t === "socks5" || t === "socks") {
    ob.type = "socks";
    ob.version = "5";
    if (node.username) ob.username = node.username;
    if (node.password) ob.password = node.password;
  } else {
    throw new Error(`unsupported node type for sing-box: ${t}`);
  }
  return ob;
}
var SB_SUPPORTED = /* @__PURE__ */ new Set([
  "ss",
  "shadowsocks",
  "vless",
  "vmess",
  "trojan",
  "tuic",
  "hysteria2",
  "hy2",
  "anytls",
  "http",
  "socks5",
  "socks",
  "wireguard"
]);
function sbEmitAll(nodes) {
  return nodes.filter((n) => SB_SUPPORTED.has(String(n.type || "").toLowerCase())).map(sbEmit);
}
function clashEmit(node) {
  const p = {};
  for (const [k, v] of Object.entries(node)) {
    if (k.startsWith("_")) continue;
    if (v !== null && v !== void 0) p[k] = v;
  }
  if (String(p.type || "").toLowerCase() === "wireguard") {
    if (Array.isArray(p.peers) && p.peers.length > 1) {
      for (const k of [
        "server",
        "port",
        "public-key",
        "pre-shared-key",
        "allowed-ips",
        "reserved",
        "persistent-keepalive"
      ]) delete p[k];
    } else {
      delete p.peers;
    }
  }
  if (String(p.type || "").toLowerCase() === "ss" && !("cipher" in p)) {
    p.cipher = "aes-256-gcm";
  }
  return p;
}
var TEXT_TARGETS = /* @__PURE__ */ new Set(["v2ray", "surge", "loon", "quanx"]);
var ALL_TARGETS = /* @__PURE__ */ new Set(["clash", "singbox", ...TEXT_TARGETS]);
var TEST_URL = "https://www.gstatic.com/generate_204";
var AUTO_GROUP = "\u81EA\u52A8\u6D4B\u901F";
var CHAIN_GROUP = "\u26D3 \u94FE\u5F0F\u4EE3\u7406";
function textToB64(s) {
  const bytes = _enc.encode(s);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 32768) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 32768));
  }
  return btoa(bin);
}
function b64UrlText(s) {
  return textToB64(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function nodeType(node) {
  const t = String(node.type || "").toLowerCase();
  return t === "hy2" ? "hysteria2" : t;
}
function hostOf(node) {
  return String(node.server ?? "");
}
function urlHost(host) {
  return host.includes(":") && !host.startsWith("[") ? `[${host}]` : host;
}
function sniOf(node) {
  return node.servername || node.sni || "";
}
function wsHostOf(node) {
  const h = (node["ws-opts"] || {}).headers || {};
  return h.Host || h.host || "";
}
function wsPathOf(node) {
  return (node["ws-opts"] || {}).path || "";
}
function grpcNameOf(node) {
  return (node["grpc-opts"] || {})["grpc-service-name"] || "";
}
function netOf(node) {
  return String(node.network || "tcp").toLowerCase();
}
function realityOf(node) {
  return nonEmptyObj(node["reality-opts"]) ? node["reality-opts"] : null;
}
function txtName(name) {
  return String(name ?? "").replace(/=/g, "-").replace(/,/g, " ").replace(/\s+/g, " ").trim();
}
function ssPluginSip002(node) {
  const pl = String(node.plugin || "");
  const o = node["plugin-opts"] || {};
  if (pl === "obfs") {
    const parts = ["obfs-local", "obfs=" + (o.mode || "http")];
    if (o.host) parts.push("obfs-host=" + o.host);
    return parts.join(";");
  }
  if (pl === "v2ray-plugin") {
    const parts = ["v2ray-plugin", "mode=" + (o.mode || "websocket")];
    if (o.tls) parts.push("tls");
    if (o.host) parts.push("host=" + o.host);
    if (o.path) parts.push("path=" + o.path);
    return parts.join(";");
  }
  return "";
}
function nodeToShareLink(node) {
  const t = nodeType(node);
  const host = urlHost(hostOf(node));
  const port = portOf(node);
  const frag = "#" + encodeURIComponent(String(node.name || t));
  const sni = sniOf(node);
  const scv = node["skip-cert-verify"] === true;
  const net = netOf(node);
  const q = (pairs) => {
    const p = pairs.filter(([, v]) => v !== "" && v !== void 0 && v !== null);
    return p.length ? "?" + p.map(([k, v]) => k + "=" + encodeURIComponent(v)).join("&") : "";
  };
  if (t === "ss" || t === "shadowsocks") {
    const cipher = node.cipher || "aes-256-gcm";
    const cred = cipher.startsWith("2022-") ? `${cipher}:${encodeURIComponent(node.password || "")}` : b64UrlText(`${cipher}:${node.password || ""}`);
    const plugin = ssPluginSip002(node);
    return `ss://${cred}@${host}:${port}` + (plugin ? "/?plugin=" + encodeURIComponent(plugin) : "") + frag;
  }
  if (t === "vmess") {
    const doc = {
      v: "2",
      ps: String(node.name || "vmess"),
      add: hostOf(node),
      port: String(port),
      id: node.uuid || "",
      aid: String(intOr(node.alterId, 0)),
      scy: node.cipher || "auto",
      net,
      type: "none",
      host: wsHostOf(node),
      path: wsPathOf(node),
      tls: node.tls ? "tls" : ""
    };
    if (net === "grpc") doc.path = grpcNameOf(node);
    if (sni) doc.sni = sni;
    if (Array.isArray(node.alpn) && node.alpn.length) {
      doc.alpn = node.alpn.join(",");
    }
    if (node["client-fingerprint"]) doc.fp = node["client-fingerprint"];
    return "vmess://" + textToB64(JSON.stringify(doc));
  }
  if (t === "vless") {
    const ro = realityOf(node);
    const xh = net === "xhttp" ? node["xhttp-opts"] || {} : {};
    return `vless://${node.uuid || ""}@${host}:${port}` + q([
      ["encryption", "none"],
      ["security", ro ? "reality" : node.tls ? "tls" : "none"],
      ["sni", sni],
      ["fp", node["client-fingerprint"] || ""],
      ["pbk", ro ? ro["public-key"] || "" : ""],
      ["sid", ro ? ro["short-id"] || "" : ""],
      ["flow", node.flow || ""],
      ["type", net],
      ["host", net === "xhttp" ? xh.host || "" : wsHostOf(node)],
      ["path", net === "xhttp" ? xh.path || "" : wsPathOf(node)],
      ["mode", net === "xhttp" ? xh.mode || "" : ""],
      ["extra", net === "xhttp" ? xmuxExtraOf(node) : ""],
      ["alpn", net === "xhttp" && Array.isArray(node.alpn) ? node.alpn.join(",") : ""],
      ["serviceName", net === "grpc" ? grpcNameOf(node) : ""],
      ["allowInsecure", scv ? "1" : ""]
    ]) + frag;
  }
  if (t === "trojan") {
    const xh = net === "xhttp" ? node["xhttp-opts"] || {} : {};
    return `trojan://${encodeURIComponent(node.password || "")}@${host}:${port}` + q([
      ["sni", sni],
      ["type", net],
      ["host", net === "xhttp" ? xh.host || "" : wsHostOf(node)],
      ["path", net === "xhttp" ? xh.path || "" : wsPathOf(node)],
      ["mode", net === "xhttp" ? xh.mode || "" : ""],
      ["extra", net === "xhttp" ? xmuxExtraOf(node) : ""],
      ["alpn", net === "xhttp" && Array.isArray(node.alpn) ? node.alpn.join(",") : ""],
      ["serviceName", net === "grpc" ? grpcNameOf(node) : ""],
      ["allowInsecure", scv ? "1" : ""]
    ]) + frag;
  }
  if (t === "hysteria2") {
    return `hysteria2://${encodeURIComponent(node.password || "")}@${host}:${port}` + q([
      ["sni", sni],
      ["obfs", node.obfs || ""],
      ["obfs-password", node["obfs-password"] || ""],
      ["insecure", scv ? "1" : ""]
    ]) + frag;
  }
  if (t === "tuic") {
    return `tuic://${node.uuid || ""}:${encodeURIComponent(node.password || "")}@${host}:${port}` + q([
      ["sni", sni],
      ["alpn", Array.isArray(node.alpn) ? node.alpn.join(",") : ""],
      ["congestion_control", node["congestion-controller"] || ""],
      ["udp_relay_mode", node["udp-relay-mode"] || ""],
      ["allowInsecure", scv ? "1" : ""]
    ]) + frag;
  }
  if (t === "anytls") {
    return `anytls://${encodeURIComponent(node.password || "")}@${host}:${port}` + q([
      ["sni", sni],
      ["insecure", scv ? "1" : ""]
    ]) + frag;
  }
  if (t === "http") {
    const auth = node.username ? encodeURIComponent(String(node.username)) + (node.password ? ":" + encodeURIComponent(String(node.password)) : "") + "@" : "";
    return `${node.tls ? "https" : "http"}://${auth}${host}:${port}` + frag;
  }
  if (t === "wireguard") {
    const addrs = node._addresses && node._addresses.length ? node._addresses : [
      node.ip ? `${node.ip}/32` : "",
      node.ipv6 ? `${node.ipv6}/128` : ""
    ].filter(Boolean);
    const dns = node._dns || node.dns;
    return `wireguard://${encodeURIComponent(node["private-key"] || "")}@${host}:${portOf(node)}` + q([
      ["publickey", node["public-key"] || ""],
      ["address", addrs.join(",")],
      ["presharedkey", node["pre-shared-key"] || ""],
      ["reserved", Array.isArray(node.reserved) ? node.reserved.join(",") : ""],
      ["mtu", node.mtu || ""],
      ["dns", Array.isArray(dns) ? dns.join(",") : ""],
      ["keepalive", node["persistent-keepalive"] || ""],
      ["allowedips", Array.isArray(node["allowed-ips"]) && node["allowed-ips"].join(",") !== "0.0.0.0/0,::/0" && node["allowed-ips"].join(",") !== "0.0.0.0/0" ? node["allowed-ips"].join(",") : ""]
    ]) + frag;
  }
  return null;
}
function portOf(node) {
  return toPort(node.port, 443);
}
function surgeEmit(node) {
  const t = nodeType(node);
  const host = hostOf(node);
  const port = portOf(node);
  const sni = sniOf(node);
  const scv = node["skip-cert-verify"] === true;
  const net = netOf(node);
  const parts = [];
  const wsParams = () => {
    parts.push("ws=true");
    const p = wsPathOf(node);
    if (p) parts.push("ws-path=" + p);
    const h = wsHostOf(node);
    if (h) parts.push("ws-headers=Host:" + h);
  };
  if (t === "ss" || t === "shadowsocks") {
    parts.push(
      "ss",
      host,
      String(port),
      "encrypt-method=" + (node.cipher || "aes-256-gcm"),
      "password=" + (node.password || "")
    );
    const pl = String(node.plugin || "");
    const o = node["plugin-opts"] || {};
    if (pl === "obfs") {
      parts.push("obfs=" + (o.mode || "http"));
      if (o.host) parts.push("obfs-host=" + o.host);
    } else if (pl) {
      return null;
    }
  } else if (t === "vmess") {
    if (net !== "tcp" && net !== "ws") return null;
    parts.push(
      "vmess",
      host,
      String(port),
      "username=" + (node.uuid || ""),
      "tls=" + (node.tls ? "true" : "false"),
      "vmess-aead=" + (intOr(node.alterId, 0) === 0 ? "true" : "false")
    );
    if (net === "ws") wsParams();
    const effSni = sni || wsHostOf(node);
    if (node.tls && effSni) parts.push("sni=" + effSni);
    if (scv) parts.push("skip-cert-verify=true");
  } else if (t === "trojan") {
    if (net !== "tcp" && net !== "ws") return null;
    parts.push(
      "trojan",
      host,
      String(port),
      "password=" + (node.password || "")
    );
    if (net === "ws") wsParams();
    const effSni = sni || wsHostOf(node);
    if (effSni) parts.push("sni=" + effSni);
    if (scv) parts.push("skip-cert-verify=true");
  } else if (t === "hysteria2") {
    parts.push(
      "hysteria2",
      host,
      String(port),
      "password=" + (node.password || "")
    );
    if (node.obfs) {
      parts.push("obfs=" + node.obfs);
      if (node["obfs-password"]) {
        parts.push("obfs-password=" + node["obfs-password"]);
      }
    }
    if (sni) parts.push("sni=" + sni);
    if (scv) parts.push("skip-cert-verify=true");
  } else if (t === "anytls") {
    if (realityOf(node)) return null;
    parts.push(
      "anytls",
      host,
      String(port),
      "password=" + (node.password || "")
    );
    if (sni) parts.push("sni=" + sni);
    if (scv) parts.push("skip-cert-verify=true");
  } else if (t === "snell") {
    parts.push(
      "snell",
      host,
      String(port),
      "psk=" + (node.psk || node.password || "")
    );
    const o = node["obfs-opts"] || {};
    if (o.mode) {
      parts.push("obfs=" + o.mode);
      if (o.host) parts.push("obfs-host=" + o.host);
    }
    if (node.version) parts.push("version=" + node.version);
  } else if (t === "socks5") {
    parts.push(node.tls ? "socks5-tls" : "socks5", host, String(port));
    if (node.username) parts.push("username=" + node.username);
    if (node.password) parts.push("password=" + node.password);
    if (node.tls && sni) parts.push("sni=" + sni);
    if (scv) parts.push("skip-cert-verify=true");
  } else if (t === "http") {
    parts.push("http", host, String(port));
    if (node.username) parts.push("username=" + node.username);
    if (node.password) parts.push("password=" + node.password);
    parts.push("tls=" + (node.tls ? "true" : "false"));
    if (scv) parts.push("skip-cert-verify=true");
  } else if (t === "wireguard") {
    return "wireguard, section-name=__WGSECTION__";
  } else {
    return null;
  }
  if (node.tfo === true) parts.push("tfo=true");
  if (node.udp === true) parts.push("udp-relay=true");
  return parts.join(", ");
}
function loonEmit(node) {
  const t = nodeType(node);
  const host = hostOf(node);
  const port = portOf(node);
  const sni = sniOf(node);
  const scv = node["skip-cert-verify"] === true;
  const net = netOf(node);
  const parts = [];
  const quoted = (v) => `"${String(v ?? "")}"`;
  if (t === "ss" || t === "shadowsocks") {
    parts.push(
      "Shadowsocks",
      host,
      String(port),
      node.cipher || "aes-256-gcm",
      quoted(node.password || "")
    );
    const pl = String(node.plugin || "");
    const o = node["plugin-opts"] || {};
    if (pl === "obfs") {
      parts.push(String(o.mode || "http"));
      if (o.host) parts.push(String(o.host));
    } else if (pl) {
      return null;
    }
  } else if (t === "ssr") {
    parts.push(
      "ShadowsocksR",
      host,
      String(port),
      node.cipher || "aes-256-cfb",
      quoted(node.password || ""),
      "protocol=" + (node.protocol || "origin"),
      "protocol-param=" + (node["protocol-param"] || ""),
      "obfs=" + (node.obfs || "plain"),
      "obfs-param=" + (node["obfs-param"] || "")
    );
  } else if (t === "vmess") {
    if (net !== "tcp" && net !== "ws") return null;
    const method = !node.cipher || node.cipher === "auto" ? "chacha20-ietf-poly1305" : node.cipher;
    parts.push(
      "vmess",
      host,
      String(port),
      method,
      quoted(node.uuid || ""),
      "over-tls=" + (node.tls ? "true" : "false")
    );
    if (node.tls && sni) parts.push("tls-name=" + sni);
    if (net === "ws") {
      parts.push("transport=ws");
      if (wsPathOf(node)) parts.push("path=" + wsPathOf(node));
      if (wsHostOf(node)) parts.push("host=" + wsHostOf(node));
    } else {
      parts.push("transport=tcp");
    }
    if (scv) parts.push("skip-cert-verify=true");
  } else if (t === "vless") {
    if (net !== "tcp" && net !== "ws") return null;
    parts.push("VLESS", host, String(port), quoted(node.uuid || ""));
    if (net === "ws") {
      parts.push("transport=ws");
      if (wsPathOf(node)) parts.push("path=" + wsPathOf(node));
      if (wsHostOf(node)) parts.push("host=" + wsHostOf(node));
    } else {
      parts.push("transport=tcp");
    }
    if (node.flow) parts.push("flow=" + node.flow);
    const ro = realityOf(node);
    if (ro) {
      parts.push("public-key=" + quoted(ro["public-key"] || ""));
      if (ro["short-id"]) parts.push("short-id=" + ro["short-id"]);
    }
    parts.push("over-tls=" + (node.tls || ro ? "true" : "false"));
    if (sni) parts.push("sni=" + sni);
    if (scv) parts.push("skip-cert-verify=true");
  } else if (t === "trojan") {
    parts.push("trojan", host, String(port), quoted(node.password || ""));
    if (net === "ws") {
      parts.push("transport=ws");
      if (wsPathOf(node)) parts.push("path=" + wsPathOf(node));
      if (wsHostOf(node)) parts.push("host=" + wsHostOf(node));
    }
    if (sni) parts.push("tls-name=" + sni);
    if (scv) parts.push("skip-cert-verify=true");
  } else if (t === "hysteria2") {
    parts.push("hysteria2", host, String(port), quoted(node.password || ""));
    if (node.obfs) {
      parts.push("obfs=" + node.obfs);
      if (node["obfs-password"]) {
        parts.push("obfs-password=" + node["obfs-password"]);
      }
    }
    if (sni) parts.push("sni=" + sni);
    if (scv) parts.push("skip-cert-verify=true");
  } else if (t === "tuic") {
    parts.push(
      "tuic",
      host,
      String(port),
      quoted(node.uuid || ""),
      quoted(node.password || "")
    );
    const alpn = Array.isArray(node.alpn) && node.alpn.length ? node.alpn[0] : "h3";
    parts.push("alpn=" + alpn);
    if (node["congestion-controller"]) {
      parts.push("congestion-controller=" + node["congestion-controller"]);
    }
    if (node["udp-relay-mode"]) {
      parts.push("udp-relay-mode=" + node["udp-relay-mode"]);
    }
    if (sni) parts.push("sni=" + sni);
    if (scv) parts.push("skip-cert-verify=true");
  } else if (t === "anytls") {
    parts.push("anytls", host, String(port), quoted(node.password || ""));
    if (sni) parts.push("sni=" + sni);
    if (scv) parts.push("skip-cert-verify=true");
  } else if (t === "snell") {
    parts.push(
      "snell",
      host,
      String(port),
      "psk=" + (node.psk || node.password || "")
    );
    const o = node["obfs-opts"] || {};
    if (o.mode) {
      parts.push("obfs=" + o.mode);
      if (o.host) parts.push("obfs-host=" + o.host);
    }
    if (node.version) parts.push("version=" + node.version);
  } else if (t === "socks5") {
    parts.push("socks5", host, String(port));
    if (node.username || node.password) {
      parts.push(String(node.username || ""), quoted(node.password || ""));
    }
    parts.push("over-tls=" + (node.tls ? "true" : "false"));
    if (node.tls && sni) parts.push("tls-name=" + sni);
    if (scv) parts.push("skip-cert-verify=true");
  } else if (t === "http") {
    parts.push(node.tls ? "https" : "http", host, String(port));
    if (node.username || node.password) {
      parts.push(String(node.username || ""), quoted(node.password || ""));
    }
    if (node.tls && sni) parts.push("tls-name=" + sni);
    if (scv) parts.push("skip-cert-verify=true");
  } else if (t === "wireguard") {
    parts.push("WireGuard");
    if (node.ip) parts.push("interface-ip=" + node.ip);
    if (node.ipv6) parts.push("interface-ipv6=" + node.ipv6);
    parts.push("private-key=" + quoted(node["private-key"] || ""));
    if (node.mtu) parts.push("mtu=" + node.mtu);
    const dns = node._dns || node.dns || [];
    const dns4 = dns.filter((d) => !String(d).includes(":"));
    const dns6 = dns.filter((d) => String(d).includes(":"));
    if (dns4.length) parts.push("dns=" + dns4.join(","));
    if (dns6.length) parts.push("dnsv6=" + dns6.join(","));
    const peers = wgPeersOf(node);
    const ka = peers[0] && peers[0]["persistent-keepalive"];
    if (ka) parts.push("keepalive=" + ka);
    const peerStrs = peers.map((pr) => {
      const bits = ["public-key=" + quoted(pr["public-key"])];
      if (pr["pre-shared-key"]) {
        bits.push("preshared-key=" + quoted(pr["pre-shared-key"]));
      }
      if (pr.reserved) {
        bits.push(`reserved=[${pr.reserved.join(",")}]`);
      }
      bits.push("allowed-ips=" + quoted(pr["allowed-ips"].join(",")));
      bits.push(`endpoint=${urlHost(String(pr.server))}:${pr.port}`);
      return "{" + bits.join(",") + "}";
    });
    parts.push(`peers=[${peerStrs.join(",")}]`);
  } else {
    return null;
  }
  if (node.tfo === true) parts.push("fast-open=true");
  if (node.udp === true) parts.push("udp=true");
  return parts.join(",");
}
function quanxEmit(node) {
  const t = nodeType(node);
  const host = hostOf(node);
  const port = portOf(node);
  const sni = sniOf(node);
  const scv = node["skip-cert-verify"] === true;
  const net = netOf(node);
  const ro = realityOf(node);
  const parts = [];
  const realityParams = () => {
    if (!ro) return;
    parts.push("reality-base64-pubkey=" + (ro["public-key"] || ""));
    if (ro["short-id"]) {
      parts.push("reality-hex-shortid=" + ro["short-id"]);
    }
  };
  const obfsParams = (withTls) => {
    if (net === "grpc") return false;
    if (net === "ws") {
      parts.push("obfs=" + (withTls ? "wss" : "ws"));
      const h = wsHostOf(node) || sni;
      if (h) parts.push("obfs-host=" + h);
      if (wsPathOf(node)) parts.push("obfs-uri=" + wsPathOf(node));
    } else if (withTls) {
      parts.push("obfs=over-tls");
      if (sni) parts.push("obfs-host=" + sni);
    }
    return true;
  };
  if (t === "ss" || t === "shadowsocks") {
    parts.push(
      `shadowsocks=${host}:${port}`,
      "method=" + (node.cipher || "aes-256-gcm"),
      "password=" + (node.password || "")
    );
    const pl = String(node.plugin || "");
    const o = node["plugin-opts"] || {};
    if (pl === "obfs") {
      parts.push("obfs=" + (o.mode || "http"));
      if (o.host) parts.push("obfs-host=" + o.host);
    } else if (pl === "v2ray-plugin") {
      parts.push("obfs=" + (o.tls ? "wss" : "ws"));
      if (o.host) parts.push("obfs-host=" + o.host);
      if (o.path) parts.push("obfs-uri=" + o.path);
    } else if (pl) {
      return null;
    }
  } else if (t === "ssr") {
    parts.push(
      `shadowsocks=${host}:${port}`,
      "method=" + (node.cipher || "aes-256-cfb"),
      "password=" + (node.password || ""),
      "ssr-protocol=" + (node.protocol || "origin")
    );
    if (node["protocol-param"]) {
      parts.push("ssr-protocol-param=" + node["protocol-param"]);
    }
    parts.push("obfs=" + (node.obfs || "plain"));
    if (node["obfs-param"]) parts.push("obfs-host=" + node["obfs-param"]);
  } else if (t === "vmess") {
    const method = !node.cipher || node.cipher === "auto" ? "chacha20-ietf-poly1305" : node.cipher;
    parts.push(
      `vmess=${host}:${port}`,
      "method=" + method,
      "password=" + (node.uuid || "")
    );
    if (intOr(node.alterId, 0) !== 0) parts.push("aead=false");
    if (!obfsParams(!!node.tls || !!ro)) return null;
    realityParams();
    if (scv) parts.push("tls-verification=false");
  } else if (t === "vless") {
    parts.push(
      `vless=${host}:${port}`,
      "method=none",
      "password=" + (node.uuid || "")
    );
    if (!obfsParams(!!node.tls || !!ro)) return null;
    realityParams();
    if (node.flow) parts.push("vless-flow=" + node.flow);
    if (scv) parts.push("tls-verification=false");
  } else if (t === "trojan") {
    parts.push(
      `trojan=${host}:${port}`,
      "password=" + (node.password || "")
    );
    if (net === "ws") {
      parts.push("obfs=wss");
      const h = wsHostOf(node) || sni;
      if (h) parts.push("obfs-host=" + h);
      if (wsPathOf(node)) parts.push("obfs-uri=" + wsPathOf(node));
      realityParams();
    } else if (net === "tcp") {
      parts.push("over-tls=true");
      if (sni) parts.push("tls-host=" + sni);
      realityParams();
      if (scv) parts.push("tls-verification=false");
    } else {
      return null;
    }
  } else if (t === "anytls") {
    parts.push(
      `anytls=${host}:${port}`,
      "password=" + (node.password || ""),
      "over-tls=true"
    );
    if (sni) parts.push("tls-host=" + sni);
    realityParams();
    if (scv) parts.push("tls-verification=false");
  } else if (t === "socks5") {
    parts.push(`socks5=${host}:${port}`);
    if (node.username) parts.push("username=" + node.username);
    if (node.password) parts.push("password=" + node.password);
    if (node.tls) {
      parts.push("over-tls=true");
      if (sni) parts.push("tls-host=" + sni);
      realityParams();
      if (scv) parts.push("tls-verification=false");
    }
  } else if (t === "http") {
    parts.push(`http=${host}:${port}`);
    if (node.username) parts.push("username=" + node.username);
    if (node.password) parts.push("password=" + node.password);
    if (node.tls) {
      parts.push("over-tls=true");
      if (sni) parts.push("tls-host=" + sni);
      realityParams();
      if (scv) parts.push("tls-verification=false");
    }
  } else {
    return null;
  }
  if (node.tfo === true) parts.push("fast-open=true");
  if (node.udp === true) parts.push("udp-relay=true");
  return parts.join(", ");
}
var TEXT_EMITTERS = { surge: surgeEmit, loon: loonEmit, quanx: quanxEmit };
function renderPairs(target, nodes, wgState = { seq: 0 }) {
  const emit = TEXT_EMITTERS[target];
  const out = [];
  for (const n of nodes) {
    let body = emit(n);
    if (body === null) continue;
    const pair = { name: txtName(n.name), body };
    if (target === "surge" && body.includes("__WGSECTION__")) {
      const sec = `wg${++wgState.seq}`;
      pair.body = body.replace("__WGSECTION__", sec);
      pair.section = surgeWgSection(n, sec);
    }
    out.push(pair);
  }
  return out;
}
function dedupeTextPairs(entries, exits) {
  const [en, xn] = dedupeChainNames(
    (entries || []).map((p) => p.name),
    exits.map((p) => p.name),
    [
      "Proxy",
      AUTO_GROUP,
      CHAIN_GROUP,
      "DIRECT",
      "direct",
      "REJECT",
      "reject"
    ],
    !!entries
  );
  (entries || []).forEach((p, i) => {
    p.name = en[i];
  });
  exits.forEach((p, i) => {
    p.name = xn[i];
  });
}
var PRIVATE_RULES = [
  ["10.0.0.0/8"],
  ["100.64.0.0/10"],
  ["127.0.0.0/8"],
  ["172.16.0.0/12"],
  ["192.168.0.0/16"]
];
function assembleSurge(entries, exits) {
  const lines = [
    "# Generated by subscription-chain-converter (native Surge renderer)",
    "[General]",
    "loglevel = notify",
    "",
    "[Proxy]",
    "DIRECT = direct"
  ];
  for (const p of entries || []) lines.push(`${p.name} = ${p.body}`);
  for (const p of exits) {
    lines.push(`${p.name} = ${p.body}` + (entries ? `, underlying-proxy=${ENTRY_AUTO}` : ""));
  }
  const en = (entries || []).map((p) => p.name);
  const xn = exits.map((p) => p.name);
  const plan = regionPlan(entries ? en : xn);
  lines.push("", "[Proxy Group]");
  const main = entries ? [EXIT_AUTO, AUTO_GROUP, ...plan.selectNames, ...en] : [AUTO_GROUP, ...plan.selectNames, ...xn];
  lines.push(`Proxy = select, ${main.join(", ")}`);
  if (entries) {
    lines.push(`${EXIT_AUTO_SUB} = url-test, ${xn.join(", ")}, url=${TEST_URL}, interval=180, tolerance=200`);
    lines.push(`${EXIT_AUTO} = select, ${EXIT_AUTO_SUB}, ${xn.join(", ")}`);
    lines.push(`${ENTRY_AUTO_SUB} = url-test, ${en.join(", ")}, url=${TEST_URL}, interval=180, tolerance=200`);
    lines.push(`${ENTRY_AUTO} = select, ${ENTRY_AUTO_SUB}, ${en.join(", ")}`);
  }
  lines.push(`${AUTO_GROUP} = url-test, ${(entries ? en : xn).join(", ")}, url=${TEST_URL}, interval=180, tolerance=200`);
  for (const r of plan.pairs) {
    lines.push(`${r.name}-\u81EA\u52A8\u9009\u62E9 = url-test, ${r.members.join(", ")}, url=${TEST_URL}, interval=180, tolerance=200`);
    lines.push(`${r.name} = select, ${r.name}-\u81EA\u52A8\u9009\u62E9, ${r.members.join(", ")}` + (entries ? `, ${EXIT_AUTO}` : ""));
  }
  lines.push("", "[Rule]");
  for (const [cidr] of PRIVATE_RULES) {
    lines.push(`IP-CIDR,${cidr},DIRECT,no-resolve`);
  }
  lines.push(
    "IP-CIDR6,::1/128,DIRECT,no-resolve",
    "GEOIP,CN,DIRECT",
    "FINAL,Proxy"
  );
  for (const p of [...entries || [], ...exits]) {
    if (p.section) lines.push("", p.section);
  }
  return lines.join("\n") + "\n";
}
function assembleLoon(entries, exits) {
  const lines = [
    "# Generated by subscription-chain-converter (native Loon renderer)",
    "[Proxy]"
  ];
  for (const p of entries || []) lines.push(`${p.name} = ${p.body}`);
  for (const p of exits) lines.push(`${p.name} = ${p.body}`);
  const en = (entries || []).map((p) => p.name);
  const xn = exits.map((p) => p.name);
  const plan = regionPlan(entries ? en : xn);
  if (entries) {
    lines.push(
      "",
      "[Proxy Chain]",
      `${CHAIN_GROUP} = ${ENTRY_AUTO},${EXIT_AUTO},udp=true`
    );
  }
  lines.push("", "[Proxy Group]");
  const main = entries ? [CHAIN_GROUP, EXIT_AUTO, AUTO_GROUP, ...plan.selectNames, ...en] : [AUTO_GROUP, ...plan.selectNames, ...xn];
  lines.push(`Proxy = select,${main.join(",")}`);
  if (entries) {
    lines.push(`${EXIT_AUTO_SUB} = url-test,${xn.join(",")},url=${TEST_URL},interval=180,tolerance=200`);
    lines.push(`${EXIT_AUTO} = select,${EXIT_AUTO_SUB},${xn.join(",")}`);
    lines.push(`${ENTRY_AUTO_SUB} = url-test,${en.join(",")},url=${TEST_URL},interval=180,tolerance=200`);
    lines.push(`${ENTRY_AUTO} = select,${ENTRY_AUTO_SUB},${en.join(",")}`);
  }
  lines.push(`${AUTO_GROUP} = url-test,${(entries ? en : xn).join(",")},url=${TEST_URL},interval=180,tolerance=200`);
  for (const r of plan.pairs) {
    lines.push(`${r.name}-\u81EA\u52A8\u9009\u62E9 = url-test,${r.members.join(",")},url=${TEST_URL},interval=180,tolerance=200`);
    lines.push(`${r.name} = select,${r.name}-\u81EA\u52A8\u9009\u62E9,${r.members.join(",")}` + (entries ? `,${EXIT_AUTO}` : ""));
  }
  lines.push("", "[Rule]");
  for (const [cidr] of PRIVATE_RULES) {
    lines.push(`IP-CIDR,${cidr},DIRECT,no-resolve`);
  }
  lines.push(
    "IP-CIDR6,::1/128,DIRECT,no-resolve",
    "GEOIP,CN,DIRECT",
    "FINAL,Proxy"
  );
  return lines.join("\n") + "\n";
}
function assembleQuanx(entries, exits) {
  const lines = [
    "# Generated by subscription-chain-converter (native Quantumult X renderer)",
    "[general]",
    `server_check_url = ${TEST_URL}`,
    "",
    "[server_local]"
  ];
  for (const p of entries || []) lines.push(`${p.body}, tag=${p.name}`);
  for (const p of exits) {
    lines.push(`${p.body}` + (entries ? `, via-server=${ENTRY_AUTO}` : "") + `, tag=${p.name}`);
  }
  const en = (entries || []).map((p) => p.name);
  const xn = exits.map((p) => p.name);
  const plan = regionPlan(entries ? en : xn);
  lines.push("", "[policy]");
  const main = entries ? [EXIT_AUTO, AUTO_GROUP, ...plan.selectNames, ...en] : [AUTO_GROUP, ...plan.selectNames, ...xn];
  lines.push(`static=Proxy, ${main.join(", ")}`);
  if (entries) {
    lines.push(`url-latency-benchmark=${EXIT_AUTO_SUB}, ${xn.join(", ")}, check-interval=180, tolerance=200`);
    lines.push(`static=${EXIT_AUTO}, ${EXIT_AUTO_SUB}, ${xn.join(", ")}`);
    lines.push(`url-latency-benchmark=${ENTRY_AUTO_SUB}, ${en.join(", ")}, check-interval=180, tolerance=200`);
    lines.push(`static=${ENTRY_AUTO}, ${ENTRY_AUTO_SUB}, ${en.join(", ")}`);
  }
  lines.push(`url-latency-benchmark=${AUTO_GROUP}, ${(entries ? en : xn).join(", ")}, check-interval=180, tolerance=200`);
  for (const r of plan.pairs) {
    lines.push(`url-latency-benchmark=${r.name}-\u81EA\u52A8\u9009\u62E9, ${r.members.join(", ")}, check-interval=180, tolerance=200`);
    lines.push(`static=${r.name}, ${r.name}-\u81EA\u52A8\u9009\u62E9, ${r.members.join(", ")}` + (entries ? `, ${EXIT_AUTO}` : ""));
  }
  lines.push("", "[filter_local]");
  for (const [cidr] of PRIVATE_RULES) {
    lines.push(`ip-cidr, ${cidr}, direct`);
  }
  lines.push(
    "ip6-cidr, ::1/128, direct",
    "geoip, cn, direct",
    "final, Proxy"
  );
  return lines.join("\n") + "\n";
}
var TEXT_ASSEMBLERS = {
  surge: assembleSurge,
  loon: assembleLoon,
  quanx: assembleQuanx
};
var TEXT_FORMAT_NAMES = {
  surge: "Surge",
  loon: "Loon",
  quanx: "Quantumult X"
};
function buildTextPlain(target, nodes) {
  if (target === "v2ray") {
    const links = [];
    for (const n of nodes) {
      const link = nodeToShareLink(n);
      if (link) links.push(link);
    }
    if (!links.length) {
      throw new Error("\u6CA1\u6709\u53EF\u8F93\u51FA\u4E3A\u5206\u4EAB\u94FE\u63A5\u7684\u8282\u70B9");
    }
    return [
      textToB64(links.join("\n") + "\n"),
      "text/plain; charset=utf-8"
    ];
  }
  const pairs = renderPairs(target, nodes);
  dedupeTextPairs(null, pairs);
  if (!pairs.length) {
    throw new Error(`\u6CA1\u6709 ${TEXT_FORMAT_NAMES[target]} \u53EF\u7528\u7684\u8282\u70B9\uFF08\u8BE5\u5BA2\u6237\u7AEF\u4E0D\u652F\u6301\u6240\u7ED9\u534F\u8BAE\uFF09`);
  }
  let body = TEXT_ASSEMBLERS[target](null, pairs);
  {
    const skippedTypes = target === "quanx" ? ["wireguard", "masque"] : ["masque"];
    const skipped = nodes.filter((n) => skippedTypes.includes(nodeType(n))).length;
    if (skipped) {
      body = `# ${skipped} \u4E2A ${target === "quanx" ? "WireGuard/MASQUE" : "MASQUE"} \u8282\u70B9 ${TEXT_FORMAT_NAMES[target]} \u4E0D\u652F\u6301\uFF0C\u5DF2\u8DF3\u8FC7
` + body;
    }
  }
  return [body, "text/plain; charset=utf-8"];
}
async function mergeTextChain(target, entryItems, exitItems, opts, sink) {
  if (target === "v2ray") {
    STAGE.cur = "exit-convert";
    const xnodes2 = applyXhttpPolicy(
      chainPool(await gather(exitItems, sink)),
      "v2ray",
      opts
    );
    if (!xnodes2.length) throw new Error("\u6CA1\u6709\u53EF\u7528\u8282\u70B9");
    STAGE.cur = "merge";
    return buildTextPlain("v2ray", xnodes2);
  }
  STAGE.cur = "entry-convert";
  const enodes = applyXhttpPolicy(chainPool(await gather(entryItems, sink)), target, opts);
  if (!enodes.length) throw new Error("\u6CA1\u6709\u53EF\u7528\u8282\u70B9");
  STAGE.cur = "exit-convert";
  const xnodes = applyXhttpPolicy(chainPool(await gather(exitItems, sink)), target, opts);
  if (!xnodes.length) throw new Error("\u6CA1\u6709\u53EF\u7528\u8282\u70B9");
  STAGE.cur = "merge";
  const wgState = { seq: 0 };
  const entries = renderPairs(target, enodes, wgState);
  const exits = renderPairs(target, xnodes, wgState);
  dedupeTextPairs(entries, exits);
  if (!entries.length || !exits.length) {
    throw new Error(`\u6CA1\u6709 ${TEXT_FORMAT_NAMES[target]} \u53EF\u7528\u7684\u5165\u53E3\u6216\u51FA\u53E3\u8282\u70B9\uFF08\u8BE5\u5BA2\u6237\u7AEF\u4E0D\u652F\u6301\u6240\u7ED9\u534F\u8BAE\uFF09`);
  }
  let body = TEXT_ASSEMBLERS[target](entries, exits);
  {
    const skippedTypes = target === "quanx" ? ["wireguard", "masque"] : ["masque"];
    const skipped = [...enodes, ...xnodes].filter((n) => skippedTypes.includes(nodeType(n))).length;
    if (skipped) {
      body = `# ${skipped} \u4E2A ${target === "quanx" ? "WireGuard/MASQUE" : "MASQUE"} \u8282\u70B9 ${TEXT_FORMAT_NAMES[target]} \u4E0D\u652F\u6301\uFF0C\u5DF2\u8DF3\u8FC7
` + body;
    }
  }
  return [body, "text/plain; charset=utf-8"];
}
function buildChainFor(target, entry, exit_, origin, opts, sink) {
  if (target === "singbox") return mergeSingbox(entry, exit_, origin, opts, sink);
  if (target === "clash") return mergeClash(entry, exit_, origin, opts, sink);
  return mergeTextChain(target, entry, exit_, opts, sink);
}
function materialize(raw, origin) {
  return JSON.parse(JSON.stringify(raw).replaceAll("__PUBLIC_ORIGIN__", origin));
}
function fillMembers(mem, entryNames, exitNames) {
  if (!Array.isArray(mem)) return mem;
  const out = [];
  for (const m of mem) {
    if (m === "@ENTRIES@") out.push(...entryNames);
    else if (m === "@EXITS@") out.push(...exitNames);
    else if (m === "@POOL@") {
      out.push(...entryNames.length ? entryNames : exitNames);
    } else if (MEMBER_TOKENS.has(m)) out.push(...entryNames, ...exitNames);
    else out.push(m);
  }
  return out;
}
function insertRegionsAfterAuto(members, regionNames) {
  const add = regionNames.filter((n) => !members.includes(n));
  const at = members.indexOf("\u81EA\u52A8\u9009\u62E9");
  if (at < 0) return [...members, ...add];
  return [...members.slice(0, at + 1), ...add, ...members.slice(at + 1)];
}
function insertRegionsBeforeChain(members, regionNames) {
  const add = regionNames.filter((n) => !members.includes(n));
  const at = members.indexOf(EXIT_AUTO);
  if (at < 0) return [...members, ...add];
  return [...members.slice(0, at), ...add, ...members.slice(at)];
}
function defaultGroupFirst(groups, key) {
  const i = groups.findIndex((g) => g[key] === "\u9ED8\u8BA4\u4EE3\u7406");
  if (i > 0) groups.unshift(groups.splice(i, 1)[0]);
  return groups;
}
function chainGroupOrder(groups, key) {
  const head = [
    "\u9ED8\u8BA4\u4EE3\u7406",
    EXIT_AUTO,
    EXIT_AUTO_SUB,
    ENTRY_AUTO,
    ENTRY_AUTO_SUB
  ];
  const front = [];
  for (const name of head) {
    const i = groups.findIndex((g) => g[key] === name);
    if (i >= 0) front.push(groups.splice(i, 1)[0]);
  }
  groups.unshift(...front);
  return groups;
}
function sbLeafFix(o) {
  if (o.type === "wireguard") return o;
  const st = String(o.domain_strategy || "");
  const cur = o.domain_resolver;
  if (isObj(cur)) {
    cur.server = "dns-cn";
    if (st && !cur.strategy) cur.strategy = st;
  } else if (cur || st) {
    o.domain_resolver = st ? { server: "dns-cn", strategy: st } : "dns-cn";
  }
  delete o.domain_strategy;
  if (o.type !== "wireguard") {
    o.tcp_keep_alive = "60s";
    if (!o.tcp_keep_alive_interval) o.tcp_keep_alive_interval = "60s";
  }
  if (o.name && o.name !== o.tag) delete o.name;
  return o;
}
function fixDefaultSelected(groups) {
  for (const g of groups || []) {
    if (!isObj(g) || !g["default-selected"] || !Array.isArray(g.proxies)) continue;
    if (g.proxies.includes(g["default-selected"])) continue;
    if (g.proxies.includes("\u9ED8\u8BA4\u4EE3\u7406")) {
      g["default-selected"] = "\u9ED8\u8BA4\u4EE3\u7406";
    } else if (g.proxies.length) {
      g["default-selected"] = g.proxies[0];
    } else {
      delete g["default-selected"];
    }
  }
  return groups;
}
function clashRegionGroups(plan, origin, test) {
  const groups = [];
  for (const r of plan.pairs) {
    const autoName = `${r.name}-\u81EA\u52A8\u9009\u62E9`;
    const balanceName = `${r.name}-\u8D1F\u8F7D\u5747\u8861`;
    const base = {
      url: test.url,
      interval: test.interval,
      timeout: test.timeout,
      lazy: test.lazy,
      "max-failed-times": 3,
      "empty-fallback": "REJECT"
    };
    groups.push({
      name: autoName,
      type: "url-test",
      ...base,
      tolerance: 200,
      "exclude-type": "DIRECT",
      icon: iconUrl(AUTO_ICON, origin),
      hidden: true,
      proxies: r.members
    });
    groups.push({
      name: r.name,
      type: "select",
      ...base,
      icon: r.icon || iconUrl(OTHER_ICON, origin),
      proxies: [autoName, ...r.members, balanceName]
    });
    groups.push({
      name: balanceName,
      type: "load-balance",
      strategy: "sticky-sessions",
      ...base,
      tolerance: 200,
      "exclude-type": "DIRECT",
      icon: iconUrl(AUTO_ICON, origin),
      hidden: true,
      proxies: r.members
    });
  }
  return groups;
}
function singboxRegionPairs(plan, interval) {
  const pairs = [];
  for (const r of plan.pairs) {
    const autoTag = `${r.name}-\u81EA\u52A8\u9009\u62E9`;
    pairs.push({
      type: "urltest",
      tag: autoTag,
      outbounds: r.members,
      url: "https://www.gstatic.com/generate_204",
      interval,
      tolerance: 200,
      interrupt_exist_connections: false
    });
    pairs.push({
      type: "selector",
      tag: r.name,
      outbounds: [autoTag, ...r.members],
      default: autoTag,
      interrupt_exist_connections: false
    });
  }
  return pairs;
}
function ownClashChain(eprox, xprox, origin) {
  const sk = materialize(skeleton_clash_default, origin);
  const [en, xn] = dedupeChainNames(
    eprox.map((p) => p.name),
    xprox.map((p) => p.name)
  );
  const entries = eprox.map((p, i) => {
    const e = { ...p, name: en[i] };
    delete e["dialer-proxy"];
    return e;
  });
  const exits = xprox.map((p, i) => {
    const x = { ...p, name: xn[i], "dialer-proxy": ENTRY_AUTO };
    delete x["ip-version"];
    if (Array.isArray(x.peers)) {
      x.peers = x.peers.map((pr) => ({ ...pr }));
    }
    if (String(x.type || "").toLowerCase() === "masque" && !x.network) {
      x.network = "h2";
    }
    return x;
  });
  const specials = (sk.proxies || []).filter((x) => x !== "@NODES@");
  sk.proxies = [...entries, ...exits, ...specials];
  for (const g of sk["proxy-groups"] || []) {
    g.proxies = fillMembers(g.proxies, en, xn);
    if (g.name !== "\u9ED8\u8BA4\u4EE3\u7406" && Array.isArray(g.proxies) && g.proxies.includes("\u9ED8\u8BA4\u4EE3\u7406") && g.proxies.includes(EXIT_AUTO)) {
      g.proxies = [
        "\u9ED8\u8BA4\u4EE3\u7406",
        ...g.proxies.filter((m) => m !== "\u9ED8\u8BA4\u4EE3\u7406")
      ];
      g["default-selected"] = "\u9ED8\u8BA4\u4EE3\u7406";
    }
  }
  const plan = regionPlan(en, origin);
  const regionGroups = clashRegionGroups(plan, origin, {
    url: "https://www.gstatic.com/generate_204",
    interval: 180,
    timeout: 5e3,
    lazy: false
  });
  if (regionGroups.length) {
    const NO_INJECT = /* @__PURE__ */ new Set([
      "\u81EA\u52A8\u9009\u62E9",
      "\u8FDC\u63A7\u5DE5\u5177",
      "AdBlock",
      "\u76F4\u8FDE",
      ...CHAIN_GROUPS
    ]);
    for (const g of sk["proxy-groups"] || []) {
      if (!Array.isArray(g.proxies)) continue;
      const add = (names) => {
        g.proxies = [
          ...g.proxies,
          ...names.filter((n) => !g.proxies.includes(n))
        ];
      };
      if (g.name === "\u9ED8\u8BA4\u4EE3\u7406") {
        g.proxies = insertRegionsAfterAuto(g.proxies, plan.selectNames);
      } else if (g.name === "GLOBAL") add(plan.pairNames);
      else if (!NO_INJECT.has(g.name)) {
        g.proxies = insertRegionsBeforeChain(
          g.proxies,
          plan.selectNames
        );
      }
    }
    sk["proxy-groups"] = [...sk["proxy-groups"] || [], ...regionGroups];
  }
  chainGroupOrder(sk["proxy-groups"] || [], "name");
  fixDefaultSelected(sk["proxy-groups"] || []);
  return [
    dump(sk, { noRefs: true, lineWidth: 80 }),
    "text/yaml; charset=utf-8"
  ];
}
function ownSingboxChain(enodes, xnodes, origin) {
  const sk = materialize(skeleton_singbox_default, origin);
  const [en, xn] = dedupeChainNames(
    enodes.map((o) => o.tag),
    xnodes.map((o) => o.tag),
    ["direct"]
  );
  const entries = enodes.map((o0, i) => {
    const o = sbLeafFix({ ...o0 });
    delete o.detour;
    o.tag = en[i];
    return o;
  });
  const exits = xnodes.map((o0, i) => {
    const o = sbLeafFix({ ...o0 });
    o.tag = xn[i];
    o.detour = ENTRY_AUTO;
    return o;
  });
  const endpoints = [...entries, ...exits].filter((o) => o.type === "wireguard");
  if (endpoints.length) sk.endpoints = endpoints;
  const out = [];
  for (const o of sk.outbounds || []) {
    if (o.type === "@nodes@") {
      out.push(
        ...entries.filter((x) => x.type !== "wireguard"),
        ...exits.filter((x) => x.type !== "wireguard")
      );
      continue;
    }
    if ("outbounds" in o) o.outbounds = fillMembers(o.outbounds, en, xn);
    out.push(o);
  }
  const plan = regionPlan(en);
  const regionPairs = singboxRegionPairs(plan, "180s");
  if (regionPairs.length) {
    const NO_INJECT = /* @__PURE__ */ new Set([
      "\u81EA\u52A8\u9009\u62E9",
      "\u8FDC\u63A7\u5DE5\u5177",
      "AdBlock",
      "\u76F4\u8FDE",
      ...CHAIN_GROUPS
    ]);
    for (const g of out) {
      if (!Array.isArray(g.outbounds)) continue;
      if (g.tag === "\u9ED8\u8BA4\u4EE3\u7406") {
        g.outbounds = insertRegionsAfterAuto(
          g.outbounds,
          plan.selectNames
        );
      } else if (!NO_INJECT.has(g.tag)) {
        g.outbounds = insertRegionsBeforeChain(
          g.outbounds,
          plan.selectNames
        );
      }
    }
    out.push(...regionPairs);
  }
  chainGroupOrder(out, "tag");
  sk.outbounds = out;
  return [JSON.stringify(sk, null, 2), "application/json; charset=utf-8"];
}
function echQueryNames(cfg) {
  const names = [];
  for (const key of ["outbounds", "endpoints"]) {
    for (const o of cfg[key] || []) {
      if (!isObj(o)) continue;
      const tls = o.tls || {};
      const ech = tls.ech || {};
      if (!isObj(ech) || !Object.keys(ech).length) continue;
      if (ech.enabled === false) continue;
      let q = String(ech.query_server_name || ech["query-server-name"] || "").trim();
      if (!q && !ech.config) q = String(tls.server_name || "").trim();
      if (q && !names.includes(q)) names.push(q);
    }
  }
  return names;
}
async function fetchEchConfig(name) {
  if (ECH_CFG_CACHE.has(name)) return ECH_CFG_CACHE.get(name);
  let result = null;
  try {
    const url = "https://dns.alidns.com/resolve?name=" + encodeURIComponent(name) + "&type=HTTPS";
    const resp = await fetch(url, {
      headers: { Accept: "application/dns-json", "User-Agent": BROWSER_UA },
      signal: AbortSignal.timeout(6e3)
    });
    const data = await resp.json();
    for (const ans of data.Answer || []) {
      const text = String(ans.data || "");
      if (text.includes('ech="')) {
        result = text.split('ech="', 2)[1].split('"', 1)[0] || null;
        if (result) break;
        result = null;
      }
    }
  } catch {
    result = null;
  }
  ECH_CFG_CACHE.set(name, result);
  return result;
}
async function ensureEchRoute(cfg) {
  const names = echQueryNames(cfg);
  if (!names.length) return cfg;
  for (const key of ["outbounds", "endpoints"]) {
    for (const o of cfg[key] || []) {
      if (!isObj(o)) continue;
      const ech = (o.tls || {}).ech || {};
      if (!isObj(ech) || !Object.keys(ech).length) continue;
      if (ech.enabled === false || ech.config) continue;
      const q = String(ech.query_server_name || ech["query-server-name"] || "").trim();
      if (!q) continue;
      const fetched = await fetchEchConfig(q);
      if (fetched) {
        const chunks = [];
        for (let i = 0; i < fetched.length; i += 64) {
          chunks.push(fetched.slice(i, i + 64));
        }
        ech.config = ["-----BEGIN ECH CONFIGS-----\n" + chunks.join("\n") + "\n-----END ECH CONFIGS-----"];
      }
    }
  }
  const outs = cfg.outbounds || (cfg.outbounds = []);
  let bypass = null;
  for (const o of outs) {
    if (isObj(o) && o.type === "direct" && o.tag) {
      if (String(o.tag).toLowerCase() === "direct") {
        bypass = o;
        break;
      }
      if (bypass === null) bypass = o;
    }
  }
  if (bypass === null) {
    bypass = { type: "direct", tag: "direct", connect_timeout: "8s" };
    outs.push(bypass);
  } else if (![
    "connect_timeout",
    "domain_resolver",
    "override_address",
    "override_port",
    "proxy_protocol"
  ].some((k) => k in bypass)) {
    bypass.connect_timeout = "8s";
  }
  const dns = cfg.dns || (cfg.dns = {});
  const servers = dns.servers || (dns.servers = []);
  let tag = null;
  for (const s of servers) {
    if (isObj(s) && String(s.tag || "").startsWith("ech-")) {
      tag = s.tag;
      s.detour = bypass.tag;
      break;
    }
  }
  if (tag === null) {
    tag = "ech-dns";
    if (!servers.some((s) => isObj(s) && s.tag === tag)) {
      servers.push({
        type: "https",
        tag: "ech-dns",
        server: "223.5.5.5",
        server_port: 443,
        path: "/dns-query",
        tls: { enabled: true, server_name: "dns.alidns.com" },
        detour: bypass.tag
      });
    }
  }
  const rules = dns.rules || (dns.rules = []);
  const covered = /* @__PURE__ */ new Set();
  for (const r of rules) {
    if (isObj(r) && r.server === tag) {
      if (typeof r.domain === "string") covered.add(r.domain.toLowerCase());
      else if (Array.isArray(r.domain)) {
        for (const x of r.domain) covered.add(String(x).toLowerCase());
      }
    }
  }
  const missing = names.filter((n) => !covered.has(n.toLowerCase()));
  if (missing.length) {
    rules.unshift({ domain: missing, action: "route", server: tag });
  }
  return cfg;
}
async function echFixBody(body) {
  let cfg;
  try {
    cfg = JSON.parse(body);
  } catch {
    return body;
  }
  if (echQueryNames(cfg).length) {
    await ensureEchRoute(cfg);
    return JSON.stringify(cfg, null, 2);
  }
  return body;
}
function markChainGroupsClash(cfg) {
  const exits = new Set((cfg.proxies || []).filter((p) => isObj(p) && p["dialer-proxy"]).map((p) => p.name));
  const entriesC = new Set((cfg.proxies || []).filter((p) => isObj(p) && !p["dialer-proxy"]).map((p) => p.name));
  const groups = cfg["proxy-groups"] || [];
  if (!exits.size || !groups.length) return cfg;
  const chainParams = {
    url: "https://www.gstatic.com/generate_204",
    interval: 180,
    tolerance: 200,
    lazy: false,
    timeout: 5e3,
    "max-failed-times": 3
  };
  for (const g of groups) {
    if (!isObj(g)) continue;
    const mem = (g.proxies || []).filter((m) => typeof m === "string");
    if (["url-test", "fallback", "load-balance"].includes(g.type) && (String(g.name || "").endsWith("-\u81EA\u52A8\u9009\u62E9") || String(g.name || "").endsWith("-\u8D1F\u8F7D\u5747\u8861")) && mem.length && (mem.every((m) => exits.has(m)) || mem.every((m) => entriesC.has(m)))) {
      Object.assign(g, chainParams);
    }
    if (g.name === "\u9ED8\u8BA4\u4EE3\u7406" && Array.isArray(g.proxies) && g.proxies.includes(EXIT_AUTO)) {
      g.proxies = [
        EXIT_AUTO,
        ...g.proxies.filter((m) => m !== EXIT_AUTO)
      ];
    }
    if (g.name !== "\u9ED8\u8BA4\u4EE3\u7406" && Array.isArray(g.proxies) && g.proxies.includes("\u9ED8\u8BA4\u4EE3\u7406") && g.proxies.includes(EXIT_AUTO)) {
      g.proxies = [
        "\u9ED8\u8BA4\u4EE3\u7406",
        ...g.proxies.filter((m) => m !== "\u9ED8\u8BA4\u4EE3\u7406")
      ];
      g["default-selected"] = "\u9ED8\u8BA4\u4EE3\u7406";
    }
  }
  fixDefaultSelected(groups);
  return cfg;
}
function finishChainClash(body) {
  try {
    const cfg = load(body);
    if (isObj(cfg)) {
      markChainGroupsClash(cfg);
      return dump(cfg, { noRefs: true, lineWidth: 80 });
    }
  } catch {
  }
  return body;
}
function markChainGroupsSingbox(cfg) {
  const obs = cfg.outbounds || [];
  const exits = new Set(obs.filter((o) => isObj(o) && o.detour).map((o) => o.tag));
  if (!exits.size || !obs.length) return cfg;
  const entriesS = new Set(obs.filter((o) => isObj(o) && !o.detour && !("outbounds" in o)).map((o) => o.tag));
  for (const o of obs) {
    if (!isObj(o)) continue;
    const mem = (o.outbounds || []).filter((m) => typeof m === "string");
    if (o.type === "urltest" && String(o.tag || "").endsWith("-\u81EA\u52A8\u9009\u62E9") && mem.length && (mem.every((m) => exits.has(m)) || mem.every((m) => entriesS.has(m)))) {
      o.interval = "180s";
      o.tolerance = 200;
    }
    if (o.tag === "\u9ED8\u8BA4\u4EE3\u7406" && Array.isArray(o.outbounds) && o.outbounds.includes(EXIT_AUTO)) {
      o.outbounds = [
        EXIT_AUTO,
        ...o.outbounds.filter((m) => m !== EXIT_AUTO)
      ];
      o.default = EXIT_AUTO;
    }
    if (o.tag !== "\u9ED8\u8BA4\u4EE3\u7406" && Array.isArray(o.outbounds) && o.outbounds.includes("\u9ED8\u8BA4\u4EE3\u7406") && o.outbounds.includes(EXIT_AUTO)) {
      o.outbounds = [
        "\u9ED8\u8BA4\u4EE3\u7406",
        ...o.outbounds.filter((m) => m !== "\u9ED8\u8BA4\u4EE3\u7406")
      ];
      o.default = "\u9ED8\u8BA4\u4EE3\u7406";
    }
  }
  return cfg;
}
function finishChainSingbox(body) {
  try {
    const cfg = JSON.parse(body);
    if (isObj(cfg)) {
      markChainGroupsSingbox(cfg);
      return JSON.stringify(cfg, null, 2);
    }
  } catch {
  }
  return body;
}
function chainPool(nodes) {
  return nodes.filter((n) => {
    const t = String(n.type ?? "").toLowerCase();
    return t !== "direct" && t !== "reject";
  });
}
async function mergeSingbox(entryItems, exitItems, origin, opts, sink) {
  STAGE.cur = "entry-convert";
  const enodesRaw = applyXhttpPolicy(chainPool(await gather(entryItems, sink)), "singbox", opts);
  if (!enodesRaw.length) throw new Error("\u6CA1\u6709\u53EF\u7528\u8282\u70B9");
  const enodes = sbEmitAll(enodesRaw);
  STAGE.cur = "exit-convert";
  const xnodesRaw = applyXhttpPolicy(chainPool(await gather(exitItems, sink)), "singbox", opts);
  if (!xnodesRaw.length) throw new Error("\u6CA1\u6709\u53EF\u7528\u8282\u70B9");
  const xnodes = sbEmitAll(xnodesRaw);
  STAGE.cur = "merge";
  if (!enodes.length || !xnodes.length) {
    const masqueOnly = [...enodesRaw, ...xnodesRaw].some((n) => String(n.type || "").toLowerCase() === "masque");
    if (masqueOnly) {
      throw new Error("MASQUE \u8282\u70B9 sing-box \u6B63\u5F0F\u7248\u4E0D\u652F\u6301\uFF0C\u4EC5 Mihomo \u53EF\u7528");
    }
    throw new Error("\u5165\u53E3\u6216\u51FA\u53E3\u6CA1\u6709\u53EF\u7528\u8282\u70B9");
  }
  const built = ownSingboxChain(enodes, xnodes, origin);
  return [await echFixBody(finishChainSingbox(built[0])), built[1]];
}
async function mergeClash(entryItems, exitItems, origin, opts, sink) {
  STAGE.cur = "entry-convert";
  const eproxRaw = applyXhttpPolicy(chainPool(await gather(entryItems, sink)), "clash", opts);
  if (!eproxRaw.length) throw new Error("\u6CA1\u6709\u53EF\u7528\u8282\u70B9");
  const eprox = eproxRaw.map(clashEmit);
  STAGE.cur = "exit-convert";
  const xproxRaw = applyXhttpPolicy(chainPool(await gather(exitItems, sink)), "clash", opts);
  if (!xproxRaw.length) throw new Error("\u6CA1\u6709\u53EF\u7528\u8282\u70B9");
  const xprox = xproxRaw.map(clashEmit);
  STAGE.cur = "merge";
  if (!eprox.length || !xprox.length) {
    throw new Error("\u5165\u53E3\u6216\u51FA\u53E3\u6CA1\u6709\u53EF\u7528\u8282\u70B9");
  }
  const built = ownClashChain(eprox, xprox, origin);
  return [finishChainClash(built[0]), built[1]];
}
async function buildConfig(target, items, origin, opts, sink) {
  const nodes = await gather(items, sink);
  if (!nodes.length) throw new Error("\u6CA1\u6709\u53EF\u7528\u8282\u70B9");
  if (TEXT_TARGETS.has(target)) {
    applyXhttpPolicy(nodes, target, opts);
    return buildTextPlain(target, nodes);
  }
  const plain = preparePlainNodes(nodes);
  applyXhttpPolicy(plain.nodes, target, opts);
  if (!plain.nodes.length) throw new Error("\u6CA1\u6709\u53EF\u7528\u8282\u70B9");
  if (target === "singbox") {
    const emitted = sbEmitAll(plain.nodes).map((o) => {
      sbLeafFix(o);
      delete o.detour;
      return o;
    });
    if (!emitted.length) {
      if (plain.nodes.some((n) => String(n.type || "").toLowerCase() === "masque")) {
        throw new Error(
          "MASQUE \u8282\u70B9 sing-box \u6B63\u5F0F\u7248\u4E0D\u652F\u6301\uFF0C\u4EC5 Mihomo \u53EF\u7528"
        );
      }
      throw new Error("\u6CA1\u6709\u53EF\u7528\u8282\u70B9");
    }
    const tags = emitted.map((o) => o.tag);
    const sk2 = materialize(skeleton_singbox_default, origin);
    const endpoints = emitted.filter((o) => o.type === "wireguard");
    if (endpoints.length) sk2.endpoints = endpoints;
    const out = [];
    for (const o of sk2.outbounds || []) {
      if (o.type === "@nodes@") {
        out.push(...emitted.filter((x) => x.type !== "wireguard"));
        continue;
      }
      if ("outbounds" in o) o.outbounds = fillMembers(o.outbounds, [], tags);
      out.push(o);
    }
    const sbOut = out.filter(
      (o) => !CHAIN_GROUPS.includes(o.tag)
    );
    for (const g of sbOut) {
      if (Array.isArray(g.outbounds)) {
        g.outbounds = g.outbounds.filter(
          (m) => !CHAIN_GROUPS.includes(m)
        );
      }
      if (CHAIN_GROUPS.includes(g.default) && Array.isArray(g.outbounds) && g.outbounds.length) {
        g.default = g.outbounds[0];
      }
    }
    const sbPlan = regionPlan(tags);
    const sbPairs = singboxRegionPairs(sbPlan, "1m");
    if (sbPairs.length) {
      sbOut.push(...sbPairs);
      const SB_NO_APPEND = /* @__PURE__ */ new Set([
        "GLOBAL",
        "\u9ED8\u8BA4\u4EE3\u7406",
        "\u81EA\u52A8\u9009\u62E9",
        "\u8FDC\u63A7\u5DE5\u5177",
        "AdBlock",
        "\u76F4\u8FDE"
      ]);
      for (const g of sbOut) {
        if (!Array.isArray(g.outbounds)) continue;
        if (g.tag === "\u9ED8\u8BA4\u4EE3\u7406") {
          g.outbounds = insertRegionsAfterAuto(
            g.outbounds,
            sbPlan.selectNames
          );
        } else if (g.tag === "GLOBAL") {
          g.outbounds = [
            ...g.outbounds,
            ...sbPlan.pairNames.filter((t) => !g.outbounds.includes(t))
          ];
        } else if (!SB_NO_APPEND.has(g.tag) && !sbPlan.pairNames.includes(g.tag) && g.type === "selector") {
          g.outbounds = [
            ...g.outbounds,
            ...sbPlan.selectNames.filter((t) => !g.outbounds.includes(t))
          ];
        }
        if (g.default && !g.outbounds.includes(g.default)) {
          g.default = g.outbounds[0];
        }
      }
    }
    for (const g of sbOut) {
      if (g.tag === "\u9ED8\u8BA4\u4EE3\u7406" && Array.isArray(g.outbounds) && g.outbounds.includes("\u81EA\u52A8\u9009\u62E9")) {
        g.outbounds = [
          "\u81EA\u52A8\u9009\u62E9",
          ...g.outbounds.filter((m) => m !== "\u81EA\u52A8\u9009\u62E9")
        ];
        g.default = "\u81EA\u52A8\u9009\u62E9";
      }
    }
    defaultGroupFirst(sbOut, "tag");
    sk2.outbounds = sbOut;
    return [JSON.stringify(sk2, null, 2), "application/json; charset=utf-8"];
  }
  const proxies = plain.nodes.map((n) => {
    const p = clashEmit(n);
    if (p["dialer-proxy"] && plain.renameMap.has(p["dialer-proxy"])) {
      p["dialer-proxy"] = plain.renameMap.get(p["dialer-proxy"]);
    }
    return p;
  });
  const names = proxies.map((p) => String(p.name));
  const sk = materialize(skeleton_clash_default, origin);
  const specials = (sk.proxies || []).filter((x) => x !== "@NODES@");
  sk.proxies = [...proxies, ...specials];
  const groups = [];
  for (const g of sk["proxy-groups"] || []) {
    if (CHAIN_GROUPS.includes(g.name)) continue;
    g.proxies = fillMembers(g.proxies, [], names);
    if (Array.isArray(g.proxies)) {
      g.proxies = g.proxies.filter(
        (m) => !CHAIN_GROUPS.includes(m)
      );
    }
    groups.push(g);
  }
  const plan = regionPlan(names, origin);
  const regionGroups = clashRegionGroups(plan, origin, {
    url: "https://www.apple.com/library/test/success.html",
    interval: 600,
    timeout: 3e3,
    lazy: true
  });
  if (regionGroups.length) {
    groups.push(...regionGroups);
    const NO_APPEND = /* @__PURE__ */ new Set([
      "GLOBAL",
      "\u9ED8\u8BA4\u4EE3\u7406",
      "\u81EA\u52A8\u9009\u62E9",
      "\u8FDC\u63A7\u5DE5\u5177",
      "\u76F4\u8FDE",
      "AdBlock"
    ]);
    for (const g of groups) {
      if (!Array.isArray(g.proxies)) continue;
      if (g.name === "\u9ED8\u8BA4\u4EE3\u7406") {
        g.proxies = insertRegionsAfterAuto(g.proxies, plan.selectNames);
      } else if (g.name === "GLOBAL") {
        g.proxies = [
          ...g.proxies,
          ...plan.pairNames.filter((n) => !g.proxies.includes(n))
        ];
      } else if (!NO_APPEND.has(g.name) && !plan.pairNames.includes(g.name) && !String(g.name).endsWith("-\u8D1F\u8F7D\u5747\u8861")) {
        g.proxies = [
          ...g.proxies,
          ...plan.selectNames.filter((n) => !g.proxies.includes(n))
        ];
      }
    }
  }
  for (const g of groups) {
    if (g.name === "\u9ED8\u8BA4\u4EE3\u7406" && Array.isArray(g.proxies) && g.proxies.includes("\u81EA\u52A8\u9009\u62E9")) {
      g.proxies = [
        "\u81EA\u52A8\u9009\u62E9",
        ...g.proxies.filter((m) => m !== "\u81EA\u52A8\u9009\u62E9")
      ];
    }
  }
  fixDefaultSelected(groups);
  defaultGroupFirst(groups, "name");
  sk["proxy-groups"] = groups;
  return [
    dump(sk, { noRefs: true, lineWidth: 80 }),
    "text/yaml; charset=utf-8"
  ];
}
async function sha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", _enc.encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function linkIdentity(record) {
  return JSON.stringify([
    record.kind ?? null,
    record.entry ?? null,
    record.exit ?? null,
    record.url ?? null
  ]);
}
function samePayload(a, b) {
  return isObj(a) && isObj(b) && (a.kind ?? null) === (b.kind ?? null) && (a.entry ?? null) === (b.entry ?? null) && (a.exit ?? null) === (b.exit ?? null) && (a.url ?? null) === (b.url ?? null);
}
function validCode(code) {
  const cps = [...String(code)];
  return cps.length >= 3 && cps.length <= 32 && cps.every((ch) => CODE_CHARS.includes(ch));
}
function genCode() {
  const L = LINK_ALPHABET.length;
  const limit = 256 - 256 % L;
  const buf = new Uint8Array(1);
  let code = "";
  while (code.length < 10) {
    crypto.getRandomValues(buf);
    if (buf[0] < limit) code += LINK_ALPHABET[buf[0] % L];
  }
  return code;
}
var SQL_LINKS_SCHEMA = [
  "CREATE TABLE IF NOT EXISTS links (code TEXT PRIMARY KEY, kind TEXT NOT NULL, target TEXT, url TEXT, entry TEXT, exit TEXT, hash TEXT NOT NULL, created_at TEXT NOT NULL, hits INTEGER NOT NULL DEFAULT 0)",
  "CREATE INDEX IF NOT EXISTS idx_links_hash ON links(hash)",
  "CREATE TABLE IF NOT EXISTS refresh_log (id INTEGER PRIMARY KEY AUTOINCREMENT, time TEXT NOT NULL, ok INTEGER NOT NULL, failed TEXT NOT NULL)"
];
var SQL_LINK_BY_CODE = "SELECT code, kind, target, url, entry, exit, name, traffic, used, expire, xpacket, hits, created_at FROM links WHERE code = ?";
var SQL_CODE_BY_HASH = "SELECT code FROM links WHERE hash = ?";
var SQL_LINK_INSERT = "INSERT INTO links (code, kind, target, url, entry, exit, hash, created_at, name, traffic, used, expire, xpacket) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
var SQL_LINK_HIT = "UPDATE links SET hits = hits + 1 WHERE code = ?";
var SQL_LINK_UPDATE = "UPDATE links SET kind = ?, target = ?, url = ?, entry = ?, exit = ?, hash = ?, name = ?, traffic = ?, used = ?, expire = ?, xpacket = ? WHERE code = ?";
var SQL_LINK_SET_NAME = "UPDATE links SET name = ? WHERE code = ?";
var SQL_LINK_SET_TRAFFIC = "UPDATE links SET traffic = ? WHERE code = ?";
var SQL_LINK_SET_USED = "UPDATE links SET used = ? WHERE code = ?";
var SQL_LINK_SET_EXPIRE = "UPDATE links SET expire = ? WHERE code = ?";
var SQL_LINK_SET_XPACKET = "UPDATE links SET xpacket = ? WHERE code = ?";
var SQL_REFRESH_LOG = "INSERT INTO refresh_log (time, ok, failed) VALUES (?, ?, ?)";
var _dbReady = null;
async function ensureDb(env) {
  if (!env.DB) return false;
  if (!_dbReady) {
    _dbReady = (async () => {
      for (const sql of SQL_LINKS_SCHEMA) {
        await env.DB.prepare(sql).run();
      }
      try {
        await env.DB.prepare(
          "ALTER TABLE links ADD COLUMN name TEXT"
        ).run();
      } catch {
      }
      try {
        await env.DB.prepare(
          "ALTER TABLE links ADD COLUMN traffic INTEGER"
        ).run();
      } catch {
      }
      try {
        await env.DB.prepare(
          "ALTER TABLE links ADD COLUMN used INTEGER"
        ).run();
      } catch {
      }
      try {
        await env.DB.prepare(
          "ALTER TABLE links ADD COLUMN expire INTEGER"
        ).run();
      } catch {
      }
      try {
        await env.DB.prepare(
          "ALTER TABLE links ADD COLUMN xpacket INTEGER"
        ).run();
      } catch {
      }
      return true;
    })().catch((e) => {
      _dbReady = null;
      throw e;
    });
  }
  return _dbReady;
}
function rowToRecord(row) {
  if (!row) return null;
  const rec = { kind: row.kind, target: row.target };
  if (row.url != null) rec.url = row.url;
  if (row.entry != null) rec.entry = row.entry;
  if (row.exit != null) rec.exit = row.exit;
  if (row.name != null) rec.name = row.name;
  if (row.traffic != null) rec.traffic = row.traffic;
  if (row.used != null) rec.used = row.used;
  if (row.expire != null) rec.expire = row.expire;
  if (row.xpacket != null) rec.xpacket = row.xpacket;
  rec.hits = row.hits ?? 0;
  if (row.created_at != null) rec.created = row.created_at;
  return rec;
}
async function dbGetLink(env, code) {
  await ensureDb(env);
  const row = await env.DB.prepare(SQL_LINK_BY_CODE).bind(code).first();
  return rowToRecord(row);
}
async function dbStoreLink(env, record, wantCode, hash, force) {
  await ensureDb(env);
  const db = env.DB;
  if (wantCode) {
    const existing = await dbGetLink(env, wantCode);
    if (existing) {
      if (samePayload(existing, record)) {
        if (record.name && existing.name !== record.name) {
          await db.prepare(SQL_LINK_SET_NAME).bind(
            record.name,
            wantCode
          ).run();
        }
        if (record.traffic && existing.traffic !== record.traffic) {
          await db.prepare(SQL_LINK_SET_TRAFFIC).bind(
            record.traffic,
            wantCode
          ).run();
        }
        if (record.used && existing.used !== record.used) {
          await db.prepare(SQL_LINK_SET_USED).bind(
            record.used,
            wantCode
          ).run();
        }
        if (record.expire && existing.expire !== record.expire) {
          await db.prepare(SQL_LINK_SET_EXPIRE).bind(
            record.expire,
            wantCode
          ).run();
        }
        if (record.xpacket && existing.xpacket !== record.xpacket) {
          await db.prepare(SQL_LINK_SET_XPACKET).bind(
            record.xpacket,
            wantCode
          ).run();
        }
        return wantCode;
      }
      if (!force) return null;
      await db.prepare(SQL_LINK_UPDATE).bind(
        record.kind,
        record.target ?? null,
        record.url ?? null,
        record.entry ?? null,
        record.exit ?? null,
        hash,
        record.name ?? null,
        record.traffic ?? null,
        record.used ?? null,
        record.expire ?? null,
        record.xpacket ?? null,
        wantCode
      ).run();
      return wantCode;
    }
    await db.prepare(SQL_LINK_INSERT).bind(
      wantCode,
      record.kind,
      record.target ?? null,
      record.url ?? null,
      record.entry ?? null,
      record.exit ?? null,
      hash,
      (/* @__PURE__ */ new Date()).toISOString(),
      record.name ?? null,
      record.traffic ?? null,
      record.used ?? null,
      record.expire ?? null,
      record.xpacket ?? null
    ).run();
    return wantCode;
  }
  const byHash = await db.prepare(SQL_CODE_BY_HASH).bind(hash).first();
  if (byHash && byHash.code) {
    const rec = await dbGetLink(env, byHash.code);
    if (rec && samePayload(rec, record)) {
      if (record.name && rec.name !== record.name) {
        await db.prepare(SQL_LINK_SET_NAME).bind(
          record.name,
          byHash.code
        ).run();
      }
      if (record.traffic && rec.traffic !== record.traffic) {
        await db.prepare(SQL_LINK_SET_TRAFFIC).bind(
          record.traffic,
          byHash.code
        ).run();
      }
      if (record.used && rec.used !== record.used) {
        await db.prepare(SQL_LINK_SET_USED).bind(
          record.used,
          byHash.code
        ).run();
      }
      if (record.expire && rec.expire !== record.expire) {
        await db.prepare(SQL_LINK_SET_EXPIRE).bind(
          record.expire,
          byHash.code
        ).run();
      }
      if (record.xpacket && rec.xpacket !== record.xpacket) {
        await db.prepare(SQL_LINK_SET_XPACKET).bind(
          record.xpacket,
          byHash.code
        ).run();
      }
      return byHash.code;
    }
  }
  let code = genCode();
  while (await dbGetLink(env, code)) code = genCode();
  await db.prepare(SQL_LINK_INSERT).bind(
    code,
    record.kind,
    record.target ?? null,
    record.url ?? null,
    record.entry ?? null,
    record.exit ?? null,
    hash,
    (/* @__PURE__ */ new Date()).toISOString(),
    record.name ?? null,
    record.traffic ?? null,
    record.used ?? null,
    record.expire ?? null,
    record.xpacket ?? null
  ).run();
  return code;
}
function stampCreated(record, existing) {
  return {
    ...record,
    created: existing && existing.created || record.created || (/* @__PURE__ */ new Date()).toISOString()
  };
}
async function storeLink(env, record, wantCode, force) {
  const hash = await sha256Hex(linkIdentity(record));
  if (env.DB) {
    try {
      return await dbStoreLink(env, record, wantCode, hash, force);
    } catch {
    }
  }
  if (wantCode) {
    const existing = await env.KV.get("link:" + wantCode, "json");
    if (existing) {
      if (samePayload(existing, record)) {
        let dirty = false;
        if (!existing.created) {
          existing.created = (/* @__PURE__ */ new Date()).toISOString();
          dirty = true;
        }
        if (record.name && existing.name !== record.name) {
          existing.name = record.name;
          dirty = true;
        }
        if (record.traffic && existing.traffic !== record.traffic) {
          existing.traffic = record.traffic;
          dirty = true;
        }
        if (record.used && existing.used !== record.used) {
          existing.used = record.used;
          dirty = true;
        }
        if (record.expire && existing.expire !== record.expire) {
          existing.expire = record.expire;
          dirty = true;
        }
        if (record.xpacket && existing.xpacket !== record.xpacket) {
          existing.xpacket = record.xpacket;
          dirty = true;
        }
        if (dirty) {
          await env.KV.put(
            "link:" + wantCode,
            JSON.stringify(existing)
          );
        }
        return wantCode;
      }
      if (!force) return null;
    }
    await env.KV.put(
      "link:" + wantCode,
      JSON.stringify(stampCreated(record, existing))
    );
    await env.KV.put("idx:" + hash, wantCode);
    return wantCode;
  }
  const idxKey = "idx:" + hash;
  const existingCode = await env.KV.get(idxKey);
  if (existingCode) {
    const rec = await env.KV.get("link:" + existingCode, "json");
    if (rec && samePayload(rec, record)) {
      let dirty = false;
      if (!rec.created) {
        rec.created = (/* @__PURE__ */ new Date()).toISOString();
        dirty = true;
      }
      if (record.name && rec.name !== record.name) {
        rec.name = record.name;
        dirty = true;
      }
      if (record.traffic && rec.traffic !== record.traffic) {
        rec.traffic = record.traffic;
        dirty = true;
      }
      if (record.used && rec.used !== record.used) {
        rec.used = record.used;
        dirty = true;
      }
      if (record.expire && rec.expire !== record.expire) {
        rec.expire = record.expire;
        dirty = true;
      }
      if (record.xpacket && rec.xpacket !== record.xpacket) {
        rec.xpacket = record.xpacket;
        dirty = true;
      }
      if (dirty) {
        await env.KV.put("link:" + existingCode, JSON.stringify(rec));
      }
      return existingCode;
    }
  }
  let code = genCode();
  while (await env.KV.get("link:" + code)) code = genCode();
  await env.KV.put(
    "link:" + code,
    JSON.stringify(stampCreated(record))
  );
  await env.KV.put(idxKey, code);
  return code;
}
async function getLink(env, code) {
  if (env.DB) {
    try {
      const rec = await dbGetLink(env, code);
      if (rec) return rec;
    } catch {
    }
  }
  return env.KV.get("link:" + code, "json");
}
async function bumpLinkHit(env, code) {
  if (!env.DB) return;
  try {
    await ensureDb(env);
    await env.DB.prepare(SQL_LINK_HIT).bind(code).run();
  } catch {
  }
}
var MRS_DECLARED = (() => {
  const map = /* @__PURE__ */ new Map();
  const rp = skeleton_clash_default && skeleton_clash_default["rule-providers"] || {};
  for (const p of Object.values(rp)) {
    if (!p || p.behavior !== "domain" && p.behavior !== "ipcidr") {
      continue;
    }
    const m = String(p.url || "").match(/\/rules\/(clash\/[^/?#]+)$/);
    if (!m) continue;
    if (!map.has(m[1])) map.set(m[1], /* @__PURE__ */ new Set());
    map.get(m[1]).add(p.behavior);
  }
  return map;
})();
function validRule(entry, bytes) {
  const dst = entry.dst;
  if (dst.endsWith(".srs")) {
    return bytes.length >= 16 && bytes[0] === 83 && bytes[1] === 82 && bytes[2] === 83;
  }
  if (dst.endsWith(".svg")) {
    const head = _dec.decode(bytes.slice(0, 2048));
    return head.includes("<svg") || head.trimStart().startsWith("<?xml");
  }
  if (bytes.length < 64) return false;
  let i = 0;
  while (i < bytes.length && [32, 9, 10, 13, 11, 12].includes(bytes[i])) i++;
  if (i < bytes.length && bytes[i] === 60) return false;
  if (dst.startsWith("clash/") && dst.endsWith(".mrs")) {
    const declared = MRS_DECLARED.get(dst);
    if (declared) {
      const cls = entry.src.includes("/geosite/") ? "domain" : entry.src.includes("/geoip/") ? "ipcidr" : null;
      if (!cls || !declared.has(cls)) return false;
    }
  }
  return true;
}
async function putRule(env, dst, bytes) {
  if (env.RULES) {
    await env.RULES.put(dst, bytes);
    return;
  }
  await env.KV.put("rule:" + dst, bytes);
}
async function getRule(env, dst) {
  if (env.RULES) {
    try {
      const obj = await env.RULES.get(dst);
      if (obj) return obj.arrayBuffer();
    } catch {
    }
  }
  return env.KV.get("rule:" + dst, "arrayBuffer");
}
var REFRESH_SLICE = 40;
async function refreshSlice(env) {
  let run = null;
  try {
    run = JSON.parse(await env.KV.get("meta:refresh_run") || "null");
  } catch {
  }
  if (!run) {
    run = {
      nonce: crypto.randomUUID(),
      offset: 0,
      ok: 0,
      failed: [],
      started: (/* @__PURE__ */ new Date()).toISOString()
    };
  }
  const part = MANIFEST.slice(run.offset, run.offset + REFRESH_SLICE);
  const chunk = 8;
  for (let i = 0; i < part.length; i += chunk) {
    const sub = part.slice(i, i + chunk);
    await Promise.all(sub.map(async (entry) => {
      try {
        const resp = await fetch(entry.src, {
          headers: { "User-Agent": REFRESH_UA },
          signal: AbortSignal.timeout(12e4)
        });
        if (!resp.ok) throw new Error("HTTP " + resp.status);
        const buf = new Uint8Array(await resp.arrayBuffer());
        if (!validRule(entry, buf)) throw new Error("validation failed");
        await putRule(env, entry.dst, buf);
        run.ok++;
      } catch {
        run.failed.push(entry.dst);
      }
    }));
  }
  run.offset += part.length;
  if (run.offset < MANIFEST.length) {
    await env.KV.put("meta:refresh_run", JSON.stringify(run));
    return { done: false, run };
  }
  const status = {
    time: (/* @__PURE__ */ new Date()).toISOString(),
    ok: run.ok,
    failed: run.failed
  };
  await env.KV.put("meta:rules_status", JSON.stringify(status));
  await env.KV.delete("meta:refresh_run");
  if (env.DB) {
    try {
      await ensureDb(env);
      await env.DB.prepare(SQL_REFRESH_LOG).bind(status.time, status.ok, JSON.stringify(status.failed)).run();
    } catch {
    }
  }
  return { done: true, status };
}
async function refreshToCompletion(env, origin) {
  const r = await refreshSlice(env);
  if (r.done) return r.status;
  const partial = {
    partial: true,
    ok: r.run.ok,
    failed: r.run.failed,
    remaining: MANIFEST.length - r.run.offset
  };
  if (!origin) return partial;
  try {
    const resp = await fetch(
      origin + "/admin/refresh?cont=" + encodeURIComponent(r.run.nonce),
      { method: "POST" }
    );
    if (!resp.ok) return partial;
    return await resp.json();
  } catch {
    return partial;
  }
}
function cleanSubName(raw) {
  const s = String(raw || "").replace(/[\u0000-\u001f\u007f"]+/g, " ").replace(/\s+/g, " ").trim();
  return s ? s.slice(0, 80) : null;
}
function nameHeaders(name) {
  if (!name) return {};
  return {
    "Content-Disposition": "attachment; filename*=UTF-8''" + encodeURIComponent(name),
    "profile-title": "base64:" + btoa(String.fromCharCode(
      ...new TextEncoder().encode(name)
    ))
  };
}
function cleanTraffic(raw) {
  let s = String(raw || "").trim().toUpperCase().replace(/[,\s]+/g, "");
  if (!s) return 0;
  let mult = 1e9;
  const units = [
    ["TB", 1e12],
    ["T", 1e12],
    ["GB", 1e9],
    ["G", 1e9],
    ["MB", 1e6],
    ["M", 1e6],
    ["KB", 1e3],
    ["K", 1e3],
    ["B", 1]
  ];
  for (const [suf, m] of units) {
    if (s.endsWith(suf)) {
      s = s.slice(0, -suf.length);
      mult = m;
      break;
    }
  }
  const v = parseFloat(s);
  if (!isFinite(v) || v <= 0) return 0;
  return Math.floor(v * mult);
}
function cleanExpire(raw) {
  const s = String(raw ?? "").trim();
  if (!s) return 0;
  if (/^\d{9,10}$/.test(s)) return parseInt(s, 10);
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return 0;
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3], 15, 59, 59) / 1e3;
  return t > 0 ? Math.floor(t) : 0;
}
function parseUserinfo(h) {
  if (!h) return null;
  const out = { upload: 0, download: 0, total: 0, expire: 0 };
  let any = false;
  for (const part of String(h).split(";")) {
    const m = part.match(
      /^\s*(upload|download|total|expire)\s*=\s*(\d+)\s*$/
    );
    if (m) {
      out[m[1]] = parseInt(m[2], 10) || 0;
      any = true;
    }
  }
  return any ? out : null;
}
function newUiSink() {
  return { upload: 0, download: 0, total: 0, expire: 0, seen: false };
}
function uiAccumulate(sink, h) {
  if (!sink) return;
  const ui = parseUserinfo(h);
  if (!ui) return;
  sink.upload += ui.upload;
  sink.download += ui.download;
  sink.total += ui.total;
  if (ui.expire && (!sink.expire || ui.expire < sink.expire)) {
    sink.expire = ui.expire;
  }
  sink.seen = true;
}
function userinfoFromSink(sink, manualTotal, manualUsed, manualExpire) {
  const seen = !!(sink && sink.seen);
  if (seen) {
    const total2 = manualTotal || sink.total;
    const expire2 = sink.expire || manualExpire || 0;
    let h2 = `upload=${sink.upload}; download=${sink.download}; total=${total2}`;
    if (expire2) h2 += `; expire=${expire2}`;
    return h2;
  }
  const used = manualUsed || 0;
  const total = manualTotal || used;
  const expire = manualExpire || 0;
  if (!total && !used && !expire) return null;
  let h = `upload=0; download=${used}; total=${total}`;
  if (expire) h += `; expire=${expire}`;
  return h;
}
function send(body, { status = 200, ctype = "text/plain; charset=utf-8", name = null, userinfo = null } = {}) {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": ctype,
      // Browser-based converter frontends call this backend cross-origin.
      "Access-Control-Allow-Origin": "*",
      ...nameHeaders(name),
      ...userinfo ? { "subscription-userinfo": userinfo } : {}
    }
  });
}
async function proxyToConverter(env, pathAndQuery, ua, name = null, userinfo = null) {
  const base = (env.EXTERNAL_SUBCONVERTER_URL || "").replace(/\/+$/, "");
  if (!base) {
    return send(
      "Unknown target format. clash, singbox, v2ray, surge, loon and quanx are rendered natively by this converter; any other target needs the EXTERNAL_SUBCONVERTER_URL variable set to an external subconverter base URL.",
      { status: 501 }
    );
  }
  try {
    const resp = await fetch(base + pathAndQuery, {
      headers: { "User-Agent": ua }
    });
    const body = await resp.arrayBuffer();
    return send(body, {
      status: resp.status,
      ctype: resp.headers.get("Content-Type") || "text/plain",
      name,
      userinfo
    });
  } catch (e) {
    return send(`backend proxy failed: ${errMsg(e)}`, { status: 502 });
  }
}
async function handleShorten(request, env) {
  let data = {};
  const text = await request.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      return send("bad request", { status: 400 });
    }
    if (!isObj(data)) return send("bad request", { status: 400 });
  }
  const S = (v) => v ? String(v) : "";
  const target = S(data.target);
  const entry = S(data.entry);
  const exit_ = S(data.exit);
  const items = S(data.url);
  const want = S(data.code).trim();
  const subName = cleanSubName(data.name);
  if (want && !validCode(want)) {
    return send(
      "\u81EA\u5B9A\u4E49\u540E\u7F00\u53EA\u80FD\u7528\u5B57\u6BCD\u3001\u6570\u5B57\u3001-\u3001_\uFF0C\u957F\u5EA6 3 \u5230 32",
      { status: 400 }
    );
  }
  let record;
  if (entry || exit_) {
    if (!ALL_TARGETS.has(target) || !entry || !exit_) {
      return send("bad request", { status: 400 });
    }
    record = { kind: "chain", target, entry, exit: exit_ };
  } else if (items && target) {
    record = { kind: "conv", target, url: items };
  } else {
    return send("bad request", { status: 400 });
  }
  if (subName) record.name = subName;
  const traffic = cleanTraffic(data.traffic);
  if (traffic) record.traffic = traffic;
  const usedAmt = cleanTraffic(data.used);
  if (usedAmt) record.used = usedAmt;
  const expireTs = cleanExpire(data.expire);
  if (expireTs) record.expire = expireTs;
  if (data.xhttp_packet === 1 || data.xhttp_packet === "1" || data.xhttp_packet === true) {
    record.xpacket = 1;
  }
  const code = await storeLink(
    env,
    record,
    want || null,
    data.force === true
  );
  if (code === null) {
    return send("\u8FD9\u4E2A\u540E\u7F00\u5DF2\u88AB\u5360\u7528\uFF0C\u6362\u4E00\u4E2A\u8BD5\u8BD5", { status: 409 });
  }
  const host = request.headers.get("Host") || new URL(request.url).host;
  const p = { clash: "m", singbox: "s" }[target];
  if (p) return send(`https://${host}/${p}/${code}`);
  return send(`https://${host}/c/${code}`);
}
async function handleFetch(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname;
  const origin = url.origin;
  const convOpts = { xhttpNative: !(env && env.XHTTP_NATIVE === "0") };
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers": "*",
        "Content-Length": "0"
      }
    });
  }
  if (request.method === "POST") {
    if (path === "/shorten") return handleShorten(request, env);
    if (path === "/admin/refresh") {
      const origin2 = new URL(request.url).origin;
      try {
        await env.KV.put("meta:origin", origin2);
      } catch {
      }
      const cont = url.searchParams.get("cont");
      if (cont) {
        let run = null;
        try {
          run = JSON.parse(await env.KV.get("meta:refresh_run") || "null");
        } catch {
        }
        if (!run || run.nonce !== cont) {
          return send("unauthorized", { status: 401 });
        }
        const status2 = await refreshToCompletion(env, origin2);
        return send(
          JSON.stringify(status2),
          { ctype: "application/json; charset=utf-8" }
        );
      }
      const token = env.REFRESH_TOKEN;
      const authed = !!token && request.headers.get("Authorization") === `Bearer ${token}`;
      if (!authed && await env.KV.get("meta:rules_status")) {
        return send("unauthorized", { status: 401 });
      }
      const status = await refreshToCompletion(env, origin2);
      return send(
        JSON.stringify(status),
        { ctype: "application/json; charset=utf-8" }
      );
    }
    return send("not found", { status: 404 });
  }
  if (request.method !== "GET") return send("not found", { status: 404 });
  if (path === "/api/rules-status") {
    let st = null;
    try {
      st = JSON.parse(await env.KV.get("meta:rules_status") || "null");
    } catch {
    }
    const refreshing = !!await env.KV.get("meta:refresh_run");
    return send(
      JSON.stringify({ filled: !!st, status: st, refreshing }),
      { ctype: "application/json; charset=utf-8" }
    );
  }
  if (path === "/" || path === "/index.html") {
    if ((request.headers.get("Accept") || "").includes("text/html") && Date.now() - lastAutoFill > 10 * 60 * 1e3) {
      const origin2 = new URL(request.url).origin;
      try {
        await env.KV.put("meta:origin", origin2);
      } catch {
      }
      let need = false;
      try {
        const run = await env.KV.get("meta:refresh_run");
        const st = JSON.parse(
          await env.KV.get("meta:rules_status") || "null"
        );
        need = !!run || !st || !!(st.failed && st.failed.length);
      } catch {
      }
      if (need) {
        lastAutoFill = Date.now();
        ctx.waitUntil(refreshToCompletion(env, origin2));
      }
    }
    return send(PAGE, { ctype: "text/html; charset=utf-8" });
  }
  if (path.startsWith("/rules/")) {
    let rel = path.slice("/rules/".length);
    try {
      rel = decodeURIComponent(rel);
    } catch {
    }
    if (!DST_SET.has(rel)) return send("not found", { status: 404 });
    const data = await getRule(env, rel);
    if (!data) return send("not found", { status: 404 });
    const ctype = rel.endsWith(".svg") ? "image/svg+xml" : "application/octet-stream";
    return send(data, { ctype });
  }
  if (path.startsWith("/api/link/")) {
    const raw = path.slice("/api/link/".length);
    let code = raw;
    try {
      code = decodeURIComponent(raw);
    } catch {
    }
    code = code.replace(/^\/+|\/+$/g, "");
    const rec = code ? await getLink(env, code) : null;
    if (!rec) return send("link not found", { status: 404 });
    return send(
      JSON.stringify(rec),
      { ctype: "application/json; charset=utf-8" }
    );
  }
  const fmt = {
    c: null,
    m: "clash",
    s: "singbox",
    g: "surge",
    l: "loon",
    q: "quanx",
    v: "v2ray"
  };
  const sm = path.match(/^\/([cmsglqv])\/(.+)$/);
  if (sm && path.length > 3) {
    const code = sm[2].replace(/^\/+|\/+$/g, "");
    const rec = code ? await getLink(env, code) : null;
    if (!rec) return send("link not found", { status: 404 });
    if (ctx && ctx.waitUntil) ctx.waitUntil(bumpLinkHit(env, code));
    let want = fmt[sm[1]];
    if (!want) {
      want = detectClientFormat(request) || rec.target || "";
    }
    if (rec.kind === "chain") {
      STAGE.cur = "start";
      try {
        const sink = newUiSink();
        const [body, ctype] = await buildChainFor(
          want,
          rec.entry,
          rec.exit,
          origin,
          { ...convOpts, xhttpPacket: !!rec.xpacket },
          sink
        );
        return send(body, { ctype, name: rec.name, userinfo: userinfoFromSink(sink, rec.traffic, rec.used, rec.expire) });
      } catch (e) {
        return send(
          `chain generate failed at ${STAGE.cur}: ${errMsg(e)}`,
          { status: 502 }
        );
      }
    }
    const target = want;
    const items = rec.url || "";
    if (ALL_TARGETS.has(target) && items) {
      try {
        const sink = newUiSink();
        const [body, ctype] = await buildConfig(
          target,
          items,
          origin,
          { ...convOpts, xhttpPacket: !!rec.xpacket },
          sink
        );
        return send(body, { ctype, name: rec.name, userinfo: userinfoFromSink(sink, rec.traffic, rec.used, rec.expire) });
      } catch (e) {
        return send(`convert failed: ${errMsg(e)}`, { status: 502 });
      }
    }
    const q = new URLSearchParams({ target, url: items }).toString();
    return proxyToConverter(env, "/sub?" + q, BROWSER_UA, rec.name, userinfoFromSink(null, rec.traffic, rec.used, rec.expire));
  }
  if (path === "/logo.svg") {
    return send(LOGO_SVG, { ctype: "image/svg+xml" });
  }
  if (path === "/version") {
    return send("subscription-converter cf-worker " + VERSION);
  }
  if (path === "/sub") {
    const target = url.searchParams.get("target") || "";
    const items = url.searchParams.get("url") || "";
    const subName = cleanSubName(url.searchParams.get("name"));
    const subTraffic = cleanTraffic(url.searchParams.get("traffic"));
    const subUsed = cleanTraffic(url.searchParams.get("used"));
    const subExpire = cleanExpire(url.searchParams.get("expire"));
    const subPacket = url.searchParams.get("xhttp_packet") === "1";
    if (ALL_TARGETS.has(target) && items) {
      try {
        const sink = newUiSink();
        const [body, ctype] = await buildConfig(
          target,
          items,
          origin,
          { ...convOpts, xhttpPacket: subPacket },
          sink
        );
        return send(body, { ctype, name: subName, userinfo: userinfoFromSink(sink, subTraffic, subUsed, subExpire) });
      } catch (e) {
        return send(`convert failed: ${errMsg(e)}`, { status: 502 });
      }
    }
    return proxyToConverter(
      env,
      path + url.search,
      request.headers.get("User-Agent") || BROWSER_UA,
      subName,
      userinfoFromSink(null, subTraffic, subUsed, subExpire)
    );
  }
  if (path === "/conv") {
    const target = url.searchParams.get("target") || "";
    const items = url.searchParams.get("url") || "";
    const subName = cleanSubName(url.searchParams.get("name"));
    const subTraffic = cleanTraffic(url.searchParams.get("traffic"));
    const subUsed = cleanTraffic(url.searchParams.get("used"));
    const subExpire = cleanExpire(url.searchParams.get("expire"));
    const subPacket = url.searchParams.get("xhttp_packet") === "1";
    if (!ALL_TARGETS.has(target) || !items) {
      return send("bad request", { status: 400 });
    }
    try {
      const sink = newUiSink();
      const [body, ctype] = await buildConfig(
        target,
        items,
        origin,
        { ...convOpts, xhttpPacket: subPacket },
        sink
      );
      return send(body, { ctype, name: subName, userinfo: userinfoFromSink(sink, subTraffic, subUsed, subExpire) });
    } catch (e) {
      return send(`convert failed: ${errMsg(e)}`, { status: 502 });
    }
  }
  if (path === "/chain") {
    const target = url.searchParams.get("target") || "";
    const entry = url.searchParams.get("entry") || "";
    const exit_ = url.searchParams.get("exit") || "";
    const subName = cleanSubName(url.searchParams.get("name"));
    const subTraffic = cleanTraffic(url.searchParams.get("traffic"));
    const subUsed = cleanTraffic(url.searchParams.get("used"));
    const subExpire = cleanExpire(url.searchParams.get("expire"));
    const subPacket = url.searchParams.get("xhttp_packet") === "1";
    if (!ALL_TARGETS.has(target) || !entry || !exit_) {
      return send(
        "bad request: need target=clash|singbox|v2ray|surge|loon|quanx, entry, exit",
        { status: 400 }
      );
    }
    STAGE.cur = "start";
    try {
      const sink = newUiSink();
      const [body, ctype] = await buildChainFor(
        target,
        entry,
        exit_,
        origin,
        { ...convOpts, xhttpPacket: subPacket },
        sink
      );
      return send(body, { ctype, name: subName, userinfo: userinfoFromSink(sink, subTraffic, subUsed, subExpire) });
    } catch (e) {
      return send(
        `chain generate failed at ${STAGE.cur}: ${errMsg(e)}`,
        { status: 502 }
      );
    }
  }
  return send("not found", { status: 404 });
}
var worker_default = {
  fetch: (request, env, ctx) => handleFetch(request, env, ctx),
  async scheduled(event, env, ctx) {
    let origin = null;
    try {
      origin = await env.KV.get("meta:origin");
    } catch {
    }
    ctx.waitUntil(refreshToCompletion(env, origin));
  }
};
export {
  worker_default as default
};
/*! Bundled license information:

js-yaml/dist/js-yaml.mjs:
  (*! js-yaml 5.6.0 https://github.com/nodeca/js-yaml @license MIT *)
*/
