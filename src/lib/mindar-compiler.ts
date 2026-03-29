import compiler from "@maherboughdiri/mind-ar-compiler";

/**
 * Compiles a business card image into a MindAR .mind target file.
 * Returns a Blob of the compiled .mind file.
 */
export async function compileImageTarget(imageUrl: string): Promise<Blob> {
  // Fetch the image and convert to a File object
  const response = await fetch(imageUrl);
  const blob = await response.blob();
  const file = new File([blob], "card.jpg", { type: blob.type });

  // Compile the image using MindAR compiler
  const target = await compiler.compileFiles([file]);

  // Export as ArrayBuffer and convert to Blob
  const exportedData = compiler.exportData(target);
  return new Blob([exportedData], { type: "application/octet-stream" });
}
