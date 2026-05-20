import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma.js';

export function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const token = header.slice(7);
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = payload.userId;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export async function getProjectMembership(projectId, userId) {
  return prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId } },
    include: { project: true },
  });
}

export function requireProjectRole(...roles) {
  return async (req, res, next) => {
    const membership = await getProjectMembership(req.params.projectId, req.userId);
    if (!membership) {
      return res.status(403).json({ error: 'You are not a member of this project' });
    }
    if (!roles.includes(membership.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    req.membership = membership;
    req.projectRole = membership.role;
    next();
  };
}

export async function requireProjectMember(req, res, next) {
  const membership = await getProjectMembership(req.params.projectId, req.userId);
  if (!membership) {
    return res.status(403).json({ error: 'You are not a member of this project' });
  }
  req.membership = membership;
  req.projectRole = membership.role;
  next();
}
