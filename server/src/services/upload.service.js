const { v2: cloudinary } = require('cloudinary');
const env = require('../config/env');

const isConfigured = () => Boolean(env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret);

let configured = false;
function init() {
  if (configured) return;
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
  configured = true;
}

// Uploads a validated buffer into a per-user folder. Returns { url, publicId, resourceType, size }.
// resourceType is chosen by us from the VERIFIED file type ('image' for images/PDF, 'raw' for text), never 'auto'.
function uploadBuffer(buffer, { ownerId, resourceType = 'image' }) {
  init();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: `timecapsule/${ownerId}`, resource_type: resourceType, overwrite: false },
      (err, result) => {
        if (err) return reject(err);
        return resolve({ url: result.secure_url, publicId: result.public_id, resourceType: result.resource_type, size: result.bytes });
      }
    );
    stream.end(buffer);
  });
}

async function destroy(publicId, resourceType = 'image') {
  init();
  return cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
}

module.exports = { isConfigured, uploadBuffer, destroy };
