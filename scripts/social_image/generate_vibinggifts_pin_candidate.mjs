import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const workspaceRoot = path.resolve(__dirname, "..");
const cliArgs = process.argv.slice(2);
const recoverDirFlagIndex = cliArgs.indexOf("--recover-dir");
const recoverDir =
  recoverDirFlagIndex >= 0 && cliArgs[recoverDirFlagIndex + 1]
    ? path.resolve(cliArgs[recoverDirFlagIndex + 1])
    : "";

const row = {
  id: "83",
  sheet_row: 2,
  site: "vibinggifts",
  platform: "pinterest",
  product_category_code: "18",
  product_category_description: "金漆雕刻桌球",
  reference_url: "https://i.ibb.co/dq4ZTC8/IMG-20260617-164251.jpg",
};

const timestamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
const runDir = recoverDir || path.join(workspaceRoot, "outputs", "社媒生图", `vibinggifts-id83-pin-${timestamp}`);
const referenceDir = path.join(runDir, "reference_originals");
const generatedDir = path.join(runDir, "generated_images");

const apiBase = (process.env.OPENAI_HK_API_BASE || process.env.OPENAI_API_BASE || process.env.API_BASE || "https://api.openai-hk.com/v1").replace(/\/+$/, "");
const apiKey = process.env.OPENAI_HK_API_KEY || process.env.OPENAI_API_KEY || process.env.API_KEY || "";
const imageModel = process.env.IMAGE_MODEL || "gpt-image-2";

const platformTargetSize = "Pinterest 2:3 vertical pin, 1K-level";
const apiSupportedSize = "1024x1536";
const requestedSize = "1024x1536";
const quality = "low";

function extFromContentType(contentType) {
  const lower = String(contentType || "").toLowerCase();
  if (lower.includes("png")) return ".png";
  if (lower.includes("webp")) return ".webp";
  return ".jpg";
}

