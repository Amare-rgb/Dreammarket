process.env.JWT_SECRET =
  'test-secret-key-that-is-long-enough-32chars!!';

const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');

const mockPrisma = {
  savedProject: {
    findMany: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    deleteMany: jest.fn(),
  },
};

jest.mock('../lib/prisma', () => mockPrisma);

const projectsRouter = require('../routes/projects.routes');

const app = express();
app.use(express.json());
app.use('/api/projects', projectsRouter);

const SECRET = process.env.JWT_SECRET;
const tokenFor = (userId = 'user-1') =>
  'Bearer ' +
  jwt.sign({ userId, email: 'user@example.com', role: 'USER' }, SECRET, {
    expiresIn: '1h',
  });

const sampleProject = {
  id: 'proj-1',
  userId: 'user-1',
  type: 'code',
  name: 'Portfolio site',
  content: 'console.log("hi")',
  fileUrl: null,
  language: 'javascript',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('auth', () => {
  it('rejects requests without a token', async () => {
    const res = await request(app).get('/api/projects');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('rejects requests with an invalid token', async () => {
    const res = await request(app)
      .get('/api/projects')
      .set('Authorization', 'Bearer not-a-real-token');
    expect(res.status).toBe(401);
  });
});

describe('GET /api/projects', () => {
  it('lists only the current user\'s projects', async () => {
    mockPrisma.savedProject.findMany.mockResolvedValue([sampleProject]);
    const res = await request(app)
      .get('/api/projects')
      .set('Authorization', tokenFor('user-1'));

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.projects).toHaveLength(1);
    expect(mockPrisma.savedProject.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: 'user-1' },
        orderBy: { updatedAt: 'desc' },
      })
    );
  });

  it('applies the type filter when provided', async () => {
    mockPrisma.savedProject.findMany.mockResolvedValue([]);
    const res = await request(app)
      .get('/api/projects?type=video')
      .set('Authorization', tokenFor());

    expect(res.status).toBe(200);
    expect(mockPrisma.savedProject.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 'user-1', type: 'video' } })
    );
  });

  it('ignores an invalid type filter', async () => {
    mockPrisma.savedProject.findMany.mockResolvedValue([]);
    await request(app)
      .get('/api/projects?type=banana')
      .set('Authorization', tokenFor());

    expect(mockPrisma.savedProject.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 'user-1' } })
    );
  });
});

describe('POST /api/projects', () => {
  it('creates a code project', async () => {
    mockPrisma.savedProject.create.mockResolvedValue(sampleProject);
    const res = await request(app)
      .post('/api/projects')
      .set('Authorization', tokenFor())
      .send({
        type: 'code',
        name: 'Portfolio site',
        content: 'console.log("hi")',
        language: 'javascript',
      });

    expect(res.status).toBe(201);
    expect(res.body.project.id).toBe('proj-1');
    expect(mockPrisma.savedProject.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: 'user-1',
          type: 'code',
          name: 'Portfolio site',
        }),
      })
    );
  });

  it('creates a video project with JSON metadata content', async () => {
    mockPrisma.savedProject.create.mockResolvedValue({
      ...sampleProject,
      type: 'video',
      fileUrl: '/uploads/projects/clip.mp4',
    });
    const res = await request(app)
      .post('/api/projects')
      .set('Authorization', tokenFor())
      .send({
        type: 'video',
        name: 'Launch video',
        content: '{"trimStart":0}',
        fileUrl: '/uploads/projects/clip.mp4',
      });

    expect(res.status).toBe(201);
  });

  it('rejects an invalid type', async () => {
    const res = await request(app)
      .post('/api/projects')
      .set('Authorization', tokenFor())
      .send({ type: 'design', name: 'X' });
    expect(res.status).toBe(400);
    expect(mockPrisma.savedProject.create).not.toHaveBeenCalled();
  });

  it('rejects a missing name', async () => {
    const res = await request(app)
      .post('/api/projects')
      .set('Authorization', tokenFor())
      .send({ type: 'code', name: '   ' });
    expect(res.status).toBe(400);
  });

  it('rejects an oversized name', async () => {
    const res = await request(app)
      .post('/api/projects')
      .set('Authorization', tokenFor())
      .send({ type: 'code', name: 'a'.repeat(121) });
    expect(res.status).toBe(400);
  });

  it('rejects oversized content', async () => {
    const res = await request(app)
      .post('/api/projects')
      .set('Authorization', tokenFor())
      .send({ type: 'code', name: 'Big', content: 'x'.repeat(500_001) });
    expect(res.status).toBe(400);
  });

  it('rejects a non-http fileUrl', async () => {
    const res = await request(app)
      .post('/api/projects')
      .set('Authorization', tokenFor())
      .send({ type: 'video', name: 'V', fileUrl: 'javascript:alert(1)' });
    expect(res.status).toBe(400);
  });

  it('accepts an /uploads/ fileUrl', async () => {
    mockPrisma.savedProject.create.mockResolvedValue(sampleProject);
    const res = await request(app)
      .post('/api/projects')
      .set('Authorization', tokenFor())
      .send({ type: 'video', name: 'V', fileUrl: '/uploads/projects/a.mp4' });
    expect(res.status).toBe(201);
  });
});

