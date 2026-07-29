import * as FileSystem from "expo-file-system/legacy";

const PRODUCT_IMAGES_DIR = `${FileSystem.documentDirectory}product_images/`;
const CATEGORY_IMAGES_DIR = `${FileSystem.documentDirectory}category_images/`;

/**
 * Ensures that a permanent image directory exists.
 */
const ensureDirectoryExists = async (directory: string) => {
  const dirInfo = await FileSystem.getInfoAsync(directory);
  if (!dirInfo.exists) {
    await FileSystem.makeDirectoryAsync(directory, { intermediates: true });
  }
};

const saveToDirectory = async (
  tempUri: string | null,
  directory: string,
): Promise<string | null> => {
  if (!tempUri) return null;

  if (tempUri.startsWith(directory)) {
    return tempUri;
  }

  try {
    await ensureDirectoryExists(directory);

    const cleanUri = tempUri.split("?")[0];
    const rawExtension = cleanUri.split(".").pop()?.toLowerCase() || "jpg";
    const fileExtension = /^[a-z0-9]+$/.test(rawExtension) ? rawExtension : "jpg";
    const filename = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${fileExtension}`;
    const targetUri = `${directory}${filename}`;

    await FileSystem.copyAsync({
      from: tempUri,
      to: targetUri,
    });

    return targetUri;
  } catch (error) {
    console.error("Lỗi khi sao lưu ảnh vĩnh viễn:", error);
    return tempUri;
  }
};

export const saveImagePermanently = (tempUri: string | null) =>
  saveToDirectory(tempUri, PRODUCT_IMAGES_DIR);

export const saveCategoryImagePermanently = (tempUri: string | null) =>
  saveToDirectory(tempUri, CATEGORY_IMAGES_DIR);

export const deleteImage = async (uri: string | null) => {
  const isManagedImage =
    uri?.startsWith(PRODUCT_IMAGES_DIR) || uri?.startsWith(CATEGORY_IMAGES_DIR);
  if (!uri || !isManagedImage) return;

  try {
    const fileInfo = await FileSystem.getInfoAsync(uri);
    if (fileInfo.exists) {
      await FileSystem.deleteAsync(uri, { idempotent: true });
    }
  } catch (error) {
    console.error("Lỗi khi xóa ảnh:", error, uri);
  }
};
