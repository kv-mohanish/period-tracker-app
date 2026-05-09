import mongoose from "mongoose";

let connectionPromise;

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { "Content-Type": "application/json" },
});

const getMongoUri = () => {
  const uri = Netlify.env.get("MONGO_URI");
  if (!uri) throw new Error("MONGO_URI is not configured");
  return uri;
};

const connect = async () => {
  if (!connectionPromise) {
    connectionPromise = mongoose.connect(getMongoUri());
  }

  return connectionPromise;
};

const Cycle = mongoose.models.Cycle || mongoose.model("Cycle", new mongoose.Schema({
  startDate: { type: String, required: true },
  endDate: { type: String },
  flow: { type: String, enum: ["light", "medium", "heavy"], default: "medium" },
  symptoms: [String],
  notes: String,
  createdAt: { type: Date, default: Date.now },
}));

const Mood = mongoose.models.Mood || mongoose.model("Mood", new mongoose.Schema({
  date: { type: String, required: true },
  mood: { type: String, required: true },
  energy: { type: Number, min: 1, max: 5 },
  notes: String,
}));

const Settings = mongoose.models.Settings || mongoose.model("Settings", new mongoose.Schema({
  name: { type: String, default: "Her" },
  avgCycleLength: { type: Number, default: 28 },
  avgPeriodLength: { type: Number, default: 5 },
}));

const readJson = async (req) => {
  try {
    return await req.json();
  } catch {
    return {};
  }
};

export default async (req, context) => {
  try {
    await connect();

    const { resource = "", id } = context.params;
    const body = req.method === "GET" ? null : await readJson(req);

    if (resource === "cycles") {
      if (req.method === "GET") return json(await Cycle.find().sort({ startDate: -1 }));
      if (req.method === "POST") return json(await Cycle.create(body));
      if (req.method === "PUT" && id) return json(await Cycle.findByIdAndUpdate(id, body, { new: true }));
      if (req.method === "DELETE" && id) {
        await Cycle.findByIdAndDelete(id);
        return json({ ok: true });
      }
    }

    if (resource === "moods") {
      if (req.method === "GET") return json(await Mood.find().sort({ date: -1 }));
      if (req.method === "POST") {
        return json(await Mood.findOneAndUpdate({ date: body.date }, body, { upsert: true, new: true }));
      }
    }

    if (resource === "settings") {
      if (req.method === "GET") {
        let settings = await Settings.findOne();
        if (!settings) settings = await Settings.create({});
        return json(settings);
      }

      if (req.method === "PUT") {
        let settings = await Settings.findOne();
        if (!settings) settings = new Settings();
        Object.assign(settings, body);
        await settings.save();
        return json(settings);
      }
    }

    return json({ error: "Not found" }, 404);
  } catch (error) {
    return json({ error: error.message }, 500);
  }
};

export const config = {
  path: ["/api/:resource", "/api/:resource/:id"],
};
