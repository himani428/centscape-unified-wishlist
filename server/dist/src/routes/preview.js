"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const fetchPreview_1 = require("../lib/fetchPreview");
const ratelimiter_1 = require("../lib/ratelimiter");
const router = express_1.default.Router();
router.use((0, ratelimiter_1.rateLimiter)({ max: 10, windowMs: 60000 })); // 10 req/min per IP
router.post('/', async (req, res, next) => {
    const { url, raw_html } = req.body ?? {};
    if (!url || typeof url !== 'string') {
        return res.status(400).json({ error: 'Invalid request: url (string) required' });
    }
    try {
        const result = await (0, fetchPreview_1.fetchPreview)(url, raw_html);
        // result: { title, image, price, currency, siteName, sourceUrl }
        res.json(result);
    }
    catch (err) {
        if (err && err.status)
            return res.status(err.status).json({ error: err.message });
        next(err);
    }
});
exports.default = router;
