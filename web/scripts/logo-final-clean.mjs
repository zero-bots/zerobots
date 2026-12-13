// Strips editor metadata (XML prolog, <metadata>, comments, namespaced blocks such as c2pa) from an SVG string.
export const clean = (s) => s.replace(/<\?xml[^>]*>/g, "").replace(/<metadata[\s\S]*?<\/metadata>/g, "").replace(/<!--[\s\S]*?-->/g, "").replace(/\s+xmlns:(?!xlink)\w+="[^"]*"/g, "").replace(/<(\w+:[\w-]+)[\s\S]*?<\/\1>/g, "").trim();
// Re-encodes a PNG without its metadata chunks (XMP, C2PA content credentials, text): sharp drops them by default.
import sharp from "sharp";
export const pngClean = (src, dst) => sharp(src).png({ compressionLevel: 9 }).toFile(dst);
