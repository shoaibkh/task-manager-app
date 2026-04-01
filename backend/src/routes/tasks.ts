import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authRequired } from '../middleware/auth';
import { sendSlackNotification } from '../utils/slack';

const router = Router();

const taskSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().min(1, 'Description is required'),
  status: z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED']).optional(),
  dueDate: z.string().datetime('Due date must be a valid ISO date/time'),
});

const taskUpdateSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().min(1).optional(),
  status: z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED']).optional(),
  dueDate: z.string().datetime().optional(),
});

function formatStatus(status: string) {
  switch (status) {
    case 'PENDING':
      return 'Pending';
    case 'IN_PROGRESS':
      return 'In Progress';
    case 'COMPLETED':
      return 'Completed';
    default:
      return status;
  }
}

router.use(authRequired);

router.get('/', async (req, res) => {
  const tasks = await prisma.task.findMany({
    where: { userId: req.user!.id },
    orderBy: { createdAt: 'desc' },
  });

  return res.json({
    tasks: tasks.map((task: typeof tasks[number]) => ({
      ...task,
      statusLabel: formatStatus(task.status),
    })),
  });
});

router.post('/', async (req, res) => {
  const parsed = taskSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid input' });
  }

  const data = parsed.data;
  const task = await prisma.task.create({
    data: {
      title: data.title,
      description: data.description,
      status: data.status ?? 'PENDING',
      dueDate: new Date(data.dueDate),
      userId: req.user!.id,
    },
    include: {
      user: { select: { name: true, email: true } },
    },
  });

  void sendSlackNotification({
    title: task.title,
    status: formatStatus(task.status),
    dueDate: task.dueDate.toISOString().slice(0, 10),
    createdBy: task.user.name || task.user.email,
  });

  return res.status(201).json({
    task: {
      ...task,
      statusLabel: formatStatus(task.status),
    },
  });
});

router.patch('/:id', async (req, res) => {
  const parsed = taskUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid input' });
  }

  const task = await prisma.task.findFirst({
    where: { id: req.params.id, userId: req.user!.id },
  });

  if (!task) {
    return res.status(404).json({ message: 'Task not found' });
  }

  const updated = await prisma.task.update({
    where: { id: task.id },
    data: {
      ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
      ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
      ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
      ...(parsed.data.dueDate !== undefined ? { dueDate: new Date(parsed.data.dueDate) } : {}),
    },
  });

  return res.json({
    task: {
      ...updated,
      statusLabel: formatStatus(updated.status),
    },
  });
});

router.delete('/:id', async (req, res) => {
  const task = await prisma.task.findFirst({
    where: { id: req.params.id, userId: req.user!.id },
  });

  if (!task) {
    return res.status(404).json({ message: 'Task not found' });
  }

  await prisma.task.delete({ where: { id: task.id } });
  return res.json({ message: 'Task deleted successfully' });
});

export default router;
