// Browser-only storage. Data is never uploaded by the default demo.
export function createLocalApi(storage, uuid = () => crypto.randomUUID()) {
  const key = "period-tracker-local-v1";
  const initial = { cycles: [], moods: [], settings: { name: "Her", avgCycleLength: 28, avgPeriodLength: 5 } };
  return async (path, options = {}) => {
    const state = JSON.parse(storage.getItem(key) || JSON.stringify(initial));
    const [resource, id] = path.split("/").filter(Boolean);
    const method = options.method || "GET";
    const data = options.body ? JSON.parse(options.body) : {};
    let result;
    if (method === "GET" && Object.hasOwn(state, resource)) return state[resource];
    if (resource === "cycles" && method === "POST") {
      if (state.cycles.some(c => !c.endDate)) throw new Error("End the active cycle first.");
      result = { ...data, _id: uuid() };
      state.cycles.unshift(result);
    } else if (resource === "cycles" && method === "PUT") {
      const cycle = state.cycles.find(c => c._id === id);
      if (!cycle) throw new Error("Cycle not found.");
      if (data.endDate && data.endDate < cycle.startDate) throw new Error("End date cannot precede start date.");
      Object.assign(cycle, data); result = cycle;
    } else if (resource === "cycles" && method === "DELETE") {
      state.cycles = state.cycles.filter(c => c._id !== id); result = { ok: true };
    } else if (resource === "moods" && method === "POST") {
      result = { ...data, _id: uuid() };
      state.moods = [result, ...state.moods.filter(m => m.date !== data.date)];
    } else if (resource === "settings" && method === "PUT") {
      if (!Number.isInteger(+data.avgCycleLength) || +data.avgCycleLength < 15 || +data.avgCycleLength > 100 ||
          !Number.isInteger(+data.avgPeriodLength) || +data.avgPeriodLength < 1 || +data.avgPeriodLength > 15) {
        throw new Error("Enter valid cycle and period lengths.");
      }
      result = state.settings = { ...data, avgCycleLength: +data.avgCycleLength, avgPeriodLength: +data.avgPeriodLength };
    } else throw new Error("Unsupported operation.");
    storage.setItem(key, JSON.stringify(state));
    return result;
  };
}
