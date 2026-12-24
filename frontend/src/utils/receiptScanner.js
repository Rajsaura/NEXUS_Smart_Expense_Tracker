/**
 * Receipt OCR Scanner with HTML5 Canvas Preprocessing
 * --------------------------------------------------------------------------
 * Preprocesses dot-matrix, thermal, and low-resolution receipt photos before
 * passing them to Tesseract.js so character accuracy improves dramatically:
 *   1. Upscale small images (2x–3x) to thicken pixelated/dot-matrix strokes.
 *   2. Convert to grayscale and stretch contrast (2nd–98th percentile).
 *   3. Apply a light 3x3 box blur to merge tiny dot-matrix pin gaps.
 *   4. Apply adaptive local thresholding (integral-image mean) to binarize
 *      cleanly even under uneven shadows or faded thermal ink.
 *   5. Add a quiet white border around the image (improves Tesseract layout).
 */

/**
 * Load an image File/Blob into an HTMLImageElement.
 */
const loadImageFromFile = (file) =>
  new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(objectUrl);
      reject(err);
    };
    img.src = objectUrl;
  });

/**
 * Stretch grayscale contrast using 2nd and 98th percentile clipping so faded
 * thermal paper turns bright white and faint ink turns dark.
 */
const stretchContrast = (gray) => {
  const hist = new Uint32Array(256);
  for (let i = 0; i < gray.length; i += 1) {
    hist[gray[i]] += 1;
  }

  const total = gray.length;
  const lowTarget = total * 0.02;
  const highTarget = total * 0.98;

  let cumulative = 0;
  let low = 0;
  for (let i = 0; i < 256; i += 1) {
    cumulative += hist[i];
    if (cumulative >= lowTarget) {
      low = i;
      break;
    }
  }

  cumulative = 0;
  let high = 255;
  for (let i = 0; i < 256; i += 1) {
    cumulative += hist[i];
    if (cumulative >= highTarget) {
      high = i;
      break;
    }
  }

  const range = Math.max(1, high - low);
  const out = new Uint8Array(gray.length);
  for (let i = 0; i < gray.length; i += 1) {
    const stretched = ((gray[i] - low) * 255) / range;
    out[i] = Math.max(0, Math.min(255, Math.round(stretched)));
  }
  return out;
};

/**
 * Light 3x3 weighted blur (Gaussian-like) to gently bridge pin gaps on
 * dot-matrix / thermal receipt fonts without destroying thin digits.
 */
const lightBlur3x3 = (src, width, height) => {
  const out = new Uint8Array(src.length);

  for (let y = 0; y < height; y += 1) {
    const y0 = Math.max(0, y - 1);
    const y1 = y;
    const y2 = Math.min(height - 1, y + 1);

    for (let x = 0; x < width; x += 1) {
      const x0 = Math.max(0, x - 1);
      const x1 = x;
      const x2 = Math.min(width - 1, x + 1);

      // Kernel: [1 2 1; 2 4 2; 1 2 1] / 16
      const sum =
        src[y0 * width + x0] +
        src[y0 * width + x1] * 2 +
        src[y0 * width + x2] +
        src[y1 * width + x0] * 2 +
        src[y1 * width + x1] * 4 +
        src[y1 * width + x2] * 2 +
        src[y2 * width + x0] +
        src[y2 * width + x1] * 2 +
        src[y2 * width + x2];

      out[y * width + x] = sum >> 4;
    }
  }

  return out;
};

/**
 * Fast integral-image adaptive threshold (Bradley–Roth method).
 * Marks a pixel black (0) if it is darker than the local window mean by `bias`.
 */
