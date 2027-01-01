// Compress a profile photo before saving it as a data URL in Firestore.
// Rules cap users/{uid}.photoURL at < 900000 chars, so we resize to max
// 512px and lower JPEG quality until the data URL is safely below that.
export async function compressImageToDataUrl(file, maxChars = 700000) {
  if (!file || !file.type?.startsWith("image/")) {
    throw new Error("Please choose an image file.");
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error("Image is too large. Please choose a photo under 15MB.");
  }

  const bitmap = await createImageBitmap(file).catch(() => null);
  const source = bitmap || (await loadImageElement(file));
  const width = source.width;
  const height = source.height;
  if (!width || !height) throw new Error("Could not read this image.");

  const maxSide = 512;
  const scale = Math.min(1, maxSide / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  if (bitmap?.close) bitmap.close();

  for (const quality of [0.85, 0.75, 0.65, 0.55, 0.45]) {
    const dataUrl = canvas.toDataURL("image/jpeg", quality);
    if (dataUrl.length <= maxChars) return dataUrl;
  }
  throw new Error("Photo could not be compressed enough. Please try a smaller image.");
}

function loadImageElement(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read this image."));
    };
    img.src = url;
  });
}
