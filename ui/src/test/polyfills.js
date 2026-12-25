const { TextDecoder, TextEncoder } = require("util");

// jsdom does not expose these, but react-router needs them at import time.
Object.assign(global, { TextDecoder, TextEncoder });