async function downloadReference() {
  await fs.mkdir(referenceDir, { recursive: true });
  const response = await fetch(row.reference_url);
  if (!response.ok) {
    throw new Error(`Reference download failed: HTTP ${response.status}`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  const ext = extFromContentType(response.headers.get("content-type"));
  const file = path.join(referenceDir, `id83_j_reference${ext}`);
  await fs.writeFile(file, buffer);
  return file;
}

async function imageDimensions(file) {
  const buf = await fs.readFile(file);
  if (buf.length >= 24 && buf.readUInt32BE(0) === 0x89504e47) {
    return `${buf.readUInt32BE(16)}x${buf.readUInt32BE(20)}`;
  }
  if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let offset = 2;
    while (offset + 9 < buf.length) {
      if (buf[offset] !== 0xff) {
        offset += 1;
        continue;
      }
      const marker = buf[offset + 1];
      const length = buf.readUInt16BE(offset + 2);
      if (length < 2) break;
      if (
        (marker >= 0xc0 && marker <= 0xc3) ||
        (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) ||
        (marker >= 0xcd && marker <= 0xcf)
      ) {
        return `${buf.readUInt16BE(offset + 7)}x${buf.readUInt16BE(offset + 5)}`;
      }
      offset += 2 + length;
    }
  }
  return "";
}

async function firstFileInDir(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const file = entries.find((entry) => entry.isFile());
  if (!file) {
    throw new Error(`No file found in ${dir}`);
  }
  return path.join(dir, file.name);
}

async function saveGeneratedImage(item) {
  const b64 = item.b64_json || item.image_base64 || item.base64 || "";
  const output = path.join(generatedDir, "id83_vibinggifts_pinterest_1024x1536.png");
  await fs.mkdir(generatedDir, { recursive: true });

  if (b64) {
    await fs.writeFile(output, Buffer.from(b64, "base64"));
    return output;
  }

  if (item.url) {
    const response = await fetch(item.url);
    if (!response.ok) {
      throw new Error(`Generated image URL download failed: HTTP ${response.status}`);
    }
    const buffer = Buffer.from(await response.arrayBuffer());
    await fs.writeFile(output, buffer);
    return output;
  }

  throw new Error(`Image API returned no downloadable image. Keys: ${Object.keys(item || {}).join(", ")}`);
}

async function writeManifest({ referenceFile, referenceActualSize, output, actualSize, usage }) {
  const manifest = {
    workflow_trigger: "社媒生图",
    status: "generated_for_human_review",
    created_at: new Date().toISOString(),
    sheet: {
      spreadsheet_id: "1Pac4WID59t43f2-FBEt4KqL1RifXJW68Bk7FGrsfifM",
      sheet_name: "图片审核",
      row_id: row.id,
      sheet_row: row.sheet_row,
      site: row.site,
      platform: row.platform,
      product_category_code: row.product_category_code,
      product_category_description: row.product_category_description,
      j_reference_url: row.reference_url,
    },
    image_slot: {
      platform_target_size: platformTargetSize,
      api_supported_size: apiSupportedSize,
      requested_size: requestedSize,
      actual_size: actualSize,
      final_export_size: "",
      model: imageModel,
      quality,
    },
    reference_lock: {
      source_column: "J 原图URL",
      reference_url: row.reference_url,
      local_reference_file: referenceFile,
      reference_actual_size: referenceActualSize,
      locked_status: "J reference locked before generation",
      locked_facts: "exact ball shape, visible markings/number, gold-painted or engraved details, glossy finish, proportions, color placement, and visible product structure",
    },
    output_file: output,
    prompt_file: path.join(runDir, "prompt.txt"),
    usage,
    next_step: "Human image review. Do not generate captions or publish until PIN状态 is manually set to 通过.",
  };
  await fs.writeFile(path.join(runDir, "manifest.json"), JSON.stringify(manifest, null, 2), "utf8");
  return path.join(runDir, "manifest.json");
}

function buildPrompt() {
  return [
    "Create a Pinterest-ready vertical product lifestyle image for VibingGifts.",
    "Use image[0] as the mandatory product truth for the real product from Google Sheet id=83 J column.",
    "The product is a gold-painted engraved billiards/pool ball gift item. Preserve the exact ball shape, visible number or markings, engraved/gold-painted areas, glossy finish, color placement, proportions, and all visible product details from the reference.",
    "Show one hero product in a premium pool table or game room gift scene, warm realistic lighting, shallow depth of field, polished but natural commercial photography.",
    "Composition: 2:3 vertical pin, product large and fully visible, enough clean negative space, no marketplace UI, no logo, no watermark, no price, no discount, no call-to-action text.",
    "Props may include a pool table surface, cue chalk, gift ribbon, or subtle game-room details, but they must not imply included accessories or change the product facts.",
    "Do not invent extra balls as the main product, do not change the product number/engraving, do not add unsupported personalization text, do not warp the ball, do not cover the engraved/gold details.",
    "No script-added text or badge; if any text appears naturally in the scene, keep it minimal and not a claim."
  ].join("\n");
}

async function callImageEdit(referenceFile, prompt) {
  if (!apiKey) {
    throw new Error("Missing image API key. Set OPENAI_HK_API_KEY or OPENAI_API_KEY.");
  }
  await fs.mkdir(generatedDir, { recursive: true });

  const form = new FormData();
  form.set("model", imageModel);
  form.set("prompt", prompt);
  form.set("n", "1");
  form.set("size", requestedSize);
  form.set("quality", quality);
  const bytes = await fs.readFile(referenceFile);
  const blob = new Blob([bytes], { type: "image/jpeg" });
  form.append("image[]", blob, path.basename(referenceFile));

  let response = await fetch(`${apiBase}/images/edits`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
  });

  if (!response.ok) {
    const text = await response.text();
    if (/image\[\]|param|parameter|field/i.test(text)) {
      const retryForm = new FormData();
      retryForm.set("model", imageModel);
      retryForm.set("prompt", prompt);
      retryForm.set("n", "1");
      retryForm.set("size", requestedSize);
      retryForm.set("quality", quality);
      retryForm.append("image", blob, path.basename(referenceFile));
      response = await fetch(`${apiBase}/images/edits`, {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}` },
        body: retryForm,
      });
    } else {
      throw new Error(`Image edit failed: HTTP ${response.status} ${text.slice(0, 800)}`);
    }
  }

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Image edit failed after retry: HTTP ${response.status} ${text.slice(0, 800)}`);
  }

  const json = await response.json();
  await fs.writeFile(path.join(runDir, "generation_response.json"), JSON.stringify(json, null, 2), "utf8");
  const item = json.data?.[0] || json.output?.[0] || json;
  const output = await saveGeneratedImage(item);
  return { output, usage: json.usage || null };
}

async function recoverExistingRun() {
  const responsePath = path.join(runDir, "generation_response.json");
  const json = JSON.parse(await fs.readFile(responsePath, "utf8"));
  const item = json.data?.[0] || json.output?.[0] || json;
  const referenceFile = await firstFileInDir(referenceDir);
  const referenceActualSize = await imageDimensions(referenceFile).catch(() => "");
  const output = await saveGeneratedImage(item);
  const actualSize = await imageDimensions(output).catch(() => "");
  const manifest = await writeManifest({
    referenceFile,
    referenceActualSize,
    output,
    actualSize,
    usage: json.usage || null,
  });
  console.log(JSON.stringify({
    runDir,
    output,
    actualSize,
    referenceFile,
    referenceActualSize,
    manifest,
  }, null, 2));
}

async function main() {
  await fs.mkdir(runDir, { recursive: true });
  const prompt = buildPrompt();
  await fs.writeFile(path.join(runDir, "prompt.txt"), prompt, "utf8");
  const referenceFile = await downloadReference();
  const referenceActualSize = await imageDimensions(referenceFile).catch(() => "");
  const { output, usage } = await callImageEdit(referenceFile, prompt);
  const actualSize = await imageDimensions(output).catch(() => "");
  const manifest = await writeManifest({ referenceFile, referenceActualSize, output, actualSize, usage });
  console.log(JSON.stringify({
    runDir,
    output,
    actualSize,
    referenceFile,
    referenceActualSize,
    manifest: path.join(runDir, "manifest.json"),
  }, null, 2));
}

(recoverDir ? recoverExistingRun() : main()).catch((error) => {
  console.error(error?.stack || error?.message || String(error));
  process.exit(1);
});
