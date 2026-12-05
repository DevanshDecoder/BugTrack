import { describe, it, expect, vi, beforeEach } from 'vitest';
import mongoose from 'mongoose';
import User from '../src/models/User.js';
import Project from '../src/models/Project.js';
import { demoLogin, loginUser } from '../src/controllers/authController.js';

describe('Quick Demo Login & Auth Controller Suite', () => {
  const testerId = new mongoose.Types.ObjectId();
  const projectId = new mongoose.Types.ObjectId();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  const makeRes = () => ({
    status: vi.fn().mockReturnThis(),
    json: vi.fn(),
  });

  it('demoLogin rejects invalid demo role with 400 Bad Request', async () => {
    const req = { body: { role: 'SuperHacker' } };
    const res = makeRes();
    const next = vi.fn();

    await demoLogin(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        message: expect.stringContaining('Invalid quick demo account'),
      })
    );
  });

  it('demoLogin auto-provisions demo user and starter project when database is empty', async () => {
    const createdUser = {
      _id: testerId,
      name: 'Taylor Reed (QA)',
      email: 'tester@bugtrack.io',
      role: 'Tester',
      avatar: 'https://example.com/avatar.png',
    };

    vi.spyOn(User, 'findOne').mockReturnValue({
      select: vi.fn().mockResolvedValue(null),
    });
    const createUserSpy = vi.spyOn(User, 'create').mockResolvedValue(createdUser);
    vi.spyOn(Project, 'findOne').mockResolvedValue(null);
    const createProjectSpy = vi.spyOn(Project, 'create').mockResolvedValue({
      _id: projectId,
      key: 'BUG',
    });

    const req = { body: { role: 'Tester' } };
    const res = makeRes();
    const next = vi.fn();

    await demoLogin(req, res, next);

    expect(createUserSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'tester@bugtrack.io',
        role: 'Tester',
      })
    );
    expect(createProjectSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        key: 'BUG',
        members: [{ user: testerId, role: 'Tester' }],
      })
    );
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        data: expect.objectContaining({
          email: 'tester@bugtrack.io',
          role: 'Tester',
          token: expect.any(String),
        }),
      })
    );
  });

  it('demoLogin adds newly provisioned demo user to existing BUG project if missing from members', async () => {
    const existingDemoUser = {
      _id: testerId,
      name: 'Taylor Reed (QA)',
      email: 'tester@bugtrack.io',
      role: 'Tester',
      avatar: '',
    };
    const existingProject = {
      _id: projectId,
      key: 'BUG',
      members: [],
      save: vi.fn().mockResolvedValue(true),
    };

    vi.spyOn(User, 'findOne').mockReturnValue({
      select: vi.fn().mockResolvedValue(existingDemoUser),
    });
    vi.spyOn(Project, 'findOne').mockResolvedValue(existingProject);

    const req = { body: { role: 'Tester' } };
    const res = makeRes();
    const next = vi.fn();

    await demoLogin(req, res, next);

    expect(existingProject.members).toEqual([{ user: testerId, role: 'Tester' }]);
    expect(existingProject.save).toHaveBeenCalled();
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        data: expect.objectContaining({
          email: 'tester@bugtrack.io',
          token: expect.any(String),
        }),
      })
    );
  });

  it('loginUser auto-provisions built-in demo credentials when DB has not been seeded yet', async () => {
    const devId = new mongoose.Types.ObjectId();
    const createdDev = {
      _id: devId,
      name: 'Devon Vance',
      email: 'dev@bugtrack.io',
      role: 'Developer',
      avatar: '',
    };

    vi.spyOn(User, 'findOne').mockReturnValue({
      select: vi.fn().mockResolvedValue(null),
    });
    vi.spyOn(User, 'create').mockResolvedValue(createdDev);
    vi.spyOn(Project, 'findOne').mockResolvedValue({
      _id: projectId,
      key: 'BUG',
      members: [{ user: devId, role: 'Developer' }],
      save: vi.fn(),
    });

    const req = {
      body: { email: 'dev@bugtrack.io', password: 'password123' },
    };
    const res = makeRes();
    const next = vi.fn();

    await loginUser(req, res, next);

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        data: expect.objectContaining({
          email: 'dev@bugtrack.io',
          role: 'Developer',
          token: expect.any(String),
        }),
      })
    );
  });

  it('loginUser rejects wrong password for an existing demo account with 401', async () => {
    const existingUser = {
      _id: testerId,
      email: 'tester@bugtrack.io',
      matchPassword: vi.fn().mockResolvedValue(false),
    };

    vi.spyOn(User, 'findOne').mockReturnValue({
      select: vi.fn().mockResolvedValue(existingUser),
    });

    const req = {
      body: { email: 'tester@bugtrack.io', password: 'wrongpassword' },
    };
    const res = makeRes();
    const next = vi.fn();

    await loginUser(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        message: 'Invalid email or password',
      })
    );
  });
});
