import {
  createRecord,
  deleteRecord,
  getRecordById,
  listRecords,
  updateRecord,
} from "../db/contentRepository.js";
import { normalizeDate } from "../utils/normalize.js";
import { respondWithApiError } from "../utils/apiError.js";

export const getProjects = async (req, res) => {
  try {
    res.json(await listRecords("projects"));
  } catch (err) {
    respondWithApiError(res, err, "retrieve projects");
  }
};

export const getProjectById = async (req, res) => {
  try {
    const record = await getRecordById("projects", req.params.id);
    if (!record) return res.status(404).json({ error: "Project not found." });
    res.json(record);
  } catch (err) {
    respondWithApiError(res, err, "retrieve project");
  }
};

export const createProject = async (req, res) => {
  try {
    const record = await createRecord("projects", {
      ...req.body,
      date: normalizeDate(req.body.date),
    });
    res.status(201).json(record);
  } catch (err) {
    respondWithApiError(res, err, "create project");
  }
};

export const updateProject = async (req, res) => {
  try {
    const data = { ...req.body };
    if (data.date) data.date = normalizeDate(data.date);
    const record = await updateRecord("projects", req.params.id, data);
    if (!record) return res.status(404).json({ error: "Project not found." });
    res.json(record);
  } catch (err) {
    respondWithApiError(res, err, "update project");
  }
};

export const deleteProject = async (req, res) => {
  try {
    const deleted = await deleteRecord("projects", req.params.id);
    if (!deleted) return res.status(404).json({ error: "Project not found." });
    res.status(204).end();
  } catch (err) {
    respondWithApiError(res, err, "delete project");
  }
};
