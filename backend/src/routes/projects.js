import { Router } from 'express';
import { body, param } from 'express-validator';
import prisma from '../lib/prisma.js';
import { authenticate, requireProjectMember, requireProjectRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  const memberships = await prisma.projectMember.findMany({
    where: { userId: req.userId },
    include: {
      project: {
        include: {
          owner: { select: { id: true, name: true, email: true } },
          _count: { select: { tasks: true, members: true } },
        },
      },
    },
    orderBy: { joinedAt: 'desc' },
  });

  res.json({
    projects: memberships.map((m) => ({
      ...m.project,
      role: m.role,
      taskCount: m.project._count.tasks,
      memberCount: m.project._count.members,
    })),
  });
});

router.post(
  '/',
  [
    body('name').trim().notEmpty().isLength({ max: 120 }),
    body('description').optional().trim().isLength({ max: 500 }),
  ],
  validate,
  async (req, res) => {
    const { name, description } = req.body;

    const project = await prisma.$transaction(async (tx) => {
      const created = await tx.project.create({
        data: {
          name,
          description: description || null,
          ownerId: req.userId,
        },
      });
      await tx.projectMember.create({
        data: {
          projectId: created.id,
          userId: req.userId,
          role: 'ADMIN',
        },
      });
      return created;
    });

    const full = await prisma.project.findUnique({
      where: { id: project.id },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        members: {
          include: { user: { select: { id: true, name: true, email: true } } },
        },
      },
    });

    res.status(201).json({ project: { ...full, role: 'ADMIN' } });
  }
);

router.get(
  '/:projectId',
  [param('projectId').notEmpty()],
  validate,
  requireProjectMember,
  async (req, res) => {
    const project = await prisma.project.findUnique({
      where: { id: req.params.projectId },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        members: {
          include: { user: { select: { id: true, name: true, email: true } } },
        },
        _count: { select: { tasks: true } },
      },
    });
    res.json({ project: { ...project, role: req.projectRole } });
  }
);

router.patch(
  '/:projectId',
  [
    param('projectId').notEmpty(),
    body('name').optional().trim().notEmpty().isLength({ max: 120 }),
    body('description').optional().trim().isLength({ max: 500 }),
  ],
  validate,
  requireProjectRole('ADMIN'),
  async (req, res) => {
    const { name, description } = req.body;
    const data = {};
    if (name !== undefined) data.name = name;
    if (description !== undefined) data.description = description || null;

    const project = await prisma.project.update({
      where: { id: req.params.projectId },
      data,
      include: {
        owner: { select: { id: true, name: true, email: true } },
        members: {
          include: { user: { select: { id: true, name: true, email: true } } },
        },
      },
    });
    res.json({ project: { ...project, role: req.projectRole } });
  }
);

router.delete(
  '/:projectId',
  [param('projectId').notEmpty()],
  validate,
  requireProjectRole('ADMIN'),
  async (req, res) => {
    await prisma.project.delete({ where: { id: req.params.projectId } });
    res.json({ message: 'Project deleted' });
  }
);

router.post(
  '/:projectId/members',
  [
    param('projectId').notEmpty(),
    body('email').isEmail().normalizeEmail(),
    body('role').optional().isIn(['ADMIN', 'MEMBER']),
  ],
  validate,
  requireProjectRole('ADMIN'),
  async (req, res) => {
    const { email, role = 'MEMBER' } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(404).json({ error: 'User not found. They must sign up first.' });
    }

    const existing = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: { projectId: req.params.projectId, userId: user.id },
      },
    });
    if (existing) {
      return res.status(409).json({ error: 'User is already a project member' });
    }

    const member = await prisma.projectMember.create({
      data: {
        projectId: req.params.projectId,
        userId: user.id,
        role,
      },
      include: { user: { select: { id: true, name: true, email: true } } },
    });
    res.status(201).json({ member });
  }
);

router.patch(
  '/:projectId/members/:userId',
  [
    param('projectId').notEmpty(),
    param('userId').notEmpty(),
    body('role').isIn(['ADMIN', 'MEMBER']),
  ],
  validate,
  requireProjectRole('ADMIN'),
  async (req, res) => {
    const { role } = req.body;
    const { projectId, userId } = req.params;

    if (userId === req.userId && role !== 'ADMIN') {
      return res.status(400).json({ error: 'You cannot demote yourself' });
    }

    const member = await prisma.projectMember.update({
      where: { projectId_userId: { projectId, userId } },
      data: { role },
      include: { user: { select: { id: true, name: true, email: true } } },
    });
    res.json({ member });
  }
);

router.delete(
  '/:projectId/members/:userId',
  [param('projectId').notEmpty(), param('userId').notEmpty()],
  validate,
  requireProjectRole('ADMIN'),
  async (req, res) => {
    const { projectId, userId } = req.params;

    if (userId === req.userId) {
      return res.status(400).json({ error: 'Use another admin to remove yourself' });
    }

    await prisma.projectMember.delete({
      where: { projectId_userId: { projectId, userId } },
    });
    res.json({ message: 'Member removed' });
  }
);

export default router;
