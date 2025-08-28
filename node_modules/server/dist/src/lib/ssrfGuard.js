"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ensurePublicHostname = ensurePublicHostname;
const promises_1 = __importDefault(require("dns/promises"));
const ipaddr_js_1 = __importDefault(require("ipaddr.js"));
function isPrivate(ip) {
    try {
        const parsed = ipaddr_js_1.default.parse(ip);
        if (parsed.kind() === 'ipv6') {
            return parsed.range() === 'loopback' || parsed.range() === 'uniqueLocal' || parsed.range() === 'linkLocal';
        }
        if (parsed.kind() === 'ipv4') {
            return (parsed.range() === 'private' ||
                parsed.range() === 'loopback' ||
                parsed.range() === 'linkLocal');
        }
    }
    catch {
        return false;
    }
    return false;
}
async function ensurePublicHostname(hostname) {
    const addrs = await promises_1.default.lookup(hostname, { all: true }).catch(() => {
        throw { status: 400, message: 'Hostname could not be resolved' };
    });
    for (const a of addrs) {
        if (isPrivate(a.address)) {
            throw { status: 400, message: 'URL resolves to a private or loopback IP (blocked)' };
        }
    }
    return true;
}
