
export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      // The result includes the Base64 prefix `data:audio/webm;base64,`, remove it.
      const base64String = (reader.result as string).split(',')[1];
      if (base64String) {
        resolve(base64String);
      } else {
        reject(new Error("Failed to convert blob to base64: result is empty"));
      }
    };
    reader.onerror = (error) => {
        reject(error);
    };
    reader.readAsDataURL(blob);
  });
}
