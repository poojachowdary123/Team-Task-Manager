import { Router } from 'express';
import { body, param } from 'express-validator';
import prisma from '../lib/prisma.js';
import { authenticate, requireProjectMember, requireProjectRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router({ mergeParams: true });
router.use(authenticate);

const taskInclude = {
  assignee: { select: { id: true, name: true, email: true } },
  createdBy: { select: { id: true, name: true, email: true } },
};

router.get(
  '/',
  [param('projectId').notEmpty()],
  validate,
  requireProjectMember,
  async (req, res) => {
    const tasks = await prisma.task.findMany({
      where: { projectId: req.params.projectId },
      include: taskInclude,
      orderBy: [{ status: 'asc' }, { dueDate: 'asc' }, { createdAt: 'desc' }],
    });
    res.json({ tasks });
  }
);

router.post(
  '/',
  [
    param('projectId').notEmpty(),
    body('title').trim().notEmpty().isLength({ max: 200 }),
    body('description').optional().trim().isLength({ max: 1000 }),
    body('status').optional().isIn(['TODO', 'IN_PROGRESS', 'DONE']),
    body('dueDate').optional().isISO8601(),
    body('assigneeId').optional().isString(),
  ],
  validate,
  requireProjectMember,
  async (req, res) => {
    const { title, description, status, dueDate, assigneeId } = req.body;

    if (assigneeId) {
      const assigneeMember = await prisma.projectMember.findUnique({
        where: {
          projectId_userId: { projectId: req.params.projectId, userId: assigneeId },
        },
      });
      if (!assigneeMember) {
        return res.status(400).json({ error: 'Assignee must be a project member' });
      }
    }

    const task = await prisma.task.create({
      data: {
        title,
        description: description || null,
        status: status || 'TODO',
        dueDate: dueDate ? new Date(dueDate) : null,
        projectId: req.params.projectId,
        assigneeId: assigneeId || null,
        createdById: req.userId,
      },
      include: taskInclude,
    });
    res.status(201).json({ task });
  }
);

router.get(
  '/:taskId',
  [param('projectId').notEmpty(), param('taskId').notEmpty()],
  validate,
  requireProjectMember,
  async (req, res) => {
    const task = await prisma.task.findFirst({
      where: { id: req.params.taskId, projectId: req.params.projectId },
      include: taskInclude,
    });
    if (!task) return res.status(404).json({ error: 'Task not found' });
    res.json({ task });
  }
);

router.patch(
  '/:taskId',
  [
    param('projectId').notEmpty(),
    param('taskId').notEmpty(),
    body('title').optional().trim().notEmpty().isLength({ max: 200 }),
    body('description').optional().trim().isLength({ max: 1000 }),
    body('status').optional().isIn(['TODO', 'IN_PROGRESS', 'DONE']),
    body('dueDate').optional({ nullable: true }).isISO8601(),
    body('assigneeId').optional({ nullable: true }).isString(),
  ],
  validate,
  requireProjectMember,
  async (req, res) => {
    const task = await prisma.task.findFirst({
      where: { id: req.params.taskId, projectId: req.params.projectId },
    });
    if (!task) return res.status(404).json({ error: 'Task not found' });

    const isAdmin = req.projectRole === 'ADMIN';
    const isAssignee = task.assigneeId === req.userId;
    const isCreator = task.createdById === req.userId;

    if (!isAdmin && !isAssignee && !isCreator) {
      return res.status(403).json({ error: 'You can only edit tasks you created or are assigned to' });
    }

    const { title, description, status, dueDate, assigneeId } = req.body;

    if (assigneeId !== undefined && assigneeId !== null) {
      const assigneeMember = await prisma.projectMember.findUnique({
        where: {
          projectId_userId: { projectId: req.params.projectId, userId: assigneeId },
        },
      });
      if (!assigneeMember) {
        return res.status(400).json({ error: 'Assignee must be a project member' });
      }
    }

    const data = {};
    if (title !== undefined) data.title = title;
    if (description !== undefined) data.description = description || null;
    if (status !== undefined) data.status = status;
    if (dueDate !== undefined) data.dueDate = dueDate ? new Date(dueDate) : null;
    if (assigneeId !== undefined) data.assigneeId = assigneeId;

    const updated = await prisma.task.update({
      where: { id: req.params.taskId },
      data,
      include: taskInclude,
    });
    res.json({ task: updated });
  }
);

router.delete(
  '/:taskId',
  [param('projectId').notEmpty(), param('taskId').notEmpty()],
  validate,
  requireProjectRole('ADMIN'),
  async (req, res) => {
    const task = await prisma.task.findFirst({
      where: { id: req.params.taskId, projectId: req.params.projectId },
    });
    if (!task) return res.status(404).json({ error: 'Task not found' });

    await prisma.task.delete({ where: { id: req.params.taskId } });
    res.json({ message: 'Task deleted' });
  }
);

export default router;
