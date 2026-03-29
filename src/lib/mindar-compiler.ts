/**
 * Compiles a business card image into a MindAR .mind target file.
 * Uses the package's public API and lazy-loads it so the dashboard route
 * doesn't crash during app startup.
 */
export async function compileImageTarget(imageUrl: string): Promise<Blob> {
  const compilerModule = await import("@maherboughdiri/mind-ar-compiler");
  const compiler = compilerModule.default;

  const response = await fetch(imageUrl);
  if (!response.ok) {
    throw new Error(`Failed to fetch target image: ${response.status}`);
  }

  const blob = await response.blob();
  const file = new File([blob], "card-target.jpg", {
    type: blob.type || "image/jpeg",
  });

  let progressEl = document.getElementById("progress");
  let createdProgressEl = false;

  if (!progressEl) {
    progressEl = document.createElement("div");
    progressEl.id = "progress";
    progressEl.style.display = "none";
    document.body.appendChild(progressEl);
    createdProgressEl = true;
  }

  try {
    const buffer = await compiler.compileFiles([file]);
    return new Blob([buffer], { type: "application/octet-stream" });
  } finally {
    if (createdProgressEl && progressEl.parentNode) {
      progressEl.parentNode.removeChild(progressEl);
    }
  }
}
