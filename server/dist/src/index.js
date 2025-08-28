"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const preview_1 = __importDefault(require("./routes/preview"));
const body_parser_1 = __importDefault(require("body-parser"));
const app = (0, express_1.default)();
app.use(body_parser_1.default.json({ limit: '1mb' }));
// Health
app.get('/health', (_req, res) => res.json({ ok: true }));
app.use('/preview', preview_1.default);
// global error handler
app.use((err, _req, res, _next) => {
    console.error(err);
    if (err.status)
        return res.status(err.status).json({ error: err.message });
    res.status(500).json({ error: 'Internal server error' });
});
const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`Server listening on ${port}`));
exports.default = app;
