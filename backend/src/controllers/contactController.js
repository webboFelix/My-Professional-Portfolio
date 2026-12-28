import { sendContactEmail } from "../config/email.js";
import {
  createRecord,
  deleteRecord,
  listRecords,
  updateRecord,
} from "../db/contentRepository.js";
import { respondWithApiError } from "../utils/apiError.js";

export const createContact = async (req, res) => {
  try {
    const { name, email, message } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 256 ||
      typeof email !== "string" ||
      email.length > 256 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      typeof message !== "string" ||
      !message.trim() ||
      message.length > 5000
    ) {
      return res.status(400).json({ error: "Provide a valid name, email and message." });
    }

    await createRecord("contacts", {
      name: name.trim(),
      email: email.trim(),
      message: message.trim(),
      date: new Date().toISOString(),
      read: false,
    });

    void sendContactEmail(name.trim(), email.trim(), message.trim()).catch(() => {
      console.error("Contact email delivery failed.");
    });
    return res.status(201).json({ message: "Message sent successfully" });
  } catch (err) {
    return respondWithApiError(res, err, "save contact message");
  }
};

export const getContacts = async (req, res) => {
  try {
    res.json(await listRecords("contacts"));
  } catch (err) {
    respondWithApiError(res, err, "retrieve contact messages");
  }
};

export const markAsRead = async (req, res) => {
  try {
    const record = await updateRecord("contacts", req.params.id, { read: true });
    if (!record) return res.status(404).json({ error: "Contact message not found." });
    res.json(record);
  } catch (err) {
    respondWithApiError(res, err, "update contact message");
  }
};

export const deleteContact = async (req, res) => {
  try {
    const deleted = await deleteRecord("contacts", req.params.id);
    if (!deleted) return res.status(404).json({ error: "Contact message not found." });
    res.status(204).end();
  } catch (err) {
    respondWithApiError(res, err, "delete contact message");
  }
};