describe('GET /api/projects/:id', () => {
  it('returns the project for its owner', async () => {
    mockPrisma.savedProject.findFirst.mockResolvedValue(sampleProject);
    const res = await request(app)
      .get('/api/projects/proj-1')
      .set('Authorization', tokenFor('user-1'));

    expect(res.status).toBe(200);
    expect(res.body.project.name).toBe('Portfolio site');
    expect(mockPrisma.savedProject.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'proj-1', userId: 'user-1' },
      })
    );
  });

  it('returns 404 when the project does not exist or belongs to someone else', async () => {
    mockPrisma.savedProject.findFirst.mockResolvedValue(null);
    const res = await request(app)
      .get('/api/projects/proj-1')
      .set('Authorization', tokenFor('user-2'));
    expect(res.status).toBe(404);
  });
});

describe('PUT /api/projects/:id', () => {
  it('updates name, content and language', async () => {
    mockPrisma.savedProject.findFirst.mockResolvedValue({ id: 'proj-1' });
    mockPrisma.savedProject.update.mockResolvedValue({
      ...sampleProject,
      name: 'Renamed',
    });

    const res = await request(app)
      .put('/api/projects/proj-1')
      .set('Authorization', tokenFor())
      .send({ name: 'Renamed', content: 'new code', language: 'python' });

    expect(res.status).toBe(200);
    expect(mockPrisma.savedProject.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'proj-1' },
        data: { name: 'Renamed', content: 'new code', language: 'python' },
      })
    );
  });

  it('returns 404 for a project the user does not own', async () => {
    mockPrisma.savedProject.findFirst.mockResolvedValue(null);
    const res = await request(app)
      .put('/api/projects/proj-1')
      .set('Authorization', tokenFor('user-2'))
      .send({ name: 'Nope' });
    expect(res.status).toBe(404);
    expect(mockPrisma.savedProject.update).not.toHaveBeenCalled();
  });

  it('rejects an invalid name on update', async () => {
    mockPrisma.savedProject.findFirst.mockResolvedValue({ id: 'proj-1' });
    const res = await request(app)
      .put('/api/projects/proj-1')
      .set('Authorization', tokenFor())
      .send({ name: '' });
    expect(res.status).toBe(400);
  });
});

describe('DELETE /api/projects/:id', () => {
  it('deletes the project for its owner', async () => {
    mockPrisma.savedProject.deleteMany.mockResolvedValue({ count: 1 });
    const res = await request(app)
      .delete('/api/projects/proj-1')
      .set('Authorization', tokenFor());

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(mockPrisma.savedProject.deleteMany).toHaveBeenCalledWith({
      where: { id: 'proj-1', userId: 'user-1' },
    });
  });

  it('returns 404 when nothing was deleted', async () => {
    mockPrisma.savedProject.deleteMany.mockResolvedValue({ count: 0 });
    const res = await request(app)
      .delete('/api/projects/proj-1')
      .set('Authorization', tokenFor('user-2'));
    expect(res.status).toBe(404);
  });
});
