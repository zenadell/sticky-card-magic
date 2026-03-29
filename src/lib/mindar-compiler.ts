import { Compiler } from "@maherboughdiri/mind-ar-compiler/assets/compiler";

/**
 * Compiles a business card image into a MindAR .mind target file.
 * Returns a Blob of the compiled .mind file.
 */
export async function compileImageTarget(imageUrl: string): Promise<Blob> {
  // Fetch the image and convert to an HTMLImageElement
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = imageUrl;
  });

  const compiler = new Compiler();
  
  // compileImageTargets expects an array of HTMLImageElement
  await compiler.compileImageTargets([img], (progress: number) => {
    console.log("MindAR compile progress:", progress.toFixed(1) + "%");
  });

  const buffer = await compiler.exportData();
  return new Blob([buffer], { type: "application/octet-stream" });
}
