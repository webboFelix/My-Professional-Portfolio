import {
  createRecord,
  deleteRecord,
  getRecordById,
  getRecordBySlug,
  listRecords,
  updateRecord,
} from "../db/contentRepository.js";
import { normalizeDate } from "../utils/normalize.js";
import { respondWithApiError } from "../utils/apiError.js";

export const getLabs = async (req, res) => {
  try {
    res.json(await listRecords("labs", { includeDrafts: req.query.all === "true" }));
  } catch (err) {
    respondWithApiError(res, err, "retrieve labs");
  }
};

export const getLabById = async (req, res) => {
  try {
    const record = await getRecordById("labs", req.params.id);
    if (!record) return res.status(404).json({ error: "Lab not found." });
    res.json(record);
  } catch (err) {
    respondWithApiError(res, err, "retrieve lab");
  }
};

export const getLabBySlug = async (req, res) => {
  try {
    const lab = await getRecordBySlug("labs", req.params.slug);
    if (!lab) return res.status(404).json({ error: "Lab not found." });
    res.json(lab);
  } catch (err) {
    respondWithApiError(res, err, "retrieve lab");
  }
};

export const createLab = async (req, res) => {
  try {
    const record = await createRecord("labs", {
      ...req.body,
      date: normalizeDate(req.body.date),
    });
    res.status(201).json(record);
  } catch (err) {
    respondWithApiError(res, err, "create lab");
  }
};

export const updateLab = async (req, res) => {
  try {
    const data = { ...req.body };
    if (data.date) data.date = normalizeDate(data.date);
    const record = await updateRecord("labs", req.params.id, data);
    if (!record) return res.status(404).json({ error: "Lab not found." });
    res.json(record);
  } catch (err) {
    respondWithApiError(res, err, "update lab");
  }
};

export const deleteLab = async (req, res) => {
  try {
    const deleted = await deleteRecord("labs", req.params.id);
    if (!deleted) return res.status(404).json({ error: "Lab not found." });
    res.status(204).end();
  } catch (err) {
    respondWithApiError(res, err, "delete lab");
  }
};
