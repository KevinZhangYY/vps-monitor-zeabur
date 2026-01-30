import express from 'express';
import path from 'path';
import fs from 'fs';

const router = express.Router();

// Serve the install script
router.get('/install.sh', (req, res) => {
  const filePath = path.join(__dirname, '../templates/install.sh');
  fs.readFile(filePath, 'utf8', (err, data) => {
    if (err) return res.status(500).send('Error reading install script');
    res.setHeader('Content-Type', 'text/x-shellscript');
    res.send(data);
  });
});

// Serve the agent script
router.get('/script', (req, res) => {
  const filePath = path.join(__dirname, '../templates/agent.js');
  fs.readFile(filePath, 'utf8', (err, data) => {
    if (err) return res.status(500).send('Error reading agent script');
    res.setHeader('Content-Type', 'application/javascript');
    res.send(data);
  });
});

export default router;
