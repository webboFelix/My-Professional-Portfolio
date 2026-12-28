import cloudinary from "../config/cloudinary.js";
import { normalizeDate, parseTags } from "../utils/normalize.js";
import {
  createRecord,
  deleteRecord,
  getRecordById,
  getRecordBySlug,
  listRecords,
  updateRecord,
} from "../db/contentRepository.js";
import { respondWithApiError } from "../utils/apiError.js";

export const getVideos = async (req, res) => {
  try {
    res.json(await listRecords("videos", { includeDrafts: req.query.all === "true" }));
  } catch (err) {
    respondWithApiError(res, err, "retrieve videos");
  }
};

export const getVideoById = async (req, res) => {
  try {
    const record = await getRecordById("videos", req.params.id);
    if (!record) return res.status(404).json({ error: "Video not found." });
    res.json(record);
  } catch (err) {
    respondWithApiError(res, err, "retrieve video");
  }
};

export const getVideoBySlug = async (req, res) => {
  try {
    const video = await getRecordBySlug("videos", req.params.slug);
    if (!video) return res.status(404).json({ error: "Video not found." });
    res.json(video);
  } catch (err) {
    respondWithApiError(res, err, "retrieve video");
  }
};

export const createVideo = async (req, res) => {
  try {
    const record = await createRecord("videos", {
      ...req.body,
      date: normalizeDate(req.body.date),
      tags: parseTags(req.body.tags),
    });
    res.status(201).json(record);
  } catch (err) {
    respondWithApiError(res, err, "create video");
  }
};

export const updateVideo = async (req, res) => {
  try {
    const data = { ...req.body };
    if (data.date) data.date = normalizeDate(data.date);
    if (data.tags) data.tags = parseTags(data.tags);
    const record = await updateRecord("videos", req.params.id, data);
    if (!record) return res.status(404).json({ error: "Video not found." });
    res.json(record);
  } catch (err) {
    respondWithApiError(res, err, "update video");
  }
};

export const deleteVideo = async (req, res) => {
  try {
    const video = await getRecordById("videos", req.params.id);
    if (!video) return res.status(404).json({ error: "Video not found." });
    if (video.cloudinaryPublicId) {
      const result = await cloudinary.uploader.destroy(video.cloudinaryPublicId, {
        resource_type: "video",
      });
      if (result.result !== "ok" && result.result !== "not found") {
        throw new Error("Cloudinary did not delete the video asset.");
      }
    }
    await deleteRecord("videos", req.params.id);
    res.status(204).end();
  } catch (err) {
    respondWithApiError(res, err, "delete video");
  }
};
