import { v2 as cloudinary } from "cloudinary";
import dotenv from "dotenv";
import { getSecret } from "./secrets.js";
dotenv.config();

cloudinary.config({
  cloud_name: getSecret("cloudinary_cloud_name", { required: true }),
  api_key: getSecret("cloudinary_api_key", { required: true }),
  api_secret: getSecret("cloudinary_api_secret", { required: true }),
});

export default cloudinary;
