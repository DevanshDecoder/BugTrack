import { describe, it, expect, vi, beforeEach } from 'vitest';
import mongoose from 'mongoose';
import User from '../src/models/User.js';
import { registerUser, loginUser } from '../src/controllers/authController.js';

describe('Auth Controller Unit Suite', () => {
  const userId = new mongoose.Types.ObjectId();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  const makeRes = () => ({
    status: vi.fn().mockReturnThis(),
    json: vi.fn(),
  });

  it('registerUser rejects missing required fields with 400', async () => {
    const req = { body: { email: 'user@example.com' } };
    const res = makeRes();
    const next = vi.fn();

    await registerUser(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        message: 'Please provide name, email and password',
      })
    );
  });

  it('registerUser creates a new user and returns a JWT payload', async () => {
    vi.spyOn(User, 'findOne').mockResolvedValue(null);
    vi.spyOn(User, 'create').mockResolvedValue({
      _id: userId,
      name: 'Taylor Reed',
      email: 'taylor@example.com',
      role: 'Tester',
      avatar: '',
    });

    const req = {
      body: {
        name: 'Taylor Reed',
        email: 'taylor@example.com',
        password: 'password123',
        role: 'Tester',
      },
    };
    const res = makeRes();
    const next = vi.fn();

    await registerUser(req, res, next);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        data: expect.objectContaining({
          email: 'taylor@example.com',
          role: 'Tester',
          token: expect.any(String),
        }),
      })
    );
  });

  it('loginUser authenticates valid user credentials and returns a JWT payload', async () => {
    const existingUser = {
      _id: userId,
      name: 'Devon Vance',
      email: 'dev@example.com',
      role: 'Developer',
      avatar: '',
      matchPassword: vi.fn().mockResolvedValue(true),
    };

    vi.spyOn(User, 'findOne').mockReturnValue({
      select: vi.fn().mockResolvedValue(existingUser),
    });

    const req = {
      body: { email: 'dev@example.com', password: 'password123' },
    };
    const res = makeRes();
    const next = vi.fn();

    await loginUser(req, res, next);

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        data: expect.objectContaining({
          email: 'dev@example.com',
          role: 'Developer',
          token: expect.any(String),
        }),
      })
    );
  });

  it('loginUser rejects invalid password with 401', async () => {
    const existingUser = {
      _id: userId,
      email: 'dev@example.com',
      matchPassword: vi.fn().mockResolvedValue(false),
    };

    vi.spyOn(User, 'findOne').mockReturnValue({
      select: vi.fn().mockResolvedValue(existingUser),
    });

    const req = {
      body: { email: 'dev@example.com', password: 'wrongpassword' },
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
