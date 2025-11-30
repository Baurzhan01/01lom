import { google } from "googleapis";
import { Readable } from "stream";

const auth = new google.auth.GoogleAuth({
  credentials: {
    client_email: process.env.GOOGLE_CLIENT_EMAIL,
    private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
  },
  scopes: ["https://www.googleapis.com/auth/drive"],
});

const drive = google.drive({ version: "v3", auth });

/**
 * Upload a file buffer to Google Drive and make it public.
 */
export async function uploadImageToDrive(
  fileBuffer: Buffer,
  fileName: string,
  mimeType: string,
) {
  if (!process.env.GOOGLE_DRIVE_FOLDER_ID) {
    throw new Error("GOOGLE_DRIVE_FOLDER_ID is not configured");
  }

  try {
    const response = await drive.files.create({
      requestBody: {
        name: fileName,
        parents: [process.env.GOOGLE_DRIVE_FOLDER_ID],
      },
      media: {
        mimeType,
        body: Readable.from(fileBuffer),
      },
      fields: "id",
    });

    const fileId = response.data.id;

    if (!fileId) throw new Error("Failed to get file id from Drive response");

    await drive.permissions.create({
      fileId,
      requestBody: {
        role: "reader",
        type: "anyone",
      },
    });

    const publicUrl = `https://drive.google.com/uc?export=view&id=${fileId}`;

    return publicUrl;
  } catch (error) {
    console.error("Ошибка загрузки на Google Drive:", error);
    throw error;
  }
}
