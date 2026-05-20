import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  const now = new Date();

  const memberships = await prisma.projectMember.findMany({
    where: { userId: req.userId },
    select: { projectId: true },
  });
  const projectIds = memberships.map((m) => m.projectId);

  if (projectIds.length === 0) {
    return res.json({
      stats: {
        totalTasks: 0,
        todo: 0,
        inProgress: 0,
        done: 0,
        overdue: 0,
        assignedToMe: 0,
        projectCount: 0,
      },
      recentTasks: [],
      overdueTasks: [],
    });
  }

  const [allTasks, assignedToMe, recentTasks, overdueTasks] = await Promise.all([
    prisma.task.groupBy({
      by: ['status'],
      where: { projectId: { in: projectIds } },
      _count: { status: true },
    }),
    prisma.task.count({
      where: {
        projectId: { in: projectIds },
        assigneeId: req.userId,
        status: { not: 'DONE' },
      },
    }),
    prisma.task.findMany({
      where: { projectId: { in: projectIds } },
      include: {
        project: { select: { id: true, name: true } },
        assignee: { select: { id: true, name: true } },
      },
      orderBy: { updatedAt: 'desc' },
      take: 8,
    }),
    prisma.task.findMany({
      where: {
        projectId: { in: projectIds },
        status: { not: 'DONE' },
        dueDate: { lt: now },
      },
      include: {
        project: { select: { id: true, name: true } },
        assignee: { select: { id: true, name: true } },
      },
      orderBy: { dueDate: 'asc' },
      take: 10,
    }),
  ]);

  const statusMap = { TODO: 0, IN_PROGRESS: 0, DONE: 0 };
  allTasks.forEach((g) => {
    statusMap[g.status] = g._count.status;
  });

  const totalTasks = statusMap.TODO + statusMap.IN_PROGRESS + statusMap.DONE;

  res.json({
    stats: {
      totalTasks,
      todo: statusMap.TODO,
      inProgress: statusMap.IN_PROGRESS,
      done: statusMap.DONE,
      overdue: overdueTasks.length,
      assignedToMe,
      projectCount: projectIds.length,
    },
    recentTasks,
    overdueTasks,
  });
});

export default router;
