import express from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma';
import { io } from '../index';
import crypto from 'crypto';

const router = express.Router();

const metricSchema = z.object({
  cpuUsage: z.number(),
  ramUsage: z.number(),
  ramTotal: z.number(),
  diskUsage: z.number(),
  diskTotal: z.number(),
  netIn: z.number(),
  netOut: z.number(),
});

router.post('/', async (req, res) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.sendStatus(401);

  try {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const installToken = await prisma.installToken.findFirst({
      where: { tokenHash, revoked: false },
    });
    if (!installToken) return res.sendStatus(403);

    const metrics = metricSchema.parse(req.body);

    const savedPoint = await prisma.metricPoint.create({
      data: {
        vpsId: installToken.vpsId,
        ts: new Date(),
        metrics,
      },
    });

    await prisma.vps.update({
      where: { id: installToken.vpsId },
      data: {
        lastSeenAt: new Date(),
      },
    });

    const payload = {
      serverId: installToken.vpsId,
      ...metrics,
      status: 'online',
      timestamp: savedPoint.ts,
    };

    io.emit(`server-update:${installToken.vpsId}`, payload);
    io.emit('dashboard-update', payload);

    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(400).json({ error: 'Invalid data' });
  }
});

export default router;
