const express = require('express');
const router = express.Router();
const prisma = require('../lib/prisma');
const { requireAuth } = require('../middleware/auth');

const TYPES = ['code', 'video'];
const MAX_NAME = 120;
const MAX_CONTENT = 500_000; // ~500 KB of code / JSON metadata
const MAX_FILE_URL = 1000;

const PROJECT_SELECT = {
  id: true,
  type: true,
  name: true,
  content: true,
  fileUrl: true,
  language: true,
  createdAt: true,
  updatedAt: true,
};

const isHttpUrl = (value) =>
  typeof value === 'string' &&
  (value.startsWith('http://') ||
    value.startsWith('https://') ||
    value.startsWith('/uploads/'));

// GET /api/projects?type=code|video&limit=50 — list current user's projects
router.get('/', requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;
    const { type, limit } = req.query || {};

    const where = { userId };
    if (type && TYPES.includes(type)) where.type = type;

    const take = Math.min(Math.max(parseInt(limit, 10) || 100, 1), 200);

    const projects = await prisma.savedProject.findMany({
      where,
      select: PROJECT_SELECT,
      orderBy: { updatedAt: 'desc' },
      take,
    });

    res.json({ success: true, projects });
  } catch (error) {
    console.error('❌ List projects error:', error);
    res.status(500).json({ success: false, error: 'Failed to load projects' });
  }
});

// POST /api/projects — create a project
router.post('/', requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;
    const { type, name, content, fileUrl, language } = req.body || {};

    if (!TYPES.includes(type)) {
      return res
        .status(400)
        .json({ success: false, error: 'Type must be "code" or "video"' });
    }
    if (typeof name !== 'string' || !name.trim()) {
      return res
        .status(400)
        .json({ success: false, error: 'Project name is required' });
    }
    if (name.trim().length > MAX_NAME) {
      return res
        .status(400)
        .json({ success: false, error: `Name must be ${MAX_NAME} chars or less` });
    }
    if (content !== undefined && String(content).length > MAX_CONTENT) {
      return res.status(400).json({
        success: false,
        error: 'Project content is too large',
      });
    }
    if (fileUrl !== undefined && fileUrl !== null && fileUrl !== '') {
      if (typeof fileUrl !== 'string' || fileUrl.length > MAX_FILE_URL || !isHttpUrl(fileUrl)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid file URL',
        });
      }
    }

    const project = await prisma.savedProject.create({
      data: {
        userId,
        type,
        name: name.trim(),
        content: content == null ? '' : String(content),
        fileUrl: fileUrl || null,
        language: language ? String(language).slice(0, 40) : null,
      },
      select: PROJECT_SELECT,
    });

    res.status(201).json({ success: true, project });
  } catch (error) {
    console.error('❌ Create project error:', error);
    res.status(500).json({ success: false, error: 'Failed to save project' });
  }
});

// GET /api/projects/:id — fetch one project (owner only)
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const project = await prisma.savedProject.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      select: PROJECT_SELECT,
    });
    if (!project) {
      return res
        .status(404)
        .json({ success: false, error: 'Project not found' });
    }
    res.json({ success: true, project });
  } catch (error) {
    console.error('❌ Get project error:', error);
    res.status(500).json({ success: false, error: 'Failed to load project' });
  }
});

// PUT /api/projects/:id — update a project (owner only)
router.put('/:id', requireAuth, async (req, res) => {
  try {
    const { name, content, fileUrl, language } = req.body || {};

    const existing = await prisma.savedProject.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      select: { id: true },
    });
    if (!existing) {
      return res
        .status(404)
        .json({ success: false, error: 'Project not found' });
    }

    const data = {};
    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim() || name.trim().length > MAX_NAME) {
        return res.status(400).json({ success: false, error: 'Invalid name' });
      }
      data.name = name.trim();
    }
    if (content !== undefined) {
      if (String(content).length > MAX_CONTENT) {
        return res.status(400).json({ success: false, error: 'Content too large' });
      }
      data.content = String(content);
    }
    if (fileUrl !== undefined) {
      if (fileUrl && (typeof fileUrl !== 'string' || fileUrl.length > MAX_FILE_URL || !isHttpUrl(fileUrl))) {
        return res.status(400).json({ success: false, error: 'Invalid file URL' });
      }
      data.fileUrl = fileUrl || null;
    }
    if (language !== undefined) {
      data.language = language ? String(language).slice(0, 40) : null;
    }

    const project = await prisma.savedProject.update({
      where: { id: existing.id },
      data,
      select: PROJECT_SELECT,
    });

    res.json({ success: true, project });
  } catch (error) {
    console.error('❌ Update project error:', error);
    res.status(500).json({ success: false, error: 'Failed to update project' });
  }
});

// DELETE /api/projects/:id — delete a project (owner only)
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const result = await prisma.savedProject.deleteMany({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (result.count === 0) {
      return res
        .status(404)
        .json({ success: false, error: 'Project not found' });
    }
    res.json({ success: true, message: 'Project deleted' });
  } catch (error) {
    console.error('❌ Delete project error:', error);
    res.status(500).json({ success: false, error: 'Failed to delete project' });
  }
});

module.exports = router;
