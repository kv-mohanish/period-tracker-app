require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dns = require('dns');

if (process.env.DNS_SERVERS) {
  dns.setServers(process.env.DNS_SERVERS.split(',').map(server => server.trim()).filter(Boolean));
}

const app = express();
app.use(cors());
app.use(express.json());

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/periodtracker';
mongoose.connect(MONGO_URI)
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => console.error('❌ MongoDB error:', err));

const CycleSchema = new mongoose.Schema({
  startDate:  { type: String, required: true },
  endDate:    { type: String },
  flow:       { type: String, enum: ['light','medium','heavy'], default: 'medium' },
  symptoms:   [String],
  notes:      String,
  createdAt:  { type: Date, default: Date.now },
});

const MoodSchema = new mongoose.Schema({
  date:   { type: String, required: true },
  mood:   { type: String, required: true },
  energy: { type: Number, min: 1, max: 5 },
  notes:  String,
});

const SettingsSchema = new mongoose.Schema({
  name:            { type: String, default: 'Her' },
  avgCycleLength:  { type: Number, default: 28 },
  avgPeriodLength: { type: Number, default: 5 },
});

const Cycle    = mongoose.model('Cycle',    CycleSchema);
const Mood     = mongoose.model('Mood',     MoodSchema);
const Settings = mongoose.model('Settings', SettingsSchema);

app.get('/api/cycles', async (_, res) => res.json(await Cycle.find().sort({ startDate: -1 })));
app.post('/api/cycles', async (req, res) => res.json(await Cycle.create(req.body)));
app.put('/api/cycles/:id', async (req, res) => res.json(await Cycle.findByIdAndUpdate(req.params.id, req.body, { new: true })));
app.delete('/api/cycles/:id', async (req, res) => { await Cycle.findByIdAndDelete(req.params.id); res.json({ ok: true }); });

app.get('/api/moods', async (_, res) => res.json(await Mood.find().sort({ date: -1 })));
app.post('/api/moods', async (req, res) => res.json(await Mood.findOneAndUpdate({ date: req.body.date }, req.body, { upsert: true, new: true })));

app.get('/api/settings', async (_, res) => { let s = await Settings.findOne(); if (!s) s = await Settings.create({}); res.json(s); });
app.put('/api/settings', async (req, res) => { let s = await Settings.findOne(); if (!s) s = new Settings(); Object.assign(s, req.body); await s.save(); res.json(s); });

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`🌸 API running on http://localhost:${PORT}`));
