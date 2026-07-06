// test change
const express = require('express');
const app = express();
app.get('/health', (req, res) => res.status(200).send('OK'));
app.get('/', (req, res) => res.send('Hello from AI Self-Healing DevOps Project'));
app.listen(3000, () => console.log('running on 3000'));