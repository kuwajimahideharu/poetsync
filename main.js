"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// ../poetsync-server/node_modules/spark-md5/spark-md5.js
var require_spark_md5 = __commonJS({
  "../poetsync-server/node_modules/spark-md5/spark-md5.js"(exports2, module2) {
    (function(factory) {
      if (typeof exports2 === "object") {
        module2.exports = factory();
      } else if (typeof define === "function" && define.amd) {
        define(factory);
      } else {
        var glob;
        try {
          glob = window;
        } catch (e) {
          glob = self;
        }
        glob.SparkMD5 = factory();
      }
    })(function(undefined) {
      "use strict";
      var add32 = function(a, b) {
        return a + b & 4294967295;
      }, hex_chr = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "a", "b", "c", "d", "e", "f"];
      function cmn(q, a, b, x, s, t) {
        a = add32(add32(a, q), add32(x, t));
        return add32(a << s | a >>> 32 - s, b);
      }
      function md5cycle(x, k) {
        var a = x[0], b = x[1], c = x[2], d = x[3];
        a += (b & c | ~b & d) + k[0] - 680876936 | 0;
        a = (a << 7 | a >>> 25) + b | 0;
        d += (a & b | ~a & c) + k[1] - 389564586 | 0;
        d = (d << 12 | d >>> 20) + a | 0;
        c += (d & a | ~d & b) + k[2] + 606105819 | 0;
        c = (c << 17 | c >>> 15) + d | 0;
        b += (c & d | ~c & a) + k[3] - 1044525330 | 0;
        b = (b << 22 | b >>> 10) + c | 0;
        a += (b & c | ~b & d) + k[4] - 176418897 | 0;
        a = (a << 7 | a >>> 25) + b | 0;
        d += (a & b | ~a & c) + k[5] + 1200080426 | 0;
        d = (d << 12 | d >>> 20) + a | 0;
        c += (d & a | ~d & b) + k[6] - 1473231341 | 0;
        c = (c << 17 | c >>> 15) + d | 0;
        b += (c & d | ~c & a) + k[7] - 45705983 | 0;
        b = (b << 22 | b >>> 10) + c | 0;
        a += (b & c | ~b & d) + k[8] + 1770035416 | 0;
        a = (a << 7 | a >>> 25) + b | 0;
        d += (a & b | ~a & c) + k[9] - 1958414417 | 0;
        d = (d << 12 | d >>> 20) + a | 0;
        c += (d & a | ~d & b) + k[10] - 42063 | 0;
        c = (c << 17 | c >>> 15) + d | 0;
        b += (c & d | ~c & a) + k[11] - 1990404162 | 0;
        b = (b << 22 | b >>> 10) + c | 0;
        a += (b & c | ~b & d) + k[12] + 1804603682 | 0;
        a = (a << 7 | a >>> 25) + b | 0;
        d += (a & b | ~a & c) + k[13] - 40341101 | 0;
        d = (d << 12 | d >>> 20) + a | 0;
        c += (d & a | ~d & b) + k[14] - 1502002290 | 0;
        c = (c << 17 | c >>> 15) + d | 0;
        b += (c & d | ~c & a) + k[15] + 1236535329 | 0;
        b = (b << 22 | b >>> 10) + c | 0;
        a += (b & d | c & ~d) + k[1] - 165796510 | 0;
        a = (a << 5 | a >>> 27) + b | 0;
        d += (a & c | b & ~c) + k[6] - 1069501632 | 0;
        d = (d << 9 | d >>> 23) + a | 0;
        c += (d & b | a & ~b) + k[11] + 643717713 | 0;
        c = (c << 14 | c >>> 18) + d | 0;
        b += (c & a | d & ~a) + k[0] - 373897302 | 0;
        b = (b << 20 | b >>> 12) + c | 0;
        a += (b & d | c & ~d) + k[5] - 701558691 | 0;
        a = (a << 5 | a >>> 27) + b | 0;
        d += (a & c | b & ~c) + k[10] + 38016083 | 0;
        d = (d << 9 | d >>> 23) + a | 0;
        c += (d & b | a & ~b) + k[15] - 660478335 | 0;
        c = (c << 14 | c >>> 18) + d | 0;
        b += (c & a | d & ~a) + k[4] - 405537848 | 0;
        b = (b << 20 | b >>> 12) + c | 0;
        a += (b & d | c & ~d) + k[9] + 568446438 | 0;
        a = (a << 5 | a >>> 27) + b | 0;
        d += (a & c | b & ~c) + k[14] - 1019803690 | 0;
        d = (d << 9 | d >>> 23) + a | 0;
        c += (d & b | a & ~b) + k[3] - 187363961 | 0;
        c = (c << 14 | c >>> 18) + d | 0;
        b += (c & a | d & ~a) + k[8] + 1163531501 | 0;
        b = (b << 20 | b >>> 12) + c | 0;
        a += (b & d | c & ~d) + k[13] - 1444681467 | 0;
        a = (a << 5 | a >>> 27) + b | 0;
        d += (a & c | b & ~c) + k[2] - 51403784 | 0;
        d = (d << 9 | d >>> 23) + a | 0;
        c += (d & b | a & ~b) + k[7] + 1735328473 | 0;
        c = (c << 14 | c >>> 18) + d | 0;
        b += (c & a | d & ~a) + k[12] - 1926607734 | 0;
        b = (b << 20 | b >>> 12) + c | 0;
        a += (b ^ c ^ d) + k[5] - 378558 | 0;
        a = (a << 4 | a >>> 28) + b | 0;
        d += (a ^ b ^ c) + k[8] - 2022574463 | 0;
        d = (d << 11 | d >>> 21) + a | 0;
        c += (d ^ a ^ b) + k[11] + 1839030562 | 0;
        c = (c << 16 | c >>> 16) + d | 0;
        b += (c ^ d ^ a) + k[14] - 35309556 | 0;
        b = (b << 23 | b >>> 9) + c | 0;
        a += (b ^ c ^ d) + k[1] - 1530992060 | 0;
        a = (a << 4 | a >>> 28) + b | 0;
        d += (a ^ b ^ c) + k[4] + 1272893353 | 0;
        d = (d << 11 | d >>> 21) + a | 0;
        c += (d ^ a ^ b) + k[7] - 155497632 | 0;
        c = (c << 16 | c >>> 16) + d | 0;
        b += (c ^ d ^ a) + k[10] - 1094730640 | 0;
        b = (b << 23 | b >>> 9) + c | 0;
        a += (b ^ c ^ d) + k[13] + 681279174 | 0;
        a = (a << 4 | a >>> 28) + b | 0;
        d += (a ^ b ^ c) + k[0] - 358537222 | 0;
        d = (d << 11 | d >>> 21) + a | 0;
        c += (d ^ a ^ b) + k[3] - 722521979 | 0;
        c = (c << 16 | c >>> 16) + d | 0;
        b += (c ^ d ^ a) + k[6] + 76029189 | 0;
        b = (b << 23 | b >>> 9) + c | 0;
        a += (b ^ c ^ d) + k[9] - 640364487 | 0;
        a = (a << 4 | a >>> 28) + b | 0;
        d += (a ^ b ^ c) + k[12] - 421815835 | 0;
        d = (d << 11 | d >>> 21) + a | 0;
        c += (d ^ a ^ b) + k[15] + 530742520 | 0;
        c = (c << 16 | c >>> 16) + d | 0;
        b += (c ^ d ^ a) + k[2] - 995338651 | 0;
        b = (b << 23 | b >>> 9) + c | 0;
        a += (c ^ (b | ~d)) + k[0] - 198630844 | 0;
        a = (a << 6 | a >>> 26) + b | 0;
        d += (b ^ (a | ~c)) + k[7] + 1126891415 | 0;
        d = (d << 10 | d >>> 22) + a | 0;
        c += (a ^ (d | ~b)) + k[14] - 1416354905 | 0;
        c = (c << 15 | c >>> 17) + d | 0;
        b += (d ^ (c | ~a)) + k[5] - 57434055 | 0;
        b = (b << 21 | b >>> 11) + c | 0;
        a += (c ^ (b | ~d)) + k[12] + 1700485571 | 0;
        a = (a << 6 | a >>> 26) + b | 0;
        d += (b ^ (a | ~c)) + k[3] - 1894986606 | 0;
        d = (d << 10 | d >>> 22) + a | 0;
        c += (a ^ (d | ~b)) + k[10] - 1051523 | 0;
        c = (c << 15 | c >>> 17) + d | 0;
        b += (d ^ (c | ~a)) + k[1] - 2054922799 | 0;
        b = (b << 21 | b >>> 11) + c | 0;
        a += (c ^ (b | ~d)) + k[8] + 1873313359 | 0;
        a = (a << 6 | a >>> 26) + b | 0;
        d += (b ^ (a | ~c)) + k[15] - 30611744 | 0;
        d = (d << 10 | d >>> 22) + a | 0;
        c += (a ^ (d | ~b)) + k[6] - 1560198380 | 0;
        c = (c << 15 | c >>> 17) + d | 0;
        b += (d ^ (c | ~a)) + k[13] + 1309151649 | 0;
        b = (b << 21 | b >>> 11) + c | 0;
        a += (c ^ (b | ~d)) + k[4] - 145523070 | 0;
        a = (a << 6 | a >>> 26) + b | 0;
        d += (b ^ (a | ~c)) + k[11] - 1120210379 | 0;
        d = (d << 10 | d >>> 22) + a | 0;
        c += (a ^ (d | ~b)) + k[2] + 718787259 | 0;
        c = (c << 15 | c >>> 17) + d | 0;
        b += (d ^ (c | ~a)) + k[9] - 343485551 | 0;
        b = (b << 21 | b >>> 11) + c | 0;
        x[0] = a + x[0] | 0;
        x[1] = b + x[1] | 0;
        x[2] = c + x[2] | 0;
        x[3] = d + x[3] | 0;
      }
      function md5blk(s) {
        var md5blks = [], i;
        for (i = 0; i < 64; i += 4) {
          md5blks[i >> 2] = s.charCodeAt(i) + (s.charCodeAt(i + 1) << 8) + (s.charCodeAt(i + 2) << 16) + (s.charCodeAt(i + 3) << 24);
        }
        return md5blks;
      }
      function md5blk_array(a) {
        var md5blks = [], i;
        for (i = 0; i < 64; i += 4) {
          md5blks[i >> 2] = a[i] + (a[i + 1] << 8) + (a[i + 2] << 16) + (a[i + 3] << 24);
        }
        return md5blks;
      }
      function md51(s) {
        var n = s.length, state = [1732584193, -271733879, -1732584194, 271733878], i, length, tail, tmp, lo, hi;
        for (i = 64; i <= n; i += 64) {
          md5cycle(state, md5blk(s.substring(i - 64, i)));
        }
        s = s.substring(i - 64);
        length = s.length;
        tail = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
        for (i = 0; i < length; i += 1) {
          tail[i >> 2] |= s.charCodeAt(i) << (i % 4 << 3);
        }
        tail[i >> 2] |= 128 << (i % 4 << 3);
        if (i > 55) {
          md5cycle(state, tail);
          for (i = 0; i < 16; i += 1) {
            tail[i] = 0;
          }
        }
        tmp = n * 8;
        tmp = tmp.toString(16).match(/(.*?)(.{0,8})$/);
        lo = parseInt(tmp[2], 16);
        hi = parseInt(tmp[1], 16) || 0;
        tail[14] = lo;
        tail[15] = hi;
        md5cycle(state, tail);
        return state;
      }
      function md51_array(a) {
        var n = a.length, state = [1732584193, -271733879, -1732584194, 271733878], i, length, tail, tmp, lo, hi;
        for (i = 64; i <= n; i += 64) {
          md5cycle(state, md5blk_array(a.subarray(i - 64, i)));
        }
        a = i - 64 < n ? a.subarray(i - 64) : new Uint8Array(0);
        length = a.length;
        tail = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
        for (i = 0; i < length; i += 1) {
          tail[i >> 2] |= a[i] << (i % 4 << 3);
        }
        tail[i >> 2] |= 128 << (i % 4 << 3);
        if (i > 55) {
          md5cycle(state, tail);
          for (i = 0; i < 16; i += 1) {
            tail[i] = 0;
          }
        }
        tmp = n * 8;
        tmp = tmp.toString(16).match(/(.*?)(.{0,8})$/);
        lo = parseInt(tmp[2], 16);
        hi = parseInt(tmp[1], 16) || 0;
        tail[14] = lo;
        tail[15] = hi;
        md5cycle(state, tail);
        return state;
      }
      function rhex(n) {
        var s = "", j;
        for (j = 0; j < 4; j += 1) {
          s += hex_chr[n >> j * 8 + 4 & 15] + hex_chr[n >> j * 8 & 15];
        }
        return s;
      }
      function hex(x) {
        var i;
        for (i = 0; i < x.length; i += 1) {
          x[i] = rhex(x[i]);
        }
        return x.join("");
      }
      if (hex(md51("hello")) !== "5d41402abc4b2a76b9719d911017c592") {
        add32 = function(x, y) {
          var lsw = (x & 65535) + (y & 65535), msw = (x >> 16) + (y >> 16) + (lsw >> 16);
          return msw << 16 | lsw & 65535;
        };
      }
      if (typeof ArrayBuffer !== "undefined" && !ArrayBuffer.prototype.slice) {
        (function() {
          function clamp(val, length) {
            val = val | 0 || 0;
            if (val < 0) {
              return Math.max(val + length, 0);
            }
            return Math.min(val, length);
          }
          ArrayBuffer.prototype.slice = function(from, to) {
            var length = this.byteLength, begin = clamp(from, length), end = length, num, target, targetArray, sourceArray;
            if (to !== undefined) {
              end = clamp(to, length);
            }
            if (begin > end) {
              return new ArrayBuffer(0);
            }
            num = end - begin;
            target = new ArrayBuffer(num);
            targetArray = new Uint8Array(target);
            sourceArray = new Uint8Array(this, begin, num);
            targetArray.set(sourceArray);
            return target;
          };
        })();
      }
      function toUtf8(str) {
        if (/[\u0080-\uFFFF]/.test(str)) {
          str = unescape(encodeURIComponent(str));
        }
        return str;
      }
      function utf8Str2ArrayBuffer(str, returnUInt8Array) {
        var length = str.length, buff = new ArrayBuffer(length), arr = new Uint8Array(buff), i;
        for (i = 0; i < length; i += 1) {
          arr[i] = str.charCodeAt(i);
        }
        return returnUInt8Array ? arr : buff;
      }
      function arrayBuffer2Utf8Str(buff) {
        return String.fromCharCode.apply(null, new Uint8Array(buff));
      }
      function concatenateArrayBuffers(first, second, returnUInt8Array) {
        var result = new Uint8Array(first.byteLength + second.byteLength);
        result.set(new Uint8Array(first));
        result.set(new Uint8Array(second), first.byteLength);
        return returnUInt8Array ? result : result.buffer;
      }
      function hexToBinaryString(hex2) {
        var bytes = [], length = hex2.length, x;
        for (x = 0; x < length - 1; x += 2) {
          bytes.push(parseInt(hex2.substr(x, 2), 16));
        }
        return String.fromCharCode.apply(String, bytes);
      }
      function SparkMD52() {
        this.reset();
      }
      SparkMD52.prototype.append = function(str) {
        this.appendBinary(toUtf8(str));
        return this;
      };
      SparkMD52.prototype.appendBinary = function(contents) {
        this._buff += contents;
        this._length += contents.length;
        var length = this._buff.length, i;
        for (i = 64; i <= length; i += 64) {
          md5cycle(this._hash, md5blk(this._buff.substring(i - 64, i)));
        }
        this._buff = this._buff.substring(i - 64);
        return this;
      };
      SparkMD52.prototype.end = function(raw) {
        var buff = this._buff, length = buff.length, i, tail = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], ret;
        for (i = 0; i < length; i += 1) {
          tail[i >> 2] |= buff.charCodeAt(i) << (i % 4 << 3);
        }
        this._finish(tail, length);
        ret = hex(this._hash);
        if (raw) {
          ret = hexToBinaryString(ret);
        }
        this.reset();
        return ret;
      };
      SparkMD52.prototype.reset = function() {
        this._buff = "";
        this._length = 0;
        this._hash = [1732584193, -271733879, -1732584194, 271733878];
        return this;
      };
      SparkMD52.prototype.getState = function() {
        return {
          buff: this._buff,
          length: this._length,
          hash: this._hash.slice()
        };
      };
      SparkMD52.prototype.setState = function(state) {
        this._buff = state.buff;
        this._length = state.length;
        this._hash = state.hash;
        return this;
      };
      SparkMD52.prototype.destroy = function() {
        delete this._hash;
        delete this._buff;
        delete this._length;
      };
      SparkMD52.prototype._finish = function(tail, length) {
        var i = length, tmp, lo, hi;
        tail[i >> 2] |= 128 << (i % 4 << 3);
        if (i > 55) {
          md5cycle(this._hash, tail);
          for (i = 0; i < 16; i += 1) {
            tail[i] = 0;
          }
        }
        tmp = this._length * 8;
        tmp = tmp.toString(16).match(/(.*?)(.{0,8})$/);
        lo = parseInt(tmp[2], 16);
        hi = parseInt(tmp[1], 16) || 0;
        tail[14] = lo;
        tail[15] = hi;
        md5cycle(this._hash, tail);
      };
      SparkMD52.hash = function(str, raw) {
        return SparkMD52.hashBinary(toUtf8(str), raw);
      };
      SparkMD52.hashBinary = function(content, raw) {
        var hash = md51(content), ret = hex(hash);
        return raw ? hexToBinaryString(ret) : ret;
      };
      SparkMD52.ArrayBuffer = function() {
        this.reset();
      };
      SparkMD52.ArrayBuffer.prototype.append = function(arr) {
        var buff = concatenateArrayBuffers(this._buff.buffer, arr, true), length = buff.length, i;
        this._length += arr.byteLength;
        for (i = 64; i <= length; i += 64) {
          md5cycle(this._hash, md5blk_array(buff.subarray(i - 64, i)));
        }
        this._buff = i - 64 < length ? new Uint8Array(buff.buffer.slice(i - 64)) : new Uint8Array(0);
        return this;
      };
      SparkMD52.ArrayBuffer.prototype.end = function(raw) {
        var buff = this._buff, length = buff.length, tail = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], i, ret;
        for (i = 0; i < length; i += 1) {
          tail[i >> 2] |= buff[i] << (i % 4 << 3);
        }
        this._finish(tail, length);
        ret = hex(this._hash);
        if (raw) {
          ret = hexToBinaryString(ret);
        }
        this.reset();
        return ret;
      };
      SparkMD52.ArrayBuffer.prototype.reset = function() {
        this._buff = new Uint8Array(0);
        this._length = 0;
        this._hash = [1732584193, -271733879, -1732584194, 271733878];
        return this;
      };
      SparkMD52.ArrayBuffer.prototype.getState = function() {
        var state = SparkMD52.prototype.getState.call(this);
        state.buff = arrayBuffer2Utf8Str(state.buff);
        return state;
      };
      SparkMD52.ArrayBuffer.prototype.setState = function(state) {
        state.buff = utf8Str2ArrayBuffer(state.buff, true);
        return SparkMD52.prototype.setState.call(this, state);
      };
      SparkMD52.ArrayBuffer.prototype.destroy = SparkMD52.prototype.destroy;
      SparkMD52.ArrayBuffer.prototype._finish = SparkMD52.prototype._finish;
      SparkMD52.ArrayBuffer.hash = function(arr, raw) {
        var hash = md51_array(new Uint8Array(arr)), ret = hex(hash);
        return raw ? hexToBinaryString(ret) : ret;
      };
      return SparkMD52;
    });
  }
});

