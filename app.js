const express = require('express');
const mongoose = require('mongoose');
const multer = require('multer');

const app = express();
const PORT = process.env.PORT || 3000;
const MONGODB_URI = 'mongodb+srv://20224851:Hoangle04@cluster0.q2wgajs.mongodb.net/it4409-db?appName=Cluster0';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      required: true,
      trim: true,
    },
    value: {
      type: Number,
      required: true,
    },
  },
  { timestamps: true }
);

const User = mongoose.models.User || mongoose.model('User', userSchema);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(multer().none());

function sendError(res, err) {
  if (err.name === 'ValidationError') {
    return res.status(400).json({ message: err.message });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: 'Duplicate document field' });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid document id' });
  }
  console.error(err);
  return res.status(500).json({ message: 'Internal server error' });
}

function pickUserFields(body = {}) {
  const out = {};
  if (body.name !== undefined) out.name = body.name;
  if (body.type !== undefined) out.type = body.type;
  if (body.value !== undefined) out.value = body.value;
  return out;
}

function normalizeBody(body) {
  if (body && typeof body === 'object' && body.user && typeof body.user === 'object') {
    return body.user;
  }
  return body;
}

app.post('/api/users', async (req, res) => {
  try {
    const payload = pickUserFields(normalizeBody(req.body));
    const user = await User.create(payload);
    res.status(201).json(user);
  } catch (err) {
    sendError(res, err);
  }
});

app.get('/api/users', async (_req, res) => {
  try {
    const users = await User.find().lean();
    res.json(users);
  } catch (err) {
    sendError(res, err);
  }
});

app.get('/api/users/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id).lean();
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  } catch (err) {
    sendError(res, err);
  }
});

app.put('/api/users/:id', async (req, res) => {
  try {
    const payload = pickUserFields(normalizeBody(req.body));
    const user = await User.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true,
    }).lean();
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  } catch (err) {
    sendError(res, err);
  }
});

app.delete('/api/users/:id', async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id).lean();
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.status(204).send();
  } catch (err) {
    sendError(res, err);
  }
});

async function start() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('MongoDB connected');

    app.get('/', (_req, res) => {
      res.send('OK');
    });

    app.listen(PORT, () => {
      console.log(`Server listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  }
}

mongoose.connection.on('disconnected', () => {
  console.warn('MongoDB disconnected');
});

start();
