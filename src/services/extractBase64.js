const fs = require("fs");
const path = require("path");

function extractBase64Images(html) {
  const regex = /<img[^>]+src="data:image\/(png|jpeg|jpg|gif);base64,([^"]+)"/g;
  const images = [];
  let match;

  while ((match = regex.exec(html))) {
    const ext = match[1];
    const base64Data = match[2];
    const filename = `email_image_${Date.now()}.${ext}`;
    const filePath = path.join("./downloads", filename);

    // Garante pasta de destino
    if (!fs.existsSync("./downloads")) fs.mkdirSync("./downloads");

    fs.writeFileSync(filePath, Buffer.from(base64Data, "base64"));
    images.push({ path: filePath, filename });
  }

  return images;
}

module.exports = {extractBase64Images};
