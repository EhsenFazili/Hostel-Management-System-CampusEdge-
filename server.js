const express = require('express');
const app = express();

// Keep the Vercel entrypoint recognizable as an Express application while
// delegating all routes and middleware to the existing CampusEDGE server.
app.use(require('./code/backend/server'));

module.exports = app;
