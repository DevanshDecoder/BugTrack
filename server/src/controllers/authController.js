import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Project from '../models/Project.js';

const DEMO_PASSWORD = 'password123';

export const DEMO_ACCOUNTS = {
  Admin: {
    name: 'Alex Rivera',
    email: 'admin@bugtrack.io',
    role: 'Admin',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
  },
  Developer: {
    name: 'Devon Vance',
    email: 'dev@bugtrack.io',
    role: 'Developer',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
  },
  Tester: {
    name: 'Taylor Reed (QA)',
    email: 'tester@bugtrack.io',
    role: 'Tester',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
  },
  Reporter: {
    name: 'Sarah Chen',
    email: 'reporter@bugtrack.io',
    role: 'Reporter',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
  },
};

// Helper to generate JWT
export const generateToken = (id) => {
  return jwt.sign(
    { id },
    process.env.JWT_SECRET || 'bugtrack_jwt_secret_dev_key_super_secure_9876543210!',
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    }
  );
};

const buildAuthPayload = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  avatar: user.avatar,
  token: generateToken(user._id),
});

const findDemoAccount = ({ role, email }) => {
  if (role) {
    const matchedKey = Object.keys(DEMO_ACCOUNTS).find(
      (k) => k.toLowerCase() === String(role).trim().toLowerCase()
    );
    if (matchedKey) return DEMO_ACCOUNTS[matchedKey];
  }
  if (email) {
    const normalized = String(email).trim().toLowerCase();
    return Object.values(DEMO_ACCOUNTS).find((acc) => acc.email === normalized) || null;
  }
  return null;
};

/**
 * Ensures a demo user exists in the database and belongs to a starter workspace
 * so Quick Demo Login works immediately even on an unseeded database.
 */
const ensureDemoAccountAndProject = async (account) => {
  let user = await User.findOne({ email: account.email }).select('+password');
  if (!user) {
    user = await User.create({
      name: account.name,
      email: account.email,
      password: DEMO_PASSWORD,
      role: account.role,
      avatar: account.avatar,
    });
  }

  let starterProject = await Project.findOne({ key: 'BUG' });
  if (!starterProject) {
    starterProject = await Project.findOne({});
  }

  if (!starterProject) {
    await Project.create({
      name: 'BugTracker Core Platform',
      key: 'BUG',
      description: 'Central issue and sprint board for the BugTracker enterprise SaaS platform.',
      owner: user._id,
      members: [{ user: user._id, role: account.role }],
      issueCounter: 0,
    });
  } else {
    const userIdStr = user._id.toString();
    const isAlreadyMember = Array.isArray(starterProject.members) && starterProject.members.some(
      (m) => (m.user?._id || m.user)?.toString() === userIdStr
    );
    if (!isAlreadyMember) {
      starterProject.members.push({ user: user._id, role: account.role });
      await starterProject.save();
    }
  }

  return user;
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email and password',
      });
    }

    const userExists = await User.findOne({ email: email.toLowerCase() });
    if (userExists) {
      return res.status(400).json({
        success: false,
        message: 'User already exists with this email',
      });
    }

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      role: role && ['Admin', 'Developer', 'Tester', 'Reporter'].includes(role) ? role : 'Developer',
    });

    res.status(201).json({
      success: true,
      data: buildAuthPayload(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
export const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password',
      });
    }

    const normalizedEmail = email.toLowerCase();
    let user = await User.findOne({ email: normalizedEmail }).select('+password');

    // If signing in with a built-in demo account on a fresh DB, provision it automatically
    if (!user && password === DEMO_PASSWORD) {
      const demoAccount = findDemoAccount({ email: normalizedEmail });
      if (demoAccount) {
        user = await ensureDemoAccountAndProject(demoAccount);
        return res.json({
          success: true,
          data: buildAuthPayload(user),
        });
      }
    }

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    res.json({
      success: true,
      data: buildAuthPayload(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    1-Click Demo Login for Quick Test Accounts
// @route   POST /api/auth/demo-login
// @access  Public
export const demoLogin = async (req, res, next) => {
  try {
    const { role, email } = req.body || {};
    const account = findDemoAccount({ role, email });

    if (!account) {
      return res.status(400).json({
        success: false,
        message: 'Invalid quick demo account. Choose Admin, Developer, Tester, or Reporter.',
      });
    }

    const user = await ensureDemoAccountAndProject(account);

    res.json({
      success: true,
      data: buildAuthPayload(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all users (for assigning and project member management)
// @route   GET /api/auth/users
// @access  Private
export const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find({}).select('-password').sort({ name: 1 });
    res.json({
      success: true,
      data: users,
    });
  } catch (error) {
    next(error);
  }
};