const adaptiveThreshold = (gray, width, height, radius, bias = 0.14) => {
  // Use Float64Array to avoid 32-bit overflow on large upscaled canvases
  const integral = new Float64Array((width + 1) * (height + 1));
  const stride = width + 1;

  for (let y = 0; y < height; y += 1) {
    let rowSum = 0;
    for (let x = 0; x < width; x += 1) {
      rowSum += gray[y * width + x];
      integral[(y + 1) * stride + (x + 1)] = integral[y * stride + (x + 1)] + rowSum;
    }
  }

  const binary = new Uint8Array(gray.length);
  const keepRatio = 1 - bias;

  for (let y = 0; y < height; y += 1) {
    const y1 = Math.max(0, y - radius);
    const y2 = Math.min(height - 1, y + radius);

    for (let x = 0; x < width; x += 1) {
      const x1 = Math.max(0, x - radius);
      const x2 = Math.min(width - 1, x + radius);

      const count = (x2 - x1 + 1) * (y2 - y1 + 1);
      const sum =
        integral[(y2 + 1) * stride + (x2 + 1)] -
        integral[y1 * stride + (x2 + 1)] -
        integral[(y2 + 1) * stride + x1] +
        integral[y1 * stride + x1];

      const localMean = sum / count;
      binary[y * width + x] = gray[y * width + x] < localMean * keepRatio ? 0 : 255;
    }
  }

  return binary;
};

/**
 * Preprocess a receipt image File into a crisp high-contrast black-and-white
 * PNG data URL optimized for Tesseract OCR.
 */
export async function preprocessReceiptImage(file) {
  const img = await loadImageFromFile(file);
  const naturalW = img.naturalWidth || img.width;
  const naturalH = img.naturalHeight || img.height;

  // Upscale small / pixelated receipts by 2x–3x (targeting ~1600–2200px width)
  let scale = 1;
  if (naturalW < 500) {
    scale = 3;
  } else if (naturalW < 900) {
    scale = 2.5;
  } else if (naturalW < 1200) {
    scale = 2;
  }

  const maxDim = 2600;
  if (Math.max(naturalW * scale, naturalH * scale) > maxDim) {
    scale = Math.min(scale, maxDim / Math.max(naturalW, naturalH));
  }

  const targetW = Math.max(1, Math.round(naturalW * scale));
  const targetH = Math.max(1, Math.round(naturalH * scale));
  const padding = 16; // Quiet white margin around receipt edges

  const canvas = document.createElement('canvas');
  canvas.width = targetW + padding * 2;
  canvas.height = targetH + padding * 2;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, padding, padding, targetW, targetH);

  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;
  const pixelCount = canvas.width * canvas.height;

  // 1. Convert RGBA -> Grayscale luminance
  const gray = new Uint8Array(pixelCount);
  for (let i = 0; i < pixelCount; i += 1) {
    const idx = i * 4;
    gray[i] = Math.round(0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]);
  }

  // 2. Contrast stretch (removes thermal fade)
  const contrasted = stretchContrast(gray);

  // 3. Light blur to connect tiny dot-matrix dots into solid strokes
  const smoothed = lightBlur3x3(contrasted, canvas.width, canvas.height);

  // 4. Adaptive binarization (handles shadows & uneven lighting)
  const windowRadius = Math.max(12, Math.min(30, Math.round(Math.min(canvas.width, canvas.height) / 40)));
  const binary = adaptiveThreshold(smoothed, canvas.width, canvas.height, windowRadius, 0.14);

  // 5. Write binarized pixels back onto the canvas
  for (let i = 0; i < pixelCount; i += 1) {
    const v = binary[i];
    const idx = i * 4;
    data[idx] = v;
    data[idx + 1] = v;
    data[idx + 2] = v;
    data[idx + 3] = 255;
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL('image/png');
}

/**
 * Full OCR pipeline: preprocess image -> Tesseract worker (PSM 6) -> raw text.
 */
export async function scanReceiptImage(file, onProgress) {
  onProgress?.(5, 'Enhancing image contrast & sharpness...');
  const processedDataUrl = await preprocessReceiptImage(file);

  onProgress?.(15, 'Loading OCR engine...');
  const { createWorker, PSM } = await import('tesseract.js');

  const worker = await createWorker('eng', 1, {
    logger: (m) => {
      if (m.status === 'recognizing text' && typeof m.progress === 'number') {
        const pct = Math.max(20, Math.min(99, Math.round(20 + m.progress * 79)));
        onProgress?.(pct, 'Reading receipt text...');
      }
    },
  });

  try {
    // PSM 6: Assume a single uniform block of text (ideal for receipt layouts)
    await worker.setParameters({
      tessedit_pageseg_mode: PSM?.SINGLE_BLOCK ?? '6',
      preserve_interword_spaces: '1',
    });

    const result = await worker.recognize(processedDataUrl);
    return result?.data?.text || '';
  } finally {
    await worker.terminate();
  }
}
