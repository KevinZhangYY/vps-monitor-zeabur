import express from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import crypto from 'crypto';

const router = express.Router();

const createServerSchema = z.object({
  name: z.string().min(1),
  host: z.string().optional(),
  tags: z.string().optional(),
});

const ONLINE_WINDOW_MS = 20_000;

function hashToken(token: string) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

router.get('/', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.userId;

    const rows = await prisma.$queryRaw<
      Array<{
        id: string;
        name: string;
        host: string | null;
        tags: string | null;
        last_seen_at: Date | null;
        created_at: Date;
        ts: Date | null;
        metrics: any | null;
      }>
    >`
      select
        v.id,
        v.name,
        v.host,
        v.tags,
        v.last_seen_at,
        v.created_at,
        mp.ts,
        mp.metrics
      from public.vps v
      left join lateral (
        select ts, metrics
        from public.metric_points mp
        where mp.vps_id = v.id
        order by mp.ts desc
        limit 1
      ) mp on true
      where v.user_id = ${userId}::uuid
      order by v.created_at desc;
    `;

    const now = Date.now();
    const servers = rows.map((row) => {
      const lastSeenMs = row.last_seen_at ? new Date(row.last_seen_at).getTime() : 0;
      const status = lastSeenMs && now - lastSeenMs <= ONLINE_WINDOW_MS ? 'online' : 'offline';

      const metric = row.metrics
        ? {
            ...row.metrics,
            timestamp: row.ts ? new Date(row.ts).toISOString() : new Date().toISOString(),
          }
        : null;

      return {
        id: row.id,
        name: row.name,
        host: row.host,
        tags: row.tags,
        status,
        metrics: metric ? [metric] : [],
      };
    });

    res.json(servers);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.userId;
    const { name, host, tags } = createServerSchema.parse(req.body);

    const vps = await prisma.vps.create({
      data: {
        userId,
        name,
        host: host ?? null,
        tags: tags ?? null,
      },
    });

    res.json({ id: vps.id, name: vps.name, host: vps.host, tags: vps.tags });
  } catch (error) {
    res.status(400).json({ error: 'Invalid input' });
  }
});

router.delete('/:id', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.userId;
    const { id } = req.params;

    const owned = await prisma.vps.findFirst({ where: { id, userId } });
    if (!owned) return res.status(404).json({ error: 'Server not found' });

    await prisma.metricPoint.deleteMany({ where: { vpsId: id } });
    await prisma.installToken.deleteMany({ where: { vpsId: id } });
    await prisma.vps.delete({ where: { id } });

    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: 'Could not delete server' });
  }
});

router.get('/:id/install-command', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.userId;
    const { id } = req.params;

    const vps = await prisma.vps.findFirst({ where: { id, userId } });
    if (!vps) return res.status(404).json({ error: 'Server not found' });

    await prisma.installToken.updateMany({
      where: { vpsId: id, revoked: false },
      data: { revoked: true },
    });

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashToken(rawToken);

    await prisma.installToken.create({
      data: {
        vpsId: id,
        tokenHash,
        revoked: false,
      },
    });

    const apiUrl = process.env.API_URL || `${req.protocol}://${req.get('host')}`;
    const command = `curl -sL ${apiUrl}/api/agent/install.sh | bash -s ${rawToken} ${apiUrl}`;

    res.json({ command });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;

