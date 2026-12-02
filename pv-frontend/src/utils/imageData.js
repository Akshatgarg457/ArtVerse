// Converts an http(s) image URL into a data URL so it can be embedded into
// Fabric canvas JSON (same-origin data URLs never taint the canvas).
export async function convertImageUrlToDataUrl(url, { signal } = {}) {
  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error('The image could not be downloaded for insertion.');
  }
  const blob = await response.blob();
  if (!blob.type.startsWith('image/')) {
    throw new Error('The downloaded file is not an image.');
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('The image could not be read.'));
    reader.readAsDataURL(blob);
  });
}