// src/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => PoetSyncPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian = require("obsidian");
var import_spark_md5 = __toESM(require_spark_md5());
var BINARY_EXTENSIONS = /* @__PURE__ */ new Set([
  "png",
  "jpg",
  "jpeg",
  "gif",
  "webp",
  "bmp",
  "ico",
  "tiff",
  "pdf",
  "zip",
  "gz",
  "tar",
  "mp3",
  "mp4",
  "wav",
  "ogg",
  "mov",
  "avi",
  "mkv"
]);
function isBinaryExt(ext) {
  return BINARY_EXTENSIONS.has(ext.toLowerCase());
}
function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}
function base64ToArrayBuffer(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}
function md5OfBuffer(buffer) {
  return import_spark_md5.default.ArrayBuffer.hash(buffer);
}
function decodeText(buffer) {
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(buffer);
  } catch {
    return null;
  }
}
function statKey(file) {
  return `${file.stat.mtime}:${file.stat.size}`;
}
function makeConflictPath(filePath) {
  const d = /* @__PURE__ */ new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const stamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}${pad(d.getMinutes())}`;
  const dot = filePath.lastIndexOf(".");
  const slash = filePath.lastIndexOf("/");
  if (dot > slash) {
    return `${filePath.slice(0, dot)} (\u7AF6\u5408 ${stamp})${filePath.slice(dot)}`;
  }
  return `${filePath} (\u7AF6\u5408 ${stamp})`;
}
var DEFAULT_SETTINGS = {
  serverUrl: "ws://localhost:27124",
  enabled: true,
  sendEnabled: true,
  authToken: ""
};
var PoetSyncPlugin = class extends import_obsidian.Plugin {
  constructor() {
    super(...arguments);
    this.ws = null;
    this.reconnectTimer = null;
    this.isConnecting = false;
    this.unloaded = false;
    this.hashSaveTimer = null;
    this.queue = Promise.resolve();
    // 接続時の一覧の突き合わせが終わり、ローカルの変更を送ってよい状態か
    this.ready = false;
    this.syncingPaths = /* @__PURE__ */ new Set();
    // ---- 永続化するもの ----
    // base: 最後にサーバーと一致していた内容の MD5
    this.serverFileHashes = /* @__PURE__ */ new Map();
    // base と一致していると確かめたときの「更新時刻:サイズ」。同じなら読み直さずに済む
    this.syncedStats = /* @__PURE__ */ new Map();
    // 最後にサーバーへ送った内容の MD5。応答を受け取る前に切れたときの手がかり
    this.lastSentHashes = /* @__PURE__ */ new Map();
    // ローカルで消した（または改名で無くなった）が、サーバーの確認がまだのファイル → 知っていた版の一覧
    this.tombstones = /* @__PURE__ */ new Map();
    this.deletedFolders = /* @__PURE__ */ new Set();
    // ---- 接続ごとにリセットするもの ----
    // save_file を送って応答待ち（同じファイルの次の送信は応答のあと）
    this.inflight = /* @__PURE__ */ new Set();
    // get_file を送って中身待ち（届いたときに競合を判定するので、それまで送信しない）
    this.requested = /* @__PURE__ */ new Set();
    // rename を送って応答待ち。新しいパス → 古いパス
    this.renaming = /* @__PURE__ */ new Map();
    // v1.3.1 以前のデータを引き継いだ最初の同期か。旧版は base の記録が実際の内容と
    // ずれていることがあるので、食い違うファイルは上書きせず競合として両方残す
    this.migrating = false;
    // 旧版が「未送信」と記録していたもの。これは土台がはっきりしているので普通の編集として送る
    this.legacyPending = /* @__PURE__ */ new Set();
  }
  async onload() {
    await this.loadSettings();
    this.addSettingTab(new PoetSyncSettingTab(this.app, this));
    this.addRibbonIcon("refresh-cw", "PoetSync: \u518D\u63A5\u7D9A", () => {
      this.forceReconnect();
    });
    this.queue = new Promise((resolve) => {
      this.app.workspace.onLayoutReady(() => {
        if (!this.unloaded) this.registerVaultEvents();
        resolve();
      });
    });
    if (this.settings.enabled) this.connect();
    console.log("PoetSync plugin loaded");
  }
  registerVaultEvents() {
    this.registerEvent(this.app.vault.on("modify", (file) => {
      if (file instanceof import_obsidian.TFile) this.enqueue(() => this.onLocalWrite(file.path));
    }));
    this.registerEvent(this.app.vault.on("create", (file) => {
      if (file instanceof import_obsidian.TFile) this.enqueue(() => this.onLocalWrite(file.path));
    }));
    this.registerEvent(this.app.vault.on("delete", (file) => {
      const path = file.path;
      if (file instanceof import_obsidian.TFolder) this.enqueue(() => this.onLocalFolderDelete(path));
      else this.enqueue(() => this.onLocalDelete(path));
    }));
    this.registerEvent(this.app.vault.on("rename", (file, oldPath) => {
      const newPath = file.path;
      if (file instanceof import_obsidian.TFolder) this.enqueue(() => this.onLocalFolderRename(oldPath, newPath));
      else this.enqueue(() => this.onLocalRename(oldPath, newPath));
    }));
  }
  // 1つずつ順番に処理する。1件の失敗で列全体を止めない
  enqueue(task) {
    this.queue = this.queue.then(async () => {
      if (this.unloaded) return;
      try {
        await task();
      } catch (err) {
        console.error("PoetSync: Task failed", err);
      }
    });
  }
  getFile(path) {
    const f = this.app.vault.getAbstractFileByPath(path);
    return f instanceof import_obsidian.TFile ? f : null;
  }
  isOnline() {
    return this.ready && this.ws?.readyState === WebSocket.OPEN;
  }
  send(message) {
    if (this.ws?.readyState !== WebSocket.OPEN) return false;
    this.ws.send(JSON.stringify({ ...message, timestamp: Date.now() }));
    return true;
  }
  // このファイルについて、サーバーが持っていてもおかしくない版（＝自分の編集の土台）
  knownHashes(path) {
    return [this.serverFileHashes.get(path), this.lastSentHashes.get(path)].filter((h) => !!h);
  }
  markSynced(path, hash) {
    this.serverFileHashes.set(path, hash);
    this.syncedStats.delete(path);
    this.lastSentHashes.delete(path);
    this.scheduleSaveHashes();
  }
  forget(path) {
    this.serverFileHashes.delete(path);
    this.syncedStats.delete(path);
    this.lastSentHashes.delete(path);
    this.scheduleSaveHashes();
  }
  // ---- ローカル → サーバー ----
  async onLocalWrite(path) {
    if (!this.settings.sendEnabled) return;
    const file = this.getFile(path);
    if (!file) return;
    this.dropTombstone(path);
    await this.uploadFile(file);
  }
  // ローカルの内容が base と違えば送る。オフライン中は何もしない
  // （再接続時に全ファイルを base と見比べるので、記録を付けなくても漏れない）
  async uploadFile(file) {
    const path = file.path;
    if (!this.settings.sendEnabled || !this.isOnline()) return;
    if (this.inflight.has(path) || this.requested.has(path) || this.renaming.has(path)) return;
    const base = this.serverFileHashes.get(path);
    const stat = statKey(file);
    if (base && this.syncedStats.get(path) === stat) return;
    const buffer = await this.app.vault.readBinary(file);
    const hash = md5OfBuffer(buffer);
    if (hash === base) {
      this.syncedStats.set(path, stat);
      this.scheduleSaveHashes();
      return;
    }
    const text = isBinaryExt(file.extension) ? null : decodeText(buffer);
    const payload = text !== null ? { content: text } : { content: arrayBufferToBase64(buffer), binary: true };
    if (!this.send({ type: "save_file", path, ...payload, knownHashes: this.knownHashes(path) })) return;
    this.inflight.add(path);
    this.lastSentHashes.set(path, hash);
    this.scheduleSaveHashes();
  }
  // 消えたはずのパスにまたファイルができたので、削除の記録を取り消す。
  // base には戻さない（削除がもうサーバーに届いていると「同期済みなのにサーバーにない」
  // ＝他で削除された、と誤解して消してしまう）。土台の版としてだけ覚えておく
  dropTombstone(path) {
    const tomb = this.tombstones.get(path);
    if (!tomb) return;
    this.tombstones.delete(path);
    if (!this.serverFileHashes.has(path) && tomb.length > 0) this.lastSentHashes.set(path, tomb[0]);
    this.scheduleSaveHashes();
  }
  async onLocalDelete(path) {
    if (!this.settings.sendEnabled) return;
    if (this.getFile(path)) return;
    const known = this.knownHashes(path);
    if (known.length === 0) return;
    this.forget(path);
    this.requested.delete(path);
    this.tombstones.set(path, known);
    if (this.isOnline()) this.send({ type: "delete_file", path, knownHashes: known });
    await this.saveSettings();
  }
  async onLocalFolderDelete(path) {
    if (!this.settings.sendEnabled) return;
    if (this.app.vault.getAbstractFileByPath(path)) return;
    const prefix = path + "/";
    const children = new Set([...this.serverFileHashes.keys(), ...this.lastSentHashes.keys()].filter((p) => p.startsWith(prefix)));
    for (const child of children) await this.onLocalDelete(child);
    if (this.isOnline()) {
      this.send({ type: "delete_folder", path, ifEmpty: true });
    } else {
      this.deletedFolders.add(path);
      await this.saveSettings();
    }
  }
  // 改名は「古いパスの削除の記録」＋「新しいパスは未同期」としてまず控える。
  // つながっていれば rename_file を送り、応答が来た時点で同期済みに直す。
  // こうしておけば、オフライン中でも途中で切れても、再接続時に
  // 「新しいほうを送る → 古いほうを消す」で必ずつじつまが合う
  detachForRename(oldPath) {
    if (this.getFile(oldPath)) return false;
    const known = this.knownHashes(oldPath);
    if (known.length === 0) return false;
    this.forget(oldPath);
    this.requested.delete(oldPath);
    this.inflight.delete(oldPath);
    this.renaming.delete(oldPath);
    this.tombstones.set(oldPath, known);
    return true;
  }
  async onLocalRename(oldPath, newPath) {
    if (!this.settings.sendEnabled) return;
    const known = this.knownHashes(oldPath);
    this.dropTombstone(newPath);
    if (!this.detachForRename(oldPath)) {
      const file = this.getFile(newPath);
      if (file) await this.uploadFile(file);
      return;
    }
    if (this.isOnline()) {
      this.renaming.set(newPath, oldPath);
      this.lastSentHashes.set(newPath, known[0]);
      this.send({ type: "rename_file", oldPath, newPath, knownHashes: known });
    }
    await this.saveSettings();
  }
  async onLocalFolderRename(oldPath, newPath) {
    if (!this.settings.sendEnabled) return;
    const prefix = oldPath + "/";
    const online = this.isOnline();
    const children = new Set([...this.serverFileHashes.keys(), ...this.lastSentHashes.keys()].filter((p) => p.startsWith(prefix)));
    for (const oldChild of children) {
      const newChild = newPath + "/" + oldChild.slice(prefix.length);
      this.dropTombstone(newChild);
      const known = this.knownHashes(oldChild);
      if (this.detachForRename(oldChild) && online) {
        this.renaming.set(newChild, oldChild);
        this.lastSentHashes.set(newChild, known[0]);
      }
    }
    if (online) this.send({ type: "rename_folder", oldPath, newPath });
    else if (children.size > 0) this.deletedFolders.add(oldPath);
    await this.saveSettings();
  }
  // rename が通った：古いパスの版を新しいパスの base として引き継ぐ
  async finishRename(oldPath, newPath, serverHash) {
    if (this.renaming.get(newPath) !== oldPath) {
      if (this.tombstones.delete(oldPath)) this.scheduleSaveHashes();
      return;
    }
    this.renaming.delete(newPath);
    const known = this.tombstones.get(oldPath) || [];
    this.tombstones.delete(oldPath);
    const file = this.getFile(newPath);
    if (!file) {
      this.tombstones.set(newPath, [...known, serverHash]);
      this.send({ type: "delete_file", path: newPath, knownHashes: known.concat(serverHash) });
      await this.saveSettings();
      return;
    }
    if (known.includes(serverHash)) {
      this.markSynced(newPath, serverHash);
    } else {
      if (known.length > 0) this.serverFileHashes.set(newPath, known[0]);
      await this.onServerVersion(newPath, serverHash);
    }
    await this.uploadFile(file);
  }
  // rename が通らなかった：新しいファイルとして送り、古いほうは消す
  async fallbackRename(oldPath, newPath) {
    if (this.renaming.get(newPath) !== oldPath) return;
    this.renaming.delete(newPath);
    const file = this.getFile(newPath);
    if (file) await this.uploadFile(file);
    const known = this.tombstones.get(oldPath);
    if (known) this.send({ type: "delete_file", path: oldPath, knownHashes: known });
  }
  // ---- サーバー → ローカル ----
  // サーバーに path の hash という版がある、と知らされたとき
  async onServerVersion(path, hash) {
    if (this.inflight.has(path) || this.renaming.has(path)) return;
    if ([...this.renaming.values()].includes(path)) return;
    const tomb = this.tombstones.get(path);
    if (tomb) {
      if (tomb.includes(hash)) return;
      this.tombstones.delete(path);
    }
    if (this.lastSentHashes.get(path) === hash) this.markSynced(path, hash);
    if (this.serverFileHashes.get(path) === hash) return;
    let localHash;
    const file = this.getFile(path);
    if (file) {
      localHash = md5OfBuffer(await this.app.vault.readBinary(file));
      if (localHash === hash) {
        this.markSynced(path, hash);
        return;
      }
    }
    if (this.send({ type: "get_file", path, localHash })) this.requested.add(path);
  }
  // サーバー版の中身を書き込む。ローカルに独自の編集があれば先に競合コピーへ退避する
  async applyServerContent(message, localIsKnownToServer) {
    const vault = this.app.vault;
    const path = message.path;
    const incoming = message.binary ? base64ToArrayBuffer(message.content) : new TextEncoder().encode(message.content).buffer;
    let copied = null;
    for (let attempt = 0; ; attempt++) {
      const existing = this.getFile(path);
      if (!existing) {
        await this.ensureFolder(path);
        if (message.binary) await vault.createBinary(path, incoming);
        else await vault.create(path, message.content);
        break;
      }
      const stat = statKey(existing);
      const localBuffer = await vault.readBinary(existing);
      const localHash = md5OfBuffer(localBuffer);
      if (localHash === message.hash) break;
      const unedited = localHash === this.serverFileHashes.get(path);
      if (this.settings.sendEnabled && !unedited && localHash !== copied && !localIsKnownToServer(localHash)) {
        const conflictPath = await this.saveConflictCopy(path, localBuffer);
        copied = localHash;
        new import_obsidian.Notice(`PoetSync: \u7AF6\u5408\u3092\u691C\u51FA\u3002\u30ED\u30FC\u30AB\u30EB\u7248\u3092\u300C${conflictPath}\u300D\u306B\u4FDD\u5B58\u3057\u307E\u3057\u305F`);
        console.log(`PoetSync: Conflict detected, local copy saved as ${conflictPath}`);
      }
      if (await this.replaceIfUnchanged(existing, stat, localBuffer, message, incoming)) break;
      if (attempt >= 20) throw new Error(`${path} keeps changing`);
    }
    this.markSynced(path, message.hash);
    console.log(`PoetSync: Synced ${path}`);
  }
  async replaceIfUnchanged(file, stat, before, message, incoming) {
    if (this.getFile(file.path) !== file || statKey(file) !== stat) return false;
    const beforeText = message.binary ? null : decodeText(before);
    if (beforeText === null) {
      if (message.binary) await this.app.vault.modifyBinary(file, incoming);
      else await this.app.vault.modify(file, message.content);
      return true;
    }
    let replaced = false;
    await this.app.vault.process(file, (current) => {
      replaced = current === beforeText;
      return replaced ? message.content : current;
    });
    return replaced;
  }
  async saveConflictCopy(path, content) {
    const first = makeConflictPath(path);
    let target = first;
    for (let i = 2; this.app.vault.getAbstractFileByPath(target); i++) {
      target = first.replace(/(\(競合 [^)]*)\)/, `$1-${i})`);
    }
    await this.app.vault.createBinary(target, content);
    return target;
  }
  async ensureFolder(filePath) {
    const dir = filePath.split("/").slice(0, -1).join("/");
    if (dir && !this.app.vault.getAbstractFileByPath(dir)) {
      try {
        await this.app.vault.createFolder(dir);
      } catch (err) {
        console.log(`PoetSync: createFolder ${dir}: ${err}`);
      }
    }
  }
  // サーバーで消えたファイルをローカルでも消す。未送信の編集があれば消さずに送り直す
  async applyServerDelete(path) {
    this.requested.delete(path);
    if (this.tombstones.delete(path)) this.scheduleSaveHashes();
    if (this.renaming.has(path)) return;
    const file = this.getFile(path);
    if (!file) {
      this.forget(path);
      return;
    }
    if (this.inflight.has(path)) return;
    if (this.settings.sendEnabled) {
      const stat = statKey(file);
      const localHash = md5OfBuffer(await this.app.vault.readBinary(file));
      if (localHash !== this.serverFileHashes.get(path) || statKey(file) !== stat) {
        console.log(`PoetSync: ${path} was deleted elsewhere but has local edits, keeping`);
        this.forget(path);
        await this.uploadFile(file);
        return;
      }
    }
    this.forget(path);
    await this.app.vault.delete(file);
    console.log(`PoetSync: Deleted ${path}`);
  }
  filesUnder(folderPath) {
    const prefix = folderPath + "/";
    return this.app.vault.getFiles().filter((f) => f.path.startsWith(prefix));
  }
  async applyServerRename(oldPath, newPath) {
    const file = this.getFile(oldPath);
    const base = this.serverFileHashes.get(oldPath);
    const sent = this.lastSentHashes.get(oldPath);
    if (!file || this.app.vault.getAbstractFileByPath(newPath)) {
      await this.applyServerDelete(oldPath);
      if (this.send({ type: "get_file", path: newPath })) this.requested.add(newPath);
      return;
    }
    this.forget(oldPath);
    this.requested.delete(oldPath);
    this.inflight.delete(oldPath);
    this.tombstones.delete(newPath);
    if (base) this.serverFileHashes.set(newPath, base);
    if (sent) this.lastSentHashes.set(newPath, sent);
    await this.ensureFolder(newPath);
    await this.app.vault.rename(file, newPath);
    console.log(`PoetSync: Renamed ${oldPath} -> ${newPath}`);
  }
  // 接続時の一覧を受け取り終えたあとの突き合わせ
  async reconcile() {
    const serverPaths = this.syncingPaths;
    this.syncingPaths = /* @__PURE__ */ new Set();
    this.ready = true;
    for (const file of this.app.vault.getFiles()) {
      const path = file.path;
      if (this.getFile(path) !== file) continue;
      if (this.serverFileHashes.has(path) && !serverPaths.has(path)) {
        await this.applyServerDelete(path);
        continue;
      }
      if (this.migrating && this.serverFileHashes.has(path) && !this.legacyPending.has(path)) {
        const hash = md5OfBuffer(await this.app.vault.readBinary(file));
        if (hash !== this.serverFileHashes.get(path)) this.forget(path);
      }
      await this.uploadFile(file);
    }
    if (this.settings.sendEnabled) {
      for (const [path, known] of [...this.tombstones]) {
        if (this.getFile(path)) continue;
        if (serverPaths.has(path)) this.send({ type: "delete_file", path, knownHashes: known });
        else this.tombstones.delete(path);
      }
      for (const path of [...this.deletedFolders]) {
        if (this.send({ type: "delete_folder", path, ifEmpty: true })) this.deletedFolders.delete(path);
      }
    }
    this.migrating = false;
    await this.saveSettings();
  }
  async handleMessage(message) {
    switch (message.type) {
      case "sync_start":
        this.ready = false;
        this.syncingPaths = /* @__PURE__ */ new Set();
        this.inflight.clear();
        this.requested.clear();
        this.renaming.clear();
        for (const path of [...this.tombstones.keys()]) {
          if (this.getFile(path)) this.dropTombstone(path);
        }
        break;
      case "file_added":
      case "file_changed":
        if (!this.ready) this.syncingPaths.add(message.path);
        await this.onServerVersion(message.path, message.hash);
        break;
      case "sync_end":
        await this.reconcile();
        break;
      case "file_content": {
        if (!this.requested.delete(message.path)) break;
        const tomb = this.tombstones.get(message.path);
        if (tomb) {
          if (tomb.includes(message.hash)) break;
          this.tombstones.delete(message.path);
        }
        const lastSent = this.lastSentHashes.get(message.path);
        await this.applyServerContent(message, (localHash) => !!message.localKnown && localHash === message.localHash && localHash === lastSent);
        break;
      }
      case "file_missing":
        this.requested.delete(message.path);
        break;
      case "file_saved": {
        this.inflight.delete(message.path);
        const file = this.getFile(message.path);
        if (!file) {
          await this.onServerVersion(message.path, message.hash);
          break;
        }
        this.markSynced(message.path, message.hash);
        await this.uploadFile(file);
        break;
      }
      case "save_conflict": {
        this.inflight.delete(message.path);
        if (this.lastSentHashes.get(message.path) === message.sentHash) this.lastSentHashes.delete(message.path);
        const file = this.getFile(message.path);
        if (!file) break;
        await this.applyServerContent(message, () => false);
        break;
      }
      case "delete_done":
        if (this.tombstones.delete(message.path)) this.scheduleSaveHashes();
        break;
      case "file_deleted":
        await this.applyServerDelete(message.path);
        break;
      case "folder_deleted": {
        for (const file of this.filesUnder(message.path)) await this.applyServerDelete(file.path);
        const folder = this.app.vault.getAbstractFileByPath(message.path);
        if (folder instanceof import_obsidian.TFolder && this.filesUnder(message.path).length === 0) {
          await this.app.vault.delete(folder, true);
          console.log(`PoetSync: Deleted folder ${message.path}`);
        }
        break;
      }
      case "file_renamed":
        await this.applyServerRename(message.oldPath, message.newPath);
        break;
      case "folder_renamed": {
        const folder = this.app.vault.getAbstractFileByPath(message.oldPath);
        if (!(folder instanceof import_obsidian.TFolder)) break;
        const prefix = message.oldPath + "/";
        for (const file of this.filesUnder(message.oldPath)) {
          await this.applyServerRename(file.path, message.newPath + "/" + file.path.slice(prefix.length));
        }
        if (this.app.vault.getAbstractFileByPath(message.oldPath) && this.filesUnder(message.oldPath).length === 0) {
          await this.app.vault.delete(folder, true);
        }
        break;
      }
      case "rename_done":
        await this.finishRename(message.oldPath, message.newPath, message.hash);
        break;
      case "folder_rename_done": {
        const oldPrefix = message.oldPath + "/";
        const newPrefix = message.newPath + "/";
        for (const [newPath, oldPath] of [...this.renaming]) {
          if (!newPath.startsWith(newPrefix) || !oldPath.startsWith(oldPrefix)) continue;
          const hash = message.files[newPath];
          if (hash) await this.finishRename(oldPath, newPath, hash);
          else await this.fallbackRename(oldPath, newPath);
        }
        for (const newPath of Object.keys(message.files)) {
          if (!this.getFile(newPath)) await this.onServerVersion(newPath, message.files[newPath]);
        }
        await this.saveSettings();
        break;
      }
      case "rename_rejected":
        if (message.folder) {
          for (const [newPath, oldPath] of [...this.renaming]) {
            if (oldPath.startsWith(message.oldPath + "/") && newPath.startsWith(message.newPath + "/")) {
              await this.fallbackRename(oldPath, newPath);
            }
          }
          this.send({ type: "delete_folder", path: message.oldPath, ifEmpty: true });
        } else {
          await this.fallbackRename(message.oldPath, message.newPath);
        }
        break;
      case "request_failed":
        console.error("PoetSync: Server failed", message.request, message.path || message.oldPath);
        if (message.path) {
          this.inflight.delete(message.path);
          this.requested.delete(message.path);
        }
        break;
    }
  }
  // ---- 接続 ----
  buildServerUrl() {
    const token = this.settings.authToken.trim();
    if (!token) return this.settings.serverUrl;
    const sep = this.settings.serverUrl.includes("?") ? "&" : "?";
    return `${this.settings.serverUrl}${sep}token=${encodeURIComponent(token)}`;
  }
  forceReconnect() {
    new import_obsidian.Notice("PoetSync: \u518D\u63A5\u7D9A\u4E2D...");
    this.closeSocket();
    this.connect();
  }
  // 今の接続を捨てる。閉じた接続から遅れて届くイベントでは何も起きないようにする
  closeSocket() {
    if (this.reconnectTimer) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    const ws = this.ws;
    this.ws = null;
    this.ready = false;
    this.isConnecting = false;
    if (ws) ws.close();
  }
  connect() {
    if (this.isConnecting || this.unloaded) return;
    this.isConnecting = true;
    this.ready = false;
    try {
      const ws = new WebSocket(this.buildServerUrl());
      this.ws = ws;
      ws.onopen = () => {
        if (this.ws !== ws) return;
        this.isConnecting = false;
        new import_obsidian.Notice("PoetSync: \u30B5\u30FC\u30D0\u30FC\u306B\u63A5\u7D9A\u3057\u307E\u3057\u305F \u2705");
        console.log("PoetSync: Connected");
      };
      ws.onmessage = (event) => {
        this.enqueue(async () => {
          if (this.ws !== ws) return;
          await this.handleMessage(JSON.parse(event.data));
        });
      };
      ws.onclose = () => {
        if (this.ws !== ws) return;
        this.isConnecting = false;
        this.ready = false;
        console.log("PoetSync: Disconnected, reconnecting in 5s...");
        this.reconnectTimer = window.setTimeout(() => this.connect(), 5e3);
      };
      ws.onerror = (err) => {
        if (this.ws !== ws) return;
        this.isConnecting = false;
        console.error("PoetSync: WebSocket error", err);
      };
    } catch (err) {
      this.isConnecting = false;
      console.error("PoetSync: Connection failed", err);
    }
  }
  // ---- 記録の保存 ----
  scheduleSaveHashes() {
    if (this.hashSaveTimer) window.clearTimeout(this.hashSaveTimer);
    this.hashSaveTimer = window.setTimeout(() => this.saveSettings(), 3e3);
  }
  onunload() {
    this.unloaded = true;
    if (this.hashSaveTimer) window.clearTimeout(this.hashSaveTimer);
    this.closeSocket();
    console.log("PoetSync plugin unloaded");
  }
  async loadSettings() {
    const data = await this.loadData();
    this.settings = {
      serverUrl: data?.serverUrl ?? DEFAULT_SETTINGS.serverUrl,
      enabled: data?.enabled ?? DEFAULT_SETTINGS.enabled,
      sendEnabled: data?.sendEnabled ?? DEFAULT_SETTINGS.sendEnabled,
      authToken: data?.authToken ?? DEFAULT_SETTINGS.authToken
    };
    this.serverFileHashes = new Map(Object.entries(data?.serverFileHashes ?? {}));
    this.lastSentHashes = new Map(Object.entries(data?.lastSentHashes ?? {}));
    this.syncedStats = new Map(Object.entries(data?.syncedStats ?? {}));
    this.tombstones = new Map(Object.entries(data?.tombstones ?? {}));
    this.deletedFolders = new Set(data?.deletedFolders ?? []);
    this.legacyPending = new Set(data?.pendingPaths ?? []);
    this.migrating = this.serverFileHashes.size > 0 && !data?.syncedStats;
    console.log(`PoetSync: Loaded ${this.serverFileHashes.size} cached hashes`);
  }
  async saveSettings() {
    await this.saveData({
      ...this.settings,
      serverFileHashes: Object.fromEntries(this.serverFileHashes),
      lastSentHashes: Object.fromEntries(this.lastSentHashes),
      // 引き継ぎの突き合わせが終わるまでは書かない（途中で閉じても次回やり直せる）
      ...this.migrating ? { pendingPaths: [...this.legacyPending] } : { syncedStats: Object.fromEntries(this.syncedStats) },
      tombstones: Object.fromEntries(this.tombstones),
      deletedFolders: [...this.deletedFolders]
    });
  }
};
var PoetSyncSettingTab = class extends import_obsidian.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl("h2", { text: "PoetSync \u8A2D\u5B9A" });
    new import_obsidian.Setting(containerEl).setName("\u30B5\u30FC\u30D0\u30FCURL").setDesc("PoetSync\u30B5\u30FC\u30D0\u30FC\u306EWebSocket URL").addText((text) => text.setPlaceholder("ws://localhost:27124").setValue(this.plugin.settings.serverUrl).onChange(async (value) => {
      this.plugin.settings.serverUrl = value;
      await this.plugin.saveSettings();
    }));
    new import_obsidian.Setting(containerEl).setName("\u8A8D\u8A3C\u30C8\u30FC\u30AF\u30F3").setDesc("\u30B5\u30FC\u30D0\u30FC\u5074\u3067 POETSYNC_TOKEN \u3092\u8A2D\u5B9A\u3057\u305F\u5834\u5408\u306E\u307F\u5165\u529B\uFF08\u7A7A\u6B04\u306A\u3089\u8A8D\u8A3C\u306A\u3057\uFF09").addText((text) => text.setPlaceholder("\uFF08\u672A\u8A2D\u5B9A\uFF09").setValue(this.plugin.settings.authToken).onChange(async (value) => {
      this.plugin.settings.authToken = value;
      await this.plugin.saveSettings();
    }));
    new import_obsidian.Setting(containerEl).setName("\u540C\u671F\u3092\u6709\u52B9\u5316").setDesc("\u30B5\u30FC\u30D0\u30FC\u3078\u306E\u63A5\u7D9A\u3092\u6709\u52B9\u306B\u3059\u308B").addToggle((toggle) => toggle.setValue(this.plugin.settings.enabled).onChange(async (value) => {
      this.plugin.settings.enabled = value;
      await this.plugin.saveSettings();
    }));
    new import_obsidian.Setting(containerEl).setName("\u9001\u4FE1\u3092\u6709\u52B9\u5316").setDesc("\u3053\u306E\u30C7\u30D0\u30A4\u30B9\u306E\u5909\u66F4\u3092\u30B5\u30FC\u30D0\u30FC\u306B\u9001\u4FE1\u3059\u308B\uFF08Ubuntu\u306F\u30AA\u30D5\u3067OK\uFF09").addToggle((toggle) => toggle.setValue(this.plugin.settings.sendEnabled).onChange(async (value) => {
      this.plugin.settings.sendEnabled = value;
      await this.plugin.saveSettings();
    }));
    new import_obsidian.Setting(containerEl).setName("\u518D\u63A5\u7D9A").setDesc("WebSocket\u63A5\u7D9A\u3092\u5207\u308A\u76F4\u3057\u3066\u518D\u63A5\u7D9A\u3059\u308B\uFF08\u540C\u671F\u304C\u6B62\u307E\u3063\u305F\u3068\u304D\u306B\u4F7F\u3046\uFF09").addButton((button) => button.setButtonText("\u518D\u63A5\u7D9A").setCta().onClick(() => {
      this.plugin.forceReconnect();
    }));
    new import_obsidian.Setting(containerEl).setName("\u30AD\u30E3\u30C3\u30B7\u30E5\u3092\u30AF\u30EA\u30A2").setDesc("\u30CF\u30C3\u30B7\u30E5\u30AD\u30E3\u30C3\u30B7\u30E5\u3092\u30EA\u30BB\u30C3\u30C8\u3057\u3066\u5168\u30D5\u30A1\u30A4\u30EB\u3092\u518D\u540C\u671F\u3059\u308B\uFF08\u30B5\u30FC\u30D0\u30FC\u3068\u5185\u5BB9\u304C\u9055\u3046\u30CE\u30FC\u30C8\u306F\u7AF6\u5408\u30B3\u30D4\u30FC\u3068\u3057\u3066\u6B8B\u308B\uFF09").addButton((button) => button.setButtonText("\u30AF\u30EA\u30A2").onClick(async () => {
      this.plugin.serverFileHashes.clear();
      this.plugin.lastSentHashes.clear();
      this.plugin.syncedStats.clear();
      await this.plugin.saveSettings();
      if (this.plugin.ws) this.plugin.ws.close();
      new import_obsidian.Notice("PoetSync: \u30AD\u30E3\u30C3\u30B7\u30E5\u3092\u30AF\u30EA\u30A2\u3057\u307E\u3057\u305F\u30025\u79D2\u5F8C\u306B\u518D\u63A5\u7D9A\u3057\u3066\u5168\u30D5\u30A1\u30A4\u30EB\u3092\u518D\u540C\u671F\u3057\u307E\u3059\u3002");
    }));
  }
};
