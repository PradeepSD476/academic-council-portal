import { getUploadSignedUrl } from "../utils/signedUrl.js";
import { sanitizeUploadParams } from "../middlewares/checkUploadAuth.js";

const signedURL = async (req, res) => {
    try {
        const validated = req.validatedUpload || sanitizeUploadParams(req.body || {});
        if (validated.error) {
            return res.status(validated.status).json({ success: false, message: validated.error });
        }

        const { filename, contentType, folder } = validated;
        const { signedURL, filePath } = await getUploadSignedUrl({
            fileName: filename,
            contentType,
            folder,
        });
        res.status(200).json({
            success: true,
            signedUrl: signedURL,
            filePath: filePath, 
        });

    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: 'Could not generate upload URL.' });
    }
}

export default signedURL